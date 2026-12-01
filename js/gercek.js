'use strict';
// Gerçek coğrafya: seçilen il/ilçenin gerçek arazisini ve yerleşimlerini oyuncunun cihazında indirir.
//  • Konum: OpenStreetMap Nominatim (ad → enlem/boylam)
//  • Yükseklik: Terrain Tiles (AWS Open Data, Terrarium biçimi, deniz derinliği dahil)
//  • Köyler, yollar, ormanlar, dereler, göller, binalar: OpenStreetMap Overpass API
// Veri © OpenStreetMap katkıda bulunanlar (ODbL). İnternet yoksa oyun üretilmiş haritaya geri döner.
(function () {
  // Her harita yaklaşık 8 km × 8 km gerçek alanı kapsar (PUBG Erangel ölçeğinde); blok başına metre harita boyutuna göre değişir
  const G = BB.Gercek = { onbellek: {}, ALAN_M: 8000, ZOOM: 12 };
  const OVERPASS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
  G.KAYNAK = 'Harita verisi © OpenStreetMap katkıda bulunanlar (ODbL) · Yükseklik: Terrain Tiles (AWS Open Data / Mapzen)';

  function zamanAsimi(ms) { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; }

  // 1) Konum bul
  G.konum = async function (kayit) {
    const anahtar = 'konum_' + kayit.tamAd;
    const kayitli = BB.depo.al(anahtar, null);
    if (kayitli) return kayitli;
    const q = kayit.il[4] ? kayit.il[1] + ', ' + kayit.il[4] + ', Türkiye' : kayit.il[1] + ', Türkiye';
    const url = 'https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=tr&accept-language=tr&q=' + encodeURIComponent(q);
    const r = await fetch(url, { signal: zamanAsimi(15000), headers: { 'Accept': 'application/json' } });
    if (!r.ok) throw new Error('Konum servisi yanıt vermedi (' + r.status + ')');
    const j = await r.json();
    if (!j.length) throw new Error('Konum bulunamadı: ' + q);
    const k = { lat: +j[0].lat, lon: +j[0].lon };
    BB.depo.koy(anahtar, k);
    return k;
  };

  // Web Mercator piksel dönüşümleri
  const pikselX = (lon, z) => (lon + 180) / 360 * 256 * (1 << z);
  const pikselY = (lat, z) => { const r = lat * Math.PI / 180; return (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * 256 * (1 << z); };

  function karoYukle(z, x, y) {
    return new Promise((coz, red) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      const t = setTimeout(() => red(new Error('Yükseklik verisi zaman aşımı')), 20000);
      img.onload = () => {
        clearTimeout(t);
        try {
          const c = document.createElement('canvas'); c.width = c.height = 256;
          const g = c.getContext('2d'); g.drawImage(img, 0, 0);
          const d = g.getImageData(0, 0, 256, 256).data, e = new Float32Array(256 * 256);
          for (let i = 0; i < e.length; i++) e[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768;
          coz(e);
        } catch (err) { red(new Error('Yükseklik verisi okunamadı')); }
      };
      img.onerror = () => { clearTimeout(t); red(new Error('Yükseklik verisi indirilemedi')); };
      img.src = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/' + z + '/' + x + '/' + y + '.png';
    });
  }

  // 2) Yükseklik ızgarası (metre)
  G.yukseklik = async function (k, S, olcek) {
    const z = G.ZOOM, yari = S * olcek / 2;
    const dLat = yari / 111320, dLon = yari / (111320 * Math.cos(k.lat * Math.PI / 180));
    const kuzey = k.lat + dLat, guney = k.lat - dLat, bati = k.lon - dLon, dogu = k.lon + dLon;
    const tx0 = Math.floor(pikselX(bati, z) / 256), tx1 = Math.floor(pikselX(dogu, z) / 256);
    const ty0 = Math.floor(pikselY(kuzey, z) / 256), ty1 = Math.floor(pikselY(guney, z) / 256);
    const karolar = {};
    const isler = [];
    for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) isler.push(karoYukle(z, tx, ty).then(e => { karolar[tx + '_' + ty] = e; }));
    await Promise.all(isler);
    const piks = (gx, gy) => {
      const tx = Math.floor(gx / 256), ty = Math.floor(gy / 256), t = karolar[tx + '_' + ty];
      if (!t) return 0;
      return t[(gy - ty * 256) * 256 + (gx - tx * 256)];
    };
    const yuk = new Float32Array(S * S);
    for (let zz = 0; zz < S; zz++) for (let x = 0; x < S; x++) {
      const lat = kuzey - (zz + 0.5) / S * 2 * dLat, lon = bati + (x + 0.5) / S * 2 * dLon;
      const px = pikselX(lon, z) - 0.5, py = pikselY(lat, z) - 0.5;
      const x0 = Math.floor(px), y0 = Math.floor(py), fx = px - x0, fy = py - y0;
      yuk[zz * S + x] = (piks(x0, y0) * (1 - fx) + piks(x0 + 1, y0) * fx) * (1 - fy) + (piks(x0, y0 + 1) * (1 - fx) + piks(x0 + 1, y0 + 1) * fx) * fy;
    }
    return { yuk, kutu: { kuzey, guney, bati, dogu } };
  };

  // 3) OpenStreetMap nesneleri
  G.osm = async function (kutu) {
    const b = [kutu.guney, kutu.bati, kutu.kuzey, kutu.dogu].map(v => v.toFixed(5)).join(',');
    const q = '[out:json][timeout:40];(' +
      'node["place"~"^(city|town|village|hamlet|suburb|neighbourhood|quarter)$"](' + b + ');' +
      'way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|track)$"](' + b + ');' +
      'way["landuse"~"^(forest|orchard)$"](' + b + ');' +
      'way["natural"~"^(wood|water)$"](' + b + ');' +
      'way["waterway"~"^(river|stream|canal)$"](' + b + ');' +
      ');out geom qt;way["building"](' + b + ');out center qt 4000;';
    let son;
    for (const u of OVERPASS) {
      try {
        const r = await fetch(u + '?data=' + encodeURIComponent(q), { signal: zamanAsimi(45000) });
        if (!r.ok) { son = new Error('Overpass ' + r.status); continue; }
        return await r.json();
      } catch (e) { son = e; }
    }
    throw son || new Error('OpenStreetMap verisi alınamadı');
  };

  // Rasterleştirme yardımcıları
  function cizgi(maske, S, a, b, deger, kalinlik) {
    let x0 = Math.round(a[0]), z0 = Math.round(a[1]); const x1 = Math.round(b[0]), z1 = Math.round(b[1]);
    const dx = Math.abs(x1 - x0), dz = -Math.abs(z1 - z0), sx = x0 < x1 ? 1 : -1, sz = z0 < z1 ? 1 : -1;
    let e = dx + dz, guvenlik = 0;
    while (guvenlik++ < 4000) {
      for (let oz = 0; oz < kalinlik; oz++) for (let ox = 0; ox < kalinlik; ox++) {
        const x = x0 + ox, z = z0 + oz;
        if (x >= 0 && z >= 0 && x < S && z < S && (maske[z * S + x] === 0 || deger < maske[z * S + x])) maske[z * S + x] = deger;
      }
      if (x0 === x1 && z0 === z1) break;
      const e2 = 2 * e;
      if (e2 >= dz) { e += dz; x0 += sx; }
      if (e2 <= dx) { e += dx; z0 += sz; }
    }
  }
  function cokgen(maske, S, p, deger) {
    let x0 = S, x1 = 0, z0 = S, z1 = 0;
    for (const [x, z] of p) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    x0 = Math.max(0, Math.floor(x0)); z0 = Math.max(0, Math.floor(z0)); x1 = Math.min(S - 1, Math.ceil(x1)); z1 = Math.min(S - 1, Math.ceil(z1));
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
      const px = x + 0.5, pz = z + 0.5; let ic = false;
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const [xi, zi] = p[i], [xj, zj] = p[j];
        if ((zi > pz) !== (zj > pz) && px < (xj - xi) * (pz - zi) / (zj - zi) + xi) ic = !ic;
      }
      if (ic) maske[z * S + x] = deger;
    }
  }

  // Ana giriş: veriyi indirip oyun ızgarasına çevirir
  G.hazirla = async function (kayit, S, haber) {
    const anahtar = kayit.tamAd + '_' + S;
    if (G.onbellek[anahtar]) return G.onbellek[anahtar];
    const olcek = Math.round(G.ALAN_M / S);
    haber('Gerçek konum bulunuyor…');
    const k = await G.konum(kayit);
    haber('Uydu yükseklik verisi indiriliyor…');
    const { yuk, kutu } = await G.yukseklik(k, S, olcek);
    haber('Köyler, yollar ve ormanlar indiriliyor (OpenStreetMap)…');
    let osm = null, osmHata = null;
    try { osm = await G.osm(kutu); } catch (e) { osmHata = e.message || String(e); }
    haber('Gerçek arazi kuruluyor…');
    // Yükseklik → blok yüksekliği
    const H = 64, SU = 14, tavan = H - 14;
    let emin = Infinity, emax = -Infinity, deniz = false;
    for (const e of yuk) { if (e <= 0) deniz = true; else { emin = Math.min(emin, e); emax = Math.max(emax, e); } }
    if (!isFinite(emin)) { emin = 0; emax = 1; }
    const taban = deniz ? 0 : emin;
    // Gerçek oranlar: dikey ölçek yatayla aynı (sığmazsa sıkıştırılır)
    const dikey = Math.max(olcek, (emax - taban) / (tavan - SU - 3));
    const hm = new Float32Array(S * S);
    for (let i = 0; i < S * S; i++) {
      const e = yuk[i];
      hm[i] = e <= 0 ? SU - 1 + Math.max(-8, e / 8) : Math.min(tavan, SU + 1.05 + (e - taban) / dikey);
    }
    // OSM → ızgara
    const enlemBoy = (lat, lon) => [(lon - kutu.bati) / (kutu.dogu - kutu.bati) * S, (kutu.kuzey - lat) / (kutu.kuzey - kutu.guney) * S];
    const su = new Uint8Array(S * S), yol = new Uint8Array(S * S), orman = new Uint8Array(S * S), bina = new Uint16Array(S * S);
    const yerler = [], yolCizgileri = [];
    if (osm && osm.elements) {
      for (const el of osm.elements) {
        const t = el.tags || {};
        if (el.type === 'node' && t.place && t.name) {
          const [x, z] = enlemBoy(el.lat, el.lon);
          if (x >= 2 && z >= 2 && x < S - 2 && z < S - 2) yerler.push({ ad: t.name, x, z, tur: t.place });
          continue;
        }
        if (el.type !== 'way') continue;
        if (t.building && el.center) {
          const [x, z] = enlemBoy(el.center.lat, el.center.lon);
          const xi = Math.floor(x), zi = Math.floor(z);
          if (xi >= 0 && zi >= 0 && xi < S && zi < S) bina[zi * S + xi]++;
          continue;
        }
        if (!el.geometry) continue;
        const p = el.geometry.map(g => enlemBoy(g.lat, g.lon));
        if (t.highway) {
          // Ölçeğe göre yol seçimi: ana yollar hep, ara yollar yalnızca daha ayrıntılı haritalarda
          const hw = t.highway;
          let w = 0, tile = 'yol';
          if (/^(motorway|trunk|primary)$/.test(hw)) w = 4.2;
          else if (hw === 'secondary') w = 3.6;
          else if (hw === 'tertiary') w = olcek <= 36 ? 3 : 0;
          else if (/^(residential|unclassified)$/.test(hw)) w = olcek <= 26 ? 2.4 : 0;
          else if (hw === 'track') { w = olcek <= 32 ? 2 : 0; tile = 'toprak'; }
          if (!w) continue;
          yolCizgileri.push({ p, w, tile });
          for (let i = 1; i < p.length; i++) cizgi(yol, S, p[i - 1], p[i], 1, 1);
        } else if (t.waterway) {
          for (let i = 1; i < p.length; i++) cizgi(su, S, p[i - 1], p[i], 2, t.waterway === 'river' ? 2 : 1);
        } else if (t.natural === 'water') cokgen(su, S, p, 1);
        else if (t.landuse === 'forest' || t.natural === 'wood') cokgen(orman, S, p, 1);
        else if (t.landuse === 'orchard') cokgen(orman, S, p, 2);
      }
    }
    // Yerleşim adlarını önem sırasına göre sınırla
    const SIRA = { city: 0, town: 1, suburb: 2, village: 3, quarter: 4, neighbourhood: 5, hamlet: 6 };
    yerler.sort((a, b) => SIRA[a.tur] - SIRA[b.tur]);
    const veri = {
      S, olcek, dikey, hm, su, yol, yolCizgileri, orman, bina, yerler: yerler.slice(0, 40), merkez: k, kutu,
      osmVar: !!osm, osmHata, kaynak: G.KAYNAK
    };
    G.onbellek[anahtar] = veri;
    return veri;
  };
})();
