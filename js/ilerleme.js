'use strict';
// İlerleme ve ekonomi: jeton, deneyim (XP), Battle Pass, günlük/haftalık görevler, mağaza, sandık, dereceli lig, kişisel rekorlar.
// Tamamen çevrimdışıdır: jeton yalnızca oynayarak kazanılır; gerçek parayla satın alma YOKTUR.
(function () {
  const IL = BB.Ilerleme = {};

  // ---------------- KOZMETİKLER ----------------
  // Kıyafetler savas.js'teki BB.KIYAFETLER listesine eklenir
  BB.KIYAFETLER.push(
    { ad: 'Nazar Mavisi', govde: '#1f4fbf', pantolon: '#f2f2f2', kask: '#0e2f80', fiyat: 400 },
    { ad: 'Lale Devri', govde: '#c0263a', pantolon: '#2e6b34', kask: '#e3b23c', fiyat: 600 },
    { ad: 'Çini Ustası', govde: '#2aa6b8', pantolon: '#f5f5f0', kask: '#1d4fa3', fiyat: 600 },
    { ad: 'Boğaz Gecesi', govde: '#16213e', pantolon: '#0f3460', kask: '#e9b44c', fiyat: 800 },
    { ad: 'Kervan', govde: '#a0522d', pantolon: '#5c4033', kask: '#d2b48c', bp: true },
    { ad: 'Kapadokya Balonu', govde: '#ff7f50', pantolon: '#4682b4', kask: '#ffd700', bp: true },
    { ad: 'Anadolu Efsanesi', govde: '#7b1e1e', pantolon: '#c9a227', kask: '#3b2f2f', bp: true }
  );
  BB.KAPLAMALAR = [
    { id: 'yok', ad: 'Standart', renk: null, ikinci: null, fiyat: 0 },
    { id: 'nazar', ad: 'Nazar', renk: '#1f4fbf', ikinci: '#f2f2f2', fiyat: 300 },
    { id: 'lale', ad: 'Lale', renk: '#c0263a', ikinci: '#2e6b34', fiyat: 300 },
    { id: 'cini', ad: 'Çini', renk: '#2aa6b8', ikinci: '#1d4fa3', fiyat: 450 },
    { id: 'bozkir', ad: 'Bozkır Kamuflaj', renk: '#a89060', ikinci: '#6b5a3a', fiyat: 250 },
    { id: 'gece', ad: 'Gece Mavisi', renk: '#16213e', ikinci: '#e9b44c', fiyat: 450 },
    { id: 'altin', ad: 'Altın Varak', renk: '#d4af37', ikinci: '#7a5c12', bp: true },
    { id: 'kilim', ad: 'Kilim', renk: '#8b1e3f', ikinci: '#e0a96d', bp: true },
    { id: 'zafer', ad: 'Zafer', renk: '#c8102e', ikinci: '#ffffff', bp: true }
  ];
  const kiyafetNo = ad => BB.KIYAFETLER.findIndex(k => k.ad === ad);

  // ---------------- KAYIT ----------------
  const VARSAYILAN = { jeton: 200, xp: 0, premium: false, alinan: { ucretsiz: [], premium: [] }, sahip: { kiyafet: [], kaplama: ['yok'] }, kaplama: 'yok', rp: 1000, gorev: {}, rekorlar: [] };
  IL.v = Object.assign({}, VARSAYILAN, BB.depo.al('ilerleme', {}));
  IL.kaydet = () => BB.depo.koy('ilerleme', IL.v);

  // ---------------- BATTLE PASS ----------------
  IL.SEZON = { ad: 'Sezon 1: Anadolu Yolları', seviyeXp: 600, seviye: 30, premiumFiyat: 950 };
  IL.seviye = () => Math.min(IL.SEZON.seviye, Math.floor(IL.v.xp / IL.SEZON.seviyeXp) + 1);
  IL.oduller = function (sv) {
    const u = { tur: 'jeton', n: 25 }, p = { tur: 'jeton', n: 40 };
    const ozelU = { 5: ['kaplama', 'kilim'], 12: ['kiyafet', 'Kervan'], 20: ['kaplama', 'altin'], 30: ['kiyafet', 'Anadolu Efsanesi'] };
    const ozelP = { 3: ['kaplama', 'zafer'], 8: ['jeton', 150], 15: ['kiyafet', 'Kapadokya Balonu'], 22: ['jeton', 250], 30: ['jeton', 500] };
    const yap = (o, v) => o ? (o[0] === 'jeton' ? { tur: 'jeton', n: o[1] } : { tur: o[0], id: o[1] }) : v;
    return { ucretsiz: yap(ozelU[sv], u), premium: yap(ozelP[sv], p) };
  };
  IL.odulAdi = function (o) {
    if (o.tur === 'jeton') return o.n + ' jeton';
    if (o.tur === 'kaplama') return 'Kaplama: ' + BB.KAPLAMALAR.find(k => k.id === o.id).ad;
    return 'Kıyafet: ' + o.id;
  };
  function odulVer(o) {
    if (o.tur === 'jeton') IL.v.jeton += o.n;
    else if (o.tur === 'kaplama') { if (!IL.v.sahip.kaplama.includes(o.id)) IL.v.sahip.kaplama.push(o.id); }
    else { const i = kiyafetNo(o.id); if (i >= 0 && !IL.v.sahip.kiyafet.includes(i)) IL.v.sahip.kiyafet.push(i); }
  }
  IL.odulAl = function (sv, hat) {
    if (sv > IL.seviye()) return false;
    if (hat === 'premium' && !IL.v.premium) return false;
    if (IL.v.alinan[hat].includes(sv)) return false;
    odulVer(IL.oduller(sv)[hat]); IL.v.alinan[hat].push(sv); IL.kaydet(); return true;
  };
  IL.premiumAl = function () {
    if (IL.v.premium || IL.v.jeton < IL.SEZON.premiumFiyat) return false;
    IL.v.jeton -= IL.SEZON.premiumFiyat; IL.v.premium = true; IL.kaydet(); return true;
  };
  IL.alinabilir = function () {
    let n = 0;
    for (let s = 1; s <= IL.seviye(); s++) { if (!IL.v.alinan.ucretsiz.includes(s)) n++; if (IL.v.premium && !IL.v.alinan.premium.includes(s)) n++; }
    return n;
  };

  // ---------------- GÖREVLER ----------------
  const GUNLUK = [
    { id: 'mac3', ad: '3 maç oyna', olay: 'mac', hedef: 3, jeton: 40, xp: 200 },
    { id: 'oldur5', ad: '5 düşmanı etkisiz hâle getir', olay: 'oldurme', hedef: 5, jeton: 50, xp: 250 },
    { id: 'yol', ad: 'Araçla 800 m yol git', olay: 'yol', hedef: 800, jeton: 40, xp: 200 },
    { id: 'esya15', ad: '15 eşya topla', olay: 'esya', hedef: 15, jeton: 30, xp: 150 },
    { id: 'hayatta10', ad: 'Bir maçta 10 dakika hayatta kal', olay: 'hayatta10', hedef: 1, jeton: 40, xp: 200 },
    { id: 'ilk10', ad: 'Bir maçta ilk 5\'e gir', olay: 'ilk5', hedef: 1, jeton: 50, xp: 250 },
    { id: 'hasar500', ad: '500 hasar ver', olay: 'hasar', hedef: 500, jeton: 40, xp: 200 },
    { id: 'gizli', ad: 'Bir haritanın gizli alanını bul', olay: 'gizli', hedef: 1, jeton: 60, xp: 300 }
  ];
  const HAFTALIK = [
    { id: 'h_zafer', ad: '2 maç kazan', olay: 'zafer', hedef: 2, jeton: 200, xp: 1200 },
    { id: 'h_oldur', ad: '40 düşmanı etkisiz hâle getir', olay: 'oldurme', hedef: 40, jeton: 200, xp: 1200 },
    { id: 'h_bolge', ad: '5 farklı bölgede maç oyna', olay: 'bolge', hedef: 5, jeton: 150, xp: 900 },
    { id: 'h_yol', ad: 'Araçla 5 km yol git', olay: 'yol', hedef: 5000, jeton: 150, xp: 900 },
    { id: 'h_esya', ad: '120 eşya topla', olay: 'esya', hedef: 120, jeton: 150, xp: 900 }
  ];
  const gunAnahtar = d => d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
  const haftaAnahtar = d => { const t = new Date(d); t.setHours(0, 0, 0, 0); t.setDate(t.getDate() - ((t.getDay() + 6) % 7)); return gunAnahtar(t); };
  function sec(havuz, n, tohum) {
    const r = BB.rng(BB.hash(tohum)); return havuz.slice().sort(() => r() - 0.5).slice(0, n).map(g => ({ id: g.id, ilerleme: 0, alindi: false, bolgeler: [] }));
  }
  IL.gorevler = function () {
    const d = new Date(), g = IL.v.gorev;
    if (g.gun !== gunAnahtar(d)) { g.gun = gunAnahtar(d); g.gunluk = sec(GUNLUK, 3, 'g' + g.gun); }
    if (g.hafta !== haftaAnahtar(d)) { g.hafta = haftaAnahtar(d); g.haftalik = sec(HAFTALIK, 3, 'h' + g.hafta); }
    const tanim = (id) => GUNLUK.concat(HAFTALIK).find(x => x.id === id);
    return { gunluk: g.gunluk.map(x => Object.assign({}, tanim(x.id), x)), haftalik: g.haftalik.map(x => Object.assign({}, tanim(x.id), x)) };
  };
  IL.gorevOdulAl = function (id) {
    IL.gorevler();
    const x = IL.v.gorev.gunluk.concat(IL.v.gorev.haftalik).find(g => g.id === id);
    const t = GUNLUK.concat(HAFTALIK).find(g => g.id === id);
    if (!x || x.alindi || x.ilerleme < t.hedef) return false;
    x.alindi = true; IL.v.jeton += t.jeton; IL.v.xp += t.xp; IL.kaydet(); return true;
  };

  // ---------------- DERECELİ ----------------
  IL.LIGLER = [
    { ad: 'Bronz', min: 0, renk: '#cd7f32' }, { ad: 'Gümüş', min: 1200, renk: '#c0c0c0' }, { ad: 'Altın', min: 1500, renk: '#ffd24a' },
    { ad: 'Platin', min: 1800, renk: '#7fd1d1' }, { ad: 'Elmas', min: 2200, renk: '#7fb2ff' }, { ad: 'Fatih', min: 2700, renk: '#c8102e' }
  ];
  IL.lig = (rp) => { let l = IL.LIGLER[0]; for (const x of IL.LIGLER) if ((rp === undefined ? IL.v.rp : rp) >= x.min) l = x; return l; };

  // ---------------- MAĞAZA ----------------
  IL.sahipKiyafet = (i) => { const k = BB.KIYAFETLER[i]; if (!k) return false; if (k.etkinlik) return (BB.Arayuz.acikKiyafet || []).includes(k.etkinlik); if (k.fiyat || k.bp) return IL.v.sahip.kiyafet.includes(i); return true; };
  IL.kiyafetAl = function (i) {
    const k = BB.KIYAFETLER[i]; if (!k.fiyat || IL.sahipKiyafet(i) || IL.v.jeton < k.fiyat) return false;
    IL.v.jeton -= k.fiyat; IL.v.sahip.kiyafet.push(i); IL.kaydet(); return true;
  };
  IL.kaplamaAl = function (id) {
    const k = BB.KAPLAMALAR.find(x => x.id === id); if (!k || !k.fiyat || IL.v.sahip.kaplama.includes(id) || IL.v.jeton < k.fiyat) return false;
    IL.v.jeton -= k.fiyat; IL.v.sahip.kaplama.push(id); IL.kaydet(); return true;
  };
  IL.kaplamaSec = function (id) { if (!IL.v.sahip.kaplama.includes(id)) return false; IL.v.kaplama = id; IL.kaydet(); return true; };
  IL.kaplama = () => BB.KAPLAMALAR.find(k => k.id === IL.v.kaplama) || BB.KAPLAMALAR[0];
  // Kervan Sandığı: sahip olunmayan mağaza kozmetiklerinden biri; ihtimaller ekranda açıkça gösterilir
  IL.SANDIK_FIYAT = 150;
  IL.sandikHavuzu = function () {
    const h = [];
    BB.KIYAFETLER.forEach((k, i) => { if (k.fiyat && !IL.sahipKiyafet(i)) h.push({ tur: 'kiyafet', i, ad: k.ad }); });
    BB.KAPLAMALAR.forEach(k => { if (k.fiyat && !IL.v.sahip.kaplama.includes(k.id)) h.push({ tur: 'kaplama', id: k.id, ad: k.ad }); });
    return h;
  };
  IL.sandikAc = function () {
    const h = IL.sandikHavuzu();
    if (!h.length || IL.v.jeton < IL.SANDIK_FIYAT) return null;
    IL.v.jeton -= IL.SANDIK_FIYAT;
    const s = h[Math.floor(Math.random() * h.length)];
    if (s.tur === 'kiyafet') IL.v.sahip.kiyafet.push(s.i); else IL.v.sahip.kaplama.push(s.id);
    IL.kaydet(); return s;
  };

  // ---------------- MAÇ SONU ----------------
  // s: { kazandi, sira, toplam, oldurme, hasar, sure, dereceli, sayac, bolge }
  IL.macBitti = function (s) {
    const once = IL.seviye();
    const jeton = 10 + s.oldurme * 5 + Math.max(0, (s.toplam - s.sira)) * 2 + (s.kazandi ? 60 : 0);
    const xp = 80 + s.oldurme * 30 + Math.floor(s.sure / 2) + (s.kazandi ? 250 : 0);
    IL.v.jeton += jeton; IL.v.xp += xp;
    let rp = 0;
    if (s.dereceli) {
      const oran = 1 - (s.sira - 1) / Math.max(1, s.toplam - 1);
      rp = Math.round(oran * 40 - 18 + s.oldurme * 4 + (s.kazandi ? 25 : 0));
      IL.v.rp = Math.max(0, IL.v.rp + rp);
    }
    // görev ilerlemesi
    IL.gorevler();
    const olaylar = Object.assign({ hayatta10: s.sure >= 600 ? 1 : 0, mac: 1, zafer: s.kazandi ? 1 : 0, ilk5: s.sira <= 5 ? 1 : 0, hasar: s.hasar, oldurme: s.oldurme }, s.sayac || {});
    const tamam = [];
    for (const g of IL.v.gorev.gunluk.concat(IL.v.gorev.haftalik)) {
      const t = GUNLUK.concat(HAFTALIK).find(x => x.id === g.id);
      const once2 = g.ilerleme;
      if (t.olay === 'bolge') { if (!g.bolgeler.includes(s.bolge)) g.bolgeler.push(s.bolge); g.ilerleme = g.bolgeler.length; }
      else g.ilerleme = Math.min(t.hedef, g.ilerleme + (olaylar[t.olay] || 0));
      if (once2 < t.hedef && g.ilerleme >= t.hedef) tamam.push(t.ad);
    }
    IL.v.rekorlar.push({ sira: s.sira, toplam: s.toplam, oldurme: s.oldurme, hasar: s.hasar, il: s.il, tarih: Date.now(), dereceli: !!s.dereceli });
    IL.v.rekorlar.sort((a, b) => a.sira - b.sira || b.oldurme - a.oldurme);
    IL.v.rekorlar = IL.v.rekorlar.slice(0, 20);
    IL.kaydet();
    return { jeton, xp, rp, seviyeAtladi: IL.seviye() > once, seviye: IL.seviye(), tamam };
  };
})();
