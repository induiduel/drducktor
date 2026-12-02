#!/usr/bin/env node
/**
 * Türkçe sözlük derleyici — açık kaynaklı sözlükleri tek bir sözlükte birleştirir (bkz. sozluk/KAYNAKLAR.md).
 *
 * Girdi: sozluk/.ham/ (depoya girmez; `node sozluk/indir.mjs` ile indirilir)
 * Çıktı:
 *   sozluk/sozluk.jsonl.gz       — her satır bir madde, tüm meta verisiyle (oyun modları, kategoriler, ilişkiler)
 *   public/sozluk-oyun.txt — oyunların kabul ettiği tek kelimelik biçimler (sunucular yükler; istemci kullanmaz)
 *
 * Madde biçimi (boş alanlar yazılmaz):
 *   k     kelime (küçük harf)
 *   bicim kök | türemiş | birleşik | deyim | çekimli   (türemiş/çekimli tahminidir: bilinen bir kökten ek alarak)
 *   kok   türemiş/çekimli biçimin kökü
 *   tur   isim, sıfat, fiil, zarf, ünlem, edat, bağlaç, zamir
 *   dil   köken dili (Türkçe, Arapça, Fransızca, İngilizce…)
 *   alan  terim alanı (tıp, spor, hukuk… — kelime o alanda terimse)
 *   usl   kullanım (argo, mecaz, eskimiş, halk ağzında, kaba, şaka…)
 *   kat   konu kümesi (yemek-içecek, spor, sağlık… — "yemek denince akla gelenler")
 *   es    eş anlamlılar, zit zıt anlamlılar, ust üst kavramlar, alt alt kavramlar, parca parçaları/bütünü, ilg ilgili kelimeler
 *   kay   kaynaklar (tdk, imla, wn, mythes, vikisozluk, vikipedi)
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const KOK = path.dirname(fileURLToPath(import.meta.url));
const HAM = path.join(KOK, '.ham');
const sure = Date.now();
const log = (...a) => console.log(`[${((Date.now() - sure) / 1000).toFixed(0)} sn]`, ...a);

const normal = (s) => s.normalize('NFC').toLocaleLowerCase('tr-TR').replace(/â/g, 'a').replace(/î/g, 'i').replace(/û/g, 'u').replace(/\s+/g, ' ').trim();
const TEK = /^[abcçdefgğhıijklmnoöprsştuüvyz]{2,}$/;
const COK = /^[abcçdefgğhıijklmnoöprsştuüvyz]+(?:[ -][abcçdefgğhıijklmnoöprsştuüvyz]+){1,5}$/;
const gecerli = (w) => TEK.test(w) || COK.test(w);

/** @type {Map<string, any>} */
const M = new Map();
function madde(k) {
  let m = M.get(k);
  if (!m) { m = { k }; M.set(k, m); }
  return m;
}
function ekle(m, alan, v) {
  if (v == null || v === '') return;
  const s = (m[alan] ??= new Set());
  if (Array.isArray(v)) for (const x of v) { if (x) s.add(x); } else s.add(v);
}

// ── 1) TDK (anilyesilkaya/turkce-sozluk, _terms/*.md) ────────────────────────────────────────
const TUR = new Set(['isim', 'sıfat', 'zarf', 'ünlem', 'edat', 'bağlaç', 'zamir']);
const USL = new Map([['mecaz', 'mecaz'], ['eskimiş', 'eskimiş'], ['halk ağzında', 'halk ağzında'], ['argo', 'argo'], ['teklifsiz konuşmada', 'teklifsiz'],
  ['kaba konuşmada', 'kaba'], ['alay yollu', 'alay'], ['şaka yollu', 'şaka'], ['hakaret yollu', 'hakaret']]);
const ALAN_DEGIL = new Set([...TUR, ...USL.keys(), 'nesnesiz', 'i', 'e', 'den', 'de', 'le', 'a', 'ı', 'yardımcı fiil', 'yardımcı  fiil', 'mit.', '[]', '']);
const ALAN_KAT = { 'bitki bilimi': 'doğa', 'hayvan bilimi': 'hayvanlar', tıp: 'sağlık', anatomi: 'sağlık', fizyoloji: 'sağlık', spor: 'spor', müzik: 'sanat', sinema: 'sanat',
  tiyatro: 'sanat', edebiyat: 'sanat', televizyon: 'eğlence', denizcilik: 'ulaşım', askerlik: 'askerlik', hukuk: 'hukuk', ekonomi: 'ekonomi', ticaret: 'ekonomi',
  bilişim: 'teknoloji', teknik: 'teknoloji', teknoloji: 'teknoloji', 'din bilimi': 'din', coğrafya: 'coğrafya', 'gök bilimi': 'bilim', fizik: 'bilim', kimya: 'bilim',
  matematik: 'bilim', biyoloji: 'bilim', jeoloji: 'doğa', mineraloji: 'doğa', meteoroloji: 'doğa', mimarlık: 'sanat', eğitim: 'eğitim', 'ruh bilimi': 'psikoloji', felsefe: 'düşünce', mantık: 'düşünce' };

function tdk() {
  const dir = path.join(HAM, 'tdk', '_terms');
  if (!fs.existsSync(dir)) return log('TDK yok, atlandı');
  let n = 0;
  for (const f of fs.readdirSync(dir)) {
    const t = fs.readFileSync(path.join(dir, f), 'utf8');
    const bas = t.match(/^title:\s*(.+)$/m);
    if (!bas) continue;
    const k = normal(bas[1].replace(/^["']|["']$/g, '').replace(/\s*\(\d+\)$/, ''));
    if (!gecerli(k)) continue;
    const m = madde(k); n++;
    ekle(m, 'kay', 'tdk');
    const lisan = t.match(/^lisan:\s*(.+)$/m)?.[1]?.trim();
    if (lisan) { const dil = lisan.split(/[ +]/)[0]; if (dil && dil !== 'Türkçe') ekle(m, 'dil', dil); else ekle(m, 'dilTdk', 'Türkçe'); }
    const oz = t.split(/^ozellikler:/m)[1]?.split(/^[a-z]+:/m)[0] ?? '';
    for (const sat of oz.split('\n')) {
      const v = sat.replace(/^[\s-]*/, '').trim();
      if (!v) continue;
      if (TUR.has(v)) ekle(m, 'tur', v);
      else if (USL.has(v)) ekle(m, 'usl', USL.get(v));
      else if (v === 'nesnesiz' || v === 'yardımcı  fiil') ekle(m, 'tur', 'fiil');
      else if (!ALAN_DEGIL.has(v)) { ekle(m, 'alan', v); ekle(m, 'kat', ALAN_KAT[v]); }
    }
    if (/(mak|mek)$/.test(k) && TEK.test(k) && !m.tur?.has('isim')) ekle(m, 'tur', 'fiil');
    if (k.includes(' ')) m.bicim = /\b(mak|mek)$/.test(k) || k.split(' ').length > 2 ? 'deyim' : 'birleşik';
  }
  log('TDK:', n);
}

// ── 2) İmla kılavuzu listesi (CanNuhlar) ───────────────────────────────────────────────────
function imla() {
  const f = path.join(HAM, 'imla.txt');
  if (!fs.existsSync(f)) return;
  let n = 0;
  for (const sat of fs.readFileSync(f, 'utf8').split('\n')) {
    const k = normal(sat.split('/')[0].replace(/\(.*?\)/g, ''));
    if (!gecerli(k)) continue;
    ekle(madde(k), 'kay', 'imla'); n++;
  }
  log('İmla:', n);
}

// ── 3) Türkçe WordNet (StarlangSoftware/TurkishWordNet) ─────────────────────────────────────
const WN_TUR = { n: 'isim', a: 'sıfat', v: 'fiil', b: 'zarf', i: 'ünlem', c: 'bağlaç', p: 'zamir', r: 'edat' };
const WN_KAT = { aile: 'aile', akademik: 'eğitim', arkeoloji: 'tarih', astroloji: 'astroloji', bilim: 'bilim', bilimteknoloji: 'teknoloji', egitim: 'eğitim', eglence: 'eğlence',
  ekonomi: 'ekonomi', evtasarimi: 'ev', gaming: 'oyun', guzellikvemoda: 'moda', iliskiler: 'ilişkiler', isveticaret: 'ekonomi', kisiselgelisim: 'kişisel gelişim',
  lifestyle: 'yaşam', pazarlama: 'ekonomi', politika: 'siyaset', popkultur: 'eğlence', psikoloji: 'psikoloji', saglik: 'sağlık', seyahat: 'seyahat', spor: 'spor',
  tasarimvegelistirme: 'tasarım', teknoloji: 'teknoloji', workoutonerileri: 'spor', yemekicecek: 'yemek-içecek', yerelhaberler: 'gündem' };

function synsetler(xml) {
  const out = [];
  for (const s of xml.split('<SYNSET>').slice(1)) {
    const id = s.match(/<ID>([^<]+)/)?.[1];
    const litHam = [...s.matchAll(/<LITERAL>([^<]+)<SENSE>(\d+)/g)].map((x) => ({ w: normal(x[1]), anlam: Number(x[2]) })).filter((x) => gecerli(x.w));
    const lit = litHam.map((x) => x.w);
    // Ana anlamlar: kelimenin bu synset'teki anlam sırası 1–2 (konu listesine yalnız bunlar girer: "kuru" 9. anlamıyla yemek değildir)
    const ana = litHam.filter((x) => x.anlam <= 2).map((x) => x.w);
    const pos = s.match(/<POS>(.)<\/POS>/)?.[1];
    const sr = [...s.matchAll(/<SR>([^<]+)<TYPE>([A-Z_]+)<\/TYPE>/g)].map((x) => ({ id: x[1], t: x[2] }));
    if (id) out.push({ id, lit, ana, pos, sr });
  }
  return out;
}

function wordnet() {
  const ana = path.join(HAM, 'wn', 'turkish_wordnet.xml');
  if (!fs.existsSync(ana)) return log('WordNet yok, atlandı');
  const ss = synsetler(fs.readFileSync(ana, 'utf8'));
  const byId = new Map(ss.map((s) => [s.id, s]));
  // Alan sözlükleri: dosyadaki her synset o konu kümesine girer
  const kat = new Map();
  for (const f of fs.readdirSync(path.join(HAM, 'wn'))) {
    const ad = f.replace('.xml', '');
    if (!WN_KAT[ad]) continue;
    for (const s of synsetler(fs.readFileSync(path.join(HAM, 'wn', f), 'utf8'))) (kat.get(s.id) ?? kat.set(s.id, new Set()).get(s.id)).add(WN_KAT[ad]);
  }
  // Konu dosyaları metinlerden derlenmiş; çok konuda geçen genel kelimeler (kedi, ekmek) hiçbir konuya yazılmaz
  for (const [id, k] of kat) if (k.size > 2) kat.delete(id);
  const lits = (id) => byId.get(id)?.lit ?? [];
  // Konu kökü anlamlarının bütün alt kavramları (anlam düzeyinde: "et" kelimesinin öbür anlamları karışmaz)
  for (const [konu, t] of Object.entries(KONULAR)) {
    // haric: konuya girmeyecek alt dallar (aletin altındaki silahlar, çalgılar); örnek kavramlar (Mozart, iPhone) da alınmaz
    const yigin = t.kok.map((x) => `TUR10-${x}`), gor = new Set((t.haric ?? []).map((x) => `TUR10-${x}`));
    while (yigin.length) {
      const id = yigin.pop();
      if (gor.has(id)) continue;
      gor.add(id);
      const s = byId.get(id);
      if (!s) continue;
      for (const w of s.ana) ekle(madde(w), 'konuWn', konu);
      for (const r of s.sr) if (r.t === 'HYPONYM') yigin.push(r.id);
    }
  }
  for (const s of ss) {
    if (!s.lit.length) continue;
    const domain = s.sr.filter((r) => r.t === 'DOMAIN_TOPIC').flatMap((r) => lits(r.id));
    for (const w of s.lit) {
      const m = madde(w);
      ekle(m, 'kay', 'wn');
      ekle(m, 'tur', WN_TUR[s.pos]);
      ekle(m, 'es', s.lit.filter((x) => x !== w).slice(0, 8));
      for (const r of s.sr) {
        const hedef = lits(r.id).slice(0, 3);
        if (r.t === 'HYPERNYM' || r.t === 'INSTANCE_HYPERNYM') ekle(m, 'ust', hedef);
        else if (r.t === 'HYPONYM' || r.t === 'INSTANCE_HYPONYM') { if ((m.alt?.size ?? 0) < 20) ekle(m, 'alt', hedef); }
        else if (r.t === 'ANTONYM') ekle(m, 'zit', hedef);
        else if (r.t.endsWith('MERONYM') || r.t.endsWith('HOLONYM')) ekle(m, 'parca', hedef);
        else if (r.t === 'SYNONYM' || r.t === 'SIMILAR_TO') ekle(m, 'es', hedef);
        else if (r.t === 'DERIVATION_RELATED' || r.t === 'ALSO_SEE') { if ((m.ilg?.size ?? 0) < 15) ekle(m, 'ilg', hedef); }
      }
      ekle(m, 'alan', domain.slice(0, 3));
      if (kat.has(s.id)) ekle(m, 'kat', [...kat.get(s.id)]);
    }
  }
  log('WordNet:', ss.length, 'synset');
}

// ── 4) Eş anlamlılar (maidis/mythes-tr) ───────────────────────────────────────────────────
function mythes() {
  const f = path.join(HAM, 'mythes.txt');
  if (!fs.existsSync(f)) return;
  let n = 0;
  for (const sat of fs.readFileSync(f, 'utf8').split('\n').slice(1)) {
    const [a, b] = sat.split('\t').map((x) => normal(x ?? ''));
    if (!gecerli(a) || !gecerli(b)) continue;
    const m = madde(a);
    ekle(m, 'kay', 'mythes');
    if ((m.es?.size ?? 0) < 20) ekle(m, 'es', b);
    n++;
  }
  log('Eş anlamlı çifti:', n);
}

// ── 5) Vikisözlük (kaikki.org, İngilizce Vikisözlük'ün Türkçe maddeleri) ─────────────────────
const DIL = { ar: 'Arapça', fa: 'Farsça', fr: 'Fransızca', en: 'İngilizce', it: 'İtalyanca', el: 'Yunanca', grc: 'Eski Yunanca', 'grc-koi': 'Eski Yunanca', 'el-byz': 'Yunanca',
  la: 'Latince', de: 'Almanca', ru: 'Rusça', es: 'İspanyolca', pt: 'Portekizce', hy: 'Ermenice', 'xcl': 'Ermenice', bg: 'Bulgarca', sr: 'Sırpça', sh: 'Sırp-Hırvatça', hu: 'Macarca',
  ja: 'Japonca', zh: 'Çince', 'cmn': 'Çince', mn: 'Moğolca', 'xal': 'Moğolca', 'cmg': 'Moğolca', he: 'İbranice', hbo: 'İbranice', sa: 'Sanskritçe', sog: 'Soğdca', ro: 'Romence', pl: 'Lehçe',
  nl: 'Felemenkçe', 'ota': 'Osmanlıca', 'ota-tr': 'Osmanlıca', 'trk-oat': 'Eski Anadolu Türkçesi', 'otk': 'Eski Türkçe', 'trk-pro': 'Ön Türkçe', 'xqa': 'Karahanlıca',
  'chg': 'Çağatayca', 'pal': 'Orta Farsça', 'peo': 'Eski Farsça', 'arc': 'Aramice', 'syc': 'Süryanice', 'ku': 'Kürtçe', 'kmr': 'Kürtçe', 'ka': 'Gürcüce', 'sq': 'Arnavutça',
  'vec': 'Venedikçe', 'lij': 'Cenevizce', 'ko': 'Korece', 'hi': 'Hintçe', 'sv': 'İsveççe', 'cs': 'Çekçe', 'uk': 'Ukraynaca', 'fa-cls': 'Farsça', 'gkm': 'Yunanca', 'ine-pro': 'Hint-Avrupa', 'it-oit': 'İtalyanca', 'frm': 'Fransızca', 'fro': 'Fransızca', 'enm': 'İngilizce', 'ar-cla': 'Arapça', 'sla': 'Slavca', 'cu': 'Slavca' };
const TURKCE_KOK = new Set(['trk-cmn-pro', 'trk-sgc-pro', 'trk-ogz-pro', 'trk-kip-pro', 'trk-sib-pro', 'ota', 'ota-tr', 'trk-oat', 'otk', 'trk-pro', 'xqa', 'chg', 'tr']);
const KONU = [[/food|cuisine|cooking|beverage|drink|fruit|vegetable|spice|dessert|bread|meat|dish/i, 'yemek-içecek'], [/sport|football|ball games|martial/i, 'spor'],
  [/medic|disease|anatomy|pharma|patholog|surgery|health|body/i, 'sağlık'], [/kitchen|utensil|appliance|furniture|household|tool/i, 'ev'], [/electronic|computing|internet|software|technology/i, 'teknoloji'],
  [/animal|bird|fish|insect|mammal|reptile/i, 'hayvanlar'], [/plant|tree|flower|botany/i, 'doğa'], [/music|art|literature|film|theater|theatre/i, 'sanat'], [/clothing|fashion|cosmetic/i, 'moda'],
  [/law|legal/i, 'hukuk'], [/econom|finance|money|business|trade/i, 'ekonomi'], [/military|weapon|war/i, 'askerlik'], [/religio|islam|christian/i, 'din'], [/vehicle|transport|nautical|ship|aviation/i, 'ulaşım'],
  [/chemi|physics|mathemat|astronom|biology|science/i, 'bilim'], [/politic|government/i, 'siyaset'], [/family|kinship/i, 'aile'], [/color|colour/i, 'renkler'], [/game|gaming|toy/i, 'oyun'],
  [/geograph|countr|cities|place/i, 'coğrafya'], [/emotion|psycholog/i, 'psikoloji'], [/time|calendar|month|weekday/i, 'zaman'], [/weather|climate/i, 'doğa'], [/education|school/i, 'eğitim']];
const ETIKET = { slang: 'argo', vulgar: 'kaba', colloquial: 'teklifsiz', informal: 'teklifsiz', figuratively: 'mecaz', obsolete: 'eskimiş', archaic: 'eskimiş', dated: 'eskimiş',
  dialectal: 'halk ağzında', humorous: 'şaka', derogatory: 'hakaret', offensive: 'hakaret', 'Internet': 'internet', jargon: 'jargon' };
const POS = { noun: 'isim', adj: 'sıfat', verb: 'fiil', adv: 'zarf', intj: 'ünlem', postp: 'edat', conj: 'bağlaç', pron: 'zamir', num: 'sayı', phrase: 'deyim', proverb: 'atasözü' };

async function vikisozluk() {
  const f = path.join(HAM, 'kaikki.jsonl');
  if (!fs.existsSync(f)) return log('Vikisözlük yok, atlandı');
  let n = 0;
  const rl = readline.createInterface({ input: fs.createReadStream(f), crlfDelay: Infinity });
  for await (const sat of rl) {
    let d; try { d = JSON.parse(sat); } catch { continue; }
    if (d.lang_code !== 'tr' || !d.word || d.pos === 'name' || d.pos === 'character' || d.pos === 'suffix' || d.pos === 'prefix') continue;
    const k = normal(d.word);
    if (!gecerli(k)) continue;
    const m = madde(k); n++;
    ekle(m, 'kay', 'vikisozluk');
    ekle(m, 'tur', POS[d.pos]);
    if (d.pos === 'phrase' || d.pos === 'proverb') m.bicim = 'deyim';
    // Köken: ilk ödünçleme/miras şablonunun kaynak dili (Türkçe ata dillerini atlayıp asıl kaynağa iner)
    const sab = (d.etymology_templates ?? []).filter((t) => ['bor', 'bor+', 'lbor', 'der', 'inh', 'inh+', 'uder', 'ubor', 'slbor', 'cal', 'psm'].includes(t.name));
    let dil = null;
    for (const t of sab) { const c = t.args?.['2']; if (!c) continue; if (!TURKCE_KOK.has(c)) { dil = DIL[c] ?? c; break; } }
    if (!dil && sab.length) dil = 'Türkçe';
    if (!dil && (d.etymology_templates ?? []).some((t) => ['af', 'affix', 'suffix', 'compound', 'com'].includes(t.name))) {
      dil = 'Türkçe';
      const af = d.etymology_templates.find((t) => ['af', 'affix', 'suffix'].includes(t.name));
      const kokk = af?.args?.['2'] && normal(af.args['2']);
      if (kokk && TEK.test(kokk) && kokk !== k) { m.kok ??= kokk; m.bicim ??= 'türemiş'; }
      if (d.etymology_templates.some((t) => ['compound', 'com'].includes(t.name))) m.bicim ??= 'birleşik';
    }
    if (dil) ekle(m, 'dil', dil);
    for (const s of d.senses ?? []) {
      for (const t of [...(s.tags ?? []), ...(s.raw_tags ?? [])]) if (ETIKET[t]) ekle(m, 'usl', ETIKET[t]);
      for (const c of s.categories ?? []) { const ad = String(c?.name ?? c); if (/vulgar|swear|offensive|derogatory|ethnic slur|sexual slang/i.test(ad)) ekle(m, 'usl', /derogatory|offensive|slur/i.test(ad) ? 'hakaret' : 'kaba'); }
      for (const t of [...(s.topics ?? []), ...(s.categories ?? []).map((c) => c.name ?? c)]) {
        if (typeof t !== 'string' || /^(Turkish (terms|lemmas|nouns|verbs|adjectives|adverbs|words)|Pages|Requests|Entries|Terms with)/.test(t)) continue;
        for (const [re, kat] of KONU) if (re.test(t)) { ekle(m, 'kat', kat); break; }
        if (/^(medicine|pathology|anatomy|law|sports|football|chemistry|physics|mathematics|computing|music|military|nautical|botany|zoology|economics|finance|religion|cooking)$/.test(t)) ekle(m, 'alan', t);
      }
      for (const r of s.synonyms ?? []) ekle(m, 'es', normal(r.word ?? ''));
    }
    for (const r of d.synonyms ?? []) ekle(m, 'es', normal(r.word ?? ''));
    for (const r of d.antonyms ?? []) ekle(m, 'zit', normal(r.word ?? ''));
    for (const r of [...(d.related ?? []), ...(d.derived ?? [])].slice(0, 15)) ekle(m, 'ilg', normal(r.word ?? ''));
    for (const r of (d.hypernyms ?? []).slice(0, 5)) ekle(m, 'ust', normal(r.word ?? ''));
    // Çekimli biçimler (forms) → çekimli maddeler
    for (const fo of (d.forms ?? []).slice(0, 80)) {
      const w = normal(fo.form ?? '');
      if (!TEK.test(w) || w === k || (fo.tags ?? []).some((t) => t === 'romanization' || t === 'table-tags' || t === 'inflection-template')) continue;
      const c = madde(w);
      ekle(c, 'kay', 'vikisozluk');
      if (!c.bicim) { c.bicim = 'çekimli'; c.kok = k; c.bicimForm = true; }
    }
  }
  log('Vikisözlük:', n);
}

// ── 6) Vikipedi kelime listesi (csariyildiz) — yalnız bilinen bir kökün çekimli/türemiş biçimleri ──
// Ek dizisi: yalnız Türkçe eklerde görülen harflerle, kökten sonra en çok 9 harf.
const EK_RE = /^(?:[lşmnrkytdcçsziıuüoeağb]){1,9}$/;
function vikipedi(kokler) {
  const f = path.join(HAM, 'viki', 'tr_wordlist.csv');
  if (!fs.existsSync(f)) return;
  let n = 0;
  const yazi = fs.readFileSync(f, 'utf8');
  for (const sat of yazi.split('\n')) {
    const w = normal(sat.split(',')[0] ?? '');
    if (!TEK.test(w) || w.length < 4 || M.has(w)) continue;
    // En uzun bilinen kökü bul (en az 3 harf; son harf yumuşamış olabilir: kitab→kitap)
    let kok = null;
    for (let i = w.length - 1; i >= 3; i--) {
      const on = w.slice(0, i);
      const yum = on.replace(/b$/, 'p').replace(/c$/, 'ç').replace(/d$/, 't').replace(/ğ$/, 'k');
      const aday = kokler.has(on) ? on : kokler.has(yum) ? yum : null;
      if (aday) { if (EK_RE.test(w.slice(i))) kok = aday; break; }
    }
    if (!kok) continue;
    const m = madde(w);
    m.bicim = 'çekimli'; m.kok = kok;
    ekle(m, 'kay', 'vikipedi');
    n++;
  }
  log('Vikipedi çekimli biçim:', n);
}

// ── Sonlandırma: biçim, köken, kökten miras ─────────────────────────────────────────────────
const TUREME = /^(cı|ci|cu|cü|çı|çi|çu|çü|lık|lik|luk|lük|lı|li|lu|lü|sız|siz|suz|süz|sal|sel|ca|ce|ça|çe|cık|cik|cuk|cük|daş|deş|taş|teş|la|le|laş|leş|lan|len|ma|me|mak|mek|ış|iş|uş|üş|ıcı|ici|ucu|ücü|gı|gi|gu|gü|gın|gin|gun|gün|ım|im|um|üm|ıntı|inti|untu|üntü|msı|msi|ımsı|imsi|sı|si|su|sü)$/;
function sonlandir() {
  const lemmalar = new Set([...M.values()].filter((m) => m.kay?.has('tdk') || m.kay?.has('wn') || m.kay?.has('imla')).map((m) => m.k));
  for (const m of M.values()) {
    // Vikisözlük çekim tablosundan gelen ama sözlüklerde ayrı madde olan kelime (lan, ekmek) çekimli değildir
    if (m.bicimForm && lemmalar.has(m.k)) { delete m.bicim; delete m.kok; }
    delete m.bicimForm;
    if (!m.bicim) {
      if (m.k.includes(' ') || m.k.includes('-')) m.bicim = 'birleşik';
      else {
        let tur = null;
        for (let i = m.k.length - 2; i >= 3 && !tur; i--) { const on = m.k.slice(0, i); if (lemmalar.has(on) && TUREME.test(m.k.slice(i))) tur = on; }
        if (tur) { m.bicim = 'türemiş'; m.kok ??= tur; } else m.bicim = 'kök';
      }
    }
    if (!m.dil?.size) {
      const kok = m.kok && M.get(m.kok);
      if (kok?.dil?.size) ekle(m, 'dil', [...kok.dil]); else if (m.dilTdk) ekle(m, 'dil', 'Türkçe');
    }
    delete m.dilTdk;
    // Terim alanı olan kelimeye jargon etiketi
    if (m.alan?.size) ekle(m, 'usl', 'terim');
  }
}

// ── Oyun konuları: üst kavram zinciri (elma → meyve → yiyecek) + terim alanı. Oyun modları bunlardan seçer. ──
// kok: WordNet anlam kimlikleri (TUR10-…); bu anlamların bütün alt kavramları (hiponimleri) konuya girer.
export const KONULAR = {
  saglik: { ad: 'Tıp ve sağlık', kok: ['0173420', '0330710', '0805830', '0184510', '0440060'], alan: ['tıp', 'anatomi', 'fizyoloji', 'medicine', 'pathology'] },
  yemek: { ad: 'Yemek ve içecek', kok: ['0513570', '0539090', '0307920', '0751480', '0070850', '0847650'], alan: ['cooking'] },
  hayvan: { ad: 'Hayvanlar', kok: ['0336100', '0336130'], alan: ['hayvan bilimi', 'zoology'] },
  bitki: { ad: 'Bitkiler', kok: ['0109420', '0010900', '0166270'], alan: ['bitki bilimi', 'botany'] },
  spor: { ad: 'Spor', kok: ['0708190'], alan: ['spor', 'sports', 'football'] },
  muzik: { ad: 'Müzik', kok: ['0556740', '0567430', '1214020', '0781750'], alan: ['müzik', 'music'] },
  bilim: { ad: 'Bilim', kok: ['0242800'], alan: ['fizik', 'kimya', 'matematik', 'biyoloji', 'gök bilimi', 'chemistry', 'physics', 'mathematics'] },
  teknoloji: { ad: 'Teknoloji', kok: ['0026580', '0520700'], haric: ['0692060', '1214020'], alan: ['bilişim', 'computing'] },
  ev: { ad: 'Ev ve giyim', kok: ['0551430', '1213410', '1213420', '0176380'], alan: [] },
  hukuk: { ad: 'Hukuk ve ekonomi', kok: ['0143900', '0817570', '0411070', '0613400'], alan: ['hukuk', 'ekonomi', 'law', 'economics', 'finance'] },
  argo: { ad: 'Argo ve sokak dili', kok: [], alan: [], usl: ['argo'] },
};
function konular() {
  const alanKonu = new Map();
  for (const [k, t] of Object.entries(KONULAR)) for (const a of t.alan) (alanKonu.get(a) ?? alanKonu.set(a, new Set()).get(a)).add(k);
  for (const m of M.values()) {
    if (m.bicim === 'çekimli') { delete m.konuWn; continue; }
    const k = new Set(m.konuWn ?? []);
    // Terim alanı (TDK/Vikisözlük) kelimenin hangi anlamına ait belli değil: yalnız WordNet'te başka konuya bağlı olmayan kelimelere uygulanır
    if (!m.konuWn?.size) for (const a of m.alan ?? []) for (const x of alanKonu.get(a) ?? []) k.add(x);
    for (const [ad, t] of Object.entries(KONULAR)) if (t.usl?.some((u) => m.usl?.has(u))) k.add(ad);
    delete m.konuWn;
    if (k.size) m.konu = k;
  }
}

function yaz() {
  const sirala = [...M.values()].sort((a, b) => a.k.localeCompare(b.k, 'tr'));
  const satirlar = [];
  const oyun = [];
  for (const m of sirala) {
    const o = { k: m.k };
    for (const [a, v] of Object.entries(m)) {
      if (a === 'k') continue;
      if (v instanceof Set) { const l = [...v].filter((x) => x && x !== m.k); if (l.length) o[a] = l; } else if (v) o[a] = v;
    }
    satirlar.push(JSON.stringify(o));
    if (TEK.test(m.k) && m.k.length >= 3) oyun.push(m.bicim === 'çekimli' ? m.k + '~' : m.k);
  }
  // Oyun listesi düz kod birimi sırasında (sunucu ikili aramayla bakar); çekimli biçimler '~' ile işaretli (botlar söylemez)
  oyun.sort((a, b) => { const x = a.replace('~', ''), y = b.replace('~', ''); return x < y ? -1 : x > y ? 1 : 0; });
  fs.writeFileSync(path.join(KOK, 'sozluk.jsonl.gz'), zlib.gzipSync(satirlar.join('\n') + '\n', { level: 9 }));
  // Oyun listesi yazımı: önek sıkıştırmalı (her satır: ortak önek uzunluğu + kalan); her 32 satırda bir tam kelime (dayanak) — sunucu açmadan arar
  let onceki = '';
  const parca = oyun.map((w, n) => { if (n % 32 === 0) onceki = ''; let i = 0; while (i < w.length && i < onceki.length && w[i] === onceki[i] && i < 35) i++; onceki = w.replace('~', ''); return String.fromCharCode(48 + i) + w.slice(i); });
  // public/ altında: site ile birlikte yayınlanır; yerel sunucu diskten okur, Edge ilk istekte indirir (pakete gömülmez)
  fs.writeFileSync(path.join(KOK, '..', 'public', 'sozluk-oyun.txt'), parca.join('\n'));
  // Konu listeleri (tek kelimelik, çekimsiz): sunucu konu modunda denetim ve botlar için yükler
  const konu = Object.fromEntries(Object.keys(KONULAR).map((k) => [k, [] ]));
  // Oyun için: argo dışındaki konularda yalnız isimler ve güncel kelimeler (fiil, sıfat ve eskimiş kelime konu oyununda tuhaf durur)
  // Küfür ve hakaret kökleri (etiketsiz kalanlar için ek süzgeç): oyunda botlar da söyleyebildiği için konu listelerine girmez
  const KUFUR = /^(am|amcık|göt|götveren|götlek|tavukgötü|sik(mek|tir|ik|indirik|iş|ici)[a-zçğıöşü]*|yarr?ak[a-zçğıöşü]*|dalyarak|taşak[a-zçğıöşü]*|orospu[a-zçğıöşü]*|ibne[a-zçğıöşü]*|lubunya|kaltak[a-zçğıöşü]*|pezevenk[a-zçğıöşü]*|gavat[a-zçğıöşü]*|kahpe[a-zçğıöşü]*|piç[a-zçğıöşü]*|sıç(mak|tı|an|ıp)[a-zçğıöşü]*|mıhsıçtı|fuck[a-zçğıöşü]*|puşt[a-zçğıöşü]*)$/;
  // Yalnız WordNet/Vikisözlük'ten gelen bilimsel Latince adlar (hyaenidae, lepidoptera), kısaltmalar (ekg, dvd) ve sınıflama terimleri
  const LATIN = /(idae|inae|aceae|ales|formes|phyta|ptera|poda|opsida|ia|ii)$|ae|ph|th|ch|rh|cc|[qwx]/;
  const SINIF = /^(alt|üst|ara)?(familya|takım|sınıf|şube|alem|cins|bölüm|tür|oymak|kabile)$/;
  const tdkte = (m) => m.kay?.has('tdk') || m.kay?.has('imla');
  // WordNet'te besteci adları müziğin alt kavramı olarak duruyor
  const AD = new Set(['mozart', 'bach', 'brahms', 'handel', 'haydn', 'beethoven', 'chopin', 'wagner', 'verdi', 'vivaldi']);
  const tuhaf = (m) => AD.has(m.k) || SINIF.test(m.k) || (!tdkte(m) && (LATIN.test(m.k) || m.k.length <= 4));
  const oyunaUygun = (m, k) => !KUFUR.test(m.k) && !tuhaf(m) && !m.usl?.has('kaba') && !m.usl?.has('hakaret') && !(m.dil?.has('İngilizce') && !m.kay?.has('tdk')) && (k === 'argo' || ((!m.tur?.size || m.tur.has('isim')) && !m.usl?.has('eskimiş') && !/(mak|mek)$/.test(m.k)));
  for (const m of sirala) if (m.konu && TEK.test(m.k) && m.k.length >= 3) for (const k of m.konu) if (oyunaUygun(m, k)) konu[k].push(m.k);
  fs.writeFileSync(path.join(KOK, '..', 'public', 'sozluk-konu.json'), JSON.stringify(konu));
  log('Konu listeleri:', Object.entries(konu).map(([k, l]) => `${k} ${l.length}`).join(' · '));
  const say = (f) => { const c = {}; for (const m of M.values()) for (const v of m[f] ?? []) c[v] = (c[v] ?? 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 15); };
  const bicim = {}; for (const m of M.values()) bicim[m.bicim] = (bicim[m.bicim] ?? 0) + 1;
  log('Toplam madde:', M.size, '· oyun kelimesi:', oyun.length);
  log('Biçim:', bicim);
  log('Köken dili:', say('dil'));
  log('Konu kümesi:', say('kat'));
  log('Kullanım:', say('usl'));
}

tdk();
imla();
wordnet();
mythes();
await vikisozluk();
vikipedi(new Set([...M.values()].filter((m) => TEK.test(m.k) && m.k.length >= 3 && m.bicim !== 'çekimli').map((m) => m.k)));
sonlandir();
konular();
yaz();
