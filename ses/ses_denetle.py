#!/usr/bin/env python3
"""EMA arşiv denetimi: her klibi Whisper (yerel, CPU) ile metne çevirir, beklenen metinle karşılaştırır.
Kelime benzerliği eşiğin altındaysa (kesik, yanlış okuma, boş) listeler. Çıktı: ses/denetim.json
Kullanım: <faster_whisper olan python> ses/ses_denetle.py
"""
import difflib, json, re, subprocess, sys
import numpy as np
from pathlib import Path
from faster_whisper import WhisperModel

KOK = Path(__file__).resolve().parent.parent
M = json.loads((KOK / "public/ses/ema/manifest.json").read_text("utf-8"))["klipler"]
model = WhisperModel("small", device="cpu", compute_type="int8")
norm = lambda s: re.sub(r"[^a-zçğıöşü0-9 ]", "", s.lower().replace("İ", "i").replace("I", "ı")).split()
sorunlu, toplam = [], 0
for kimlik, l in M.items():
    for k in l:
        toplam += 1
        ham = subprocess.run(["ffmpeg", "-v", "quiet", "-i", str(KOK / "public/ses/ema" / k["dosya"]), "-f", "s16le", "-ac", "1", "-ar", "16000", "-"], capture_output=True, check=True).stdout
        ses = np.frombuffer(ham, np.int16).astype(np.float32) / 32768
        parcalar, _ = model.transcribe(ses, language="tr", beam_size=3, vad_filter=False)
        duyulan = " ".join(p.text for p in parcalar).strip()
        a, b = norm(k["metin"]), norm(duyulan)
        # uzatılmış ünlüler ("Harikaaa") karşılaştırmada tekleşir
        tek = lambda w: [re.sub(r"(.)\1{2,}", r"\1", x) for x in w]
        oran = difflib.SequenceMatcher(None, " ".join(tek(a)), " ".join(tek(b))).ratio()
        if oran < 0.62:
            sorunlu.append({"dosya": k["dosya"], "metin": k["metin"], "duyulan": duyulan, "oran": round(oran, 2)})
(KOK / "ses/denetim.json").write_text(json.dumps({"toplam": toplam, "sorunlu": sorunlu}, ensure_ascii=False, indent=1), "utf-8")
print(f"{toplam} klip denetlendi, {len(sorunlu)} şüpheli")
for s in sorunlu: print(f"  {s['oran']:.2f}  {s['dosya']:30s} «{s['metin']}» → «{s['duyulan']}»")
