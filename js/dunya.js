'use strict';
// Blok dünyası: il/bölge profiline göre harita üretimi, parça (chunk) ağı, ışın izleme, patlama hasarı.
(function () {
  const B = BB.B;
  let S = 160; const H = 64, SU = 14, CH = 16; // S harita boyutuna göre değişir (tek dünya etkin)

  // Büyüyebilen Float32 tampon (her parça inşasında yeniden kullanılır)
  class Tampon {
    constructor() { this.a = new Float32Array(6 * 6 * 4096); this.n = 0; }
    ekle(x, y, z, u, v, s) {
      if (this.n + 6 > this.a.length) { const b = new Float32Array(this.a.length * 2); b.set(this.a); this.a = b; }
      const a = this.a; let n = this.n;
      a[n++] = x; a[n++] = y; a[n++] = z; a[n++] = u; a[n++] = v; a[n++] = s; this.n = n;
    }
    bitir() { return this.a.subarray(0, this.n); }
  }
  const TO = new Tampon(), TT = new Tampon();

  const YON = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const KOSE = [
    [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]],
    [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]],
    [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]],
    [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]],
    [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]],
    [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]
  ];
  const UVK = [[0, 1], [1, 1], [1, 0], [0, 0]];
  const PAY = [0.8, 0.8, 1, 0.55, 0.7, 0.7];
  const AOK = [0.45, 0.65, 0.82, 1];
  const EPS = 0.75 / 1024, US = 1 / 16;
  // Yumuşatılan doğal zemin blokları (PUBG tarzı eğimli arazi)
  const DOGAL = new Uint8Array(64);
  [B.CIMEN, B.TOPRAK, B.KUM, B.KAR, B.BOZKIR, B.KURU, B.TAS, B.ASFALT].forEach(b => { DOGAL[b] = 1; });
  BB.DOGAL = DOGAL;
  const ISIK = (() => { const l = Math.hypot(0.4, 0.85, 0.35); return [0.4 / l, 0.85 / l, 0.35 / l]; })();

  const STIL = {
    ahsap: { duvar: B.KOYUAHSAP, kose: B.KOYUAHSAP, taban: B.TAS, cati: 'kiremit' },
    tugla: { duvar: B.TUGLA, kose: B.KESME, taban: B.KESME, cati: 'kiremit' },
    beyaz: { duvar: B.BADANA, kose: B.BADANA, taban: B.TAS, cati: 'kiremit' },
    kerpic: { duvar: B.KERPIC, kose: B.KERPIC, taban: B.TAS, cati: 'duz', catiBlok: B.TOPRAK },
    tas_dogu: { duvar: B.KESME, kose: B.TAS, taban: B.TAS, cati: 'duz', catiBlok: B.KESME },
    tas_gd: { duvar: B.MARDIN, kose: B.MARDIN, taban: B.MARDIN, cati: 'duz', catiBlok: B.MARDIN },
    modern: { duvar: B.BETON, kose: B.BETON, taban: B.BETON, cati: 'duz', catiBlok: B.BETON }
  };

  class Dunya {
    constructor(boyut) { this.boyutla(boyut || 160); }
    boyutla(boy) {
      if (this.parcalar && BB.R && BB.R.gl) this.parcalar.forEach(p => BB.R.parcaSil(p));
      S = boy;
      this.S = S; this.H = H; this.SU = SU; this.CH = CH;
      this.v = new Uint8Array(S * S * H);
      this.ust = new Uint8Array(S * S);
      this.zem = new Uint8Array(S * S); // doğal zeminin üst yüzeyi (en üst doğal blok + 1)
      this.hf = new Float32Array(S * S); // pürüzsüz arazi yüzeyinin yüksekliği (PUBG tarzı yüzey ağı)
      this.bozuk = new Uint8Array(S * S); // kazılmış / üzerine yapı kurulmuş sütunlar blok olarak çizilir
      this.dolu = new Uint8Array(S * S);
      this.parcalar = [];
      const n = S / CH;
      for (let cz = 0; cz < n; cz++) for (let cx = 0; cx < n; cx++) this.parcalar.push({ cx, cz, kirli: true, nO: 0, nT: 0 });
    }
    al(x, y, z) {
      if (y < 0) return B.ANAKAYA;
      if (x < 0 || z < 0 || x >= S || z >= S || y >= H) return 0;
      return this.v[(y * S + z) * S + x];
    }
    koy(x, y, z, b) {
      if (x < 0 || z < 0 || x >= S || z >= S || y < 0 || y >= H) return;
      this.v[(y * S + z) * S + x] = b;
    }
    // Çarpışma için katı mı? (harita kenarı görünmez duvar)
    kati(x, y, z) {
      x = Math.floor(x); y = Math.floor(y); z = Math.floor(z);
      if (x < 0 || z < 0 || x >= S || z >= S) return true;
      if (y < 0) return true;
      if (y >= H) return false;
      const t = BB.BLOK[this.v[(y * S + z) * S + x]][4];
      return t === 1 || t === 2 || t === 3 || t === 5;
    }
    suMu(x, y, z) { return this.al(Math.floor(x), Math.floor(y), Math.floor(z)) === B.SU; }
    kutuDoldur(x0, y0, z0, x1, y1, z1, b) {
      for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) this.koy(x, y, z, b);
    }
    // Sütundaki en üst katı (opak/su) blok
    zemin(x, z) {
      for (let y = H - 1; y >= 0; y--) { const t = BB.BLOK[this.al(x, y, z)][4]; if (t === 1 || t === 4 || t === 5) return y; }
      return 0;
    }
    ustGuncelle() { for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) this.ust[z * S + x] = this.zemin(x, z); }

    // ---------------- HARİTA ÜRETİMİ ----------------
    uret(il, bolge, boyut, gercek) {
      if (boyut && boyut !== this.S) this.boyutla(boyut);
      S = this.S;
      const af = (S * S) / (160 * 160); this.af = af;
      this.gercek = gercek && gercek.S === S ? gercek : null;
      this.il = il; this.bolge = bolge;
      const f = {}; il[2].forEach(k => { f[k] = 1; }); this.f = f;
      const P = bolge.profil; this.P = P;
      const seed = BB.hash(il[1] + '-' + il[0]);
      const r = BB.rng(seed); this.r = r;
      const nz = new BB.Gurultu(seed);
      this.v.fill(0); this.dolu.fill(0);
      this.loot = []; this.sandiklar = []; this.yerler = []; this.gizli = null; this.agaclar = []; this.catilar = []; this.binalar = []; this.mdl = {}; this.yolCizgileri = []; this.pistler = []; this.bozuk.fill(0);
      this.renkGur = new BB.Gurultu(seed ^ 77);

      let amp = P.genlik, base = P.taban; const sc = P.olcek;
      if (f.dag) amp *= 1.35;
      if (f.ova) amp *= 0.35;
      const kenar = [];
      if (f.sahil || f.yarimada) {
        const k = Math.floor(r() * 4); kenar.push(k);
        if (f.yarimada) { kenar.push((k + 1) % 4); kenar.push((k + 3) % 4); }
      }
      this.kenar = kenar;
      const gx = S * 0.5 + (r() - 0.5) * S * 0.2, gz = S * 0.5 + (r() - 0.5) * S * 0.2, gR = S * (0.13 + r() * 0.06);
      const nehirZ = S * (0.25 + r() * 0.5), kanyonX = S * (0.3 + r() * 0.4), faz = r() * 10;
      this.nehirZ = nehirZ; this.faz = faz;
      const hm = new Float32Array(S * S);
      for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) {
        const n = nz.f2(x * sc, z * sc, 4);
        let h = base + (n - 0.4) * amp * 1.6 + (nz.n2(x * 0.11 + 50, z * 0.11 + 50) - 0.5) * 0.8;
        if (h < SU + 1.5) h = SU + 1.5;
        if (f.kanyon) {
          const cx = kanyonX + Math.sin(z * 0.045 + faz) * 12, d = Math.abs(x - cx);
          h += 7;
          if (d < 3.5) h = SU - 2; else if (d < 7) h = BB.lerp(SU - 2, h, (d - 3.5) / 3.5);
        }
        if (f.nehir) { const cz = nehirZ + Math.sin(x * 0.04 + faz) * 14; h = BB.lerp(SU - 3, h, BB.smooth(2.5, 8, Math.abs(z - cz))); }
        if (f.gol) { const d = Math.hypot(x - gx, z - gz) + (nz.n2(x * 0.08, z * 0.08) - 0.5) * 10; h = BB.lerp(SU - 5, h, BB.smooth(gR * 0.7, gR * 1.25, d)); }
        if (f.bogaz) { const cx = S * 0.5 + Math.sin(z * 0.035 + faz) * 14; h = BB.lerp(SU - 7, h, BB.smooth(7, 17, Math.abs(x - cx))); }
        for (const k of kenar) {
          const d = k === 0 ? z : k === 1 ? S - 1 - x : k === 2 ? S - 1 - z : x;
          const dd = d + (nz.n2(x * 0.06 + 9, z * 0.06 + 9) - 0.5) * 16;
          h = BB.lerp(SU - 6, h, BB.smooth(S * 0.1, S * 0.26, dd));
        }
        hm[z * S + x] = Math.max(3, Math.min(H - 14, h));
      }
      // Arazi yumuşatma: engebeyi azaltan iki geçişli bulanıklaştırma (kanyon ve kıyılar korunur)
      const tmp = new Float32Array(S * S);
      for (let gecis = 0; gecis < 2; gecis++) {
        for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) {
          let t = 0; for (let d = -2; d <= 2; d++) t += hm[z * S + BB.clamp(x + d, 0, S - 1)]; tmp[z * S + x] = t / 5;
        }
        for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) {
          let t = 0; for (let d = -2; d <= 2; d++) t += tmp[BB.clamp(z + d, 0, S - 1) * S + x]; hm[z * S + x] = t / 5;
        }
      }
      // Gerçek coğrafya: uydu yükseklik verisi üretilmiş arazinin yerine geçer
      if (this.gercek) { hm.set(this.gercek.hm); kenar.length = 0; }
      // Sütunları doldur
      const yuzeyVars = P.yuzey === 'kuruot' ? B.BOZKIR : P.yuzey === 'kuru' ? B.KURU : B.CIMEN;
      const karEsik = f.kar ? Math.min(P.karEsik, 34) : P.karEsik;
      for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) {
        const hf = hm[z * S + x], h = Math.floor(hf);
        let sl = 0;
        if (x > 0) sl = Math.max(sl, Math.abs(hf - hm[z * S + x - 1]));
        if (x < S - 1) sl = Math.max(sl, Math.abs(hf - hm[z * S + x + 1]));
        if (z > 0) sl = Math.max(sl, Math.abs(hf - hm[(z - 1) * S + x]));
        if (z < S - 1) sl = Math.max(sl, Math.abs(hf - hm[(z + 1) * S + x]));
        let yuzey = f.karli ? B.KAR : yuzeyVars;
        let alt = yuzey === B.KURU ? B.KURU : B.TOPRAK;
        if (h < SU) { yuzey = B.KUM; alt = B.KUM; }
        else if (h <= SU + 1) { yuzey = f.karli ? B.KAR : B.KUM; alt = B.KUM; }
        else if (sl >= 2.6) yuzey = B.TAS;
        if (h > karEsik && yuzey !== B.TAS) yuzey = B.KAR;
        for (let y = 0; y <= h; y++) this.koy(x, y, z, y === 0 ? B.ANAKAYA : y < h - 3 ? B.TAS : y < h ? alt : yuzey);
        for (let y = h + 1; y <= SU; y++) this.koy(x, y, z, B.SU);
        this.zem[z * S + x] = h + 1;
        this.hf[z * S + x] = hf + 0.5;
      }
      this.ustGuncelle();

      // Yapılar ve özel alanlar
      if (this.gercek) this.gercekYapilar(this.gercek);
      else {
      if (f.sehir || f.koy) this.yollar(f.sehir ? B.ASFALT : B.TOPRAK);
      if (f.bogaz) this.bogazKoprusu();
      if (f.nehir) this.nehirKoprusu();
      if (f.kale) this.kale();
      if (f.peribacasi) this.peribacalari();
      if (f.traverten) this.traverten();
      if (f.antik) this.antikKent();
      if (f.sanayi) { this.fabrika(); this.fabrika(); if (af > 1.5) this.fabrika(); }
      if (f.sehir) { this.han(); if (af > 2.5) this.han(); }
      if (f.liman && kenar.length) this.liman();
      this.evler();
      if (f.yeralti) this.yeraltiSehri();
      }
      this.gizliOda();
      this.ustGuncelle();
      this.bitkiler();
      this.ustGuncelle();
      // Rastgele açık alan ganimet noktaları
      for (let i = 0; i < Math.round(110 * af); i++) {
        const x = 4 + Math.floor(r() * (S - 8)), z = 4 + Math.floor(r() * (S - 8));
        const y = this.ust[z * S + x];
        if (this.al(x, y, z) !== B.SU) this.loot.push({ x: x + 0.5, y: y + 1, z: z + 0.5, nadir: 0 });
      }
      if (!this.gercek || !this.yerler.some(y => y.ad === il[1])) this.yerler.unshift({ ad: il[1], x: S / 2, z: S / 2, ana: true });
      // Doğal su yüzeyi seviyeleri (kıyıları pürüzsüz su düzlemiyle çizmek için)
      this.suUst = new Float32Array(S * S);
      for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) {
        const k = z * S + x; if (this.bozuk[k]) continue;
        for (let y = H - 1; y > 0; y--) { const b = this.al(x, y, z); if (!b) continue; if (b === B.SU) this.suUst[k] = y + 0.86; break; }
      }
      this.haritaResmi();
      this.parcalar.forEach(p => { p.kirli = true; });
    }

    // Gerçek coğrafya: göller/dereler, yollar, OSM binalarına göre evler, gerçek köy adları
    gercekYapilar(G) {
      const r = this.r;
      for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) {
        const k = z * S + x, h = this.zem[k] - 1;
        if (G.su[k] && h > SU) { this.koy(x, h, z, B.SU); this.koy(x, h - 1, z, B.KUM); this.dolu[k] = 1; this.hf[k] = Math.min(this.hf[k], h - 0.35); this.zem[k] = h; }
      }
      // yollar: araziyi izleyen şeritler (gerçek güzergâh)
      this.yolCizgileri = G.yolCizgileri || [];
      for (let k = 0; k < S * S; k++) if (G.yol[k]) this.dolu[k] = 1;
      this.ustGuncelle();
      const evKur = (cx, cz, sehir) => {
        const w = 5, d = 5, x0 = Math.round(cx) - 2, z0 = Math.round(cz) - 2;
        if (x0 < 3 || z0 < 3 || x0 + w > S - 3 || z0 + d > S - 3) return false;
        let mn = 999, mx = 0;
        for (let dz = 0; dz < d; dz++) for (let dx = 0; dx < w; dx++) {
          const k = (z0 + dz) * S + x0 + dx;
          if (this.dolu[k] || G.su[k]) return false;
          const h = this.ust[k]; if (h <= SU || this.al(x0 + dx, h, z0 + dz) === B.SU) return false;
          mn = Math.min(mn, h); mx = Math.max(mx, h);
        }
        if (mx - mn > 2) return false;
        const stil = sehir && r() < 0.45 ? 'modern' : this.P.stil;
        this.ev(x0, z0, w, d, mx + 1, stil, stil === 'modern' ? 2 + Math.floor(r() * 2) : (r() < 0.2 ? 2 : 1));
        return true;
      };
      // Bina yoğunluğuna göre evler (en yoğun hücrelerden başlayarak)
      const hucre = [];
      for (let i = 0; i < S * S; i++) if (G.bina[i]) hucre.push(i);
      hucre.sort((a, b) => G.bina[b] - G.bina[a]);
      const sinir = Math.round(45 * this.af);
      let n = 0;
      for (const i of hucre) { if (n >= sinir) break; if (evKur(i % S, Math.floor(i / S), G.bina[i] > 6)) n++; }
      // Gerçek köyler ve mahalleler: adlarını haritaya yaz, bina verisi yoksa birkaç ev kur
      for (const y of G.yerler) {
        this.yerler.push({ ad: y.ad, x: y.x, z: y.z, ana: y.tur === 'town' || y.tur === 'city' });
        let yakin = 0;
        for (let dz = -6; dz <= 6; dz++) for (let dx = -6; dx <= 6; dx++) {
          const x = Math.round(y.x) + dx, z = Math.round(y.z) + dz;
          if (x >= 0 && z >= 0 && x < S && z < S && G.bina[z * S + x]) yakin++;
        }
        if (yakin) continue;
        const hedef = y.tur === 'town' || y.tur === 'city' ? 8 : y.tur === 'village' ? 3 : 2;
        for (let t = 0, kurulan = 0; t < 30 && kurulan < hedef; t++) if (evKur(y.x + (r() - 0.5) * 16, y.z + (r() - 0.5) * 16, false)) kurulan++;
      }
    }

    yerBul(w, d, tol, deneme, kenarPay) {
      const r = this.r, kp = kenarPay || 8;
      for (let t = 0; t < deneme; t++) {
        const x = kp + Math.floor(r() * (S - 2 * kp - w)), z = kp + Math.floor(r() * (S - 2 * kp - d));
        let mn = 999, mx = 0, ok = true;
        for (let dz = 0; dz < d && ok; dz++) for (let dx = 0; dx < w; dx++) {
          const k = (z + dz) * S + x + dx;
          if (this.dolu[k]) { ok = false; break; }
          const h = this.ust[k];
          if (h <= SU || this.al(x + dx, h, z + dz) === B.SU) { ok = false; break; }
          if (h < mn) mn = h; if (h > mx) mx = h;
        }
        if (ok && mx - mn <= tol) return { x, z, y: mx, mn };
      }
      return null;
    }
    isaretle(x, z, w, d, pay, bozma) {
      const p = pay || 0;
      for (let dz = -p; dz < d + p; dz++) for (let dx = -p; dx < w + p; dx++) {
        const xx = x + dx, zz = z + dz;
        if (xx >= 0 && zz >= 0 && xx < S && zz < S) {
          this.dolu[zz * S + xx] = 1;
          if (!bozma && dx >= 0 && dz >= 0 && dx < w && dz < d) this.bozuk[zz * S + xx] = 1;
        }
      }
    }
    // PUBG'deki gibi sandık bloğu yok: değerli ganimet yere bırakılır
    sandikKoy(x, y, z, nadir) {
      this.loot.push({ x: x + 0.5, y, z: z + 0.5, nadir: Math.min(2, (nadir || 0) + 1) });
    }

    yollar(blok) {
      // Yollar blok değil, araziyi izleyen asfalt/toprak şeritlerdir (PUBG tarzı)
      const c = (S >> 1) + 0.5, gen = blok === B.ASFALT ? 4 : 2.6;
      this.yolCizgileri.push({ p: [[4, c], [S - 4, c]], w: gen, tile: blok === B.ASFALT ? 'yol' : 'toprak' });
      this.yolCizgileri.push({ p: [[c, 4], [c, S - 4]], w: gen, tile: blok === B.ASFALT ? 'yol' : 'toprak' });
      for (let i = 4; i < S - 4; i++) for (let w = -2; w <= 2; w++) for (const [x, z] of [[i, (S >> 1) + w], [(S >> 1) + w, i]]) this.dolu[z * S + x] = 1;
      this.yerler.push({ ad: 'Merkez Kavşak', x: c, z: c });
    }

    // ---------- Genel model yapı taşları (parça ağına gömülür, çarpışma görünmez KAYA ile) ----------
    mdlEkle(m, cx, cz) {
      const k = Math.floor(BB.clamp(cx, 0, S - 1) / CH) + ',' + Math.floor(BB.clamp(cz, 0, S - 1) / CH);
      (this.mdl[k] || (this.mdl[k] = [])).push(m);
    }
    carpDoldur(x0, y0, z0, x1, y1, z1) {
      for (let y = Math.max(0, Math.round(y0)); y < Math.min(H, Math.round(y1)); y++)
        for (let z = Math.max(0, Math.round(z0)); z < Math.min(S, Math.round(z1)); z++)
          for (let x = Math.max(0, Math.round(x0)); x < Math.min(S, Math.round(x1)); x++) {
            const b = this.al(x, y, z); if (!b || b === B.SU) this.koy(x, y, z, B.KAYA);
          }
    }
    // kutu (uzun kutular parçalara bölünür)
    mk(x0, y0, z0, x1, y1, z1, tile, k, carp, su) {
      if (x0 > x1) [x0, x1] = [x1, x0]; if (y0 > y1) [y0, y1] = [y1, y0]; if (z0 > z1) [z0, z1] = [z1, z0];
      if (carp) this.carpDoldur(x0, y0, z0, x1, y1, z1);
      if (x1 - x0 > 10) { const m = Math.round((x0 + x1) / 2); this.mk(x0, y0, z0, m, y1, z1, tile, k, false, su); this.mk(m, y0, z0, x1, y1, z1, tile, k, false, su); return; }
      if (z1 - z0 > 10) { const m = Math.round((z0 + z1) / 2); this.mk(x0, y0, z0, x1, y1, m, tile, k, false, su); this.mk(x0, y0, m, x1, y1, z1, tile, k, false, su); return; }
      this.mdlEkle({ t: 'k', a: [x0, y0, z0, x1, y1, z1], tile, k: k || 1, su: su || 1 }, (x0 + x1) / 2, (z0 + z1) / 2);
    }
    // silindir / koni (yuvarlak kule, kubbe katmanı)
    mp(cx, cz, r0, r1, y0, y1, n, tile, k, ust, carp) {
      if (carp) { const rr = Math.max(r0, r1) - 0.3; for (let z = Math.floor(cz - rr); z <= Math.ceil(cz + rr); z++) for (let x = Math.floor(cx - rr); x <= Math.ceil(cx + rr); x++) if (Math.hypot(x + 0.5 - cx, z + 0.5 - cz) <= rr) this.carpDoldur(x, y0, z, x + 1, y1, z + 1); }
      this.mdlEkle({ t: 'p', a: [cx, cz, r0, r1, y0, y1, n, tile, k || 1, ust] }, cx, cz);
    }
    // eğik şerit (rampa, köprü tabliyesi, halat): x boyunca (xa,ya)→(xb,yb), z0..z1 genişlik, kalınlık
    ms(xa, ya, xb, yb, z0, z1, kalin, ustTile, yanTile, k, sv) {
      this.mdlEkle({ t: 's', a: [xa, ya, xb, yb, z0, z1, kalin, ustTile, yanTile, k || 1, sv || 1] }, (xa + xb) / 2, (z0 + z1) / 2);
    }
    mdlCiz(m) {
      const a = m.a;
      if (m.t === 'k') this.kutuM(a[0], a[1], a[2], a[3], a[4], a[5], m.tile, m.k, true, m.su);
      else if (m.t === 'p') this.prizma(a[0], a[1], a[2], a[3], a[4], a[5], a[6], a[7], a[8], false, a[9], 0);
      else {
        const [xa, ya, xb, yb, z0, z1, kl, ut, yt, k, sv] = a;
        const w = z1 - z0;
        this.dortgen([xa, ya, z0], [xa, ya, z1], [xa, ya, z1], [xb, yb, z0], ut, k, [-(yb - ya), xb - xa, 0], w, sv);
        this.dortgen([xa, ya - kl, z0], [xa, ya - kl, z1], [xa, ya - kl, z1], [xb, yb - kl, z0], yt, k, [0, -1, 0], w, sv);
        this.dortgen([xa, ya - kl, z0], [xa, ya, z0], [xa, ya, z0], [xb, yb - kl, z0], yt, k, [0, 0, -1], 1, 2);
        this.dortgen([xa, ya - kl, z1], [xa, ya, z1], [xa, ya, z1], [xb, yb - kl, z1], yt, k, [0, 0, 1], 1, 2);
      }
    }

    bogazKoprusu() {
      const zb = Math.floor(S * 0.5), cx = Math.floor(S * 0.5 + Math.sin(zb * 0.035 + this.faz) * 14);
      let xL = cx, xR = cx;
      while (xL > 2 && this.ust[zb * S + xL] <= SU) xL--;
      while (xR < S - 3 && this.ust[zb * S + xR] <= SU) xR++;
      const dy = SU + 8;
      // tabliye yükseklik profili (hücre merkezlerinde) + çarpışma
      const nokta = [];
      const deste = (x, y) => {
        this.carpDoldur(x, y - 1, zb - 3, x + 1, y + 1, zb + 4);
        this.carpDoldur(x, y + 1, zb - 3, x + 1, y + 2, zb - 2); this.carpDoldur(x, y + 1, zb + 3, x + 1, y + 2, zb + 4);
        for (let z = zb - 3; z <= zb + 3; z++) this.dolu[z * S + x] = 1;
        nokta.push([x + 0.5, y + 1]);
      };
      for (let x = xL; x <= xR; x++) {
        deste(x, dy);
        if ((x - xL) % 8 === 4) for (const z of [zb - 1, zb + 1]) this.mk(x + 0.1, 0, z + 0.1, x + 0.9, dy - 1, z + 0.9, 'beton', 0.9, true, 2);
      }
      for (const [bas, yon] of [[xL - 1, -1], [xR + 1, 1]]) {
        let y = dy - 1, i = 0;
        for (let x = bas; x >= 1 && x < S - 1; x += yon, i++) {
          if (y <= this.ust[zb * S + x]) break;
          deste(x, y);
          if (i % 3 === 1) this.mk(x + 0.15, this.ust[zb * S + x] - 0.5, zb + 0.15, x + 0.85, y - 1, zb + 0.85, 'beton', 0.9, true, 2);
          y--;
        }
      }
      nokta.sort((a, b) => a[0] - b[0]);
      if (nokta.length) { nokta.unshift([nokta[0][0] - 0.5, nokta[0][1] - 0.5]); nokta.push([nokta[nokta.length - 1][0] + 0.5, nokta[nokta.length - 1][1] - 0.5]); }
      for (let i = 1; i < nokta.length; i++) {
        const [xa, ya] = nokta[i - 1], [xb, yb] = nokta[i];
        this.ms(xa, ya - 0.02, xb, yb - 0.02, zb - 3, zb + 4, 1.6, 'beton', 'beton', 0.92, 2);
        this.ms(xa, ya, xb, yb, zb - 2, zb + 3, 0.05, 'yol', 'asfalt', 1, 3);
        for (const [z0, z1] of [[zb - 3, zb - 2.6], [zb + 3.6, zb + 4]]) this.ms(xa, ya + 1.0, xb, yb + 1.0, z0, z1, 1.0, 'beton', 'beton', 0.95, 2);
      }
      // kuleler (pilonlar), kirişler, ana halatlar ve askılar
      const tepe = dy + 18, zA = zb - 2.5, zB = zb + 3.5;
      for (const kx of [xL, xR]) {
        const tab = Math.min(this.ust[zb * S + kx], SU) - 1;
        for (const kz of [zb - 3, zb + 3]) this.mk(kx - 0.1, tab, kz - 0.1, kx + 1.1, tepe, kz + 1.1, 'beton', 0.95, true, 2);
        for (const yy of [dy + 9, tepe - 1.2]) this.mk(kx, yy, zb - 2, kx + 1, yy + 1.2, zb + 3, 'beton', 0.9, true, 2);
      }
      const xa0 = xL + 0.5, xb0 = xR + 0.5, orta = (xa0 + xb0) / 2, yar = (xb0 - xa0) / 2, dip = dy + 2.4;
      const kablo = x => dip + (tepe - 0.3 - dip) * ((x - orta) / yar) ** 2;
      const adim = Math.max(1, Math.round(yar / 10));
      for (const zc of [zA, zB]) {
        for (let x = xa0; x < xb0; x += adim) { const x2 = Math.min(xb0, x + adim); this.ms(x, kablo(x), x2, kablo(x2), zc - 0.15, zc + 0.15, 0.3, 'kursun', 'kursun', 0.8, 2); }
        for (let x = xa0 + 2; x < xb0 - 1; x += 2) { const ky = kablo(x); if (ky - dy - 2 > 0.3) this.mk(x - 0.05, dy + 2, zc - 0.05, x + 0.05, ky, zc + 0.05, 'kursun', 0.8); }
        // ankraj halatları
        for (const [xp, xe] of [[xa0, xa0 - 12], [xb0, xb0 + 12]]) { const xe2 = BB.clamp(xe, 1, S - 2), ye = this.ust[zb * S + Math.floor(xe2)] + 1; this.ms(Math.min(xp, xe2), xp < xe2 ? tepe - 0.3 : ye, Math.max(xp, xe2), xp < xe2 ? ye : tepe - 0.3, zc - 0.15, zc + 0.15, 0.3, 'kursun', 'kursun', 0.8, 2); }
      }
      this.yerler.push({ ad: BB.KOPRU_ADI[this.il[0]] || 'Köprü', x: (xL + xR) / 2, z: zb });
      this.loot.push({ x: (xL + xR) / 2 + 0.5, y: dy + 1, z: zb + 0.5, nadir: 1 });
    }

    nehirKoprusu() {
      // Taş kemer köprü: tabliye, korkuluk, kemer ayakları
      const x0 = Math.floor(S * 0.5) + 6;
      const cz = Math.floor(this.nehirZ + Math.sin(x0 * 0.04 + this.faz) * 14);
      let a = cz, b = cz;
      while (a > 2 && this.ust[a * S + x0] <= SU) a--;
      while (b < S - 3 && this.ust[b * S + x0] <= SU) b++;
      for (let z = a; z <= b; z++) for (let x = x0 - 1; x <= x0 + 1; x++) {
        if (this.ust[z * S + x] <= SU + 1) this.carpDoldur(x, SU + 1, z, x + 1, SU + 2, z + 1);
        this.dolu[z * S + x] = 1;
      }
      const y = SU + 2;
      this.mk(x0 - 1.2, y - 0.6, a, x0 + 2.2, y, b + 1, 'kesme', 1, false, 1);
      for (const [xa, xb] of [[x0 - 1.25, x0 - 0.95], [x0 + 1.95, x0 + 2.25]]) this.mk(xa, y, a, xb, y + 0.75, b + 1, 'kesme', 0.95, false, 1);
      const L = b + 1 - a, n = Math.max(1, Math.round(L / 6));
      for (let i = 0; i <= n; i++) {
        const z = a + i * L / n;
        this.mk(x0 - 1.1, SU - 5, z - 0.6, x0 + 2.1, y - 0.6, z + 0.6, 'kesme', 0.9, false, 1);
        if (i < n) { const zm = z + L / n / 2, yar = L / n / 2 - 0.6; for (let j = 1; j <= 3; j++) { const d = yar * (1 - j / 4), alt = y - 0.6 - (4 - j) * 0.45; this.mk(x0 - 1.1, alt, zm - yar, x0 + 2.1, y - 0.6, zm - d, 'kesme', 0.85, false, 1); this.mk(x0 - 1.1, alt, zm + d, x0 + 2.1, y - 0.6, zm + yar, 'kesme', 0.85, false, 1); } }
      }
      this.yerler.push({ ad: 'Taş Köprü', x: x0, z: cz });
    }

    kale() {
      const r = this.r;
      let en = null;
      for (let t = 0; t < 80; t++) {
        const x = 24 + Math.floor(r() * (S - 48)), z = 24 + Math.floor(r() * (S - 48));
        const h = this.ust[z * S + x];
        if (h > SU + 2 && !this.dolu[z * S + x] && (!en || h > en.h)) en = { x, z, h };
      }
      if (!en) return;
      const n = 22, x0 = en.x - 11, z0 = en.z - 11, T = 'kesme';
      // surlar: araziyi izleyen taş duvar + mazgallı bedenler + kemerli kapılar
      const duvar = (x, z, i, kapi) => {
        const g = this.ust[z * S + x], dip = Math.min(g, this.yuzey(x + 0.5, z + 0.5)) - 1.5, yt = g + 6;
        if (kapi) {
          this.mk(x, g + 4, z, x + 1, yt, z + 1, T, 1, true, 1);
          this.mk(x, g + 3.6, z, x + 1, g + 4, z + 1, 'kesme', 0.85, false, 1);
        } else this.mk(x, dip, z, x + 1, yt, z + 1, T, 1, true, 1);
        if (i % 2 === 0) this.mk(x + 0.12, yt, z + 0.12, x + 0.88, yt + 0.9, z + 0.88, T, 0.97, true, 1);
        this.mk(x - 0.06, yt - 0.25, z - 0.06, x + 1.06, yt, z + 1.06, 'tas', 0.9, false, 1);
      };
      for (let i = 0; i < n; i++) {
        duvar(x0 + i, z0, i, i >= 9 && i <= 12);
        duvar(x0 + i, z0 + n - 1, i, false);
        duvar(x0, z0 + i, i, false);
        duvar(x0 + n - 1, z0 + i, i, i >= 9 && i <= 10);
      }
      // kapı kanatları (açık)
      const gk = this.ust[z0 * S + x0 + 9];
      this.mk(x0 + 9, gk + 1, z0 + 1, x0 + 9.15, gk + 3.6, z0 + 2.9, 'koyu_ahsap', 0.9);
      this.mk(x0 + 12.85, gk + 1, z0 + 1, x0 + 13, gk + 3.6, z0 + 2.9, 'koyu_ahsap', 0.9);
      // yuvarlak burçlar
      for (const [kx, kz] of [[x0, z0], [x0 + n - 4, z0], [x0, z0 + n - 4], [x0 + n - 4, z0 + n - 4]]) {
        const cx = kx + 2, cz = kz + 2, g = this.ust[(kz + 1) * S + kx + 1];
        let dip = 999; for (let dz = 0; dz < 4; dz++) for (let dx = 0; dx < 4; dx++) dip = Math.min(dip, this.ust[(kz + dz) * S + kx + dx]);
        this.mp(cx, cz, 2.55, 2.3, dip - 1, g + 10, 16, T, 1, true, true);
        this.mp(cx, cz, 2.6, 2.6, g + 9.6, g + 10.1, 16, 'tas', 0.9, true, false);
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * Math.PI * 2, mx = cx + Math.cos(a) * 2.25, mz = cz + Math.sin(a) * 2.25;
          this.mk(mx - 0.32, g + 10.1, mz - 0.32, mx + 0.32, g + 11, mz + 0.32, T, 0.97, false, 1);
        }
        // ok mazgalları
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.785, mx = cx + Math.cos(a) * 2.42, mz = cz + Math.sin(a) * 2.42; this.mk(mx - 0.1, g + 5, mz - 0.1, mx + 0.1, g + 6.4, mz + 0.1, 'kursun', 0.4); }
      }
      // avluda taş yapı (mescit) ve sarnıç
      const cxm = en.x - 3, czm = en.z + 3, gm = this.ust[czm * S + cxm];
      this.mk(cxm - 2, gm - 1, czm - 2, cxm + 2, gm + 4, czm + 2, T, 1, true, 1);
      this.mp(cxm, czm, 2.1, 1.6, gm + 4, gm + 5.1, 14, 'kursun', 0.9, false, false);
      this.mp(cxm, czm, 1.6, 0.7, gm + 5.1, gm + 5.9, 14, 'kursun', 0.9, false, false);
      this.mp(cxm, czm, 0.7, 0.05, gm + 5.9, gm + 6.3, 14, 'kursun', 0.9, false, false);
      this.mp(cxm + 5, czm - 4, 1.3, 1.3, this.ust[(czm - 4) * S + cxm + 5], this.ust[(czm - 4) * S + cxm + 5] + 1.7, 12, 'tas', 0.9, true, true);
      for (let i = 0; i < 5; i++) {
        const x = x0 + 3 + Math.floor(r() * (n - 6)), z = z0 + 3 + Math.floor(r() * (n - 6));
        this.loot.push({ x: x + 0.5, y: this.ust[z * S + x] + 1, z: z + 0.5, nadir: 1 });
      }
      this.sandikKoy(en.x, this.ust[en.z * S + en.x] + 1, en.z, 1);
      this.isaretle(x0, z0, n, n, 1, true);
      this.yerler.push({ ad: 'Kale', x: en.x, z: en.z });
    }

    peribacalari() {
      const r = this.r; let ilk = null;
      for (let i = 0; i < Math.round(30 * this.af); i++) {
        const x = 12 + Math.floor(r() * (S - 24)), z = 12 + Math.floor(r() * (S - 24)), k = z * S + x;
        if (this.ust[k] <= SU + 1 || this.dolu[k]) continue;
        const g = this.ust[k], ht = 7 + Math.floor(r() * 10), rb = 2 + r() * 1.8;
        // görünmez çarpışma gövdesi + pürüzsüz kaya modeli
        for (let dy = 0; dy < ht; dy++) {
          const rr = rb * (1 - dy / ht) + 0.3, ri = Math.ceil(rr);
          for (let dz = -ri; dz <= ri; dz++) for (let dx = -ri; dx <= ri; dx++) if (dx * dx + dz * dz <= rr * rr && !this.al(x + dx, g + 1 + dy, z + dz)) this.koy(x + dx, g + 1 + dy, z + dz, B.KAYA);
        }
        this.agaclar.push({ tur: 'peri', x: x + 0.5, z: z + 0.5, y: this.hf[k] - 0.6, h: ht + 1, r: rb, o: 0.9 + r() * 0.15, a: r() * 6.28 });
        this.isaretle(x - 4, z - 4, 9, 9, 0, true);
        if (!ilk) ilk = { x, z };
      }
      if (ilk) this.yerler.push({ ad: 'Peribacaları', x: ilk.x, z: ilk.z });
    }

    traverten() {
      // Pamukkale travertenleri: kademeli mermer teraslar ve havuzlar (yuvarlak model)
      const c = this.yerBul(4, 4, 99, 40, 30) || { x: S / 2, z: S / 2, y: this.ust[(S / 2) * S + S / 2] };
      const cx = c.x + 2.5, cz = c.z + 2.5, tepe = c.y + 7;
      let dip = 999; for (let dz = -20; dz <= 20; dz += 2) for (let dx = -20; dx <= 20; dx += 2) { const x = BB.clamp(Math.round(cx + dx), 0, S - 1), z = BB.clamp(Math.round(cz + dz), 0, S - 1); dip = Math.min(dip, this.ust[z * S + x]); }
      for (let k = 5; k >= 0; k--) {
        const R = 4 + k * 3, y = Math.floor(tepe - k * 1.5) + 1;
        this.mp(cx, cz, R + 0.25, R, dip - 1, y, 28, 'mermer', 1, true, true);
        this.mp(cx, cz, R - 0.7, R - 0.7, y - 0.06, y + 0.02, 28, 'su', 1.05, true, false);
        for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + k; this.mp(cx + Math.cos(a) * (R + 0.1), cz + Math.sin(a) * (R + 0.1), 0.5, 0.15, y - 1.4, y, 6, 'mermer', 1.05, false, false); }
        for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) { const x = Math.floor(cx) + dx, z = Math.floor(cz) + dz; if (x >= 0 && z >= 0 && x < S && z < S && Math.hypot(dx, dz) <= R) this.dolu[z * S + x] = 1; }
      }
      this.yerler.push({ ad: 'Travertenler', x: cx, z: cz });
      this.loot.push({ x: cx, y: tepe + 1, z: cz, nadir: 1 });
    }

    antikKent() {
      // Antik tapınak: basamaklı krepis, yivli sütunlar, başlıklar, arşitrav; yıkık sütun parçaları
      const r = this.r;
      const c = this.yerBul(16, 10, 3, 60, 10); if (!c) return;
      const y = c.y, x0 = c.x, z0 = c.z;
      let dip = 999; for (let dz = 0; dz < 10; dz++) for (let dx = 0; dx < 16; dx++) dip = Math.min(dip, this.ust[(z0 + dz) * S + x0 + dx]);
      this.mk(x0 - 0.6, dip - 1, z0 - 0.6, x0 + 16.6, y + 0.4, z0 + 10.6, 'mermer', 0.95, false, 1);
      this.mk(x0 - 0.3, y + 0.4, z0 - 0.3, x0 + 16.3, y + 0.7, z0 + 10.3, 'mermer', 1, false, 1);
      this.mk(x0, y + 0.7, z0, x0 + 16, y + 1, z0 + 10, 'mermer', 1.03, true, 1);
      this.carpDoldur(x0, dip, z0, x0 + 16, y + 1, z0 + 10);
      for (let dx = 1; dx < 16; dx += 3) for (const dz of [1, 8]) {
        const tam = r() >= 0.35, cx = x0 + dx + 0.5, cz = z0 + dz + 0.5, hy = tam ? 5 : 1 + r() * 2.5;
        this.mk(cx - 0.55, y + 1, cz - 0.55, cx + 0.55, y + 1.25, cz + 0.55, 'mermer', 1);
        this.mp(cx, cz, 0.42, 0.36, y + 1.25, y + 1 + hy - (tam ? 0.45 : 0), 12, 'mermer', 1.02, !tam, true);
        if (tam) { this.mp(cx, cz, 0.38, 0.6, y + 5.55, y + 5.8, 12, 'mermer', 1, true, false); this.mk(cx - 0.62, y + 5.8, cz - 0.62, cx + 0.62, y + 6, cz + 0.62, 'mermer', 1); }
        if (tam && dx + 3 < 16 && r() < 0.6) this.mk(cx - 0.6, y + 6, cz - 0.5, cx + 3.6, y + 6.7, cz + 0.5, 'mermer', 0.97, true, 1);
      }
      // yerde devrik sütun tamburları ve bloklar
      for (let i = 0; i < 6; i++) {
        const bx = x0 + 1.5 + r() * 13, bz = z0 + 2.6 + r() * 4.8;
        if (r() < 0.5) this.mp(bx, bz, 0.4, 0.4, y + 1, y + 1.7, 12, 'mermer', 0.95, true, true);
        else this.mk(bx - 0.5, y + 1, bz - 0.35, bx + 0.6, y + 1.55, bz + 0.35, 'mermer', 0.93, true);
      }
      this.loot.push({ x: x0 + 8.5, y: y + 1, z: z0 + 5.5, nadir: 1 });
      this.loot.push({ x: x0 + 3.5, y: y + 1, z: z0 + 4.5, nadir: 0 });
      this.isaretle(x0, z0, 16, 10, 1, true);
      this.yerler.push({ ad: 'Antik Kent', x: x0 + 8, z: z0 + 5 });
    }

    antikKent() {
      const r = this.r;
      const c = this.yerBul(16, 10, 3, 60, 10); if (!c) return;
      const y = c.y;
      for (let dz = 0; dz < 10; dz++) for (let dx = 0; dx < 16; dx++) {
        const x = c.x + dx, z = c.z + dz;
        for (let yy = this.ust[z * S + x] + 1; yy <= y; yy++) this.koy(x, yy, z, B.MERMER);
        this.koy(x, y, z, B.MERMER);
      }
      for (let dx = 1; dx < 16; dx += 3) for (const dz of [1, 8]) {
        const yuk = r() < 0.35 ? 1 + Math.floor(r() * 3) : 5;
        for (let k = 1; k <= yuk; k++) this.koy(c.x + dx, y + k, c.z + dz, B.MERMER);
        if (yuk === 5 && dx + 3 < 16 && r() < 0.6) for (let k = 0; k <= 3; k++) this.koy(c.x + dx + k, y + 6, c.z + dz, B.MERMER);
      }
      for (let i = 0; i < 6; i++) this.koy(c.x + Math.floor(r() * 16), y + 1, c.z + 2 + Math.floor(r() * 6), B.MERMER);
      this.loot.push({ x: c.x + 8.5, y: y + 1, z: c.z + 5.5, nadir: 1 });
      this.loot.push({ x: c.x + 3.5, y: y + 1, z: c.z + 4.5, nadir: 0 });
      this.isaretle(c.x, c.z, 16, 10, 1);
      this.yerler.push({ ad: 'Antik Kent', x: c.x + 8, z: c.z + 5 });
    }

    fabrika() {
      const c = this.yerBul(14, 10, 3, 60, 10); if (!c) return;
      const x0 = c.x, z0 = c.z;
      this.ev(x0, z0, 14, 10, c.y + 1, 'modern', 2);
      // baca: görünmez çarpışma + yuvarlak tuğla model
      const bx = x0 + 11, bz = z0 + 13, g = this.ust[Math.min(S - 1, bz) * S + bx];
      if (bz < S - 3 && !this.dolu[bz * S + bx]) {
        for (let y = g + 1; y < g + 18; y++) for (let dz = 0; dz < 2; dz++) for (let dx = 0; dx < 2; dx++) this.koy(bx + dx, y, bz + dz, B.KAYA);
        this.agaclar.push({ tur: 'baca', x: bx + 1, z: bz + 1, y: g + 0.5, h: 17.5, r: 1.1, o: 1, a: 0 });
        this.isaretle(bx - 1, bz - 1, 4, 4, 0, true);
      }
      this.loot.push({ x: x0 + 9.5, y: c.y + 2, z: z0 + 5.5, nadir: 1 });
      this.yerler.push({ ad: 'Sanayi', x: x0 + 7, z: z0 + 5 });
    }

    han() {
      // Selçuklu/Osmanlı hanı: avlulu, revaklı, kurşun kubbeli, taçkapılı
      const c = this.yerBul(15, 15, 3, 60, 12); if (!c) return;
      const y = c.y, x0 = c.x, z0 = c.z, n = 15, T = 'kesme', x1 = x0 + n, z1 = z0 + n;
      let dip = 999; for (let dz = 0; dz < n; dz++) for (let dx = 0; dx < n; dx++) dip = Math.min(dip, this.ust[(z0 + dz) * S + x0 + dx]);
      this.mk(x0 - 0.15, dip - 1, z0 - 0.15, x1 + 0.15, y + 1, z1 + 0.15, T, 0.92, true, 1);
      // dış duvarlar (kapı açıklıkları x0+6..x0+9)
      for (const [za, zb2] of [[z0, z0 + 1], [z1 - 1, z1]]) {
        this.mk(x0, y + 1, za, x0 + 6, y + 6, zb2, T, 1, true, 1);
        this.mk(x0 + 9, y + 1, za, x1, y + 6, zb2, T, 1, true, 1);
        this.mk(x0 + 6, y + 4, za, x0 + 9, y + 6, zb2, T, 1, true, 1);
        // taçkapı: çıkıntılı portal, mermer kemer basamakları
        const dz = za === z0 ? -1 : 1, zp = za === z0 ? z0 : z1;
        this.mk(x0 + 5, y + 1, zp, x0 + 5.6, y + 6.8, zp + dz * 0.5, 'mermer', 1);
        this.mk(x0 + 9.4, y + 1, zp, x0 + 10, y + 6.8, zp + dz * 0.5, 'mermer', 1);
        this.mk(x0 + 5, y + 6, zp, x0 + 10, y + 6.8, zp + dz * 0.5, 'mermer', 1);
        for (let j = 1; j <= 3; j++) this.mk(x0 + 6 + (j - 1) * 0.25, y + 4 - j * 0.3, za, x0 + 6 + j * 0.25, y + 4, zb2, 'mermer', 0.95);
        for (let j = 1; j <= 3; j++) this.mk(x0 + 9 - j * 0.25, y + 4 - j * 0.3, za, x0 + 9 - (j - 1) * 0.25, y + 4, zb2, 'mermer', 0.95);
      }
      this.mk(x0, y + 1, z0 + 1, x0 + 1, y + 6, z1 - 1, T, 1, true, 1);
      this.mk(x1 - 1, y + 1, z0 + 1, x1, y + 6, z1 - 1, T, 1, true, 1);
      // çini kuşak + saçak silmesi + mazgal pencereler
      for (const [a0, a1, b0, b1] of [[x0 - 0.06, x1 + 0.06, z0 - 0.06, z0], [x0 - 0.06, x1 + 0.06, z1, z1 + 0.06], [x0 - 0.06, x0, z0, z1], [x1, x1 + 0.06, z0, z1]]) {
        this.mk(a0, y + 4.4, b0, a1, y + 4.9, b1, 'cini', 1);
        this.mk(a0 - 0.1 * Math.sign(a0 - x0 - 1), y + 5.85, b0, a1, y + 6.15, b1, 'tas', 0.9);
      }
      for (const xx of [x0 + 2.5, x0 + 12.5]) for (const zz of [z0 - 0.02, z1 + 0.02]) this.mk(xx - 0.12, y + 2.2, zz - 0.02, xx + 0.12, y + 3.4, zz + 0.02, 'kursun', 0.35);
      // revak çatısı (avlu çevresi) + avluya bakan kemerli revak
      for (const [a0, a1, b0, b1] of [[x0, x1, z0, z0 + 4], [x0, x1, z1 - 4, z1], [x0, x0 + 4, z0 + 4, z1 - 4], [x1 - 4, x1, z0 + 4, z1 - 4]]) this.mk(a0, y + 5, b0, a1, y + 6, b1, T, 0.95, true, 1);
      const ic0 = 3, ic1 = n - 4;
      const revak = (ax, az, yatay) => {
        for (let i = ic0; i <= ic1; i++) {
          const px = yatay ? x0 + i : ax, pz = yatay ? az : z0 + i;
          this.mk(px, y + 3.3, pz, px + 1, y + 5, pz + 1, T, 0.95, true, 1);
          if ((i - ic0) % 2 === 0) this.mk(px + 0.2, y + 1, pz + 0.2, px + 0.8, y + 3.3, pz + 0.8, 'mermer', 1, true);
          else { this.mk(px, y + 3.0, pz, px + 1, y + 3.3, pz + 1, T, 0.9); }
          if ((i - ic0) % 2 === 0) this.mk(px + 0.1, y + 3.05, pz + 0.1, px + 0.9, y + 3.3, pz + 0.9, 'tas', 0.9);
        }
      };
      revak(0, z0 + ic0, true); revak(0, z0 + ic1, true); revak(x0 + ic0, 0, false); revak(x0 + ic1, 0, false);
      // köşe kurşun kubbeler
      for (const [kx, kz] of [[x0 + 1.5, z0 + 1.5], [x1 - 1.5, z0 + 1.5], [x0 + 1.5, z1 - 1.5], [x1 - 1.5, z1 - 1.5]]) {
        this.mp(kx, kz, 2.1, 2.1, y + 6, y + 6.6, 14, T, 0.95, false, true);
        const K = [[2.0, 1.85, 0.5], [1.85, 1.45, 0.55], [1.45, 0.85, 0.5], [0.85, 0.12, 0.45]];
        let yy = y + 6.6; for (const [r0, r1, h] of K) { this.mp(kx, kz, r0, r1, yy, yy + h, 14, 'kursun', 0.95, false, false); yy += h; }
        this.mk(kx - 0.05, yy, kz - 0.05, kx + 0.05, yy + 0.5, kz + 0.05, 'kursun', 1.2);
      }
      // avlu: şadırvan + pazar tezgâhları
      const sx = x0 + 7.5, sz = z0 + 7.5;
      this.mp(sx, sz, 1.4, 1.4, y + 1, y + 1.6, 8, 'mermer', 1, true, true);
      this.mp(sx, sz, 0.25, 0.25, y + 1.6, y + 2.6, 8, 'mermer', 1, true, false);
      this.mp(sx, sz, 0.6, 0.6, y + 1.55, y + 1.62, 8, 'su', 1, true, false);
      for (const tx of [x0 + 5, x0 + 9.2]) {
        this.mk(tx, y + 1.85, z0 + 6, tx + 0.9, y + 1.95, z0 + 9, 'tahta', 1);
        this.mk(tx, y + 1, z0 + 6, tx + 0.9, y + 1.85, z0 + 6.1, 'koyu_ahsap', 0.9); this.mk(tx, y + 1, z0 + 8.9, tx + 0.9, y + 1.85, z0 + 9, 'koyu_ahsap', 0.9);
        for (const zz of [z0 + 6, z0 + 8.9]) this.mk(tx - 0.3, y + 1, zz, tx - 0.2, y + 3, zz + 0.1, 'koyu_ahsap', 0.9);
        this.catilar.push({ x0: tx - 0.5, z0: z0 + 5.7, x1: tx + 1.2, z1: z0 + 9.3, y: y + 3, h: 0.5 });
        for (let k = 0; k < 4; k++) this.mk(tx + 0.1 + (k % 2) * 0.4, y + 1.95, z0 + 6.3 + k * 0.6, tx + 0.4 + (k % 2) * 0.4, y + 2.2, z0 + 6.7 + k * 0.6, ['kiremit', 'cay', 'zeytin', 'kum'][k], 1);
      }
      for (const [lx, lz] of [[x0 + 1.5, z0 + 7.5], [x0 + 13.5, z0 + 7.5], [x0 + 7.5, z0 + 1.5], [x0 + 7.5, z0 + 11.5]]) this.loot.push({ x: lx, y: y + 1, z: lz, nadir: 0 });
      this.sandikKoy(x0 + 1, y + 1, z0 + 1, 1);
      this.isaretle(x0, z0, n, n, 2, true);
      this.yerler.push({ ad: 'Han ve Çarşı', x: x0 + 7, z: z0 + 7 });
    }

    liman() {
      // Liman: kazıklı ahşap iskele, babalar, renkli konteynerler, liman vinci
      const k = this.kenar[0], r = this.r;
      const ofs = Math.floor(S * (0.3 + r() * 0.4));
      const adim = k === 0 ? [0, -1] : k === 1 ? [1, 0] : k === 2 ? [0, 1] : [-1, 0];
      let x = k === 0 || k === 2 ? ofs : S / 2, z = k === 0 || k === 2 ? S / 2 : ofs;
      let t = 0;
      while (t++ < S && this.ust[z * S + x] > SU) { x += adim[0]; z += adim[1]; if (x < 2 || z < 2 || x > S - 3 || z > S - 3) return; }
      const yan = [adim[1], adim[0]];
      const dy = SU + 2;
      // iskele (çarpışma: SU+1 katmanı)
      for (let i = -2; i < 14; i++) for (let w = -1; w <= 1; w++) { const px = x + adim[0] * i + yan[0] * w, pz = z + adim[1] * i + yan[1] * w; if (this.ust[pz * S + px] <= SU + 1) this.carpDoldur(px, SU + 1, pz, px + 1, SU + 2, pz + 1); }
      const A = (i, w) => [x + 0.5 + adim[0] * i + yan[0] * w, z + 0.5 + adim[1] * i + yan[1] * w];
      const p0 = A(-2.5, -1.5), p1 = A(13.5, 1.5);
      this.mk(p0[0], dy - 0.35, p0[1], p1[0], dy, p1[1], 'tahta', 1, false, 1);
      for (let i = 0; i < 14; i += 3) for (const w of [-1.6, 1.6]) { const q = A(i, w); this.mp(q[0], q[1], 0.2, 0.2, SU - 6, dy + (i % 6 === 0 ? 0.5 : -0.3), 8, 'koyu_ahsap', 0.9, false, true); }
      for (const i of [4, 10]) for (const w of [-1.3, 1.3]) { const q = A(i, w); this.mp(q[0], q[1], 0.18, 0.24, dy, dy + 0.45, 8, 'kursun', 0.8, false, true); }
      // konteynerler (karada)
      const renk = ['kiremit', 'kursun', 'badana', 'tugla'];
      for (let i = 0; i < 4; i++) {
        const c = A(-5 - i * 3.2, 4.5);
        const g = this.ust[BB.clamp(Math.floor(c[1]), 0, S - 1) * S + BB.clamp(Math.floor(c[0]), 0, S - 1)]; if (g <= SU) continue;
        const L = 3, Wd = 1.25, ust2 = i === 1 ? 2 : 1;
        const xs = Math.abs(yan[0]) ? L : Wd, zs = Math.abs(yan[0]) ? Wd : L;
        for (let k2 = 0; k2 < ust2; k2++) {
          const y0 = g + 1 + k2 * 1.3;
          this.mk(c[0] - xs, y0, c[1] - zs, c[0] + xs, y0 + 1.28, c[1] + zs, renk[(i + k2) % 4], 0.95, true, 1);
          for (let j = -2; j <= 2; j++) { const ox = Math.abs(yan[0]) ? j * xs / 2.6 : 0, oz = Math.abs(yan[0]) ? 0 : j * zs / 2.6; this.mk(c[0] + ox - (ox ? 0.04 : xs + 0.03), y0 + 0.05, c[1] + oz - (oz ? 0.04 : zs + 0.03), c[0] + ox + (ox ? 0.04 : xs + 0.03), y0 + 1.23, c[1] + oz + (oz ? 0.04 : zs + 0.03), renk[(i + k2) % 4], 0.8); }
        }
      }
      // liman vinci
      const v = A(-1, -4.5), gv = this.ust[BB.clamp(Math.floor(v[1]), 0, S - 1) * S + BB.clamp(Math.floor(v[0]), 0, S - 1)];
      if (gv > SU) {
        for (const [ox, oz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) this.mk(v[0] + ox * 1.2 - 0.2, gv, v[1] + oz * 1.2 - 0.2, v[0] + ox * 1.2 + 0.2, gv + 9, v[1] + oz * 1.2 + 0.2, 'kiremit', 0.95, true);
        this.mk(v[0] - 1.5, gv + 9, v[1] - 1.5, v[0] + 1.5, gv + 10.5, v[1] + 1.5, 'kiremit', 1, true);
        const u = A(9, -4.5); this.mk(Math.min(v[0], u[0]) - 0.3, gv + 10.5, Math.min(v[1], u[1]) - 0.3, Math.max(v[0], u[0]) + 0.3, gv + 11.1, Math.max(v[1], u[1]) + 0.3, 'kiremit', 0.95);
      }
      const ux = x + adim[0] * 13, uz = z + adim[1] * 13;
      this.loot.push({ x: ux + 0.5, y: SU + 2, z: uz + 0.5, nadir: 1 });
      this.yerler.push({ ad: 'Liman', x, z });
    }

    // Ev: görünmez çarpışma gövdesi (KAYA) + gerçek bina modeli (binaAgi)
    ev(x0, z0, w, d, g, stil, katlar) {
      const M = STIL[stil], r = this.r, KY = B.KAYA;
      const yuk = 4 * katlar;
      let temel = 999;
      for (let dz = 0; dz < d; dz++) for (let dx = 0; dx < w; dx++) {
        const x = x0 + dx, z = z0 + dz;
        temel = Math.min(temel, this.ust[z * S + x] + 1);
        for (let y = this.ust[z * S + x] + 1; y < g; y++) this.koy(x, y, z, KY);
        const kenar = dx === 0 || dz === 0 || dx === w - 1 || dz === d - 1;
        this.koy(x, g, z, kenar ? KY : B.TAHTA);
        for (let y = 1; y <= yuk; y++) {
          if (!kenar) { this.koy(x, g + y, z, (y % 4 === 0 && y < yuk) ? B.TAHTA : 0); continue; }
          this.koy(x, g + y, z, KY);
        }
      }
      // kat arası merdiven (çarpışma; görünümü model)
      for (let k = 1; k < katlar; k++) for (let s = 1; s <= 4 && s < w - 1; s++) {
        this.koy(x0 + s, g + (k - 1) * 4 + s, z0 + d - 2, KY);
        for (let c = 1; c <= 3; c++) this.koy(x0 + s, g + (k - 1) * 4 + s + c, z0 + d - 2, 0);
      }
      // kapı
      const kx = x0 + Math.floor(w / 2);
      this.koy(kx, g + 1, z0, 0); this.koy(kx, g + 2, z0, 0);
      // çatı
      if (M.cati === 'kiremit') {
        for (let dz = 0; dz < d; dz++) for (let dx = 0; dx < w; dx++) {
          const kenar = dx === 0 || dz === 0 || dx === w - 1 || dz === d - 1;
          this.koy(x0 + dx, g + yuk + 1, z0 + dz, kenar ? KY : B.TAHTA);
        }
        this.catilar.push({ x0: x0 - 0.45, z0: z0 - 0.45, x1: x0 + w + 0.45, z1: z0 + d + 0.45, y: g + yuk + 2, h: Math.min(w, d) * 0.42 + 0.4 });
      } else {
        for (let dz = 0; dz < d; dz++) for (let dx = 0; dx < w; dx++) {
          this.koy(x0 + dx, g + yuk + 1, z0 + dz, KY);
          if (dx === 0 || dz === 0 || dx === w - 1 || dz === d - 1) this.koy(x0 + dx, g + yuk + 2, z0 + dz, KY);
        }
      }
      this.binalar.push({ x0, z0, w, d, g, katlar, stil, kx, temel, tohum: Math.floor(r() * 1e6) });
      this.loot.push({ x: x0 + w / 2, y: g + 1, z: z0 + d / 2, nadir: 0 });
      if (katlar > 1) this.loot.push({ x: x0 + 1.5, y: g + 5, z: z0 + 1.5, nadir: 0 });
      if (r() < 0.35) this.sandikKoy(x0 + 1, g + 1, z0 + 1, 0);
      this.isaretle(x0, z0, w, d, 2);
    }

    evler() {
      const f = this.f, r = this.r;
      const sayi = Math.round((f.sehir ? 26 : f.koy ? 11 : f.tasyamac ? 22 : 15) * this.af);
      const tol = f.tasyamac ? 5 : 2;
      for (let i = 0; i < sayi; i++) {
        const w = 5 + Math.floor(r() * 4), d = 5 + Math.floor(r() * 4);
        const c = this.yerBul(w, d, tol, 40, 6); if (!c) continue;
        let stil = this.P.stil, kat = 1;
        if (f.sehir && r() < 0.35) { stil = 'modern'; kat = 2 + Math.floor(r() * 2); }
        else if (r() < 0.25) kat = 2;
        this.ev(c.x, c.z, w, d, c.y + 1, stil, kat);
      }
    }

    // Oda + yüzeye çıkan merdiven
    oda(x, ry, z, duvar, zemin) {
      this.kutuDoldur(x - 3, ry - 1, z - 3, x + 3, ry + 3, z + 3, duvar);
      this.kutuDoldur(x - 2, ry, z - 2, x + 2, ry + 2, z + 2, 0);
      if (zemin) this.kutuDoldur(x - 1, ry - 1, z - 1, x + 1, ry - 1, z + 1, zemin);
    }
    merdiven(x, ry, z, yon) {
      // Yeraltına inen taş merdiven: çarpışma görünmez basamak, görünüm model; yüzeye yakın kısım bodrum girişi gibi taş duvarlı
      for (let i = 0; i < 30; i++) {
        const X = x + yon * (3 + i), yy = ry + i;
        if (X < 1 || X >= S - 1) break;
        this.koy(X, yy - 1, z, B.KAYA);
        for (let c = 0; c < 3; c++) this.koy(X, yy + c, z, 0);
        const yuzeyH = this.hf[z * S + X];
        const acik = yy + 3 > yuzeyH - 2.5;
        const xa = yon > 0 ? X : X + 1;
        for (let j = 0; j < 4; j++) { const s0 = X + (yon > 0 ? j / 4 : 1 - (j + 1) / 4); this.mk(s0, yy - 1, z, s0 + 0.25, yy - 1 + (j + 1) / 4 + (yon > 0 ? 0 : 0), z + 1, 'kesme', 0.95); }
        if (acik) {
          this.bozuk[z * S + X] = 1;
          for (const [z0, z1] of [[z - 0.25, z], [z + 1, z + 1.25]]) this.mk(X, yy - 1, z0, X + 1, Math.max(yy + 1, yuzeyH + 0.35), z1, 'kesme', 0.92, false, 1);
          if (yy > this.ust[z * S + X]) { this.mk(X + (yon > 0 ? 1 : -0.25), yy - 1, z - 0.25, X + (yon > 0 ? 1.25 : 0), yuzeyH + 0.35, z + 1.25, 'kesme', 0.92); }
        }
        void xa;
        if (yy > this.ust[z * S + X]) break;
      }
    }

    gizliOda() {
      const r = this.r;
      for (let t = 0; t < 120; t++) {
        const x = 16 + Math.floor(r() * (S - 32)), z = 16 + Math.floor(r() * (S - 32));
        const g = this.ust[z * S + x];
        if (g < SU + 4 || this.dolu[z * S + x] || this.al(x, g, z) === B.SU) continue;
        const ry = g - 8; if (ry < 3) continue;
        this.oda(x, ry, z, B.KESME, B.CINI);
        this.merdiven(x, ry, z, 1);
        this.sandikKoy(x - 2, ry, z - 2, 2);
        this.loot.push({ x: x + 0.5, y: ry, z: z + 0.5, nadir: 2 });
        this.gizli = { x: x + 0.5, y: ry, z: z + 0.5 };
        return;
      }
    }

    yeraltiSehri() {
      const c = this.yerBul(6, 6, 6, 60, 30); if (!c) return;
      const cx = c.x + 3, cz = c.z + 3;
      let mn = 99;
      for (let dz = -12; dz <= 12; dz++) for (let dx = -12; dx <= 12; dx++) mn = Math.min(mn, this.ust[(cz + dz) * S + cx + dx]);
      const ry = Math.max(3, mn - 9);
      const duvar = this.il[0] === 67 ? B.TAS : B.TUF;
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const x = cx + i * 9, z = cz + j * 9;
        this.oda(x, ry, z, duvar, 0);
        this.loot.push({ x: x + 0.5, y: ry, z: z + 0.5, nadir: (i === 0 && j === 0) ? 2 : 1 });
      }
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const x = cx + i * 9, z = cz + j * 9;
        if (i < 1) this.kutuDoldur(x + 2, ry, z, x + 7, ry + 1, z + 1, 0);
        if (j < 1) this.kutuDoldur(x, ry, z + 2, x + 1, ry + 1, z + 7, 0);
      }
      this.merdiven(cx + 9, ry, cz, 1);
      this.sandikKoy(cx - 2, ry, cz - 2, 1);
      this.yerler.push({ ad: BB.YERALTI_ADI[this.il[0]] || 'Yeraltı Geçitleri', x: cx + 14, z: cz });
    }

    agac(x, y, z, tur) {
      const r = this.r;
      const h = tur === 'zeytin' ? 2 + r() : tur === 'kozalakli' ? 7 + r() * 5 : 4.5 + r() * 2.5;
      const govde = Math.max(2, Math.ceil(h * (tur === 'kozalakli' ? 0.75 : 0.7)));
      for (let i = 0; i < govde; i++) this.koy(x, y + i, z, B.GOVDE);
      this.agaclar.push({ x: x + 0.5, y: this.bozuk[z * S + x] ? y : Math.min(y, this.hf[z * S + x]), z: z + 0.5, tur, h, o: 0.85 + r() * 0.25, a: r() * 6.28, kar: this.al(x, y - 1, z) === B.KAR });
    }

    bitkiler() {
      const f = this.f, r = this.r, P = this.P;
      let yog = P.agacYog;
      if (f.orman) yog *= 3.5;
      if (f.sehir) yog *= 0.5;
      for (let z = 3; z < S - 3; z++) for (let x = 3; x < S - 3; x++) {
        const k = z * S + x; if (this.dolu[k]) continue;
        const g = this.ust[k]; if (g <= SU + 1) continue;
        const b = this.al(x, g, z);
        if (b !== B.CIMEN && b !== B.BOZKIR && b !== B.KAR && b !== B.KURU) continue;
        const cali = (boy) => this.agaclar.push({ x: x + 0.5 + (r() - 0.5) * 0.4, y: this.hf[k], z: z + 0.5 + (r() - 0.5) * 0.4, tur: 'cali', h: boy, o: 0.85 + r() * 0.25, a: r() * 6.28 });
        if (f.cay && z % 3 === 0 && b === B.CIMEN && r() < 0.6 && x % 24 < 18) { cali(0.7); continue; }
        if (f.findik && b === B.CIMEN && r() < 0.05) { cali(1 + r() * 0.8); continue; }
        if (f.meyve && x % 6 === 0 && z % 6 === 0 && r() < 0.8) { this.agac(x, g + 1, z, 'yaprakli'); continue; }
        let y2 = yog;
        if (this.gercek) { const o = this.gercek.orman[k]; y2 = o === 1 ? 0.11 : o === 2 ? 0.05 : P.agacYog * 0.5; if (this.gercek.yol[k]) y2 = 0; }
        if (r() < y2) {
          let tur = this.gercek && this.gercek.orman[k] === 2 ? 'yaprakli' : P.agac;
          if (f.zeytin && r() < 0.7) tur = 'zeytin';
          if (b === B.KAR) tur = 'kozalakli';
          this.agac(x, g + 1, z, tur);
        }
      }
    }

    haritaResmi() {
      const c = document.createElement('canvas'); c.width = c.height = S;
      const g = c.getContext('2d'); const img = g.createImageData(S, S);
      const renk = BB.BLOK.map(b => { const n = parseInt(b[5].slice(1).padEnd(6, '0'), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; });
      for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) {
        let y = H - 1; while (y > 0 && !this.al(x, y, z)) y--;
        const b = this.al(x, y, z); const c0 = renk[b];
        const k = 0.7 + (y / H) * 0.6;
        const o = (z * S + x) * 4;
        img.data[o] = Math.min(255, c0[0] * k); img.data[o + 1] = Math.min(255, c0[1] * k); img.data[o + 2] = Math.min(255, c0[2] * k); img.data[o + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      g.fillStyle = 'rgba(30,70,30,0.85)';
      for (const b of this.binalar) { g.fillStyle = STIL[b.stil].cati === 'kiremit' ? '#a84a35' : '#8d8d86'; g.fillRect(b.x0 - (STIL[b.stil].cati === 'kiremit' ? 0.5 : 0), b.z0 - (STIL[b.stil].cati === 'kiremit' ? 0.5 : 0), b.w + (STIL[b.stil].cati === 'kiremit' ? 1 : 0), b.d + (STIL[b.stil].cati === 'kiremit' ? 1 : 0)); }
      g.fillStyle = 'rgba(30,70,30,0.85)';
      for (const t of this.agaclar) { if (t.tur === 'cali' || t.tur === 'peri' || t.tur === 'baca') continue; g.beginPath(); g.arc(t.x, t.z, t.tur === 'kozalakli' ? 1.4 : 1.8, 0, 7); g.fill(); }
      this.harita = c;
    }

    // ---------------- AĞ (MESH) ----------------
    occ(x, y, z) { return BB.BLOK[this.al(x, y, z)][4] === 1 ? 1 : 0; }
    parcaAgi(p) {
      TO.n = 0; TT.n = 0;
      const x0 = p.cx * CH, z0 = p.cz * CH, v = this.v;
      const ao = [3, 3, 3, 3];
      for (let y = 0; y < H; y++) for (let z = z0; z < z0 + CH; z++) for (let x = x0; x < x0 + CH; x++) {
        const b = v[(y * S + z) * S + x]; if (!b) continue;
        const D = BB.BLOK[b], tur = D[4];
        if (tur === 5) continue;
        if (tur === 4 && !this.bozuk[z * S + x] && this.suUst) continue; // doğal su: düzlem olarak çizilir
        const kol = z * S + x, doga = DOGAL[b] === 1 && !this.bozuk[kol];
        for (let f = 0; f < 6; f++) {
          const n = YON[f];
          if (doga) {
            if (f === 2) continue; // üst yüzey pürüzsüz arazi ağıyla çizilir
            if (f !== 3) {
              const nx2 = x + n[0], nz2 = z + n[2];
              const kn = nx2 < 0 || nz2 < 0 || nx2 >= S || nz2 >= S ? kol : nz2 * S + nx2;
              if (!this.bozuk[kn] && y >= Math.floor(Math.min(this.hf[kol], this.hf[kn])) - 1) continue;
            }
          }
          const nb = this.al(x + n[0], y + n[1], z + n[2]);
          const nk = BB.BLOK[nb][4];
          let ciz;
          if (tur === 1) ciz = nk !== 1;
          else if (tur === 2 || tur === 3) ciz = nk !== 1 && nb !== b;
          else ciz = nb === 0 || (nk !== 1 && nk !== 4 && f !== 3);
          if (!ciz) continue;
          const ti = BB.TILE[f === 2 ? D[1] : f === 3 ? D[3] : D[2]];
          const u0 = (ti % 16) / 16, v0 = Math.floor(ti / 16) / 16;
          const hedef = tur >= 3 ? TT : TO;
          if (tur <= 2) {
            const na = f >> 1, a1 = na === 0 ? 1 : 0, a2 = na === 2 ? 1 : 2;
            const px = x + n[0], py = y + n[1], pz = z + n[2];
            for (let c = 0; c < 4; c++) {
              const k = KOSE[f][c];
              const d1 = [0, 0, 0], d2 = [0, 0, 0];
              d1[a1] = k[a1] ? 1 : -1; d2[a2] = k[a2] ? 1 : -1;
              const s1 = this.occ(px + d1[0], py + d1[1], pz + d1[2]);
              const s2 = this.occ(px + d2[0], py + d2[1], pz + d2[2]);
              const cc = this.occ(px + d1[0] + d2[0], py + d1[1] + d2[1], pz + d1[2] + d2[2]);
              ao[c] = s1 && s2 ? 0 : 3 - (s1 + s2 + cc);
            }
          } else { ao[0] = ao[1] = ao[2] = ao[3] = 3; }
          const ters = ao[0] + ao[2] < ao[1] + ao[3];
          const sira = ters ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3];
          const ustSu = tur === 4 && this.al(x, y + 1, z) !== b;
          const pay = PAY[f];
          for (let s = 0; s < 6; s++) {
            const i = sira[s], k = KOSE[f][i];
            let yy = y + k[1];
            if (ustSu && k[1] === 1) yy -= 0.12;
            hedef.ekle(x + k[0], yy, z + k[2], u0 + EPS + UVK[i][0] * (US - 2 * EPS), v0 + EPS + UVK[i][1] * (US - 2 * EPS), pay * AOK[ao[i]]);
          }
        }
      }
      // Pürüzsüz arazi yüzeyi (yükseklik alanı)
      const TIL = {}; TIL[B.CIMEN] = 'cimen_ust'; TIL[B.BOZKIR] = 'kuruot_ust'; TIL[B.KAR] = 'kar'; TIL[B.KUM] = 'kum'; TIL[B.TAS] = 'tas'; TIL[B.KURU] = 'kuru'; TIL[B.TOPRAK] = 'toprak'; TIL[B.ASFALT] = 'asfalt';
      for (let z = z0; z < z0 + CH; z++) for (let x = x0; x < x0 + CH; x++) {
        const k = z * S + x; if (this.bozuk[k]) continue;
        const ust = this.al(x, this.zem[k] - 1, z);
        let tile = TIL[ust] || 'kum';
        const a = this.kose(x, z), bb = this.kose(x + 1, z), c = this.kose(x, z + 1), d = this.kose(x + 1, z + 1);
        const egim = Math.max(Math.abs(a - bb), Math.abs(a - c), Math.abs(bb - d), Math.abs(c - d));
        if (egim > 1.25 && (tile === 'cimen_ust' || tile === 'kuruot_ust' || tile === 'kuru' || tile === 'toprak')) tile = 'tas';
        const ti = BB.TILE[tile], u0 = (ti % 16) / 16 + EPS, v0 = Math.floor(ti / 16) / 16 + EPS, us = US - 2 * EPS;
        const nx = (a + c - bb - d) / 2, nz = (a + bb - c - d) / 2, l = Math.hypot(nx, 1, nz);
        const renkK = 0.88 + 0.22 * this.renkGur.f2(x * 0.06, z * 0.06, 3);
        const sh = (0.6 + 0.45 * Math.max(0, (nx * ISIK[0] + ISIK[1] + nz * ISIK[2]) / l)) * renkK;
        const hs = ((x * 73856093) ^ (z * 19349663)) >>> 0, fu = hs & 1, fv = (hs >> 1) & 1;
        const P = [[x, c, z + 1, fu, 1 - fv], [x + 1, d, z + 1, 1 - fu, 1 - fv], [x + 1, bb, z, 1 - fu, fv], [x, a, z, fu, fv]];
        const sira = Math.abs(a - d) > Math.abs(bb - c) ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3];
        for (const i of sira) { const q = P[i]; TO.ekle(q[0], q[1], q[2], u0 + q[3] * us, v0 + q[4] * us, sh); }
        // su düzlemi: araziyle kesiştiği yerde doğal, yumuşak kıyı çizgisi oluşur
        if (this.suUst) {
          let wl = 0;
          for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const xx = x + dx, zz = z + dz; if (xx >= 0 && zz >= 0 && xx < S && zz < S) wl = Math.max(wl, this.suUst[zz * S + xx]); }
          if (wl > 0 && Math.min(a, bb, c, d) < wl) {
            const tw = BB.TILE.su, su0 = (tw % 16) / 16 + EPS, sv0 = Math.floor(tw / 16) / 16 + EPS;
            const W2 = [[x, z + 1, 0, 1], [x + 1, z + 1, 1, 1], [x + 1, z, 1, 0], [x, z, 0, 0]];
            for (const i of [0, 1, 2, 0, 2, 3]) { const q = W2[i]; TT.ekle(q[0], wl, q[1], su0 + q[2] * us, sv0 + q[3] * us, 1); }
          }
        }
      }
      for (const yol of this.yolCizgileri) this.yolAgi(yol, p);
      for (const ps of this.pistler) if (Math.floor(ps.x / CH) === p.cx && Math.floor(ps.z / CH) === p.cz) {
        const ti = BB.TILE.pist, u0 = (ti % 16) / 16 + EPS, v0 = Math.floor(ti / 16) / 16 + EPS, us = US - 2 * EPS, y = ps.y + 0.06, r = 3.5;
        const Q = [[ps.x - r, y, ps.z + r, 0, 1], [ps.x + r, y, ps.z + r, 1, 1], [ps.x + r, y, ps.z - r, 1, 0], [ps.x - r, y, ps.z - r, 0, 0]];
        for (const i of [0, 1, 2, 0, 2, 3]) TO.ekle(Q[i][0], Q[i][1], Q[i][2], u0 + Q[i][3] * us, v0 + Q[i][4] * us, 1);
      }
      for (const m of this.mdl[p.cx + ',' + p.cz] || []) this.mdlCiz(m);
      for (const b of this.binalar) if (Math.floor((b.x0 + b.w / 2) / CH) === p.cx && Math.floor((b.z0 + b.d / 2) / CH) === p.cz) this.binaAgi(b);
      for (const c of this.catilar) if (Math.floor((c.x0 + c.x1) / 2 / CH) === p.cx && Math.floor((c.z0 + c.z1) / 2 / CH) === p.cz) this.catiAgi(c);
      for (const t of this.agaclar) if (Math.floor(t.x / CH) === p.cx && Math.floor(t.z / CH) === p.cz) this.agacAgi(t);
      return { o: TO.bitir(), t: TT.bitir() };
    }
    // Düşük poligonlu ağaç modeli (PUBG tarzı): gövde + konik ya da yuvarlak taç
    prizma(cx, cz, r0, r1, y0, y1, n, tile, k, alt, ust, a0) {
      const ti = BB.TILE[tile], u0 = (ti % 16) / 16, v0 = Math.floor(ti / 16) / 16, us = US - 2 * EPS;
      const P = (a, r, y) => [cx + Math.cos(a) * r, y, cz + Math.sin(a) * r];
      const isik = (nx, ny, nz) => { const l = Math.hypot(nx, ny, nz) || 1; return k * (0.5 + 0.5 * Math.max(0, (nx * ISIK[0] + ny * ISIK[1] + nz * ISIK[2]) / l)); };
      const egim = (r0 - r1) / Math.max(0.01, y1 - y0);
      for (let i = 0; i < n; i++) {
        const a = a0 + i / n * Math.PI * 2, b = a0 + (i + 1) / n * Math.PI * 2, m = (a + b) / 2;
        const s = isik(Math.cos(m), egim, Math.sin(m));
        const b0 = P(a, r0, y0), b1 = P(b, r0, y0), t0 = P(a, r1, y1), t1 = P(b, r1, y1);
        const ua = u0 + EPS + (i / n) * us, ub = u0 + EPS + ((i + 1) / n) * us;
        for (const [q, u, v] of [[b1, ub, 1], [b0, ua, 1], [t0, ua, 0], [b1, ub, 1], [t0, ua, 0], [t1, ub, 0]]) TO.ekle(q[0], q[1], q[2], u, v0 + EPS + v * us, s);
        if (alt && r0 > 0) { const sa = isik(0, -1, 0) + 0.15; for (const q of [[cx, y0, cz], b0, b1]) TO.ekle(q[0], q[1], q[2], u0 + 0.02, v0 + 0.02, sa); }
        if (ust && r1 > 0) { const su = isik(0, 1, 0); for (const q of [[cx, y1, cz], t1, t0]) TO.ekle(q[0], q[1], q[2], u0 + 0.02, v0 + 0.02, su); }
      }
    }
    // Arazi yüzeyinin her noktadaki yüksekliği (yol ve modeller için)
    yuzey(px, pz) {
      const h = this.yumusakYukseklik(px, pz);
      if (h !== null) return h;
      const x = BB.clamp(Math.floor(px), 0, S - 1), z = BB.clamp(Math.floor(pz), 0, S - 1);
      return this.zem[z * S + x];
    }
    // Araziyi izleyen yol şeridi (yalnızca bu parçadaki bölümler)
    yolAgi(yol, p) {
      const ti = BB.TILE[yol.tile], u0 = (ti % 16) / 16 + EPS, v0 = Math.floor(ti / 16) / 16 + EPS, us = US - 2 * EPS;
      const x0 = p.cx * CH, z0 = p.cz * CH;
      for (let i = 1; i < yol.p.length; i++) {
        const [ax, az] = yol.p[i - 1], [bx, bz] = yol.p[i];
        const L = Math.hypot(bx - ax, bz - az); if (L < 0.01) continue;
        const n = Math.max(1, Math.ceil(L / 1.5)), dx = (bx - ax) / L, dz = (bz - az) / L, wx = -dz * yol.w / 2, wz = dx * yol.w / 2;
        for (let j = 0; j < n; j++) {
          const t0 = j / n, t1 = (j + 1) / n;
          const px0 = ax + (bx - ax) * t0, pz0 = az + (bz - az) * t0, px1 = ax + (bx - ax) * t1, pz1 = az + (bz - az) * t1;
          const mx = (px0 + px1) / 2, mz = (pz0 + pz1) / 2;
          if (mx < x0 || mx >= x0 + CH || mz < z0 || mz >= z0 + CH) continue;
          const C = [[px0 - wx, pz0 - wz, 0, 0], [px0 + wx, pz0 + wz, 1, 0], [px1 + wx, pz1 + wz, 1, 1], [px1 - wx, pz1 - wz, 0, 1]].map(q => [q[0], this.yuzey(q[0], q[1]) + 0.12, q[1], q[2], q[3]]);
          if (C.some(q => q[1] < SU + 1.1)) continue;
          // yüzün yukarı bakması için sarım yönünü kontrol et
          const e1 = [C[1][0] - C[0][0], C[1][2] - C[0][2]], e2 = [C[2][0] - C[0][0], C[2][2] - C[0][2]];
          const yukari = e1[1] * e2[0] - e1[0] * e2[1] > 0;
          for (const k of yukari ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) TO.ekle(C[k][0], C[k][1], C[k][2], u0 + C[k][3] * us, v0 + C[k][4] * us, 0.95);
        }
      }
    }
    // Dokulu dörtgen: P0→P1 (s), P0→P3 (t); n istenen yüz yönü; su/sv doku tekrar boyu (m)
    dortgen(P0, P1, P2, P3, tile, k, n, su, sv, saydam) {
      const ti = BB.TILE[tile], u0 = (ti % 16) / 16 + EPS, v0 = Math.floor(ti / 16) / 16 + EPS, us = US - 2 * EPS;
      const ex = [P1[0] - P0[0], P1[1] - P0[1], P1[2] - P0[2]], ey = [P3[0] - P0[0], P3[1] - P0[1], P3[2] - P0[2]];
      const Ls = Math.hypot(ex[0], ex[1], ex[2]), Lt = Math.hypot(ey[0], ey[1], ey[2]);
      if (Ls < 1e-4 || Lt < 1e-4) return;
      const cr = [ex[1] * ey[2] - ex[2] * ey[1], ex[2] * ey[0] - ex[0] * ey[2], ex[0] * ey[1] - ex[1] * ey[0]];
      const ters = cr[0] * n[0] + cr[1] * n[1] + cr[2] * n[2] < 0;
      const ln = Math.hypot(n[0], n[1], n[2]) || 1;
      const dot = (n[0] * ISIK[0] + n[1] * ISIK[1] + n[2] * ISIK[2]) / ln;
      const sh = k * (n[1] / ln < -0.5 ? 0.58 : 0.62 + 0.4 * Math.max(0, dot));
      su = su || 1; sv = sv || 1;
      const ns = Math.max(1, Math.ceil(Ls / su - 1e-4)), nt = Math.max(1, Math.ceil(Lt / sv - 1e-4));
      const buf = saydam ? TT : TO, sira = ters ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3];
      for (let i = 0; i < ns; i++) for (let j = 0; j < nt; j++) {
        const a0 = i * su / Ls, a1 = Math.min(1, (i + 1) * su / Ls), b0 = j * sv / Lt, b1 = Math.min(1, (j + 1) * sv / Lt);
        const C = [[a0, b0], [a1, b0], [a1, b1], [a0, b1]];
        for (const q of sira) {
          const [a, bb] = C[q];
          const u = BB.clamp((a * Ls - i * su) / su, 0, 1), v = BB.clamp(1 - (bb * Lt - j * sv) / sv, 0, 1);
          buf.ekle(P0[0] + ex[0] * a + ey[0] * bb, P0[1] + ex[1] * a + ey[1] * bb, P0[2] + ex[2] * a + ey[2] * bb, u0 + u * us, v0 + v * us, sh);
        }
      }
    }
    // Eksene hizalı kutu modeli
    kutuM(x0, y0, z0, x1, y1, z1, tile, k, alt, su) {
      if (x0 > x1) [x0, x1] = [x1, x0]; if (y0 > y1) [y0, y1] = [y1, y0]; if (z0 > z1) [z0, z1] = [z1, z0];
      k = k || 1; su = su || 1;
      this.dortgen([x1, y0, z0], [x1, y0, z1], [x1, y1, z1], [x1, y1, z0], tile, k, [1, 0, 0], su, su);
      this.dortgen([x0, y0, z1], [x0, y0, z0], [x0, y1, z0], [x0, y1, z1], tile, k, [-1, 0, 0], su, su);
      this.dortgen([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], tile, k, [0, 0, 1], su, su);
      this.dortgen([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], tile, k, [0, 0, -1], su, su);
      this.dortgen([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], tile, k, [0, 1, 0], su, su);
      if (alt) this.dortgen([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1], tile, k, [0, -1, 0], su, su);
    }
    // Gerçek ev modeli: sıvalı/tuğla duvarlar, çerçeveli camlı pencereler, kapı, kat silmeleri, saçak, merdiven, eşya
    binaAgi(b) {
      const { x0, z0, w, d, g, katlar, stil, kx, temel } = b, M = STIL[stil], yuk = 4 * katlar;
      const yan = bl => BB.BLOK[bl][2];
      const dis = yan(M.duvar), kose = yan(M.kose), taban = yan(M.taban);
      const ic = stil === 'ahsap' ? 'tahta' : 'badana';
      const duz = M.cati !== 'kiremit';
      const ust = g + yuk + (duz ? 3 : 2);
      const cerceve = stil === 'ahsap' || stil === 'kerpic' ? 'koyu_ahsap' : stil === 'modern' ? 'kursun' : stil === 'beyaz' ? 'koyu_ahsap' : 'badana';
      const kepenk = stil === 'beyaz' ? 'cini' : stil === 'ahsap' || stil === 'tugla' ? 'koyu_ahsap' : null;
      const ayna = stil === 'modern' ? 'beton' : stil === 'tas_gd' ? 'mardin' : 'tas';
      const tg = 0.42;
      // temel / su basmanı
      this.kutuM(x0 - 0.12, temel - 1.5, z0 - 0.12, x0 + w + 0.12, g + 0.97, z0 + d + 0.12, ayna, 0.92);
      const YAN = [
        { L: w, s0: x0, o: [0, 0, -1], sd: [1, 0, 0], W: (s, t, y) => [s, y, z0 + t], on: true },
        { L: w, s0: x0, o: [0, 0, 1], sd: [1, 0, 0], W: (s, t, y) => [s, y, z0 + d - t] },
        { L: d, s0: z0, o: [-1, 0, 0], sd: [0, 0, 1], W: (s, t, y) => [x0 + t, y, s] },
        { L: d, s0: z0, o: [1, 0, 0], sd: [0, 0, 1], W: (s, t, y) => [x0 + w - t, y, s] }
      ];
      const neg = v => [-v[0], -v[1], -v[2]];
      for (const Y of YAN) {
        const Wf = Y.W;
        const yuz = (sA, sB, t, y0, y1, tile, n) => { if (y1 - y0 > 0.01) { const tk = /beton|badana|kerpic/.test(tile) ? 2 : 1; this.dortgen(Wf(sA, t, y0), Wf(sB, t, y0), Wf(sB, t, y1), Wf(sA, t, y1), tile, 1, n, tk, tk); } };
        const kutu = (sA, sB, tA, tB, yA, yB, tile, k) => { const p = Wf(sA, tA, yA), q = Wf(sB, tB, yB); this.kutuM(p[0], p[1], p[2], q[0], q[1], q[2], tile, k || 1, true, 1); };
        for (let i = 0; i < Y.L; i++) {
          const a = Y.s0 + i, koseMi = i === 0 || i === Y.L - 1;
          const ac = [];
          if (!koseMi) {
            const kapi = Y.on && a === kx;
            if (kapi) ac.push({ y0: g + 1, y1: g + 3, kapi: true });
            for (let k = 0; k < katlar; k++) {
              const xx = Y.sd[0] ? i : (Y.o[0] < 0 ? 0 : w - 1), zz = Y.sd[2] ? i : (Y.o[2] < 0 ? 0 : d - 1);
              if ((xx + zz) % 3 === 1 && !(kapi && k === 0)) ac.push({ y0: g + 4 * k + 2, y1: g + 4 * k + 4 });
            }
          }
          // dış yüz
          let y = g + 0.97;
          for (const o of ac) { yuz(a, a + 1, 0, y, o.y0, dis, Y.o); y = o.y1; }
          yuz(a, a + 1, 0, y, ust, dis, Y.o);
          if (koseMi) continue;
          // iç yüz
          y = g + 1;
          for (const o of ac) { yuz(a, a + 1, 1, y, o.y0, ic, neg(Y.o)); y = o.y1; }
          yuz(a, a + 1, 1, y, g + yuk + 1, ic, neg(Y.o));
          // açıklıklar
          for (const o of ac) {
            const ts = o.kapi ? 0.5 : tg;
            for (const [t0, t1, tile] of [[0, ts, dis], [ts, 1, ic]]) {
              this.dortgen(Wf(a, t0, o.y0), Wf(a, t1, o.y0), Wf(a, t1, o.y1), Wf(a, t0, o.y1), tile, 0.9, Y.sd, 1, 1);
              this.dortgen(Wf(a + 1, t0, o.y0), Wf(a + 1, t1, o.y0), Wf(a + 1, t1, o.y1), Wf(a + 1, t0, o.y1), tile, 0.9, neg(Y.sd), 1, 1);
              this.dortgen(Wf(a, t0, o.y1), Wf(a + 1, t0, o.y1), Wf(a + 1, t1, o.y1), Wf(a, t1, o.y1), tile, 0.8, [0, -1, 0], 1, 1);
              if (!o.kapi) this.dortgen(Wf(a, t0, o.y0), Wf(a + 1, t0, o.y0), Wf(a + 1, t1, o.y0), Wf(a, t1, o.y0), tile, 1, [0, 1, 0], 1, 1);
            }
            if (o.kapi) {
              this.dortgen(Wf(a, 0, o.y0), Wf(a + 1, 0, o.y0), Wf(a + 1, 1, o.y0), Wf(a, 1, o.y0), taban, 1, [0, 1, 0], 1, 1);
              kutu(a - 0.1, a + 0.02, -0.06, 0.12, o.y0, o.y1 + 0.1, cerceve);
              kutu(a + 0.98, a + 1.1, -0.06, 0.12, o.y0, o.y1 + 0.1, cerceve);
              kutu(a - 0.1, a + 1.1, -0.06, 0.12, o.y1, o.y1 + 0.12, cerceve);
              kutu(a + 0.04, a + 0.1, 1, 1.88, o.y0, o.y1 - 0.05, 'koyu_ahsap'); // içe açık kapı kanadı
              // dış basamaklar
              const ps = Wf(a + 0.5, -0.9, 0), zem = this.yuzey(ps[0], ps[2]), fark = g + 1 - zem;
              if (fark > 0.3) {
                const n = Math.min(6, Math.ceil(fark / 0.3));
                for (let j = 0; j < n; j++) kutu(a - 0.25, a + 1.25, -(n - j) * 0.32, j === n - 1 ? 0.12 : -(n - j - 1) * 0.32, zem - 0.6, zem + (j + 1) * fark / n, ayna, 0.95);
              }
              continue;
            }
            // cam + çerçeve + denizlik + söve + kepenk
            const P = [Wf(a, tg, o.y0), Wf(a + 1, tg, o.y0), Wf(a + 1, tg, o.y1), Wf(a, tg, o.y1)];
            this.dortgen(P[0], P[1], P[2], P[3], 'cam', 1, Y.o, 1, 2, true);
            const f0 = tg - 0.05, f1 = tg + 0.05;
            kutu(a, a + 0.09, f0, f1, o.y0, o.y1, cerceve); kutu(a + 0.91, a + 1, f0, f1, o.y0, o.y1, cerceve);
            kutu(a, a + 1, f0, f1, o.y0, o.y0 + 0.09, cerceve); kutu(a, a + 1, f0, f1, o.y1 - 0.09, o.y1, cerceve);
            kutu(a + 0.47, a + 0.53, f0, f1, o.y0, o.y1, cerceve); kutu(a, a + 1, f0, f1, o.y0 + 1.1, o.y0 + 1.16, cerceve);
            kutu(a - 0.1, a + 1.1, -0.16, 0.08, o.y0 - 0.1, o.y0 + 0.02, ayna);
            kutu(a - 0.08, a + 1.08, -0.06, 0.02, o.y1, o.y1 + 0.16, kose);
            if (kepenk) { kutu(a - 0.48, a - 0.04, -0.07, 0, o.y0, o.y1, kepenk, 0.95); kutu(a + 1.04, a + 1.48, -0.07, 0, o.y0, o.y1, kepenk, 0.95); }
          }
        }
        // kat silmeleri
        for (let k = 0; k < katlar - 1; k++) kutu(Y.s0 - 0.12, Y.s0 + Y.L + 0.12, -0.12, 0.2, g + 4 * k + 4.08, g + 4 * k + 4.4, kose, 0.95);
        if (duz) {
          // korkuluk duvarı iç yüzü + harpuşta
          yuz(Y.s0 + 1, Y.s0 + Y.L - 1, 1, g + yuk + 2, ust, dis, neg(Y.o));
          kutu(Y.s0 - 0.1, Y.s0 + Y.L + 0.1, -0.1, 1.06, ust, ust + 0.14, ayna);
        } else {
          kutu(Y.s0 - 0.45, Y.s0 + Y.L + 0.45, -0.45, 0.05, ust - 0.24, ust, 'koyu_ahsap', 0.9); // saçak
        }
      }
      // köşe pilastrları
      for (const X of [x0, x0 + w]) for (const Z of [z0, z0 + d]) {
        const xa = X === x0 ? x0 - 0.08 : X - 0.42, za = Z === z0 ? z0 - 0.08 : Z - 0.42;
        this.kutuM(xa, g + 0.97, za, xa + 0.5, ust - (duz ? 0 : 0.24), za + 0.5, kose, 0.97);
      }
      if (duz) {
        const ct = stil === 'kerpic' ? 'toprak' : stil === 'tas_gd' ? 'mardin' : 'beton';
        this.dortgen([x0 + 1, g + yuk + 2, z0 + 1], [x0 + w - 1, g + yuk + 2, z0 + 1], [x0 + w - 1, g + yuk + 2, z0 + d - 1], [x0 + 1, g + yuk + 2, z0 + d - 1], ct, 1, [0, 1, 0], 1, 1);
        this.dortgen([x0 + 1, g + yuk + 1, z0 + 1], [x0 + w - 1, g + yuk + 1, z0 + 1], [x0 + w - 1, g + yuk + 1, z0 + d - 1], [x0 + 1, g + yuk + 1, z0 + d - 1], ic, 1, [0, -1, 0], 1, 1);
        if (stil === 'modern') this.kutuM(x0 + w - 3, g + yuk + 2, z0 + 1.5, x0 + w - 1.6, g + yuk + 3.3, z0 + 2.9, 'kursun', 0.9); // su deposu / klima
      }
      // iç merdiven
      for (let k = 1; k < katlar; k++) {
        const taban0 = g + 4 * (k - 1) + 1, zz = z0 + d - 2;
        for (let s2 = 1; s2 <= 4 && s2 < w - 1; s2++) for (let j = 0; j < 4; j++)
          this.kutuM(x0 + s2 + j / 4, taban0, zz, x0 + s2 + 1, taban0 + s2 - 1 + (j + 1) / 4, zz + 1, 'tahta', 0.95);
      }
      // eşyalar (yalnızca görsel): masa, dolap, kanepe
      const rr = BB.rng(b.tohum), mx = x0 + 1.6 + rr() * (w - 4.2), mz = z0 + 1.6 + rr() * (d - 4.4), fy = g + 1;
      this.kutuM(mx, fy + 0.72, mz, mx + 1.2, fy + 0.8, mz + 0.8, 'koyu_ahsap');
      for (const [lx, lz] of [[0.05, 0.05], [1.07, 0.05], [0.05, 0.67], [1.07, 0.67]]) this.kutuM(mx + lx, fy, mz + lz, mx + lx + 0.08, fy + 0.72, mz + lz + 0.08, 'koyu_ahsap');
      this.kutuM(x0 + w - 1.55, fy, z0 + 1.05, x0 + w - 1.02, fy + 1.9, z0 + 2.2, 'tahta', 0.85);
      if (w > 5) { this.kutuM(x0 + 1.05, fy, z0 + 1.1, x0 + 1.85, fy + 0.45, z0 + 3, stil === 'beyaz' ? 'cini' : 'kerpic', 0.9); this.kutuM(x0 + 1.05, fy + 0.45, z0 + 1.1, x0 + 1.25, fy + 0.85, z0 + 3, stil === 'beyaz' ? 'cini' : 'kerpic', 0.9); }
    }
    ucgen(p0, p1, p2, tile, s) {
      const ti = BB.TILE[tile], u0 = (ti % 16) / 16 + EPS, v0 = Math.floor(ti / 16) / 16 + EPS, us = US - 2 * EPS;
      const ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2], bx = p2[0] - p0[0], by = p2[1] - p0[1], bz = p2[2] - p0[2];
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      if (ny < 0) { const t = p1; p1 = p2; p2 = t; }
      const l = Math.hypot(nx, ny, nz) || 1, sg = Math.sign(ny) || 1;
      const isik = s * (0.55 + 0.45 * Math.max(0, (nx * sg * ISIK[0] + Math.abs(ny) * ISIK[1] + nz * sg * ISIK[2]) / l));
      const uv = (p) => [u0 + (((p[0] + p[2]) % 3 + 3) % 3) / 3 * us, v0 + ((p[1] % 1 + 1) % 1) * us];
      for (const p of [p0, p1, p2]) { const q = uv(p); TO.ekle(p[0], p[1], p[2], q[0], q[1], isik); }
    }
    catiAgi(c) {
      const { x0, z0, x1, z1, y, h } = c, xm = (x0 + x1) / 2, zm = (z0 + z1) / 2;
      const A = [x0, y, z0], Bk = [x1, y, z0], C = [x1, y, z1], Dk = [x0, y, z1];
      let R1, R2;
      if (x1 - x0 >= z1 - z0) { const r = (z1 - z0) / 2; R1 = [x0 + r, y + h, zm]; R2 = [x1 - r, y + h, zm]; }
      else { const r = (x1 - x0) / 2; R1 = [xm, y + h, z0 + r]; R2 = [xm, y + h, z1 - r]; }
      const t = 'kiremit';
      if (x1 - x0 >= z1 - z0) {
        this.ucgen(A, Bk, R2, t, 1); this.ucgen(A, R2, R1, t, 1);
        this.ucgen(C, Dk, R1, t, 1); this.ucgen(C, R1, R2, t, 1);
        this.ucgen(Dk, A, R1, t, 1); this.ucgen(Bk, C, R2, t, 1);
      } else {
        this.ucgen(Bk, C, R2, t, 1); this.ucgen(Bk, R2, R1, t, 1);
        this.ucgen(Dk, A, R1, t, 1); this.ucgen(Dk, R1, R2, t, 1);
        this.ucgen(A, Bk, R1, t, 1); this.ucgen(C, Dk, R2, t, 1);
      }
    }
    agacAgi(t) {
      const { x, y, z, h, o, a } = t;
      if (t.tur === 'baca') {
        this.prizma(x, z, t.r, t.r * 0.8, y, y + h, 14, 'tugla', 0.95, false, false, 0);
        this.prizma(x, z, t.r * 0.95, t.r * 0.95, y + h - 0.6, y + h + 0.2, 14, 'beton', 0.9, false, true, 0);
        return;
      }
      if (t.tur === 'peri') {
        this.prizma(x, z, t.r + 0.6, 0.55, y, y + h, 11, 'tuf', o, false, false, a);
        this.prizma(x, z, 0.55, 1.5, y + h - 0.1, y + h + 0.5, 9, 'tas', o, true, false, a);
        this.prizma(x, z, 1.5, 0.15, y + h + 0.5, y + h + 1.3, 9, 'tas', o, false, true, a);
        return;
      }
      if (t.tur === 'cali') {
        this.prizma(x, z, 0.35, 0.85, y - 0.15, y + h * 0.55, 7, 'cali_duz', o, false, false, a);
        this.prizma(x, z, 0.85, 0.25, y + h * 0.55, y + h, 7, 'cali_duz', o, false, true, a);
        return;
      }
      if (t.tur === 'kozalakli') {
        this.prizma(x, z, 0.17, 0.11, y, y + h * 0.75, 6, 'govde', o, false, false, a);
        for (let i = 0; i < 3; i++) {
          const yb = y + h * (0.28 + i * 0.22), r = (1.75 - i * 0.45) * (0.85 + h / 40);
          this.prizma(x, z, r, 0, yb, yb + h * 0.42, 8, t.kar ? 'kar' : 'cam_yaprak', o, true, false, a + i);
        }
      } else if (t.tur === 'zeytin') {
        this.prizma(x, z, 0.2, 0.14, y, y + h * 0.85, 6, 'govde', o, false, false, a);
        this.prizma(x, z, 0.8, 1.8, y + h * 0.6, y + h + 0.35, 7, 'zeytin_duz', o, true, false, a);
        this.prizma(x, z, 1.8, 1.0, y + h + 0.35, y + h + 1.0, 7, 'zeytin_duz', o, false, true, a);
      } else {
        this.prizma(x, z, 0.2, 0.15, y, y + h * 0.7, 6, 'govde', o, false, false, a);
        this.prizma(x, z, 0.7, 2.0, y + h * 0.45, y + h * 0.75, 7, 'yaprak_duz', o, true, false, a);
        this.prizma(x, z, 2.0, 1.5, y + h * 0.75, y + h * 0.98, 7, 'yaprak_duz', o, false, false, a);
        this.prizma(x, z, 1.5, 0.6, y + h * 0.98, y + h * 1.15, 7, 'yaprak_duz', o, false, true, a);
      }
    }
    engelli(x, z) {
      const y = this.zem[z * S + x], b = this.al(x, y, z);
      if (b && b !== B.SU) return true;
      return !DOGAL[this.al(x, y - 1, z)];
    }
    yumusakHucre(x, y, z) {
      if (x < 0 || z < 0 || x >= S || z >= S) return false;
      return !this.bozuk[z * S + x] && DOGAL[this.al(x, y, z)] === 1;
    }
    // Arazi ağı köşesinin yüksekliği: çevresindeki 4 sütunun ortalaması (bozulmuş sütunlarda blok üstü)
    kose(cx, cz) {
      let t = 0;
      for (let i = 0; i < 4; i++) {
        const x = BB.clamp(cx - 1 + (i & 1), 0, S - 1), z = BB.clamp(cz - 1 + (i >> 1), 0, S - 1), k = z * S + x;
        t += this.bozuk[k] ? this.zem[k] : this.hf[k];
      }
      return t / 4;
    }
    // Yumuşatılmış zemin yüksekliği (fizik için); sütun yumuşak değilse null
    yumusakYukseklik(px, pz) {
      const x = Math.floor(px), z = Math.floor(pz);
      if (x < 0 || z < 0 || x >= S || z >= S) return null;
      if (this.bozuk[z * S + x]) return null;
      const fx = px - x, fz = pz - z;
      const a = this.kose(x, z), b = this.kose(x + 1, z), c = this.kose(x, z + 1), d = this.kose(x + 1, z + 1);
      return (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz;
    }
    zemGuncelle(x, z) {
      let yy = Math.min(H - 1, this.zem[z * S + x] + 1);
      while (yy > 0 && (!this.al(x, yy, z) || this.al(x, yy, z) === B.SU || BB.BLOK[this.al(x, yy, z)][4] !== 1)) yy--;
      if (DOGAL[this.al(x, yy, z)]) this.zem[z * S + x] = yy + 1;
    }
    parcaKirlet(x, z) {
      const n = S / CH;
      const isaret = (cx, cz) => { if (cx >= 0 && cz >= 0 && cx < n && cz < n) this.parcalar[cz * n + cx].kirli = true; };
      const cx = Math.floor(x / CH), cz = Math.floor(z / CH);
      isaret(cx, cz);
      if (x % CH === 0) isaret(cx - 1, cz); if (x % CH === CH - 1) isaret(cx + 1, cz);
      if (z % CH === 0) isaret(cx, cz - 1); if (z % CH === CH - 1) isaret(cx, cz + 1);
    }
    blokDegistir(x, y, z, b) {
      if (x < 0 || z < 0 || x >= S || z >= S || y < 1 || y >= H) return false;
      const k = z * S + x, z0 = this.zem[k];
      if (y <= z0 + 1 || DOGAL[b]) this.bozuk[k] = 1;
      this.koy(x, y, z, b);
      if (b === 0 && y === z0 - 1) this.zemGuncelle(x, z);
      else if (DOGAL[b] && y === z0) this.zem[k] = y + 1;
      this.ust[k] = this.zemin(x, z);
      this.parcaKirlet(x, z);
      if (this.harita) {
        const g = this.harita.getContext('2d');
        let yy = H - 1; while (yy > 0 && !this.al(x, yy, z)) yy--;
        g.fillStyle = BB.BLOK[this.al(x, yy, z)][5]; g.fillRect(x, z, 1, 1);
      }
      return true;
    }

    // DDA ışın izleme. filtre(b) true ise isabet.
    isin(ox, oy, oz, dx, dy, dz, maxD, filtre) {
      let x = Math.floor(ox), y = Math.floor(oy), z = Math.floor(oz);
      const sx = dx > 0 ? 1 : -1, sy = dy > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
      const tdx = Math.abs(1 / dx), tdy = Math.abs(1 / dy), tdz = Math.abs(1 / dz);
      let tmx = dx === 0 ? Infinity : (dx > 0 ? x + 1 - ox : ox - x) * tdx;
      let tmy = dy === 0 ? Infinity : (dy > 0 ? y + 1 - oy : oy - y) * tdy;
      let tmz = dz === 0 ? Infinity : (dz > 0 ? z + 1 - oz : oz - z) * tdz;
      let nx = 0, ny = 0, nz = 0, t = 0;
      while (t <= maxD) {
        const b = this.al(x, y, z);
        if (b && filtre(b)) return { x, y, z, nx, ny, nz, d: t, b };
        if (tmx < tmy && tmx < tmz) { x += sx; t = tmx; tmx += tdx; nx = -sx; ny = 0; nz = 0; }
        else if (tmy < tmz) { y += sy; t = tmy; tmy += tdy; nx = 0; ny = -sy; nz = 0; }
        else { z += sz; t = tmz; tmz += tdz; nx = 0; ny = 0; nz = -sz; }
        if (y < 0 || y >= H + 20) return null;
      }
      return null;
    }

    // Patlama: yarıçap içindeki blokları yok eder (ana kaya ve su hariç)
    patlat(cx, cy, cz, R) {
      const ri = Math.ceil(R);
      for (let dy = -ri; dy <= ri; dy++) for (let dz = -ri; dz <= ri; dz++) for (let dx = -ri; dx <= ri; dx++) {
        if (dx * dx + dy * dy + dz * dz > R * R) continue;
        const x = Math.floor(cx) + dx, y = Math.floor(cy) + dy, z = Math.floor(cz) + dz;
        const b = this.al(x, y, z);
        if (b !== B.CAM) continue; // arazi ve yapılar yıkılmaz, yalnızca camlar kırılır
        this.koy(x, y, z, 0);
        this.parcaKirlet(x, z);
      }
      for (let dz = -ri; dz <= ri; dz++) for (let dx = -ri; dx <= ri; dx++) {
        const x = Math.floor(cx) + dx, z = Math.floor(cz) + dz;
        if (x >= 0 && z >= 0 && x < S && z < S) { this.ust[z * S + x] = this.zemin(x, z); if (!this.al(x, this.zem[z * S + x] - 1, z)) this.zemGuncelle(x, z); }
      }
    }
  }
  BB.Dunya = Dunya;
})();
