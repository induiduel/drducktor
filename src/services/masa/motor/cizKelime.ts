/** Çiz Bil kelimeleri: çizilebilir somut adlar, üç zorluk. Yalnız SONA ekle (kelime numarası sıradır). */
export const CIZ_KOLAY = [
  'Ev', 'Güneş', 'Ağaç', 'Kedi', 'Balık', 'Elma', 'Araba', 'Top', 'Çiçek', 'Ay', 'Yıldız', 'Bulut', 'Şemsiye', 'Gözlük', 'Kalp',
  'Muz', 'Armut', 'Havuç', 'Mantar', 'Yumurta', 'Bardak', 'Kaşık', 'Çatal', 'Saat', 'Kitap', 'Kalem', 'Makas', 'Anahtar', 'Kapı', 'Pencere',
  'Masa', 'Sandalye', 'Yatak', 'Lamba', 'Mum', 'Balon', 'Uçurtma', 'Gemi', 'Uçak', 'Tren', 'Bisiklet', 'Köprü', 'Dağ', 'Deniz', 'Kar',
  'Şapka', 'Ayakkabı', 'Çorap', 'Eldiven', 'Tişört', 'Pantolon', 'Elbise', 'Kravat', 'Yüzük', 'Taç', 'Kuş', 'Köpek', 'Tavşan', 'Yılan', 'Salyangoz',
];
export const CIZ_ORTA = [
  'Zürafa', 'Fil', 'Penguen', 'Kaplumbağa', 'Ahtapot', 'Kelebek', 'Örümcek', 'Arı', 'Deve', 'Baykuş', 'Aslan', 'Timsah', 'Dinozor', 'Denizanası', 'Yengeç',
  'Dondurma', 'Pizza', 'Hamburger', 'Simit', 'Pasta', 'Karpuz', 'Ananas', 'Üzüm', 'Kiraz', 'Çilek', 'Lahmacun', 'Çaydanlık', 'Tencere', 'Tava', 'Buzdolabı',
  'Televizyon', 'Telefon', 'Bilgisayar', 'Kulaklık', 'Fotoğraf makinesi', 'Robot', 'Roket', 'Helikopter', 'Denizaltı', 'Traktör', 'İtfaiye', 'Ambulans', 'Otobüs', 'Kamyon', 'Motosiklet',
  'Deniz feneri', 'Yel değirmeni', 'Kale', 'Çadır', 'Piramit', 'Gökkuşağı', 'Yanardağ', 'Şelale', 'Ada', 'Kaktüs', 'Palmiye', 'Kardan adam', 'Salıncak', 'Kaydırak', 'Dönme dolap',
  'Gitar', 'Davul', 'Piyano', 'Keman', 'Trompet', 'Mikrofon', 'Futbol topu', 'Kale direği', 'Raket', 'Kupa', 'Madalya', 'Kayak', 'Paten', 'Sörf tahtası', 'Olta',
];
export const CIZ_ZOR = [
  'Astronot', 'Korsan', 'Sihirbaz', 'Palyaço', 'Aşçı', 'Doktor', 'İtfaiyeci', 'Dalgıç', 'Ressam', 'Çiftçi', 'Hayalet', 'Vampir', 'Ejderha', 'Deniz kızı', 'Uzaylı',
  'Kum saati', 'Pusula', 'Mıknatıs', 'Ampul', 'Pil', 'Teleskop', 'Mikroskop', 'Termometre', 'Stetoskop', 'Paraşüt', 'Sıcak hava balonu', 'Hazine sandığı', 'Kılıç', 'Kalkan', 'Zırh',
  'Trafik ışığı', 'Yaya geçidi', 'Benzin istasyonu', 'Asansör', 'Yürüyen merdiven', 'Çamaşır makinesi', 'Elektrik süpürgesi', 'Diş fırçası', 'Saç kurutma makinesi', 'Ütü',
  'Kuyruklu yıldız', 'Güneş tutulması', 'Kasırga', 'Şimşek', 'Gölge', 'Ayak izi', 'Labirent', 'Satranç', 'Zar', 'Domino',
];
export const CIZ_KELIMELER: readonly string[] = [...CIZ_KOLAY, ...CIZ_ORTA, ...CIZ_ZOR];
export const CIZ_ZORLUK = [
  { id: 'kolay', ad: 'Kolay', bas: 0, son: CIZ_KOLAY.length },
  { id: 'orta', ad: 'Orta', bas: CIZ_KOLAY.length, son: CIZ_KOLAY.length + CIZ_ORTA.length },
  { id: 'zor', ad: 'Zor', bas: CIZ_KOLAY.length + CIZ_ORTA.length, son: CIZ_KELIMELER.length },
] as const;
