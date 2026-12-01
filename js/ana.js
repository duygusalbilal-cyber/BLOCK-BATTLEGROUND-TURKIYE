'use strict';
// Açılış: WebGL, ekran yenileme hızı, donanım algılama ve arayüzü başlatır.
(async function () {
  const O = BB.O, c = document.getElementById('oyun');
  O.canvas = c;
  try { BB.R.init(c); } catch (e) {
    document.getElementById('acilis').innerHTML = '<h2>Oyun başlatılamadı</h2><p>' + e.message + '</p><p>Güncel bir Chrome, Safari, Firefox veya Edge sürümü deneyin.</p>';
    return;
  }
  BB.Perf.cihazAlgila();
  O.kaliteUygula();
  BB.Ses.seslerYukle();
  await BB.Perf.hzOlc();
  if (!BB.Perf.desteklenir(BB.ayar.fps)) {
    BB.ayar.fps = BB.Perf.FPS_SECENEK.filter(f => BB.Perf.desteklenir(f)).pop() || 30;
  }
  BB.Arayuz.baslat();
  O.dongu();
  document.getElementById('acilis').remove();
  addEventListener('error', e => BB.Arayuz.hata(e.error || e.message));
})();
