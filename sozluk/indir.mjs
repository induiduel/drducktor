#!/usr/bin/env node
/** Sözlük kaynaklarını sozluk/.ham/ altına indirir (depoya girmez). Sonra: node sozluk/derle.mjs */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HAM = path.join(path.dirname(fileURLToPath(import.meta.url)), '.ham');
fs.mkdirSync(path.join(HAM, 'wn'), { recursive: true });
const sh = (c) => execSync(c, { cwd: HAM, stdio: 'inherit' });
const al = (url, hedef) => { if (!fs.existsSync(path.join(HAM, hedef))) sh(`curl -fsSL -o "${hedef}" "${url}"`); };

if (!fs.existsSync(path.join(HAM, 'tdk'))) {
  sh('git clone -q --depth 1 --filter=blob:none --sparse https://github.com/anilyesilkaya/turkce-sozluk.git tdk');
  sh("git -C tdk sparse-checkout set --no-cone '/_terms/*' '/LICENSE'");
}
const WN = 'https://raw.githubusercontent.com/StarlangSoftware/TurkishWordNet/master';
al(`${WN}/src/main/resources/turkish_wordnet.xml`, 'wn/turkish_wordnet.xml');
for (const f of ['aile', 'akademik', 'arkeoloji', 'astroloji', 'bilim', 'bilimteknoloji', 'egitim', 'eglence', 'ekonomi', 'evtasarimi', 'gaming', 'guzellikvemoda', 'iliskiler',
  'isveticaret', 'kisiselgelisim', 'lifestyle', 'pazarlama', 'politika', 'popkultur', 'psikoloji', 'saglik', 'seyahat', 'spor', 'tasarimvegelistirme', 'teknoloji',
  'workoutonerileri', 'yemekicecek', 'yerelhaberler']) al(`${WN}/${f}_wordnet.xml`, `wn/${f}.xml`);
al('https://raw.githubusercontent.com/maidis/mythes-tr/master/veriler/kelime-esanlamlisi.txt', 'mythes.txt');
al('https://raw.githubusercontent.com/CanNuhlar/Turkce-Kelime-Listesi/master/turkce_kelime_listesi.txt', 'imla.txt');
al('https://github.com/csariyildiz/turkish-wordlist/raw/main/tr_wordlist.zip', 'viki.zip');
if (!fs.existsSync(path.join(HAM, 'viki'))) sh('unzip -q viki.zip -d viki');
al('https://kaikki.org/dictionary/Turkish/kaikki.org-dictionary-Turkish.jsonl', 'kaikki.jsonl');
console.log('Kaynaklar hazır →', HAM);
