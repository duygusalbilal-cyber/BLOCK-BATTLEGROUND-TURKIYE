'use strict';
// Savaş sistemleri: silahlar, eşyalar, savaşçılar (oyuncu + yapay zekâ), fizik, güvenli bölge, ikmal, parçacıklar.
(function () {
  const B = BB.B;

  // ---------------- SİLAHLAR ----------------
  // hasar: gövde vuruşu (100 can üzerinden); rpm: dakikada atış; dolum: şarjör değiştirme süresi (sn)
  BB.SILAHLAR = {
    M416: { ad: 'M416', sinif: 'tufek', tur: 'Taarruz Tüfeği', mermi: '5.56', hasar: 24, rpm: 700, sarjor: 30, dolum: 2.1, geri: 0.9, sapma: 0.012, menzil: 220, zum: 1.5, renk: '#2b2b2b' },
    AKM: { ad: 'AKM', sinif: 'tufek', tur: 'Taarruz Tüfeği', mermi: '7.62', hasar: 30, rpm: 600, sarjor: 30, dolum: 2.4, geri: 1.5, sapma: 0.018, menzil: 220, zum: 1.5, renk: '#5a3b22' },
    'SCAR-L': { ad: 'SCAR-L', sinif: 'tufek', tur: 'Taarruz Tüfeği', mermi: '5.56', hasar: 24, rpm: 650, sarjor: 30, dolum: 2.3, geri: 0.8, sapma: 0.011, menzil: 220, zum: 1.5, renk: '#8a7a5a' },
    AUG: { ad: 'AUG', sinif: 'tufek', tur: 'Taarruz Tüfeği', mermi: '5.56', hasar: 24, rpm: 720, sarjor: 30, dolum: 2.6, geri: 0.7, sapma: 0.01, menzil: 230, zum: 1.6, renk: '#4a5a3a' },
    UZI: { ad: 'UZI', sinif: 'smg', tur: 'Hafif Makineli', mermi: '9mm', hasar: 16, rpm: 1000, sarjor: 25, dolum: 1.6, geri: 0.6, sapma: 0.03, menzil: 70, zum: 1.3, renk: '#333' },
    Vector: { ad: 'Vector', sinif: 'smg', tur: 'Hafif Makineli', mermi: '9mm', hasar: 17, rpm: 1100, sarjor: 19, dolum: 1.8, geri: 0.5, sapma: 0.025, menzil: 80, zum: 1.3, renk: '#222' },
    UMP45: { ad: 'UMP45', sinif: 'smg', tur: 'Hafif Makineli', mermi: '.45', hasar: 21, rpm: 650, sarjor: 25, dolum: 2.0, geri: 0.6, sapma: 0.02, menzil: 100, zum: 1.4, renk: '#3a3a3a' },
    Kar98K: { ad: 'Kar98K', sinif: 'keskin', tur: 'Keskin Nişancı', mermi: '7.62', hasar: 80, rpm: 40, sarjor: 5, dolum: 3.5, geri: 4, sapma: 0.002, menzil: 400, zum: 4, renk: '#6b4a2a' },
    M24: { ad: 'M24', sinif: 'keskin', tur: 'Keskin Nişancı', mermi: '7.62', hasar: 75, rpm: 42, sarjor: 5, dolum: 3.2, geri: 3.6, sapma: 0.002, menzil: 400, zum: 4, renk: '#3d4a2f' },
    'MPT-76': { ad: 'MPT-76', sinif: 'tufek', tur: 'Piyade Tüfeği (yerli)', mermi: '7.62', hasar: 31, rpm: 650, sarjor: 20, dolum: 2.5, geri: 1.3, sapma: 0.013, menzil: 260, zum: 1.6, renk: '#3b3f2f' },
    'KNT-76': { ad: 'KNT-76', sinif: 'keskin', tur: 'Keskin Nişancı (yerli)', mermi: '7.62', hasar: 72, rpm: 120, sarjor: 10, dolum: 3.0, geri: 3, sapma: 0.003, menzil: 420, zum: 4, renk: '#4a4f3a' },
    S686: { ad: 'S686', sinif: 'pompali', tur: 'Av Tüfeği', mermi: '12', hasar: 12, sacma: 9, rpm: 120, sarjor: 2, dolum: 2.8, geri: 3.2, sapma: 0.065, menzil: 40, zum: 1.2, renk: '#5b3a1e' },
    AWM: { ad: 'AWM', sinif: 'keskin', tur: 'Keskin Nişancı', mermi: '.300', hasar: 105, rpm: 35, sarjor: 5, dolum: 4.0, geri: 4.5, sapma: 0.001, menzil: 500, zum: 6, renk: '#55602f' }
  };
  // Silah eklentileri: yuva başına bir eklenti
  BB.EKLENTILER = {
    kirmizi: { ad: 'Kırmızı Nokta', yuva: 'nisan', uyum: ['tufek', 'smg', 'pompali'] },
    holo: { ad: 'Holografik Nişangâh', yuva: 'nisan', uyum: ['tufek', 'smg', 'pompali'] },
    durbun2: { ad: '2x Dürbün', yuva: 'nisan', uyum: ['tufek', 'smg', 'keskin'] },
    durbun3: { ad: '3x Dürbün', yuva: 'nisan', uyum: ['tufek', 'smg', 'keskin'] },
    durbun4: { ad: '4x Dürbün', yuva: 'nisan', uyum: ['tufek', 'keskin'] },
    durbun6: { ad: '6x Dürbün', yuva: 'nisan', uyum: ['tufek', 'keskin'] },
    durbun8: { ad: '8x Dürbün', yuva: 'nisan', uyum: ['keskin'] },
    susturucu: { ad: 'Susturucu', yuva: 'namlu', uyum: ['tufek', 'smg', 'keskin'] },
    sarjor: { ad: 'Uzatılmış Şarjör', yuva: 'sarjor', uyum: ['tufek', 'smg', 'keskin'] },
    dipcik: { ad: 'Taktik Dipçik', yuva: 'dipcik', uyum: ['tufek', 'smg'] }
  };
  // Eklentilerle birlikte silahın güncel özellikleri
  BB.silahOz = function (w) {
    const W = BB.SILAHLAR[w.k];
    const o = Object.assign({}, W), e = w.ek || {};
    // dürbün türü: keskin nişancı tüfekleri dahili 4x/6x dürbünle gelir
    o.durbun = W.sinif === 'keskin' ? (W.zum >= 6 ? 6 : 4) : 0; o.nokta = null;
    if (e.nisan === 'kirmizi' || e.nisan === 'holo') { o.zum = Math.max(o.zum, 1.6); o.sapma *= 0.8; o.nokta = e.nisan; o.durbun = 0; }
    else if (e.nisan && e.nisan.startsWith('durbun')) { o.durbun = +e.nisan.slice(6); o.zum = o.durbun; o.sapma *= 0.75; }
    if (o.durbun) o.zum = o.durbun;
    if (e.namlu) { o.sessiz = true; o.geri *= 0.9; }
    if (e.sarjor) { o.sarjor = Math.round(o.sarjor * 1.5); o.dolum *= 0.9; }
    if (e.dipcik) o.geri *= 0.65;
    return o;
  };
  BB.MERMI_AD = { '5.56': '5.56 mm', '7.62': '7.62 mm', '9mm': '9 mm', '.45': '.45 ACP', '.300': '.300 Magnum', '12': '12 Kalibre' };
  const NADIR = [
    ['UZI', 'UMP45', 'Vector', 'M416', 'AKM', 'S686'],
    ['SCAR-L', 'AUG', 'M416', 'AKM', 'M24', 'Kar98K', 'MPT-76', 'S686'],
    ['AWM', 'M24', 'AUG', 'KNT-76', 'MPT-76']
  ];


  // ---------------- SAVAŞÇI ----------------
  class Savasci {
    constructor(ad, takim, bot) {
      this.ad = ad; this.takim = takim; this.bot = bot;
      this.x = 0; this.y = 0; this.z = 0; this.vx = 0; this.vy = 0; this.vz = 0;
      this.yaw = 0; this.pitch = 0; this.w = 0.3; this.h = 1.8;
      this.hp = 100; this.yelek = 0; this.kask = 0; this.canli = true; this.dusmus = false; this.kanama = 100;
      this.oldurme = 0; this.hasarVerilen = 0; this.yerde = false; this.suda = false; this.parasut = false;
      this.silahlar = [null, null]; this.aktif = 0; this.mermi = { '5.56': 0, '7.62': 0, '9mm': 0, '.45': 0, '.300': 0, '12': 0 };
      this.ilkyardim = 0; this.sargi = 0; this.bomba = 0; this.benzin = 0;
      this.atesBekle = 0; this.dolum = 0; this.geriTepme = 0; this.yurume = 0; this.canlandirma = 0;
    }
    silah() { return this.silahlar[this.aktif]; }
    goz() { return [this.x, this.y + (this.dusmus ? 0.4 : 1.62), this.z]; }
    yon() { const c = Math.cos(this.pitch); return [-Math.sin(this.yaw) * c, Math.sin(this.pitch), -Math.cos(this.yaw) * c]; }
  }
  BB.Savasci = Savasci;

  // ---------------- FİZİK ----------------
  function carpisma(D, b) {
    const x0 = Math.floor(b.x - b.w), x1 = Math.floor(b.x + b.w);
    const y0 = Math.floor(b.y), y1 = Math.floor(b.y + b.h - 1e-4);
    const z0 = Math.floor(b.z - b.w), z1 = Math.floor(b.z + b.w);
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      if (!D.kati(x, y, z)) continue;
      // yumuşak zemin hücresi: yalnızca eğimli yüzeyin altına girilirse çarpışır
      if (D.yumusakHucre && D.yumusakHucre(x, y, z)) {
        const hs = D.yumusakYukseklik(BB.clamp(b.x, x + 0.001, x + 0.999), BB.clamp(b.z, z + 0.001, z + 0.999));
        if (hs !== null && b.y + 0.55 >= hs) continue;
      }
      return true;
    }
    return false;
  }
  BB.carpisma = carpisma;
  const EK = ['x', 'y', 'z'];
  function eksen(D, b, ax, d, adim) {
    if (!d) return false;
    const k = EK[ax], n = Math.ceil(Math.abs(d) / 0.2), s = d / n;
    for (let i = 0; i < n; i++) {
      b[k] += s;
      if (!carpisma(D, b)) continue;
      if (adim) { // tek blok basamağa otomatik çık
        const y0 = b.y; b.y += 1.02;
        if (!carpisma(D, b)) { b.adimZaman = performance.now(); continue; }
        b.y = y0;
      }
      b[k] -= s;
      let lo = 0, hi = s;
      for (let j = 0; j < 6; j++) { const m = (lo + hi) / 2; b[k] += m; if (carpisma(D, b)) hi = m; else lo = m; b[k] -= m; }
      b[k] += lo;
      return true;
    }
    return false;
  }
  BB.fizik = function (D, b, dt) {
    b.suda = D.suMu(b.x, b.y + 0.7, b.z);
    if (b.ucus) { b.vy *= (1 - 4 * dt); }
    else if (b.suda) { b.vy -= 6 * dt; b.vy *= (1 - 2.5 * dt); if (b.vy < -3) b.vy = -3; }
    else { b.vy -= 22 * dt; if (b.parasut && b.vy < -5.5) b.vy = -5.5; if (b.vy < -55) b.vy = -55; }
    const once = b.vy, yerdeydi = b.yerde;
    b.yerde = false;
    if (eksen(D, b, 1, b.vy * dt, false)) { if (b.vy < 0) b.yerde = true; b.vy = 0; }
    const adim = (yerdeydi || b.yerde || b.suda) && !b.dusmus;
    const hx = eksen(D, b, 0, b.vx * dt, adim);
    const hz = eksen(D, b, 2, b.vz * dt, adim);
    // yamaçları takip et (PUBG tarzı akıcı yürüyüş)
    if (!b.ucus && !b.suda && D.yumusakYukseklik) {
      const hs = D.yumusakYukseklik(b.x, b.z);
      if (hs !== null) {
        const fark = hs - b.y;
        if (fark > 0 && fark < 0.6) { b.y = hs; if (b.vy < 0) b.vy = 0; b.yerde = true; }
        else if (fark <= 0 && fark > -0.45 && b.vy <= 0 && (yerdeydi || b.yerde)) { b.y = hs; b.vy = 0; b.yerde = true; }
      }
    }
    if (carpisma(D, b)) b.y += 0.5; // sıkışmaya karşı güvenlik
    return { inis: b.yerde && !yerdeydi ? once : 0, carpti: hx || hz };
  };

  // ---------------- EŞYA / GANİMET ----------------
  BB.esyaAdi = function (e) {
    switch (e.tur) {
      case 'silah': return BB.SILAHLAR[e.k].ad;
      case 'mermi': return BB.MERMI_AD[e.k] + ' ×' + e.n;
      case 'ilkyardim': return 'İlk Yardım Kiti' + (e.n > 1 ? ' ×' + e.n : '');
      case 'sargi': return 'Sargı Bezi ×' + e.n;
      case 'bomba': return 'El Bombası' + (e.n > 1 ? ' ×' + e.n : '');
      case 'yelek': return 'Yelek (Sv. ' + e.n + ')';
      case 'kask': return 'Kask (Sv. ' + e.n + ')';
      case 'eklenti': return BB.EKLENTILER[e.k].ad;
      case 'benzin': return 'Benzin Bidonu';
    }
    return 'Eşya';
  };
  BB.ESYA_RENK = { silah: '#222222', mermi: '#d4a017', ilkyardim: '#e8e8e8', sargi: '#f0e6d2', bomba: '#3b5323', yelek: '#556b2f', kask: '#6b6b47', eklenti: '#4a4a6a', benzin: '#c8102e' };

  BB.ganimetUret = function (r, nadir) {
    const sec = a => a[Math.floor(r() * a.length)];
    const sonuc = [];
    const t = r();
    if (t < 0.4) {
      const k = sec(NADIR[Math.min(nadir, 2)]);
      sonuc.push({ tur: 'silah', k });
      sonuc.push({ tur: 'mermi', k: BB.SILAHLAR[k].mermi, n: BB.SILAHLAR[k].sinif === 'keskin' ? 15 : BB.SILAHLAR[k].sinif === 'pompali' ? 14 : 60 });
    } else if (t < 0.55) {
      const k = sec(Object.keys(BB.MERMI_AD).filter(m => m !== '.300'));
      sonuc.push({ tur: 'mermi', k, n: 40 });
    } else if (t < 0.65) sonuc.push(nadir ? { tur: 'ilkyardim', n: 1 } : { tur: 'sargi', n: 3 });
    else if (t < 0.71) sonuc.push({ tur: 'bomba', n: 1 });
    else if (t < 0.77) sonuc.push({ tur: 'yelek', n: Math.min(3, 1 + nadir + (r() < 0.2 ? 1 : 0)) });
    else if (t < 0.83) sonuc.push({ tur: 'kask', n: Math.min(3, 1 + nadir + (r() < 0.2 ? 1 : 0)) });
    else if (t < 0.93) sonuc.push({ tur: 'eklenti', k: sec(Object.keys(BB.EKLENTILER)) });
    else if (t < 0.96) sonuc.push({ tur: 'benzin', n: 1 });
    else sonuc.push({ tur: 'sargi', n: 5 });
    if (nadir >= 2) sonuc.push({ tur: 'ilkyardim', n: 1 });
    return sonuc;
  };

  // ---------------- PARÇACIKLAR ----------------
  const PC = BB.Parcacik = { liste: [], maks: 2500 };
  PC.ekle = function (x, y, z, vx, vy, vz, omur, r, g, b, a, boyut, yercekimi) {
    if (PC.liste.length >= PC.maks) PC.liste.shift();
    PC.liste.push({ x, y, z, vx, vy, vz, omur, maks: omur, r, g, b, a, boyut, yc: yercekimi || 0 });
  };
  PC.patlama = function (x, y, z) {
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * 6.28, e = Math.random() * 3.14 - 1.57, s = 3 + Math.random() * 9;
      PC.ekle(x, y, z, Math.cos(a) * Math.cos(e) * s, Math.sin(e) * s + 3, Math.sin(a) * Math.cos(e) * s, 0.5 + Math.random() * 0.5, 1, 0.5 + Math.random() * 0.4, 0.1, 1, 30, 6);
    }
    for (let i = 0; i < 40; i++) PC.ekle(x + Math.random() * 2 - 1, y, z + Math.random() * 2 - 1, Math.random() - 0.5, 1 + Math.random() * 2, Math.random() - 0.5, 2 + Math.random() * 2, 0.3, 0.3, 0.3, 0.6, 60, -0.3);
  };
  PC.toz = function (x, y, z, renk, n) {
    for (let i = 0; i < (n || 6); i++) PC.ekle(x, y, z, Math.random() * 3 - 1.5, Math.random() * 3, Math.random() * 3 - 1.5, 0.4 + Math.random() * 0.3, renk[0], renk[1], renk[2], 1, 10, 12);
  };
  PC.kan = function (x, y, z) { for (let i = 0; i < 8; i++) PC.ekle(x, y, z, Math.random() * 2 - 1, Math.random() * 2, Math.random() * 2 - 1, 0.35, 0.7, 0.05, 0.05, 1, 9, 10); };
  PC.iz = function (x0, y0, z0, x1, y1, z1) {
    const d = Math.hypot(x1 - x0, y1 - y0, z1 - z0), n = Math.min(14, Math.ceil(d / 4));
    for (let i = 1; i <= n; i++) { const t = i / n; PC.ekle(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z0 + (z1 - z0) * t, 0, 0, 0, 0.06, 1, 0.9, 0.5, 0.9, 5, 0); }
  };
  PC.guncelle = function (dt) {
    const L = PC.liste;
    for (let i = L.length - 1; i >= 0; i--) {
      const p = L[i]; p.omur -= dt;
      if (p.omur <= 0) { L.splice(i, 1); continue; }
      p.vy -= p.yc * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
    }
  };

  // ---------------- GÜVENLİ BÖLGE ----------------
  // PUBG'ye benzer 8 aşama; toplam ≈ 14 dk, haritanın süresine göre ölçeklenir
  const TEMEL = [
    { bekle: 120, daral: 90, oran: 0.6, hasar: 0.5 }, { bekle: 90, daral: 60, oran: 0.6, hasar: 1 },
    { bekle: 75, daral: 50, oran: 0.55, hasar: 2 }, { bekle: 60, daral: 40, oran: 0.55, hasar: 4 },
    { bekle: 50, daral: 35, oran: 0.5, hasar: 6 }, { bekle: 40, daral: 30, oran: 0.5, hasar: 8 },
    { bekle: 30, daral: 25, oran: 0.45, hasar: 10 }, { bekle: 25, daral: 20, oran: 0, hasar: 14 }
  ];
  BB.BOLGE_TEMEL_SN = TEMEL.reduce((t, f) => t + f.bekle + f.daral, 0);
  let FAZLAR = TEMEL;
  class Bolge {
    constructor(S, r, dakika) {
      const k = (dakika || 14) * 60 / BB.BOLGE_TEMEL_SN;
      FAZLAR = TEMEL.map(f => ({ bekle: f.bekle * k, daral: f.daral * k, oran: f.oran, hasar: f.hasar }));
      this.fazSayisi = FAZLAR.length;
      this.S = S; this.r = r;
      this.cx = S / 2; this.cz = S / 2; this.R = S * 0.78;
      this.faz = 0; this.durum = 'bekle'; this.sayac = FAZLAR[0].bekle; this.hasar = FAZLAR[0].hasar;
      this.yeniHedef();
    }
    yeniHedef() {
      const F = FAZLAR[this.faz];
      this.hR = this.R * F.oran;
      const m = (this.R - this.hR) * Math.sqrt(this.r()), a = this.r() * Math.PI * 2;
      this.hx = BB.clamp(this.cx + Math.cos(a) * m, 12, this.S - 12);
      this.hz = BB.clamp(this.cz + Math.sin(a) * m, 12, this.S - 12);
      this.bx = this.cx; this.bz = this.cz; this.bR = this.R;
    }
    guncelle(dt, olay) {
      this.sayac -= dt;
      if (this.durum === 'bekle') {
        if (this.sayac <= 0) { this.durum = 'daral'; this.sayac = FAZLAR[this.faz].daral; olay('daraliyor'); }
      } else if (this.durum === 'daral') {
        const D = FAZLAR[this.faz].daral, t = 1 - Math.max(0, this.sayac) / D;
        this.cx = BB.lerp(this.bx, this.hx, t); this.cz = BB.lerp(this.bz, this.hz, t); this.R = BB.lerp(this.bR, this.hR, t);
        if (this.sayac <= 0) {
          if (this.faz < FAZLAR.length - 1) {
            this.faz++; this.durum = 'bekle'; this.sayac = FAZLAR[this.faz].bekle; this.hasar = FAZLAR[this.faz].hasar;
            this.yeniHedef(); olay('yeniBolge', this.faz);
          } else { this.durum = 'son'; this.R = 0; }
        }
      }
    }
    disarida(x, z) { return Math.hypot(x - this.cx, z - this.cz) > this.R; }
  }
  BB.Bolge = Bolge;

  // ---------------- ARAÇLAR ----------------
  // maks: m/sn, ivme: m/sn², donus: rad/sn, uz/gen: yarım uzunluk/genişlik
  BB.ARAC = {
    otomobil: { koltuk: 3, ad: 'Otomobil', maks: 17, ivme: 9, donus: 1.9, uz: 1.15, gen: 0.75, hp: 300, renkler: ['#f4c20d', '#e9e9e9', '#b3202a', '#2d5d8a'] },
    motosiklet: { koltuk: 1, ad: 'Motosiklet', maks: 21, ivme: 12, donus: 2.6, uz: 0.7, gen: 0.3, hp: 150, renkler: ['#222222', '#b3202a'] },
    tekne: { koltuk: 3, ad: 'Tekne', maks: 13, ivme: 6, donus: 1.4, uz: 1.7, gen: 0.85, hp: 250, renkler: ['#f2f2f2'] },
    arazi: { koltuk: 3, ad: 'Arazi Aracı', maks: 18, ivme: 10, donus: 2.0, uz: 1.15, gen: 0.8, hp: 380, renkler: ['#556b2f', '#3a3a3a', '#c2a36b'] },
    kamyon: { koltuk: 5, ad: 'Kamyon', maks: 13, ivme: 6, donus: 1.3, uz: 1.9, gen: 0.95, hp: 550, renkler: ['#2f6b3a', '#b3202a', '#d8d8d8'] },
    helikopter: { koltuk: 3, ad: 'Helikopter', maks: 22, ivme: 8, donus: 1.6, uz: 2.0, gen: 1.0, hp: 350, renkler: ['#3d4a2f'] }
  };

  // ---------------- BOT ADLARI VE KIYAFETLERİ ----------------
  BB.BOT_ADLARI = ['Kartal', 'Efe', 'Zeybek', 'Doruk', 'Atmaca', 'Yıldırım', 'Poyraz', 'Tuna', 'Deniz', 'Ayaz', 'Kaan', 'Mete',
    'Defne', 'Ece', 'Zeynep', 'Elif', 'Selin', 'Ceren', 'Arda', 'Emre', 'Burak', 'Hakan', 'Oğuz', 'Ayşe', 'Mert', 'Kerem',
    'Nehir', 'Toprak', 'Çınar', 'Barış', 'Ilgaz', 'Umut', 'Volkan', 'Rüzgâr', 'Sarp', 'Alp', 'Yağız', 'Eylül', 'Gökçe', 'Irmak'];
  BB.KIYAFETLER = [
    { ad: 'Kurmay Yeşili', govde: '#4b5d3a', pantolon: '#3c4a2f', kask: '#3e4c30' },
    { ad: 'Ege Mavisi', govde: '#2f6fa8', pantolon: '#1f3d5c', kask: '#e8e8e8' },
    { ad: 'Kapadokya Toprağı', govde: '#b07a4f', pantolon: '#6e4a30', kask: '#8a5f3d' },
    { ad: 'Karadeniz Fırtınası', govde: '#2e3b44', pantolon: '#1d262c', kask: '#4f6b78' },
    { ad: 'Ay Yıldız', govde: '#c8102e', pantolon: '#f2f2f2', kask: '#c8102e', etkinlik: 'milli' },
    { ad: 'Bayramlık', govde: '#1f5e46', pantolon: '#d9c27a', kask: '#d4af37', etkinlik: 'dini' }
  ];
})();
