// Giriş: önce hesaptaki kaydı sorar, sonra oyunu yükler. Hangi diyarın kurulacağı kayda bağlı olduğundan kayıt oyundan önce bilinmelidir
import { bulut, yerel, enYeni, bekle } from './bulut.js';
const y = document.getElementById('yukleyazi'), goc = () => { try { if (sessionStorage.getItem('sontac_gec')) return true; } catch { /* depolama kapalı */ } return (window.name || '').startsWith('sontac|'); };
(async () => {
  if (bulut.durum === 'bekliyor') {
    const is = bulut.ac(); if (!goc()) { const L = yerel.oku(), t = setTimeout(() => { y.textContent = 'Kaydın aranıyor…'; }, 600); await Promise.race([is, bekle(L ? 6000 : 15000)]); clearTimeout(t); y.textContent = 'Kor uyanıyor…'; const S = enYeni(bulut.kayit, L); if (S) globalThis.SONTAC_KAYIT = S; }
  }
  await import('./ana.js');
})().catch((e) => { console.error(e); y.textContent = 'Yükleme yarıda kaldı. İnternetini kontrol edip sayfayı yenile.'; });
