/**
 * Bölüm tarifleri: oyunun bütün bölümleri burada, oynanış sırasıyla. Her bölüm bir satırlık parça listesidir.
 * Yönerge: docs/atessu2-bolum-yonergesi.md · Denetim: npx tsx scripts/atessu2-bolum-denetle.ts
 * Zorluk dağılımı: ~%70 orta, %20 zor, %10 çok zor (denetleyici doğrular). Bölge sırası harita.ts'teki
 * HARITA_BOLGELERI ile aynı. Her bölge en az bir tüccar ve bir can çeşmesi taşır (etkilesimler).
 * Bölümler uzun ve çok düzeneklidir: parçalar yan yana dizilir; iki karakterin de etkin olması gerekir.
 */
import type { BolumTarifi } from './derle';

/** bölge tüccarı + can çeşmesi: her bölgenin başında bir durak (kare birimi) */
const TUCCAR = (ad: string, metin: string) => ({ x: 2.5, y: 14, tur: 'tuccar' as const, ad, metin, satilan: ['tasDeri', 'tuyHafifligi', 'arinma', 'cifteSes', 'altinYonca'] });
const CESME = { x: 5.5, y: 14, tur: 'cesme' as const, ad: 'Yol Çeşmesi', metin: '' };

export const BOLUM_TARIFLERI: BolumTarifi[] = [
  // ── Kıvılcım Ormanı ──
  { id: 'orman1', ad: 'Uyanış', tema: 'orman', zorluk: 'orta', parcalar: ['sivilar', 'tepe:2', 'tas', 'perde'], ipucu: 'Kor lavda, Damla suda yüzer; yeşil zehir ikisini de söndürür. Kor ateş topu, Damla su balonu atar.', etkilesimler: [TUCCAR('Orman Tüccarı', 'Yolun başındasın. Malzemeni iksire çevireyim mi?'), CESME] },
  { id: 'orman2', ad: 'Kök Köprüsü', tema: 'orman', zorluk: 'orta', parcalar: ['tas', 'kopru', 'sarmasik'], ipucu: 'Kutuyu düğmeye it: köprü iner. Sarmaşık büyüyünce tırmanılır.', etkilesimler: [CESME] },
  { id: 'orman3', ad: 'Kayıp Sandık', tema: 'orman', zorluk: 'orta', parcalar: ['perde', 'sarmasik', 'tepe:2'], ipucu: 'Damla su balonunu basılı tutup ateş perdesini söndürsün.', etkilesimler: [TUCCAR('Sandık Bekçisi', 'Bu sandıkta eski bir harita parçası var. Malzemen varsa iksir de alabilirsin.')] },
  { id: 'orman4', ad: 'Halat Gölü', tema: 'orman', zorluk: 'orta', parcalar: ['halat', 'tepe:2', 'tas'], ipucu: 'Kor halatı ateş topuyla yakar; donan suda üstünden geçilir.', etkilesimler: [CESME] },
  { id: 'orman5', ad: 'Akıntı Kıyısı', tema: 'orman', zorluk: 'orta', parcalar: ['akinti', 'tepe:2', 'plaka'], ipucu: 'Akıntıyla yürümek kolaydır; akıntıya karşı yürümek yavaştır.', etkilesimler: [TUCCAR('Kıyı Gezgini', 'Dere akar gider. İksirin varsa yavaşlar.')] },

  // ── Kuru Vadi ──
  { id: 'vadi1', ad: 'Buhar Bacası', tema: 'kuru', zorluk: 'orta', parcalar: ['baca', 'koruk', 'tepe:2'], ipucu: 'Buharın akımına bin; körüğün rüzgârı dinince geç.', etkilesimler: [TUCCAR('Vadi Ustası', 'Burada her şey buharla çalışır. Dikkatli adım at.'), CESME] },
  { id: 'vadi2', ad: 'Kızgın Geçit', tema: 'kuru', zorluk: 'orta', parcalar: ['asansor', 'perde', 'tepe:2'], ipucu: 'Asansör hiç durmaz; boşluğuna bin, kolu çek.', etkilesimler: [CESME] },
  { id: 'vadi3', ad: 'Çatlak Toprak', tema: 'kuru', zorluk: 'orta', parcalar: ['plaka', 'kukurt', 'sivilar'], ipucu: 'Kükürt kabarcığı patlayınca seni yukarı fırlatır: patlama anını kolla.', etkilesimler: [TUCCAR('Kükürt Satıcısı', 'Kükürtün kokusu buruna vurur ama iksiri iyidir.')] },
  { id: 'vadi4', ad: 'Eğik Kule', tema: 'kuru', zorluk: 'orta', parcalar: ['egikGuverte', 'canavar', 'kopru'], ipucu: 'Eğik güverte seni aşağı kaydırır; zıplayarak tırman.', etkilesimler: [CESME] },
  { id: 'vadi5', ad: 'Körük Ocağı', tema: 'kuru', zorluk: 'orta', parcalar: ['koruk', 'buz', 'plaka', 'tepe:2'], ipucu: 'Rüzgâr eserken atla, dinince koş. Buz çözülmeden karşıya geç.', etkilesimler: [TUCCAR('Ocak Kâhyası', 'Rüzgârla pazarlık olmaz; malzemenle olur.')] },

  // ── Yankı Mağaraları ──
  { id: 'magara1', ad: 'Yankı', tema: 'karanlik', karanlik: true, zorluk: 'orta', parcalar: ['canavar', 'isinlanma', 'sivilar'], ipucu: 'Karanlıkta canavarı ateş topuyla arındır; ışınlanma çemberleri yarığı aşar.', etkilesimler: [TUCCAR('Mağara Fenerci', 'Karanlıkta ses yankılanır. Fenerini yakık tut.'), CESME] },
  { id: 'magara2', ad: 'Kristal Yol', tema: 'magara', zorluk: 'orta', parcalar: ['boru', 'tepe:3', 'tas'], ipucu: 'Mağara borusuna basınca seni yukarı fırlatır; havada yön ver.', etkilesimler: [CESME] },
  { id: 'magara3', ad: 'Derinlik', tema: 'karanlik', karanlik: true, zorluk: 'orta', parcalar: ['fenerBaligi', 'dusenKaya', 'sivilar:1', 'perde'], ipucu: 'Fener balığı yolu aydınlatır; düşen kayanın gölgesini gör, zamanla geç.', can: 3, etkilesimler: [TUCCAR('Derinlik Tüccarı', 'Bu derinlikte malzeme bol, ışık az.')] },
  { id: 'magara4', ad: 'Işınlanma Salonu', tema: 'magara', zorluk: 'zor', parcalar: ['isinlanma', 'kemikKopru', 'tepe:3', 'tas'], ipucu: 'Kemik köprü tek kişilik: tek tek geçin, ikiniz birden binmeyin.', etkilesimler: [CESME] },
  { id: 'magara5', ad: 'Karanlık Kuyu', tema: 'karanlik', karanlik: true, zorluk: 'zor', parcalar: ['dusenKaya', 'baca', 'canavar', 'tepe:2', 'plaka'], ipucu: 'Kuyuda üç tehlike var: düşen kaya, canavar ve buhar. Sırayla geçin.', can: 3, etkilesimler: [TUCCAR('Kuyu Bekçisi', 'Aşağıda karanlık var; yukarıda da tehlike.')] },

  // ── Sisli Bataklık ──
  { id: 'bataklik1', ad: 'Gelgit Kıyısı', tema: 'magara', zorluk: 'orta', parcalar: ['gelgit', 'sivilar', 'tepe:2'], ipucu: 'Gelgit yükselince Kor söner; su inince geç. Damla yüzerek geçer.', etkilesimler: [TUCCAR('Bataklık Şifacısı', 'Bataklık suyu can sıkar ama ilacı da burada.'), CESME] },
  { id: 'bataklik2', ad: 'Bulut Geçidi', tema: 'magara', zorluk: 'orta', parcalar: ['kirilganBulut', 'tepe:2', 'plaka'], ipucu: 'Kırılgan bulut üstünde oyalanırsan dağılır; hızlı geç.', etkilesimler: [CESME] },
  { id: 'bataklik3', ad: 'Lav Sörfü', tema: 'kuru', zorluk: 'orta', parcalar: ['lavSurfu', 'havaKabarcigi', 'sivilar'], ipucu: 'Lav sörfü Damla\'yı lavda korur; hava kabarcığı Kor\'u suda korur.', etkilesimler: [TUCCAR('Sörf Ustası', 'Lavın üstünde dans etmek cesaret ister; tahta ister.')] },
  { id: 'bataklik4', ad: 'Gölge Gölü', tema: 'karanlik', karanlik: true, zorluk: 'zor', parcalar: ['golgeBulutu', 'lavSurfu', 'tas', 'tepe:2', 'buz'], ipucu: 'Gölge bulutu Damla\'yı serinletir; Kor lavdan zaten korkmaz.', can: 3, etkilesimler: [CESME] },
  { id: 'bataklik5', ad: 'Bataklık Kalbi', tema: 'karanlik', karanlik: true, zorluk: 'cokZor', parcalar: ['bataklik', 'plaka', 'halat', 'perde', 'canavar', 'tepe:2'], ipucu: 'Bataklığın kalbinde her düzenek bir arada: zamanla, işbirliğiyle geçin.', can: 3, etkilesimler: [TUCCAR('Kalp Muhafızı', 'Buraya kadar geldiniz. Son bir nefes: malzemenizi tüketin.')] },

  // ── Demirci Ocağı ──
  { id: 'ocak1', ad: 'Vagon Rayı', tema: 'magara', zorluk: 'zor', parcalar: ['vagon', 'tepe:2', 'plaka', 'perde', 'tas'], ipucu: 'Vagon raylarda gidip gelir; zamanla bin, karşıya in.', can: 3, etkilesimler: [TUCCAR('Ray Bekçisi', 'Vagonu kaçırırsan bir tur daha bekle; sabır işidir.'), CESME] },
  { id: 'ocak2', ad: 'Mıknatıs Atölyesi', tema: 'kuru', zorluk: 'orta', parcalar: ['miknatis', 'halat'], ipucu: 'Mıknatıs tahta kutuyu çeker; kutuyu plakaya çek, geçit açılsın.', etkilesimler: [CESME] },
  { id: 'ocak3', ad: 'Kemik Köprü', tema: 'magara', zorluk: 'orta', parcalar: ['kemikKopru', 'perde', 'tepe:2'], ipucu: 'Kemik köprü ikisini taşımaz: tek tek geçin.', etkilesimler: [TUCCAR('Kemik Ustası', 'Kemikler eski ama sağlam. Yalnız bir kişilik.')] },
  { id: 'ocak4', ad: 'Dönen Salon', tema: 'magara', zorluk: 'orta', parcalar: ['donenSalon', 'vagon', 'sivilar:1'], ipucu: 'Dönen salonun geçitleri sırayla açılır; iki karakter geçişleri paylaşsın.', etkilesimler: [CESME] },
  { id: 'ocak5', ad: 'Madenin Kalbi', tema: 'karanlik', karanlik: true, zorluk: 'zor', parcalar: ['ocak', 'perde', 'plaka', 'tepe:2'], ipucu: 'Madenin kalbinde vagon, düşen kaya ve mıknatıs; üçünü de kullan.', can: 3, etkilesimler: [TUCCAR('Maden Ustası', 'Buradan ötesi profesörün kapısı. Hazır ol.')] },

  // ── Profesörün Zirvesi ──
  { id: 'zirve1', ad: 'Kule Tırmanışı', tema: 'tapinak', zorluk: 'zor', parcalar: ['kule', 'perde', 'plaka', 'tepe:2'], ipucu: 'Üç katlı kule: asansör, sarmaşık ve boru; biri yolu açar, öbürü geçer.', can: 3, etkilesimler: [TUCCAR('Zirve Tüccarı', 'Son tırmanış. İksirin yanında olsun.'), CESME] },
  { id: 'zirve2', ad: 'Büyü Salonu', tema: 'tapinak', zorluk: 'orta', parcalar: ['buyuSalonu', 'plaka', 'tepe:2'], ipucu: 'Büyü salonunda dönen geçitler, ışınlanma ve kemik köprü bir arada.', etkilesimler: [CESME] },
  { id: 'zirve3', ad: 'Lav Gölü', tema: 'kuru', zorluk: 'orta', parcalar: ['lavGolu', 'tas', 'tepe:2'], ipucu: 'Lav gölünde sörf tahtası, gölge bulutu ve hava kabarcığı; her karakteri koru.', etkilesimler: [TUCCAR('Göl Kıyısı Gezgini', 'Lav gölünün ortasında bir ada var; orada profesörün izi.')] },
  { id: 'zirve4', ad: 'Fırtına', tema: 'tapinak', zorluk: 'orta', parcalar: ['firtina', 'kopru', 'tepe:2'], ipucu: 'Fırtınada körük, kükürt ve eğik güverte; savrulmadan geç.', etkilesimler: [CESME] },
  { id: 'zirve5', ad: 'Buzul Yarığı', tema: 'tapinak', zorluk: 'cokZor', parcalar: ['buzul', 'halat', 'perde', 'canavar', 'plaka', 'tepe:2', 'tas'], ipucu: 'Buzul yarığında donmuş su, halat ve canavar; sabırla ve sırayla geçin.', can: 3, etkilesimler: [TUCCAR('Buzul Kâşifi', 'Buzun altındaki su çok soğuk. Dikkat et.')] },
  { id: 'zirve6', ad: 'Profesörün Kapısı', tema: 'karanlik', karanlik: true, zorluk: 'cokZor', parcalar: ['buyuSalonu', 'lavGolu', 'firtina', 'plaka'], ipucu: 'Son kapı: bütün düzenekler bir arada. Kor ile Damla birlikte geçmeli.', can: 3, etkilesimler: [TUCCAR('Profesör Ducktor', 'Beni buldunuz! Ama bu kapı yalnız ikiniz birlikte açılır…')] },
];
