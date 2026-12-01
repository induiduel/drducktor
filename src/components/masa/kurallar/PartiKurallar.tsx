/** Parti oyunlarının kuralları — metinler motorlarla birebir: motor/tabu.ts, motor/cizbil.ts */
import { Check, Hand, Keyboard, Megaphone, Mic, Paintbrush, Pencil, SkipForward, Timer, Trophy } from 'lucide-react';
import { Akis, Kunye } from './gorsel';
import { TABU_PAKETLER } from '../../../services/masa/motor/tabuKelime';
import { CIZ_KELIMELER } from '../../../services/masa/motor/cizKelime';
import { SORU_OZET } from '../../../services/masa/motor/soruKategori';

export function TabuKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="tabu" malzeme={`Kelime kartları (${TABU_PAKETLER.reduce((t, p) => t + p.sayi, 0)} kart, ${TABU_PAKETLER.length} paket)`} amac="takımına kartın kelimesini yasak kelimeleri söylemeden buldurmak" />
      <p className="mk-kural-giris">2–10 kişi. 4+ kişide iki (ya da üç) takım yarışır; takımlar eşit olmak zorunda değildir. <b>2–3 kişide ortak kip:</b> herkes aynı takımda, sırayla anlatır ve birlikte puan toplarsınız — rekorunuzu kırın!</p>
      <Akis adimlar={[
        { ikon: <Timer size={18} />, ad: 'Başla', metin: 'Sıradaki takımın anlatıcısı “Başla”ya basar; süre işler.' },
        { ikon: <Megaphone size={18} />, ad: 'Anlat', metin: 'Kartın kelimesini yasaklı 5 kelimeyi kullanmadan anlat.' },
        { ikon: <Check size={18} />, ad: 'Bil', metin: 'Takım arkadaşları tahmin yazar; doğru tahmin +1, yeni kart gelir.' },
      ]} />
      <h3>Kim neyi görür</h3>
      <ul>
        <li><b>Anlatıcı</b> kartı görür. <b>Karşı takım</b> da kartı görür (yasak kelimeyi yakalamak için). Anlatıcının <b>takım arkadaşları görmez</b>.</li>
        <li>Anlatıcı her turda değişir; takımın bütün üyeleri sırayla anlatır.</li>
      </ul>
      <h3>İki anlatım biçimi</h3>
      <ul>
        <li><Keyboard size={14} /> <b>Yazılı:</b> anlatıcı ipucunu yazar. İpucunda kartın kelimesi ya da yasak kelimelerden biri (ekli hâli de: “korkunç” → “Korku”) geçerse kendiliğinden <b>Tabu</b> sayılır.</li>
        <li><Mic size={14} /> <b>Sesli:</b> aynı odada ya da sesli aramada konuşarak anlatılır. Takım bilince anlatıcı <b>Doğru</b>’ya basar; karşı takım yasak kelime duyarsa <b>TABU!</b> basar.</li>
        <li>Türkçe harfsiz yazmak sorun değil: “turk kahvesi” = “Türk kahvesi”.</li>
      </ul>
      <h3>Puan</h3>
      <ul>
        <li>Doğru tahmin <b>+1</b> · Tabu <b>−1</b> · <SkipForward size={14} /> Pas <b>0</b> (tur başına 3 pas).</li>
        <li><b>★ Altın kart:</b> her 5. kart altındır; doğru <b>+2</b>, Tabu <b>−2</b>. Tahminciler de kartın altın olduğunu görür.</li>
        <li><Hand size={14} /> Karşı takım bir karta yalnız bir kez Tabu basabilir.</li>
        <li><Trophy size={14} /> Her takım ayarlanan sayıda (2–5) anlatınca el biter; puanı yüksek takım kazanır, eşitlikte berabere.</li>
      </ul>
      <h3>Paketler</h3>
      <ul>{TABU_PAKETLER.map((p) => <li key={p.id}><b>{p.ad}</b> ({p.sayi} kart): {p.alt}</li>)}</ul>
    </article>
  );
}

export function CizbilKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="cizbil" malzeme={`Tuval ve ${CIZ_KELIMELER.length} kelime (kolay, orta, zor)`} amac="çizilen kelimeyi herkesten önce bilmek, çizerken de herkese buldurmak" />
      <p className="mk-kural-giris">2–10 kişi, herkes kendi için oynar. Sırayla herkes çizer; diğerleri yazarak tahmin eder. 2 kişide biriniz çizer, öbürü bilir; sonra yer değiştirirsiniz.</p>
      <Akis adimlar={[
        { ikon: <Pencil size={18} />, ad: 'Seç', metin: 'Çizer 3 kelimeden birini seçer (15 sn; seçmezse ilki gelir).' },
        { ikon: <Paintbrush size={18} />, ad: 'Çiz', metin: 'Parmakla, fareyle ya da kalemle çiz. Harf ve rakam yazmak yasak değil ama ayıp!' },
        { ikon: <Check size={18} />, ad: 'Bil', metin: 'Diğerleri yazar; doğru tahmin gizlenir, “X bildi” görünür.' },
      ]} />
      <h3>Puan</h3>
      <ul>
        <li>Bilen: <b>50 + kalan süreye göre en çok 50</b> puan; ilk bilene <b>+10</b>.</li>
        <li>Çizer: bilen her oyuncu için <b>25</b> puan.</li>
        <li>Zor kelimede bütün puanlar <b>×1,5</b>.</li>
        <li>Herkes bilince ya da süre dolunca tur biter. Herkes ayarlanan sayıda (1–3) çizince en çok puanı olan kazanır.</li>
        <li><b>Harf ipucu:</b> sürenin yarısında kelimenin bir harfi açılır; 8+ harfli kelimede süre dörtte üçe yaklaşınca bir harf daha. İlk harf hiç açılmaz.</li>
      </ul>
      <h3>İpuçları</h3>
      <ul>
        <li>Kelimenin harf sayısı herkese çizgilerle gösterilir (“_ _ _ _”).</li>
        <li>Bir harf yakın tahminde yalnız sana <b>Çok yakın!</b> uyarısı çıkar.</li>
        <li>Türkçe harfsiz yazmak sorun değil: “zurafa” = “Zürafa”.</li>
        <li>Çizer: renk, kalınlık, silgi, son çizgiyi geri al ve tuvali temizle araçları var. Solaksan oyun ayarlarından araçları sola al.</li>
      </ul>
    </article>
  );
}

export function BilgiKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="bilgi" malzeme={`${SORU_OZET.coktan} çoktan seçmeli + ${SORU_OZET.sayisal} sayısal soru, 7 kategori, 3 zorluk`} amac="soruları herkesten hızlı ve doğru cevaplamak" />
      <p className="mk-kural-giris">2–10 kişi; eksik koltuklara bot oturabilir. Herkes aynı soruyu aynı anda görür.</p>
      <Akis adimlar={[
        { ikon: <Timer size={18} />, ad: 'Oku', metin: 'Soru gelir, süre işler (10–20 sn).' },
        { ikon: <Check size={18} />, ad: 'Cevapla', metin: 'Şıkkı seç ya da sayıyı yaz. Kimin cevapladığı görünür, ne cevapladığı gizlidir.' },
        { ikon: <Trophy size={18} />, ad: 'Açılış', metin: 'Süre bitince ya da herkes cevaplayınca doğru cevap ve herkesin seçimi açılır.' },
      ]} />
      <h3>Puan</h3>
      <ul>
        <li>Çoktan seçmeli doğru cevap: <b>100</b> + hızlı cevaba en çok <b>50</b>.</li>
        <li>Her 5. soru <b>sayısaldır</b>: en yakın tahmin <b>100</b> (tam isabet <b>+50</b>), ikinci en yakın <b>50</b> (3+ oyuncuda). Eşit uzaklıkta önce cevaplayan öndedir.</li>
        <li><b>Seri:</b> üst üste doğru bildikçe her soruda fazladan <b>+20, +40, +60</b> (en çok). Bir yanlış seriyi sıfırlar.</li>
        <li><b>Büyük final:</b> son soru <b>çift puandır</b>.</li>
        <li>Sorular bitince en çok puanı alan kazanır.</li>
      </ul>
      <h3>Jokerler (maç başına birer)</h3>
      <ul>
        <li><b>%50:</b> iki yanlış şık silinir (yalnız çoktan seçmelide; senin ekranında).</li>
        <li><b>×2:</b> cevaplamadan önce aç; bu sorunun kazancı ikiye katlanır (finalde ×4!). Kimin ×2 açtığı cevaplar açılınca görünür.</li>
      </ul>
      <h3>Kısayollar</h3>
      <ul><li>Klavyede <b>1–4</b> ya da <b>A–D</b> şık seçer. “Şıkkı onaylayarak gönder” ayarı açıksa önce seçer, sonra <b>Enter</b> ile gönderirsin.</li></ul>
    </article>
  );
}

export function HaritaKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="harita" malzeme="Türkiye'nin 81 ili (gerçek sınırlar), başkentler, soru bankası" amac="turlar bitince en değerli toprağa ve bölgelere sahip olmak" />
      <p className="mk-kural-giris">2–4 kişi; eksik koltuklara bot oturabilir. Her oyuncunun rengi ve şekli (●▲■◆) vardır. Oyun alanı: komşu 2 bölge, 4 bölge ya da bütün Türkiye; komşuluk gerçek il sınırlarıdır.</p>
      <Akis adimlar={[
        { ikon: <Check size={18} />, ad: 'Yayıl', metin: 'Herkese aynı sayısal soru. En yakın en çok ili, sonuncu en azını seçer; büyük haritada her turda daha çok il dağıtılır.' },
        { ikon: <Megaphone size={18} />, ad: 'Saldır / tahkim et', metin: 'Harita dolunca sıran gelince ya komşu düşman iline saldır ya da kendi sınır ilini güçlendir (+100).' },
        { ikon: <Trophy size={18} />, ad: 'Hükmet', metin: 'Savaş turları bitince toprak değeri + bölge bonusu en yüksek olan kazanır.' },
      ]} />
      <h3>Başkent ve değer</h3>
      <ul>
        <li>Herkes birbirinden en uzak illerden birinde <b>başkentle</b> başlar: 1000 puan, 3 can. Başkente kazanılan her saldırı 1 can götürür; can bitince sahibi elenir, bütün toprakları saldırana geçer.</li>
        <li>Alınan il 200 puandır; nüfusu 1,5 milyonu aşan <b>büyükşehirler ★</b> 300. Fethedilen, savunulan ya da tahkim edilen ilin değeri 100 artar (en çok 500).</li>
        <li><b>Bölge bonusu:</b> oyun alanındaki bir coğrafi bölgenin bütün illeri sendeyse +300. Rakibin bölgesini bozmak için tek il almak yeter!</li>
      </ul>
      <h3>Düello</h3>
      <ul>
        <li>Saldıran ve savunan aynı çoktan seçmeli soruyu cevaplar. Yalnız saldıran bilirse il saldırana geçer; savunan bilirse ya da ikisi de bilemezse saldırı püskürtülür.</li>
        <li>İkisi de bilirse <b>sayısal eşitlik sorusu</b>: yakın olan kazanır. Tahminler eşitse <b>kuşatma</b> karar verir: hedef ile komşu ili daha çok olan kazanır; o da eşitse savunan.</li>
        <li><b>%50 jokeri:</b> maç boyunca bir kez, düelloda iki yanlış şıkkı sildirirsin. Kimse senin hangi şıkları gördüğünü bilmez.</li>
      </ul>
      <h3>Süre</h3>
      <ul>
        <li>Yayılmada cevap vermeyen sona düşer; seçimde süre dolarsa toprağına en bitişik il alınır; saldırı sırasında rastgele bir komşu düşmana saldırılır.</li>
      </ul>
    </article>
  );
}

export function YabanciKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="yabanci" malzeme="Kelime paketleri (mekân, meslek, yiyecek, hayvan)" amac="halksan yabancıyı bulmak, yabancıysan belli etmemek ya da kelimeyi bilmek" />
      <p className="mk-kural-giris">2–10 kişi. Her elde biri gizlice yabancı olur. Herkes 12 olası kelimeyi görür; halk hangisi olduğunu bilir, yabancı bilmez. <b>2–3 kişide:</b> yarı yarıya ihtimalle yabancı hiç yoktur; oylamada “Yabancı yok” da seçilebilir ve yalnız halkın oyu sayılır.</p>
      <Akis adimlar={[
        { ikon: <Megaphone size={18} />, ad: 'İpucu', metin: 'Sırayla tek satır ipucu yazın. Kelimenin kendisi yazılamaz.' },
        { ikon: <Hand size={18} />, ad: 'Oyla', metin: 'Herkes yabancı sandığını oylar; süre bitene dek oy değişebilir.' },
        { ikon: <Trophy size={18} />, ad: 'Sonuç', metin: 'En çok oyu alan tekse yakalanır; yabancı kelimeyi bilirse yine kazanır.' },
      ]} />
      <h3>Puan</h3>
      <ul>
        <li>Halk kazanırsa yabancı olmayan herkes <b>1</b>, yabancıyı oylayanlar <b>+1</b> alır.</li>
        <li>Yabancı kazanırsa (yakalanmazsa ya da kelimeyi bilirse) <b>3</b> alır. Oylar eşitse kimse yakalanmaz.</li>
        <li><b>Erken tahmin (yabancının kozu):</b> ipucu ya da oylama sürerken yabancı “Kelimeyi biliyorum!” diyip listeden ilan edebilir. Doğruysa hemen kazanır ve <b>4</b> alır; yanlışsa halk kazanır.</li>
      </ul>
      <h3>İpucu</h3>
      <ul><li>Çok açık ipucu yabancıya kelimeyi verir; çok kapalı ipucu seni şüpheli yapar. Yan yana oynuyorsanız ayarlardan “Kelimemi gizle”yi aç.</li></ul>
    </article>
  );
}

export function IsimKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="isimsehir" malzeme="Harf, kategoriler (isim, şehir, ülke, hayvan, bitki, eşya, meslek, yemek)" amac="harfle başlayan, başkasının düşünmediği kelimeleri bulmak" />
      <p className="mk-kural-giris">2–10 kişi. Her turda yeni bir harf açılır (aynı harf maçta tekrarlanmaz).</p>
      <Akis adimlar={[
        { ikon: <Timer size={18} />, ad: 'Yaz', metin: 'Her kategoriye o harfle başlayan bir kelime yaz (90 sn).' },
        { ikon: <Hand size={18} />, ad: 'İtiraz', metin: 'Cevaplar açılır; yanlış bulduğun cevaba itiraz et.' },
        { ikon: <Trophy size={18} />, ad: 'Puan', metin: 'Tek geçerli 20, farklı 10, aynı 5, geçersiz 0.' },
      ]} />
      <ul>
        <li>Bütün kutuları dolduran <b>Bitti!</b> diyebilir: herkese 10 saniye kalır. Risklidir: diyenin bütün cevapları geçerliyse <b>+15</b>, biri bile geçersizse <b>−10</b>.</li>
        <li>Şehir (81 il; Antep, Urfa, Maraş, İzmit gibi yaygın adlar da) ve Ülke listeyle kendiliğinden denetlenir.</li>
        <li>Diğer kategorilerde, sahibi dışındaki oyuncuların yarısından çoğu itiraz ederse cevap geçersiz sayılır.</li>
        <li>Harfi tutmayan, boş ya da tek harflik cevap kendiliğinden geçersizdir. Büyük-küçük harf ve Türkçe harfler eşleştirmede sorun olmaz.</li>
      </ul>
    </article>
  );
}

export function ZincirKurallar() {
  return (
    <article className="mk-kural" role="tabpanel">
      <Kunye tur="zincir" malzeme="Her oyuncuya bir tuval ve bir başlangıç kelimesi" amac="kelimeyi zincir boyunca bozmadan taşımak (ve gülmek)" />
      <p className="mk-kural-giris">2–10 kişi, herkes aynı anda oynar. Adım sayısı oyuncu sayısı kadardır (2 kişide: çiz → tahmin et).</p>
      <Akis adimlar={[
        { ikon: <Paintbrush size={18} />, ad: 'Çiz', metin: 'İlk adımda kendi kelimeni çiz (70 sn).' },
        { ikon: <Pencil size={18} />, ad: 'Yaz', metin: 'Sonra önceki oyuncunun çizimine bakıp ne olduğunu yaz (35 sn); sonraki adımda ötekinin yazısını çiz…' },
        { ikon: <Trophy size={18} />, ad: 'Sergi', metin: 'Bütün zincirler sırayla açılır: kelime nereye vardı?' },
      ]} />
      <ul>
        <li>Başlangıç kelimesini doğru yazan <b>10</b>, ona götüren çizimi yapan <b>10</b> puan alır.</li>
        <li><b>♥ Beğeni:</b> sergide her zincirden kendine ait olmayan bir çizimi ya da tahmini beğenebilirsin; her beğeni sahibine <b>+3</b>. Fikrini değiştirebilir ya da geri alabilirsin.</li>
        <li>Herkes hazır olunca adım beklemeden geçer. Süre dolunca yarım çizim de olduğu gibi aktarılır.</li>
      </ul>
    </article>
  );
}
