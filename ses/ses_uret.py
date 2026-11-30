#!/usr/bin/env python3
"""EMA sesli anlatıcı arşivi üretici (Medsor'daki EMA Lightning işçisinden uyarlandı; yalnız CPU, ağ yok).

EMA Lightning (canberkkkkkk/ema-lightning, Apache 2.0) tek bir Türkçe kadın sesidir ve duygu/perde ayarı sunmaz. Eğlenceli,
vurgulu bir anlatım için:
  1) Metin: ünlemler, uzatılmış ünlüler ("Harikaaa!"), soru tonlaması ve virgüllü duraklar senaryolarda yazılı.
  2) "En canlı" çekim: her cümle birkaç tohumla seslendirilir; perde (F0) dalgalanması ve vurgu aralığı en geniş olan
     çekim seçilir — tonlaması en hareketli, en neşeli olan.
  3) Parlaklık: hafif perde yükseltme + tempo (yeniden örnekleme, ~+1,2 yarım ton / %7 hız) ve yumuşak tepe sınırlama.
  4) Çıktı: 24 kHz mono MP3, 40 kbps (klip başına ~6–15 kB) → public/ses/ema/<kimlik>-<n>.mp3 + manifest.json.

Kullanım (EMA ortamıyla):
  ~/.local/share/meds-ema/venv/bin/python ses/ses_uret.py            # eksikleri üret
  ~/.local/share/meds-ema/venv/bin/python ses/ses_uret.py --hepsi    # hepsini yeniden üret
Senaryolar: ses/senaryolar.json (+ İsim Şehir harfleri kendiliğinden eklenir).
"""
from __future__ import annotations

import hashlib
import json
import os
import sys
import time
from pathlib import Path

os.environ["CUDA_VISIBLE_DEVICES"] = ""  # GPU yasak (Medsor kuralıyla aynı)

KOK = Path(__file__).resolve().parent.parent
CIKTI = KOK / "public" / "ses" / "ema"
SENARYO = KOK / "ses" / "senaryolar.json"
SR = 24000
KBPS = 40
TOHUM = [1, 2, 3, 4, 5]
HIZ = 1.04          # EMA konuşma hızı
PERDE = 1.07        # yeniden örnekleme oranı: perde ≈ +1,2 yarım ton, süre −%6,5
HARFLER = "ABCÇDEFGHIİKLMNOÖPRSŞTUÜVYZ"
HARF_OKUNUS = {"A": "A", "B": "Be", "C": "Ce", "Ç": "Çe", "D": "De", "E": "E", "F": "Fe", "G": "Ge", "H": "He", "I": "I", "İ": "İ",
               "K": "Ke", "L": "Le", "M": "Me", "N": "Ne", "O": "O", "Ö": "Ö", "P": "Pe", "R": "Re", "S": "Se", "Ş": "Şe", "T": "Te",
               "U": "U", "Ü": "Ü", "V": "Ve", "Y": "Ye", "Z": "Ze"}


def senaryolar() -> dict[str, list[str]]:
    d = {k: v for k, v in json.loads(SENARYO.read_text("utf-8")).items() if not k.startswith("_")}
    for h in HARFLER:
        d[f"isim.harf.{h}"] = [f"{HARF_OKUNUS[h]} harfi geldi!"]
    return d


def f0_hareket(x, sr: int) -> float:
    """Basit otokorelasyonlu perde izleyici: sesli çerçevelerde F0 (Hz) → yarım ton cinsinden yayılım (IQR) + enerji vurgu aralığı."""
    import numpy as np
    pen, adim = int(0.04 * sr), int(0.01 * sr)
    lo, hi = int(sr / 400), int(sr / 120)  # 120–400 Hz (kadın sesi)
    f0, enerji = [], []
    for i in range(0, len(x) - pen, adim):
        c = x[i:i + pen]
        e = float(np.sqrt(np.mean(c * c)))
        enerji.append(e)
        if e < 0.02:
            continue
        c = c - c.mean()
        ac = np.correlate(c, c, mode="full")[pen - 1:]
        if ac[0] <= 0:
            continue
        seg = ac[lo:hi]
        k = int(np.argmax(seg)) + lo
        if ac[k] / ac[0] > 0.45:
            f0.append(sr / k)
    if len(f0) < 5:
        return 0.0
    yt = 12 * np.log2(np.asarray(f0) / np.median(f0))
    q75, q25 = np.percentile(yt, [75, 25])
    en = np.asarray(enerji)
    vurgu = float(np.percentile(en, 95) / (np.percentile(en[en > 0.02], 40) + 1e-6)) if (en > 0.02).sum() > 5 else 1.0
    return float(q75 - q25) + 0.6 * min(vurgu, 4.0)


def parlat(x, sr: int):
    """Perde + tempo yükseltme (yeniden örnekleme), DC/düzey/tepe temizliği, baş-son yumuşatma."""
    import numpy as np
    n = int(len(x) / PERDE)
    x = np.interp(np.linspace(0, len(x) - 1, n), np.arange(len(x)), x).astype(np.float32)
    x = x - float(np.mean(x))
    a = np.abs(x); konusma = x[a > 0.02]
    if len(konusma) > sr // 8:
        rms = float(np.sqrt(np.mean(konusma ** 2)))
        x = x * float(np.clip(0.12 / max(rms, 1e-4), 0.5, 2.5))
    x = np.tanh(x / 0.95) * 0.95
    # baş/son sessizliğini kırp
    idx = np.where(np.abs(x) > 0.015)[0]
    if len(idx):
        b, s = max(0, idx[0] - int(0.05 * sr)), min(len(x), idx[-1] + int(0.12 * sr))
        x = x[b:s]
    m = min(int(0.01 * sr), len(x) // 2)
    if m:
        r = np.linspace(0, 1, m, dtype=np.float32); x[:m] *= r; x[-m:] *= r[::-1]
    return x.astype(np.float32)


def mp3(x) -> bytes:
    import lameenc
    import numpy as np
    enc = lameenc.Encoder()
    enc.set_bit_rate(KBPS); enc.set_in_sample_rate(SR); enc.set_channels(1); enc.set_quality(2)
    pcm = (np.clip(x, -1, 1) * 32767).astype("<i2").tobytes()
    return bytes(enc.encode(pcm) + enc.flush())


def main() -> int:
    import numpy as np
    import torch
    torch.set_num_threads(int(os.environ.get("EMA_IS_PARCACIGI", "4")))
    from ema_lightning import EMA
    hepsi = "--hepsi" in sys.argv
    CIKTI.mkdir(parents=True, exist_ok=True)
    eski_yol = CIKTI / "manifest.json"
    eski = json.loads(eski_yol.read_text("utf-8")) if eski_yol.exists() else {"klipler": {}}
    t0 = time.time()
    tts = EMA(device="cpu")
    print(f"EMA hazır ({time.time() - t0:.0f} sn)", flush=True)
    manifest: dict[str, list[dict]] = {}
    toplam = yeni = 0
    for kimlik, cumleler in senaryolar().items():
        manifest[kimlik] = []
        for n, metin in enumerate(cumleler):
            ozet = hashlib.sha1(f"{metin}|{HIZ}|{PERDE}|{KBPS}".encode()).hexdigest()[:10]
            ad = f"{kimlik}-{n}.mp3"
            eski_kayit = next((k for k in eski["klipler"].get(kimlik, []) if k.get("dosya") == ad), None)
            if not hepsi and eski_kayit and eski_kayit.get("ozet") == ozet and (CIKTI / ad).exists():
                manifest[kimlik].append(eski_kayit); toplam += 1; continue
            en_iyi, en_puan = None, -1.0
            for t in TOHUM:
                s = tts.say(metin, speed=HIZ, seed=t, sample_rate=SR)
                x = np.asarray(s.audio, dtype=np.float32)
                p = f0_hareket(x, SR)
                if p > en_puan:
                    en_iyi, en_puan = x, p
            x = parlat(en_iyi, SR)
            (CIKTI / ad).write_bytes(mp3(x))
            manifest[kimlik].append({"dosya": ad, "metin": metin, "sure": round(len(x) / SR, 2), "ozet": ozet, "canlilik": round(en_puan, 2)})
            toplam += 1; yeni += 1
            print(f"  {ad:34s} {len(x) / SR:4.1f} sn  canlılık {en_puan:4.1f}  «{metin}»", flush=True)
    boyut = sum(f.stat().st_size for f in CIKTI.glob("*.mp3"))
    eski_yol.write_text(json.dumps({"surum": int(time.time()), "klipler": manifest}, ensure_ascii=False, indent=1), "utf-8")
    print(f"Bitti: {toplam} klip ({yeni} yeni), toplam {boyut / 1024:.0f} kB, {time.time() - t0:.0f} sn", flush=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
