'use strict';
// Prosedürel blok dokuları: hiçbir görsel dosyaya ihtiyaç duymadan 16x16 piksellik doku atlası üretir.
(function () {
  const TS = 16, N = 16;
  const ADLAR = ['cimen_ust', 'cimen_yan', 'toprak', 'tas', 'kum', 'kar', 'kar_yan', 'kutuk_yan', 'kutuk_ust', 'yaprak',
    'su', 'tugla', 'kesme', 'kiremit', 'cam', 'tahta', 'mermer', 'tuf', 'cay', 'zeytin', 'beton', 'asfalt', 'kuru',
    'sandik_yan', 'sandik_ust', 'koyu_ahsap', 'kuruot_ust', 'kuruot_yan', 'mardin', 'cini', 'badana', 'anakaya',
    'kerpic', 'kursun', 'yaprak_duz', 'zeytin_duz', 'govde', 'cam_yaprak', 'cali_duz'];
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
    ['Ağaç Gövdesi', 'govde', 'govde', 'govde', 5, '#2f5a26']
  ];
  BB.B = {
    HAVA: 0, CIMEN: 1, TOPRAK: 2, TAS: 3, KUM: 4, KAR: 5, KUTUK: 6, YAPRAK: 7, SU: 8, TUGLA: 9, KESME: 10, KIREMIT: 11,
    CAM: 12, TAHTA: 13, MERMER: 14, TUF: 15, CAY: 16, ZEYTIN: 17, BETON: 18, ASFALT: 19, KURU: 20, SANDIK: 21,
    KOYUAHSAP: 22, BOZKIR: 23, MARDIN: 24, CINI: 25, BADANA: 26, ANAKAYA: 27, KERPIC: 28, KURSUN: 29, GOVDE: 30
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
    ADLAR.forEach((ad, ti) => {
      const f = P[ad];
      for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) {
        const col = f(x, y);
        const tx = (ti % N) * TS + x, ty = Math.floor(ti / N) * TS + y;
        const o = (ty * c.width + tx) * 4;
        d[o] = col[0]; d[o + 1] = col[1]; d[o + 2] = col[2]; d[o + 3] = col[3];
      }
    });
    g.putImageData(img, 0, 0);
    return c;
  };
})();
