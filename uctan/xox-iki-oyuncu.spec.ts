/**
 * İki ayrı tarayıcı (iki misafir) aynı XOX masasına oturur ve bir eli sonuna kadar oynar.
 * Gerçek zamanlı yolun tamamını sınar: misafir hesabı → masa kurma → kodla katılma → WebSocket ile hamleler → el sonu.
 */
import { test, expect, type Page, type Browser } from '@playwright/test';

async function misafir(browser: Browser): Promise<Page> {
  const ctx = await browser.newContext();
  const p = await ctx.newPage();
  await p.goto('/');
  await p.getByText('Misafir olarak göz at').click();
  await expect(p).not.toHaveURL(/\/giris/);
  return p;
}

const hucre = (p: Page, satir: number, sutun: number) => p.getByRole('gridcell', { name: new RegExp(`^${satir}\\. satır ${sutun}\\. sütun`) });

/** Sırası gelen oyuncuyu bulur (yalnız onda "Boş bir kareye dokun." yazar) ve hamlesini yaptırır. */
async function hamle(oyuncular: Page[], satir: number, sutun: number, isaret: 'X' | 'O') {
  let sira: Page | undefined;
  await expect.poll(async () => {
    for (const p of oyuncular) if (await p.getByText('Boş bir kareye dokun.').isVisible()) { sira = p; return true; }
    return false;
  }, { timeout: 10_000 }).toBe(true);
  await hucre(sira!, satir, sutun).click();
  // Hamle iki tarayıcıya da sunucudan yansımalı
  for (const p of oyuncular) await expect(hucre(p, satir, sutun)).toHaveAttribute('aria-label', new RegExp(`sütun ${isaret}`));
}

test('iki oyuncu aynı masada bir XOX eli oynar', async ({ browser }) => {
  const kurucu = await misafir(browser);
  await kurucu.getByText('XOX', { exact: true }).first().click();
  await kurucu.locator('button', { hasText: 'Arkadaşlarla' }).click();
  await kurucu.locator('button', { hasText: 'Masayı kur' }).click();
  await expect(kurucu).toHaveURL(/\/masa\/[A-Z0-9]{4,}$/);
  const kod = kurucu.url().split('/masa/')[1];

  const konuk = await misafir(browser);
  await konuk.goto(`/masa/${kod}`);
  await expect(kurucu.getByText('2/2')).toBeVisible({ timeout: 15_000 });

  await kurucu.getByRole('radiogroup', { name: /el/i }).getByRole('radio', { name: '1', exact: true }).click(); // tek el
  await kurucu.getByRole('button', { name: 'Oyunu başlat' }).click();
  const oyuncular = [kurucu, konuk];
  for (const p of oyuncular) await expect(hucre(p, 2, 2)).toBeVisible({ timeout: 15_000 });

  // İlk oynayan X'tir: X üst satırı doldurur, O orta satıra oynar → X kazanır.
  await hamle(oyuncular, 1, 1, 'X');
  await hamle(oyuncular, 2, 1, 'O');
  await hamle(oyuncular, 1, 2, 'X');
  await hamle(oyuncular, 2, 2, 'O');
  await hamle(oyuncular, 1, 3, 'X');

  for (const p of oyuncular) await expect(p.getByText(/Dizi tamamlandı|kazandı|Kazandın|Kaybettin/).first()).toBeVisible({ timeout: 10_000 });
});
