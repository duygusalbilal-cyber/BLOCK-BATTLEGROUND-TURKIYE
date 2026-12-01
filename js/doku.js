'use strict';
// Prosedürel blok dokuları: hiçbir görsel dosyaya ihtiyaç duymadan 16x16 piksellik doku atlası üretir.
(function () {
  const TS = 64, N = 16; // 64 piksellik yumuşak dokular (1024×1024 atlas)
  const ADLAR = ['cimen_ust', 'cimen_yan', 'toprak', 'tas', 'kum', 'kar', 'kar_yan', 'kutuk_yan', 'kutuk_ust', 'yaprak',
    'su', 'tugla', 'kesme', 'kiremit', 'cam', 'tahta', 'mermer', 'tuf', 'cay', 'zeytin', 'beton', 'asfalt', 'kuru',
    'sandik_yan', 'sandik_ust', 'koyu_ahsap', 'kuruot_ust', 'kuruot_yan', 'mardin', 'cini', 'badana', 'anakaya',
    'kerpic', 'kursun', 'yaprak_duz', 'zeytin_duz', 'govde', 'cam_yaprak', 'cali_duz', 'yol', 'pist'];
  BB.TILE = {};
  ADLAR.forEach((t, i) => { BB.TILE[t] = i; });

  // [ad, üst, yan, alt, tür, harita rengi]
  // tür: 0 hava, 1 opak, 2 kesik (yaprak), 3 saydam (cam), 4 sıvı
  BB.BLOK = [
    ['Hava', null, null, null, 0, '#000'],
    ['Çimen', 'cimen_ust', 'cimen_yan', 'toprak', 1, '#5f9f35'],
    ['Toprak', 'toprak', 'toprak', 'toprak', 1, '#86604a'],
    ['Taş', 'tas', 'tas', 'tas', 1, '#808080'],
    ['Kum', 'kum', 'kum', 'kum', 1, '#dccfa0'],
    ['Kar', 'kar', 'kar_yan', 'toprak', 1, '#f2f6fa'],
    ['Kütük', 'kutuk_ust', 'kutuk_yan', 'kutuk_ust', 1, '#69513a'],
    ['Yaprak', 'yaprak', 'yaprak', 'yaprak', 2, '#3a782a'],
    ['Su', 'su', 'su', 'su', 4, '#2d69c8'],
    ['Tuğla', 'tugla', 'tugla', 'tugla', 1, '#a54837'],
    ['Kesme Taş', 'kesme', 'kesme', 'kesme', 1, '#c0b6a0'],
    ['Kiremit', 'kiremit', 'kiremit', 'kiremit', 1, '#b95537'],
    ['Cam', 'cam', 'cam', 'cam', 3, '#bed6f0'],
    ['Tahta', 'tahta', 'tahta', 'tahta', 1, '#ac8856'],
    ['Mermer', 'mermer', 'mermer', 'mermer', 1, '#ece9e2'],
    ['Tüf', 'tuf', 'tuf', 'tuf', 1, '#d6b48c'],
    ['Çay Fidanı', 'cay', 'cay', 'cay', 2, '#3c8c2d'],
    ['Zeytin Yaprağı', 'zeytin', 'zeytin', 'zeytin', 2, '#7d9164'],
    ['Beton', 'beton', 'beton', 'beton', 1, '#a2a2a0'],
    ['Asfalt', 'asfalt', 'asfalt', 'asfalt', 1, '#3a3a3e'],
    ['Kuru Toprak', 'kuru', 'kuru', 'kuru', 1, '#aa875f'],
    ['Sandık', 'sandik_ust', 'sandik_yan', 'sandik_ust', 1, '#8a5a2a'],
    ['Koyu Ahşap', 'koyu_ahsap', 'koyu_ahsap', 'koyu_ahsap', 1, '#624228'],
    ['Bozkır Otu', 'kuruot_ust', 'kuruot_yan', 'toprak', 1, '#aca55c'],
    ['Mardin Taşı', 'mardin', 'mardin', 'mardin', 1, '#dec491'],
    ['Çini', 'cini', 'cini', 'cini', 1, '#3c9aaa'],
    ['Badana', 'badana', 'badana', 'badana', 1, '#eeebe2'],
    ['Ana Kaya', 'anakaya', 'anakaya', 'anakaya', 1, '#37373a'],
    ['Kerpiç', 'kerpic', 'kerpic', 'kerpic', 1, '#b28e66'],
    ['Kurşun Kubbe', 'kursun', 'kursun', 'kursun', 1, '#7d828c'],
    ['Ağaç Gövdesi', 'govde', 'govde', 'govde', 5, '#2f5a26'],
    ['Kaya', 'tuf', 'tuf', 'tuf', 5, '#d6b48c']
  ];
  BB.B = {
    HAVA: 0, CIMEN: 1, TOPRAK: 2, TAS: 3, KUM: 4, KAR: 5, KUTUK: 6, YAPRAK: 7, SU: 8, TUGLA: 9, KESME: 10, KIREMIT: 11,
    CAM: 12, TAHTA: 13, MERMER: 14, TUF: 15, CAY: 16, ZEYTIN: 17, BETON: 18, ASFALT: 19, KURU: 20, SANDIK: 21,
    KOYUAHSAP: 22, BOZKIR: 23, MARDIN: 24, CINI: 25, BADANA: 26, ANAKAYA: 27, KERPIC: 28, KURSUN: 29, GOVDE: 30, KAYA: 31
  };
  // Kırma süresi (saniye) – yumuşak bloklar hızlı, taş türleri yavaş kırılır
  BB.KIRMA = (b) => {
    const B = BB.B;
    if (b === B.YAPRAK || b === B.CAY || b === B.ZEYTIN || b === B.CAM) return 0.15;
    if (b === B.CIMEN || b === B.TOPRAK || b === B.KUM || b === B.KAR || b === B.BOZKIR || b === B.KURU) return 0.3;
    if (b === B.KUTUK || b === B.TAHTA || b === B.KOYUAHSAP || b === B.SANDIK || b === B.KERPIC) return 0.5;
    if (b === B.BETON || b === B.KESME || b === B.MARDIN || b === B.MERMER) return 1.0;
    return 0.7;
  };
  // Kırılınca envantere düşen blok
  BB.DUSEN = (b) => {
    const B = BB.B;
    if (b === B.CIMEN || b === B.BOZKIR) return B.TOPRAK;
    if (b === B.CAY || b === B.ZEYTIN) return B.YAPRAK;
    if (b === B.CAM) return 0;
    return b;
  };

  BB.atlasOlustur = function () {
    const c = document.createElement('canvas');
    c.width = c.height = TS * N;
    const g = c.getContext('2d');
    const img = g.createImageData(c.width, c.height);
    const d = img.data;
    const r = BB.rng(1923);
    const cl = v => Math.max(0, Math.min(255, Math.round(v)));
    const nz = (b, v) => { const k = (r() * 2 - 1) * v; return [cl(b[0] + k), cl(b[1] + k), cl(b[2] + k), 255]; };
    const BOS = [0, 0, 0, 0];
    const toprak = () => (r() < 0.06 ? nz([100, 80, 60], 6) : nz([122, 96, 72], 9));
    const tahta = (x, y) => {
      const sira = Math.floor(y / 4);
      if (y % 4 === 3) return nz([110, 85, 55], 6);
      if (x === (sira * 5 + 3) % 16) return nz([120, 92, 60], 5);
      return nz([172, 136, 86], 10);
    };
    const P = {
      cimen_ust: (x, y) => nz([98 + Math.sin(x * 0.7 + y * 0.4) * 6, 130 + Math.cos(y * 0.6) * 6, 58], 4),
      cimen_yan: (x, y) => (y < 3 || (y === 3 && r() < 0.5) ? nz([98, 130, 58], 9) : toprak()),
      toprak: () => toprak(),
      tas: () => (r() < 0.1 ? nz([108, 106, 100], 6) : nz([130, 127, 120], 8)),
      kum: () => nz([206, 192, 150], 6),
      kar: () => nz([242, 246, 250], 5),
      kar_yan: (x, y) => (y < 4 || (y === 4 && r() < 0.5) ? nz([242, 246, 250], 5) : toprak()),
      kutuk_yan: (x) => { const s = x % 4 === 0 ? -25 : 0; return nz([105 + s, 80 + s, 50 + s], 10); },
      kutuk_ust: (x, y) => {
        const dd = Math.hypot(x - 7.5, y - 7.5);
        if (dd > 7) return nz([90, 70, 45], 8);
        return Math.floor(dd) % 2 ? nz([165, 132, 88], 6) : nz([140, 108, 70], 6);
      },
      yaprak: () => (r() < 0.15 ? BOS : nz([58, 120, 42], 22)),
      su: () => { const c = nz([45, 105, 200], 12); c[3] = 175; return c; },
      tugla: (x, y) => {
        const off = (Math.floor(y / 4) % 2) * 4;
        return (y % 4 === 3 || (x + off) % 8 === 7) ? nz([200, 195, 185], 6) : nz([165, 72, 55], 14);
      },
      kesme: (x, y) => {
        const off = (Math.floor(y / 8) % 2) * 8;
        return (y % 8 === 7 || (x + off) % 16 === 15) ? nz([150, 140, 125], 5) : nz([192, 182, 160], 10);
      },
      kiremit: (x, y) => nz(y % 4 === 3 ? [140, 62, 42] : [176, 78, 52], 5),
      kiremit_eski: (x, y) => {
        const l = y % 4, off = (Math.floor(y / 4) % 2) * 2, h = (x + off) % 4;
        const s = l === 3 ? -40 : (h === 0 ? -20 : 0);
        return nz([185 + s, 85 + s * 0.6, 55 + s * 0.4], 10);
      },
      cam: (x, y) => {
        if (x === 0 || y === 0 || x === 15 || y === 15) return [210, 220, 230, 255];
        if (x + y === 10 || x + y === 11) return [255, 255, 255, 120];
        return [190, 220, 240, 60];
      },
      tahta: tahta,
      mermer: (x, y) => (Math.abs(Math.sin(x * 0.6 + y * 0.35 + Math.sin(y * 0.5) * 2)) < 0.12 ? [190, 190, 195, 255] : nz([236, 233, 226], 5)),
      tuf: (x, y) => nz(Math.floor(y / 3) % 2 ? [214, 180, 140] : [200, 165, 128], 8),
      cay: () => (r() < 0.1 ? BOS : (r() < 0.2 ? nz([110, 190, 70], 10) : nz([60, 140, 45], 15))),
      zeytin: () => (r() < 0.2 ? BOS : nz([125, 145, 100], 18)),
      beton: () => nz([162, 162, 160], 6),
      asfalt: () => nz([58, 58, 62], 8),
      kuru: (x, y) => (r() < 0.05 || (x * 3 + y * 5) % 17 === 0 ? [110, 85, 60, 255] : nz([170, 135, 95], 10)),
      sandik_yan: (x, y) => {
        if (x < 1 || x > 14 || y < 1 || y > 14 || y === 5) return [70, 45, 25, 255];
        if (x >= 7 && x <= 8 && y >= 6 && y <= 9) return [220, 180, 60, 255];
        return tahta(x, y);
      },
      sandik_ust: (x, y) => (x < 1 || x > 14 || y < 1 || y > 14 ? [70, 45, 25, 255] : tahta(x, y)),
      koyu_ahsap: (x) => (x % 4 === 3 ? nz([60, 40, 25], 5) : nz([98, 66, 40], 10)),
      kuruot_ust: () => nz([164, 152, 96], 9),
      kuruot_yan: (x, y) => (y < 3 || (y === 3 && r() < 0.5) ? nz([172, 165, 92], 16) : toprak()),
      mardin: (x, y) => {
        const off = (Math.floor(y / 8) % 2) * 8;
        return (y % 8 === 7 || (x + off) % 16 === 15) ? [185, 160, 115, 255] : nz([222, 196, 145], 9);
      },
      cini: (x, y) => {
        if (x < 1 || x > 14 || y < 1 || y > 14) return [40, 160, 170, 255];
        const dd = Math.hypot(x - 7.5, y - 7.5);
        if (dd < 1.5) return [200, 40, 40, 255];
        if ((dd > 4 && dd < 5.5) || (Math.abs(x - 7.5) < 1 && dd < 4) || (Math.abs(y - 7.5) < 1 && dd < 4)) return [30, 70, 170, 255];
        return [245, 245, 240, 255];
      },
      badana: () => nz([238, 235, 226], 5),
      anakaya: () => nz([55, 55, 58], 22),
      kerpic: (x, y) => {
        const off = (Math.floor(y / 5) % 2) * 6;
        if (y % 5 === 4 || (x + off) % 12 === 11) return [140, 110, 80, 255];
        if (r() < 0.06) return [205, 185, 120, 255];
        return nz([178, 142, 102], 8);
      },
      kursun: (x) => (x % 4 === 0 ? [95, 100, 110, 255] : nz([125, 130, 140], 6)),
      yaprak_duz: (x, y) => nz([60 + y, 96 + y, 44], 5),
      cam_yaprak: (x, y) => nz([40 + y * 0.6, 74 + y, 46], 5),
      zeytin_duz: (x, y) => nz([108 + y, 124 + y, 88], 5),
      govde: (x) => nz(x % 5 === 0 ? [72, 56, 40] : [92, 72, 52], 4),
      cali_duz: (x, y) => nz([66 + y, 108 + y, 48], 6)
    };
    // Döşenebilir (kenarları birleşen) değer gürültüsü
    const tn = (u, v, f, tohum) => {
      const x = u * f, y = v * f, xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
      const h = (a, b) => { a = ((a % f) + f) % f; b = ((b % f) + f) % f; let n = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(tohum, 144665); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967295; };
      const s = t => t * t * (3 - 2 * t), sx = s(xf), sy = s(yf);
      const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
      return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
    };
    const fbm = (u, v, t) => 0.45 * tn(u, v, 4, t) + 0.27 * tn(u, v, 8, t + 1) + 0.17 * tn(u, v, 16, t + 2) + 0.11 * tn(u, v, 32, t + 3);
    const kar_ = (a, b, t) => [cl(a[0] + (b[0] - a[0]) * t), cl(a[1] + (b[1] - a[1]) * t), cl(a[2] + (b[2] - a[2]) * t), 255];
    const zemin = (a, b, t) => (u, v) => { const n = fbm(u, v, t); const k = kar_(a, b, n); const g = (tn(u, v, 64, t + 9) - 0.5) * 10; return [cl(k[0] + g), cl(k[1] + g), cl(k[2] + g), 255]; };
    const harc = (u, v, satir, sutun, kalin, tas, harcR, t) => {
      const r2 = v * satir, ri = Math.floor(r2), off = (ri % 2) * 0.5, c2 = u * sutun + off, ci = Math.floor(c2);
      if (r2 - ri < kalin || c2 - ci < kalin * satir / sutun * 1.2) return harcR.concat(255);
      const hv = tn((ci % sutun) / sutun + 0.01, ri / satir + 0.01, 64, t) * 0.25 - 0.12, n = fbm(u, v, t) * 0.18;
      return [cl(tas[0] * (1 + hv + n - 0.08)), cl(tas[1] * (1 + hv + n - 0.08)), cl(tas[2] * (1 + hv + n - 0.08)), 255];
    };
    const P2 = {
      cimen_ust: zemin([68, 100, 42], [132, 156, 74], 11),
      kuruot_ust: zemin([142, 130, 82], [190, 176, 114], 12),
      toprak: zemin([96, 76, 56], [146, 116, 84], 13),
      kum: zemin([190, 176, 134], [226, 212, 172], 14),
      kar: zemin([222, 230, 238], [252, 253, 255], 15),
      kuru: zemin([146, 114, 80], [186, 152, 110], 16),
      asfalt: zemin([48, 50, 54], [74, 76, 80], 17),
      tas: (u, v) => { const n = fbm(u, v, 18), c = Math.abs(tn(u, v, 8, 19) - 0.5) < 0.025 ? -35 : 0; const k = kar_([104, 102, 98], [164, 160, 152], n); return [cl(k[0] + c), cl(k[1] + c), cl(k[2] + c), 255]; },
      yol: (u, v) => {
        const k = zemin([50, 52, 56], [72, 74, 78], 20)(u, v);
        if (Math.abs(u - 0.5) < 0.025 && (v % 0.5) < 0.28) return [214, 206, 180, 255];
        if (u < 0.04 || u > 0.96) return [190, 188, 180, 255];
        return k;
      },
      pist: (u, v) => {
        const k = zemin([140, 140, 138], [168, 168, 164], 21)(u, v);
        const x = u - 0.5, y = v - 0.5, r = Math.hypot(x, y);
        if (r > 0.38 && r < 0.42) return [230, 190, 40, 255];
        if ((Math.abs(x + 0.12) < 0.03 || Math.abs(x - 0.12) < 0.03) && Math.abs(y) < 0.2) return [240, 240, 236, 255];
        if (Math.abs(y) < 0.025 && Math.abs(x) < 0.12) return [240, 240, 236, 255];
        return k;
      },
      badana: (u, v) => { const n = fbm(u, v, 22); return kar_([214, 208, 196], [238, 234, 226], n); },
      beton: (u, v) => { const n = fbm(u, v, 23) * 0.8 + tn(u * 0.2, v, 32, 24) * 0.2; return kar_([136, 136, 134], [172, 172, 168], n); },
      tugla: (u, v) => harc(u, v, 8, 4, 0.12, [156, 70, 50], [186, 180, 168], 25),
      kesme: (u, v) => harc(u, v, 4, 2, 0.05, [190, 180, 158], [150, 142, 126], 26),
      mardin: (u, v) => harc(u, v, 4, 2, 0.05, [218, 194, 144], [182, 158, 114], 27),
      kerpic: (u, v) => harc(u, v, 5, 2, 0.06, [178, 142, 102], [140, 112, 82], 28),
      koyu_ahsap: (u, v) => { const p = Math.floor(u * 4), f = u * 4 - p; if (f < 0.05) return [40, 28, 18, 255]; const g = Math.sin(v * 40 + tn(u, v, 8, 30) * 6) * 0.06, k = tn(p / 4, 0, 4, 31) * 0.2; return [cl(96 * (1 + g + k - 0.1)), cl(66 * (1 + g + k - 0.1)), cl(42 * (1 + g + k - 0.1)), 255]; },
      tahta: (u, v) => { const p = Math.floor(v * 4), f = v * 4 - p; if (f < 0.05) return [96, 70, 44, 255]; const g = Math.sin(u * 40 + tn(u, v, 8, 32) * 6) * 0.06, k = tn(0, p / 4, 4, 33) * 0.2; return [cl(170 * (1 + g + k - 0.1)), cl(134 * (1 + g + k - 0.1)), cl(88 * (1 + g + k - 0.1)), 255]; },
      kiremit: (u, v) => { const r2 = v * 6, f = r2 - Math.floor(r2), s = 0.72 + 0.28 * Math.sin(f * Math.PI), c = (u * 8 + (Math.floor(r2) % 2) * 0.5) % 1 < 0.06 ? 0.8 : 1, n = fbm(u, v, 34) * 0.15; return [cl(170 * s * c * (1 + n)), cl(76 * s * c * (1 + n)), cl(50 * s * c * (1 + n)), 255]; },
      cam: (u, v) => { if (u < 0.06 || v < 0.06 || u > 0.94 || v > 0.94 || Math.abs(u - 0.5) < 0.02) return [226, 228, 230, 255]; const t = v * 0.6 + (Math.abs(u - v) < 0.08 ? 0.35 : 0); return kar_([96, 130, 160], [190, 214, 230], t).slice(0, 3).concat(150); },
      yaprak_duz: zemin([46, 82, 36], [86, 124, 54], 35),
      cam_yaprak: zemin([30, 62, 38], [62, 98, 54], 36),
      cali_duz: zemin([56, 94, 40], [98, 136, 62], 37),
      zeytin_duz: zemin([96, 112, 78], [140, 152, 110], 38),
      govde: (u, v) => { const n = tn(u, v * 0.25, 16, 39); return kar_([62, 46, 32], [104, 82, 58], n); },
      tuf: (u, v) => { const n = fbm(u, v, 40), s = Math.sin(v * 14 + n * 4) * 0.06; const k = kar_([196, 162, 124], [228, 196, 156], n); return [cl(k[0] * (1 + s)), cl(k[1] * (1 + s)), cl(k[2] * (1 + s)), 255]; },
      mermer: (u, v) => { const n = fbm(u, v, 41), vein = Math.abs(Math.sin((u + n * 0.6) * 9)) < 0.05 ? -40 : 0; return [cl(234 + vein), cl(231 + vein), cl(224 + vein), 255]; },
      su: (u, v) => { const n = fbm(u, v, 42); return kar_([30, 84, 150], [60, 120, 180], n).slice(0, 3).concat(185); },
      kursun: (u, v) => { if ((u * 6) % 1 < 0.06) return [92, 98, 108, 255]; return kar_([112, 118, 128], [138, 144, 152], fbm(u, v, 43)); }
    };
    ADLAR.forEach((ad, ti) => {
      const f = P[ad], f2 = P2[ad], k = TS / 16;
      for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
        const col = f2 ? f2((x + 0.5) / TS, (y + 0.5) / TS) : f(Math.floor(x / k), Math.floor(y / k));
        const tx = (ti % N) * TS + x, ty = Math.floor(ti / N) * TS + y;
        const o = (ty * c.width + tx) * 4;
        d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = col[3];
      }
    });
    g.putImageData(img, 0, 0);
    return c;
  };
})();
