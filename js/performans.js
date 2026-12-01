'use strict';
// Performans: ekran yenileme hızı ölçümü, donanım algılama, FPS sınırlayıcı, dinamik çözünürlük, uzun oturum dengelemesi.
(function () {
  const P = BB.Perf = {
    hz: 60, olculenFps: 0, olcek: 1, kareSay: 0, sonSaniye: 0, dusukSure: 0, yuksekSure: 0, dengeSeviye: 0,
    cihaz: null, sonraki: 0
  };

  P.KALITE = {
    dusuk: { ad: 'Düşük', gorus: 56, olcek: 0.6, dprMax: 1, parcacik: 0.3 },
    orta: { ad: 'Orta', gorus: 80, olcek: 0.8, dprMax: 1.5, parcacik: 0.6 },
    yuksek: { ad: 'Yüksek', gorus: 112, olcek: 1, dprMax: 2, parcacik: 1 },
    ultra: { ad: 'Ultra', gorus: 160, olcek: 1, dprMax: 3, parcacik: 1 }
  };
  P.FPS_SECENEK = [30, 45, 60, 90, 120];

  // Ekranın gerçek yenileme hızını requestAnimationFrame aralıklarından ölçer.
  P.hzOlc = function () {
    return new Promise(res => {
      const t = []; let onceki = 0, n = 0;
      const adim = (z) => {
        if (onceki) t.push(z - onceki);
        onceki = z;
        if (++n < 75) requestAnimationFrame(adim);
        else {
          t.sort((a, b) => a - b);
          const orta = t[Math.floor(t.length / 2)] || 16.7;
          const hz = 1000 / orta;
          P.hz = hz > 135 ? 144 : hz > 105 ? 120 : hz > 80 ? 90 : hz > 52 ? 60 : hz > 40 ? 45 : 30;
          res(P.hz);
        }
      };
      requestAnimationFrame(adim);
    });
  };

  P.cihazAlgila = function () {
    const ua = navigator.userAgent;
    const mobil = /Android|iPhone|iPad|iPod/i.test(ua) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(ua));
    const cekirdek = navigator.hardwareConcurrency || 4;
    const bellek = navigator.deviceMemory || 4;
    const gpu = (BB.R && BB.R.gpu) || 'Bilinmiyor';
    let puan = 0;
    if (cekirdek >= 8) puan += 2; else if (cekirdek >= 6) puan += 1;
    if (bellek >= 6) puan += 2; else if (bellek >= 4) puan += 1;
    if (/Adreno.*(7[3-9]\d|8\d\d)|Mali-G7[1-9]|Mali-G[7-9]\d\d|Immortalis|Apple (GPU|M\d)|RTX|GTX 1[06-9]|Radeon RX|Arc/i.test(gpu)) puan += 2;
    if (mobil) puan -= 1;
    let kalite = puan >= 5 ? 'ultra' : puan >= 3 ? 'yuksek' : puan >= 1 ? 'orta' : 'dusuk';
    // Telefonlarda ısınmayı ve pil tüketimini azaltmak için en fazla 'Orta' önerilir
    if (mobil && (kalite === 'ultra' || kalite === 'yuksek')) kalite = 'orta';
    P.cihaz = { mobil, cekirdek, bellek, gpu, puan, kalite };
    return P.cihaz;
  };

  P.desteklenir = (fps) => fps <= P.hz + 2;

  // Kare sınırlayıcı: hedef FPS'ten hızlı kareleri atlar (ortalama hız hedefe oturur)
  P.kareZamani = function (simdi, hedef) {
    if (hedef >= P.hz - 2) return true;
    const aralik = 1000 / hedef;
    if (!P.sonraki) P.sonraki = simdi;
    if (simdi < P.sonraki - 1) return false;
    P.sonraki += aralik;
    if (simdi - P.sonraki > aralik) P.sonraki = simdi;
    return true;
  };

  // Her çizilen karede çağrılır; saniyede bir dinamik çözünürlüğü ayarlar.
  // dönüş: çözünürlük ya da kalite değiştiyse true
  P.kareSay_ = function (simdi, hedef, dinamik, enUstOlcek) {
    P.kareSay++;
    if (!P.sonSaniye) P.sonSaniye = simdi;
    if (simdi - P.sonSaniye < 1000) return false;
    P.olculenFps = Math.round(P.kareSay * 1000 / (simdi - P.sonSaniye));
    P.kareSay = 0; P.sonSaniye = simdi;
    if (!dinamik) { if (P.olcek !== enUstOlcek) { P.olcek = enUstOlcek; return true; } return false; }
    const hedefGercek = Math.min(hedef, P.hz);
    let degisti = false;
    if (P.olculenFps < hedefGercek * 0.88) { P.dusukSure++; P.yuksekSure = 0; } else if (P.olculenFps >= hedefGercek * 0.97) { P.yuksekSure++; P.dusukSure = 0; }
    if (P.dusukSure >= 2 && P.olcek > 0.5) { P.olcek = Math.max(0.5, P.olcek - 0.1); P.dusukSure = 0; degisti = true; }
    else if (P.dusukSure >= 6 && P.olcek <= 0.5 && P.dengeSeviye < 2) {
      // Uzun süre düşük FPS: görüş mesafesini azaltarak cihazı rahatlat (ısınma/kısma belirtisi olabilir)
      P.dengeSeviye++; P.dusukSure = 0; degisti = true;
      if (BB.Arayuz) BB.Arayuz.toast('Performans dengelendi: görüş mesafesi azaltıldı');
    }
    if (P.yuksekSure >= 5 && P.olcek < enUstOlcek) { P.olcek = Math.min(enUstOlcek, P.olcek + 0.05); P.yuksekSure = 0; degisti = true; }
    return degisti;
  };
})();
