/** Kelime Zinciri konu simgeleri (KELIME_KONULARI.ikon → lucide-react) */
import { Cpu, Leaf, MessageSquareQuote, Microscope, Music, PawPrint, Scale, Sofa, Soup, Stethoscope, Trophy, Type, type LucideIcon } from 'lucide-react';

const SIMGE: Record<string, LucideIcon> = { Stethoscope, Soup, PawPrint, Leaf, Trophy, Music, Microscope, Cpu, Sofa, Scale, MessageSquareQuote };

export function KonuIkon({ ikon, size = 16 }: { ikon?: string; size?: number }) {
  const S = (ikon && SIMGE[ikon]) || Type;
  return <S size={size} aria-hidden="true" />;
}
