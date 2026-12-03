/** Soruyu sesli okuma (Web Speech API, tr-TR). Tarayıcıda Türkçe ses yoksa varsayılan sesle okur; destek yoksa sessiz kalır. */
export const sesVar = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function oku(metin: string) {
  if (!sesVar()) return;
  try {
    const s = window.speechSynthesis;
    s.cancel();
    const u = new SpeechSynthesisUtterance(metin);
    u.lang = 'tr-TR';
    u.rate = 0.9;
    u.pitch = 1.1;
    const tr = s.getVoices().find((v) => v.lang?.toLowerCase().startsWith('tr'));
    if (tr) u.voice = tr;
    s.speak(u);
  } catch { /* ses yok */ }
}
export function sus() { try { if (sesVar()) window.speechSynthesis.cancel(); } catch { /* yok */ } }
