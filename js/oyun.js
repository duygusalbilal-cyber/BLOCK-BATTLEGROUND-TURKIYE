'use strict';
// Oyun döngüsü: maç kurulumu, oyuncu kontrolü, yapay zekâ, güvenli bölge, çizim.
(function () {
  const B = BB.B, M = BB.M, PC = BB.Parcacik;
  const SES = BB.Ses;

  BB.ayar = Object.assign({
    fps: 60, kalite: 'otomatik', ilce: '', gercek: true, dugme: 1, solAtes: false, otoAtes: false, jiro: false, jiroHassasiyet: 1, titresim: true, dinamik: true, hassasiyet: 1, dokunHassasiyet: 1, hacim: 0.8, sesliBildirim: true,
    sesTuru: 'erkek', muzik: 0.5, fov: 75, ad: 'Oyuncu', fpsGoster: true, kiyafet: 0, il: 34, mod: 'br', takim: 1
  }, BB.depo.al('ayar', {}));
  BB.ayarKaydet = () => BB.depo.koy('ayar', BB.ayar);

  const G = BB.Girdi = { tus: {}, bakDX: 0, bakDY: 0, joyX: 0, joyY: 0, ates: false, nisan: false, zipla: false, kos: false, kir: false, koy: false, al: false };
  const O = BB.O = { durum: 'menu', zaman: 0, herkes: [], botlar: [], esyalar: [], bombalar: [], lobiAci: 0, lobiEmote: null, lobiEmoteT: 0 };

  O.kalite = function () {
    const k = BB.ayar.kalite === 'otomatik' ? (BB.Perf.cihaz ? BB.Perf.cihaz.kalite : 'orta') : BB.ayar.kalite;
    return BB.Perf.KALITE[k] || BB.Perf.KALITE.orta;
  };
  O.boyutla = function () {
    const c = O.canvas, Q = O.kalite();
    const dpr = Math.min(window.devicePixelRatio || 1, Q.dprMax);
    const w = Math.max(1, Math.round(innerWidth * dpr * BB.Perf.olcek)), h = Math.max(1, Math.round(innerHeight * dpr * BB.Perf.olcek));
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
  };
  O.kaliteUygula = function () { BB.Perf.olcek = O.kalite().olcek; BB.Perf.dengeSeviye = 0; O.boyutla(); };

  // ---------------- MAÇ KURULUMU ----------------
  O.baslat = function (plaka, mod, takimBoyu, ilce) {
    const kayit = BB.haritaBul(plaka, ilce); if (!kayit) return;
    O.durum = 'yukleniyor';
    const olcu = O.olcu = BB.haritaOlcu(kayit);
    BB.Arayuz.yukleniyor(kayit.tamAd + ' haritası oluşturuluyor…');
    setTimeout(async () => {
      let gercek = null;
      O.gercekNot = null;
      if (BB.ayar.gercek && BB.Gercek) {
        try { gercek = await BB.Gercek.hazirla(kayit, olcu.S, m => BB.Arayuz.yukleniyor(kayit.tamAd + ': ' + m)); }
        catch (e) { O.gercekNot = 'Gerçek coğrafya verisi alınamadı (' + (e.message || e) + '); üretilmiş harita kullanılıyor.'; }
        if (gercek && !gercek.osmVar) O.gercekNot = 'Gerçek arazi yüklendi; köy/yol verisi alınamadı (' + gercek.osmHata + ').';
      }
      const t0 = performance.now();
      if (!O.dunya) O.dunya = new BB.Dunya(olcu.S);
      const D = O.dunya;
      D.uret(kayit.il, kayit.bolge, olcu.S, gercek);
      O.gercek = !!D.gercek;
      const P = D.parcalar; let i = 0;
      // Parçaları küçük gruplar hâlinde oluştur: büyük haritada ekran donmaz, ilerleme gösterilir
      const adim = () => {
        const son = performance.now() + 45;
        while (i < P.length && performance.now() < son) { const p = P[i++]; const m = D.parcaAgi(p); BB.R.parcaYukle(p, m.o, m.t); p.kirli = false; }
        BB.Arayuz.yukleniyor(kayit.tamAd + ' haritası oluşturuluyor… %' + Math.round(i / P.length * 100) + '\n' + olcu.tip + ' · ' + olcu.S + '×' + olcu.S + ' m · ~' + olcu.dk + ' dk · ' + olcu.oyuncu + ' oyuncu');
        if (i < P.length) setTimeout(adim, 0);
        else { O.uretimSuresi = Math.round(performance.now() - t0); O.kur(kayit, mod, takimBoyu); }
      };
      adim();
    }, 60);
  };

  O.kur = function (kayit, mod, takimBoyu) {
    const D = O.dunya, S = D.S;
    const r = O.r = BB.rng((Date.now() ^ BB.hash(kayit.il[1])) >>> 0);
    O.il = kayit.il; O.tamAd = kayit.tamAd; O.bolgeVeri = kayit.bolge; O.mod = mod; O.takimBoyu = mod === 'br' ? takimBoyu : 1;
    O.zaman = 0; O.gun = 0.27 + r() * 0.3; O.ucak = null; O.toplamTakim = 1; O.esyalar = []; O.bombalar = []; O.ikmal = null; O.ikmalSayac = -1;
    O.hava = kayit.bolge.profil.hava; O.havaAktif = O.hava !== 'acik' && r() < 0.7; O.havaSayac = 60 + r() * 60;
    O.bitti = false; O.sesler = {}; O.sayac = { yol: 0, blok: 0, sandik: 0, gizli: 0 };
    O.dereceli = mod === 'br' && !!BB.ayar.dereceli; O.gizliBulundu = false; O.emir = { tur: 'takip' };
    PC.liste.length = 0;
    const p = O.oyuncu = new BB.Savasci(BB.ayar.ad || 'Oyuncu', 0, false);
    p.kiyafet = BB.KIYAFETLER[BB.ayar.kiyafet] || BB.KIYAFETLER[0];
    p.mod = 'silah'; p.secBlok = B.KESME; p.kazma = null; p.tedavi = null;
    O.herkes = [p]; O.botlar = [];
    if (mod === 'br') {
      // Uçak rotası: haritayı rastgele bir hat boyunca geçer (PUBG gibi)
      const ua = r() * 6.28, um = S * 0.6, ucx = S / 2 + (r() - 0.5) * S * 0.3, ucz = S / 2 + (r() - 0.5) * S * 0.3;
      O.ucak = { x0: ucx - Math.cos(ua) * um, z0: ucz - Math.sin(ua) * um, x1: ucx + Math.cos(ua) * um, z1: ucz + Math.sin(ua) * um, t: 0, sure: (2 * um) / 13, y: D.H + 40, yaw: Math.atan2(-Math.cos(ua), -Math.sin(ua)) };
      O.ucak.x = O.ucak.x0; O.ucak.z = O.ucak.z0;
      p.ucakta = true; p.x = O.ucak.x; p.z = O.ucak.z; p.y = O.ucak.y; p.pitch = -0.3; p.yaw = O.ucak.yaw;
      // Takımlar
      const toplam = O.olcu.oyuncu;
      O.toplamTakim = Math.floor(toplam / O.takimBoyu);
      const takimSay = Math.floor(toplam / O.takimBoyu);
      let ad = 0;
      const adlar = BB.BOT_ADLARI.slice().sort(() => r() - 0.5);
      for (let t = 0; t < takimSay; t++) {
        const bx = 12 + r() * (S - 24), bz = 12 + r() * (S - 24);
        for (let k = 0; k < O.takimBoyu; k++) {
          if (t === 0 && k === 0) continue;
          const b = new BB.Savasci(adlar[ad++ % adlar.length] + Math.floor(1 + r() * 81), t, true);
          if (t === 0) { b.x = p.x + (k - 1.5) * 2; b.z = p.z + 2; b.y = D.H + 20; b.parasut = true; }
          else { b.x = BB.clamp(bx + (r() - 0.5) * 6, 3, S - 3); b.z = BB.clamp(bz + (r() - 0.5) * 6, 3, S - 3); b.y = D.ust[Math.floor(b.z) * S + Math.floor(b.x)] + 1.1; }
          b.kiyafet = t === 0 ? p.kiyafet : BB.KIYAFETLER[Math.floor(r() * 4)];
          b.silahAlZaman = 1e9; b.ucakta = true; b.atlaT = t === 0 ? 2 : 0.1 + r() * 0.85;
          b.dusunme = r() * 0.3; b.tepki = 0; b.seri = 0; b.strafe = r() < 0.5 ? -1 : 1; b.takilma = 0;
          O.botlar.push(b); O.herkes.push(b);
        }
      }
      // Ganimet
      for (const L of D.loot) if (r() < 0.8) BB.ganimetUret(r, L.nadir).forEach((e, i) => O.esyaBirak(L.x + (i - 0.5) * 0.6, L.y, L.z, e));
      O.bolge = new BB.Bolge(S, r, O.olcu.dk);
    } else {
      p.x = S / 2 + 0.5; p.z = S / 2 + 3.5; p.y = D.ust[Math.floor(p.z) * S + Math.floor(p.x)] + 1.2;
      p.sinirsiz = true; p.ucus = false;
      for (let i = 1; i < BB.BLOK.length; i++) if (i !== B.SU && i !== B.ANAKAYA) p.bloklar[i] = 999;
      O.bolge = null;
    }
    p.kamY = p.y + 1.62;
    O.araclar = []; aracYerlestir(r);
    p.bakYaw = 0;
    BB.Ses.motor(null); BB.Ses.muzikAyarla('oyun');
    O.durum = 'oyun';
    BB.Arayuz.oyunBasladi();
    if (mod === 'br') setTimeout(() => SES.konus(O.takimBoyu > 1 ? 'haziriz' : 'yeniBolge', O.takimBoyu > 1 ? 'takim' : 'ben'), 1200);
  };

  // ---------------- EŞYALAR ----------------
  O.zeminAlti = function (x, y, z) {
    let yy = Math.floor(y);
    while (yy > 0 && !O.dunya.kati(x, yy - 1, z)) yy--;
    while (O.dunya.kati(x, yy, z) && yy < O.dunya.H) yy++;
    const hs = O.dunya.yumusakYukseklik(x, z);
    return hs !== null && Math.abs(hs - yy) < 1.6 ? hs : yy;
  };
  O.esyaBirak = function (x, y, z, e) {
    const S = O.dunya.S;
    x = BB.clamp(x, 0.5, S - 0.5); z = BB.clamp(z, 0.5, S - 0.5);
    O.esyalar.push({ x, y: O.zeminAlti(x, y + 0.5, z), z, e, t: Math.random() * 6 });
  };
  function esyaAl(p, e, degistir) {
    switch (e.tur) {
      case 'silah': {
        const bos = p.silahlar[0] ? (p.silahlar[1] ? -1 : 1) : 0;
        if (bos >= 0) { p.silahlar[bos] = { k: e.k, icinde: 0 }; if (!p.silah()) p.aktif = bos; if (!p.bot && !p.sinirsiz) p.mod = 'silah'; return true; }
        if (!degistir) return false;
        const eski = p.silahlar[p.aktif];
        p.silahlar[p.aktif] = { k: e.k, icinde: 0 };
        if (eski.ek) Object.values(eski.ek).forEach(k => O.esyaBirak(p.x + 0.4, p.y, p.z + 0.4, { tur: 'eklenti', k }));
        O.esyaBirak(p.x, p.y, p.z, { tur: 'silah', k: eski.k });
        if (eski.icinde) p.mermi[BB.SILAHLAR[eski.k].mermi] += eski.icinde;
        return true;
      }
      case 'mermi': p.mermi[e.k] += e.n; return true;
      case 'ilkyardim': if (p.ilkyardim >= 5) return false; p.ilkyardim += e.n; return true;
      case 'sargi': if (p.sargi >= 15) return false; p.sargi += e.n; return true;
      case 'bomba': if (p.bomba >= 5) return false; p.bomba += e.n; return true;
      case 'yelek': if (e.n <= p.yelek) return false; p.yelek = e.n; return true;
      case 'kask': if (e.n <= p.kask) return false; p.kask = e.n; return true;
      case 'blok': p.bloklar[e.id] = (p.bloklar[e.id] || 0) + e.n; return true;
      case 'benzin': if (p.benzin >= 3) return false; p.benzin++; return true;
      case 'eklenti': {
        const E = BB.EKLENTILER[e.k];
        const sira = [p.aktif, 1 - p.aktif];
        for (const i of sira) {
          const w = p.silahlar[i]; if (!w) continue;
          if (!E.uyum.includes(BB.SILAHLAR[w.k].sinif)) continue;
          w.ek = w.ek || {};
          if (w.ek[E.yuva]) continue;
          w.ek[E.yuva] = e.k; return true;
        }
        return false;
      }
    }
    return false;
  }
  O.sandikAc = function (x, y, z) {
    const D = O.dunya;
    const s = D.sandiklar.find(c => c.x === x && c.y === y && c.z === z);
    D.blokDegistir(x, y, z, 0);
    const nadir = s ? s.nadir : 0;
    BB.ganimetUret(O.r, nadir).concat(BB.ganimetUret(O.r, nadir)).forEach((e, i) => O.esyaBirak(x + 0.5 + (i % 2 - 0.5) * 0.8, y, z + 0.5 + (i > 1 ? 0.6 : -0.2), e));
    PC.toz(x + 0.5, y + 0.5, z + 0.5, [0.55, 0.36, 0.17], 12);
    if (O.sayac) O.sayac.sandik++;
    SES.topla();
    BB.Arayuz.toast(nadir === 2 ? 'Gizli sandık açıldı!' : 'Sandık açıldı');
  };

  // ---------------- HASAR VE ÖLÜM ----------------
  function takimAyakta(t, haric) { return O.herkes.some(o => o.takim === t && o !== haric && o.canli && !o.dusmus); }
  O.hasarVer = function (h, m, k, kafa, silahAd) {
    if (!h.canli || O.bitti) return;
    if (h.dusmus) { h.kanama -= m; if (h.kanama <= 0) O.olum(h, k, silahAd); return; }
    const azalt = [1, 0.7, 0.6, 0.45];
    if (kafa) m *= azalt[h.kask]; else m *= azalt[h.yelek];
    if (k && k !== h) k.hasarVerilen += m;
    h.hp -= m; h.sonHasar = O.zaman; h.sonSaldiran = k;
    if (h === O.oyuncu) {
      SES.hasar();
      if (BB.ayar.titresim && navigator.vibrate) try { navigator.vibrate(40); } catch (e) { /* */ }
      if (k) BB.Arayuz.hasarYonu(Math.atan2(k.x - h.x, k.z - h.z) + h.yaw);
      if (k && Math.hypot(k.x - h.x, k.z - h.z) > 70 && k.silah() && BB.SILAHLAR[k.silah().k].sinif === 'keskin') O.soyle('keskin', 20);
      else if (k) O.soyle('atesAltinda', 14);
      if (h.hp < 30 && h.hp > 0) O.soyle('ilkyardim', 30);
    }
    if (k === O.oyuncu) { SES.isabet(kafa); BB.Arayuz.isabet(kafa); }
    if (h.hp <= 0) {
      if (O.takimBoyu > 1 && takimAyakta(h.takim, h)) {
        h.dusmus = true; h.hp = 0; h.kanama = 100; h.h = 0.7; h.canlandirma = 0;
        BB.Arayuz.akis((k ? k.ad : 'Bölge') + ' ▸ ' + h.ad + ' yere düştü');
        if (h === O.oyuncu) SES.konus('canlandir');
      } else O.olum(h, k, silahAd);
    }
  };
  O.olum = function (h, k, silahAd) {
    if (!h.canli) return;
    h.canli = false; h.dusmus = false; h.hp = 0;
    if (h.arac) { h.arac.surucu = null; h.arac = null; if (h === O.oyuncu) BB.Ses.motor(null); }
    if (h.yolcuArac) { const a = h.yolcuArac; a.yolcular = (a.yolcular || []).filter(x => x !== h); h.yolcuArac = null; }
    if (k && k !== h) k.oldurme++;
    BB.Arayuz.akis(k && k !== h ? (k.ad + ' [' + (silahAd || '—') + '] ' + h.ad) : (h.ad + ' bölge dışında elendi'));
    if (h.silah()) O.esyaBirak(h.x, h.y, h.z, { tur: 'silah', k: h.silah().k });
    if (h.bot) {
      if (h.silah()) O.esyaBirak(h.x + 0.5, h.y, h.z, { tur: 'mermi', k: BB.SILAHLAR[h.silah().k].mermi, n: 30 });
      if (O.r() < 0.5) O.esyaBirak(h.x - 0.5, h.y, h.z, { tur: O.r() < 0.5 ? 'ilkyardim' : 'sargi', n: O.r() < 0.5 ? 1 : 3 });
    }
    if (k === O.oyuncu) { SES.konus('etkisiz'); O.temizKontrol = O.zaman + 8; }
    // takımın kalanı yere düşmüşse hepsi elenir
    if (!takimAyakta(h.takim)) O.herkes.forEach(o => { if (o.takim === h.takim && o.canli) { o.canli = false; o.dusmus = false; } });
    O.kazananKontrol();
  };
  O.canliTakimlar = function () { const s = new Set(); O.herkes.forEach(o => { if (o.canli) s.add(o.takim); }); return s; };
  O.kazananKontrol = function () {
    if (O.bitti || O.mod !== 'br') return;
    const T = O.canliTakimlar();
    const p = O.oyuncu;
    if (!p.canli) { O.bitir(false, T.size + 1); return; }
    if (T.size === 1) { O.bitir(true, 1); return; }
    const canli = O.herkes.filter(o => o.canli).length;
    if (T.size === 2) O.soyle('sonTakim', 999);
    else if (canli <= 3) O.soyle('sonOyuncu', 999);
  };
  O.bitir = function (kazandi, sira) {
    O.bitti = true;
    BB.Ses.motor(null);
    const p = O.oyuncu;
    const ist = BB.depo.al('istatistik', { mac: 0, galibiyet: 0, oldurme: 0, enIyi: 99, sure: 0 });
    ist.mac++; if (kazandi) ist.galibiyet++; ist.oldurme += p.oldurme; ist.enIyi = Math.min(ist.enIyi, sira); ist.sure += Math.round(O.zaman);
    BB.depo.koy('istatistik', ist);
    SES.konus(kazandi ? 'zafer' : 'bitti');
    if (document.pointerLockElement) document.exitPointerLock();
    const sonuc = { kazandi, sira, toplam: O.toplamTakim, oldurme: p.oldurme, hasar: Math.round(p.hasarVerilen), sure: O.zaman, il: O.tamAd, dereceli: O.dereceli, sayac: Object.assign({}, O.sayac, { yol: Math.round(O.sayac.yol) }), bolge: O.bolgeVeri.id };
    sonuc.odul = BB.Ilerleme.macBitti(sonuc);
    setTimeout(() => { O.durum = 'bitti'; BB.Arayuz.sonuc(sonuc); }, 1600);
  };

  // Sesli bildirimi bekleme süresiyle tetikle
  O.soyle = function (anahtar, bekleme, kim) {
    const t = O.sesler[anahtar];
    if (t !== undefined && O.zaman - t < bekleme) return;
    O.sesler[anahtar] = O.zaman;
    SES.konus(anahtar, kim);
  };

  // ---------------- ATEŞ ----------------
  O.atesEt = function (s, dx, dy, dz) {
    const w = s.silah(); const W = BB.silahOz(w);
    const n = W.sacma || 1;
    for (let i = 0; i < n; i++) {
      const d = n > 1 ? sapmaUygula([dx, dy, dz], W.sapma) : [dx, dy, dz];
      tekAtis(s, W, d[0], d[1], d[2], n > 1 && i > 2);
    }
    const p = O.oyuncu;
    const mes = s === p ? 0 : Math.hypot(s.x - p.x, s.z - p.z);
    SES.ates(W.sinif === 'pompali' ? 'keskin' : W.sinif, mes * (W.sessiz ? 2.5 : 1));
    if (s !== p && s.takim !== p.takim && mes < 70 && !W.sessiz) O.atesDuyuldu(s, mes);
  };
  function tekAtis(s, W, dx, dy, dz, izsiz) {
    const D = O.dunya;
    const [ex, ey, ez] = s.goz();
    const hb = D.isin(ex, ey, ez, dx, dy, dz, W.menzil, b => { const t = BB.BLOK[b][4]; return t === 1 || t === 3; });
    let enD = hb ? hb.d : W.menzil, hedef = null, kafa = false;
    for (const o of O.herkes) {
      if (o === s || !o.canli || o.takim === s.takim || o.ucakta) continue;
      if (Math.abs(o.x - ex) > enD + 2 && Math.abs(o.z - ez) > enD + 2) continue;
      if (o.dusmus) {
        const t = BB.isinKutu(ex, ey, ez, dx, dy, dz, o.x - 0.5, o.y, o.z - 0.5, o.x + 0.5, o.y + 0.6, o.z + 0.5);
        if (t >= 0 && t < enD) { enD = t; hedef = o; kafa = false; }
        continue;
      }
      const tk = BB.isinKutu(ex, ey, ez, dx, dy, dz, o.x - 0.22, o.y + 1.5, o.z - 0.22, o.x + 0.22, o.y + 1.92, o.z + 0.22);
      if (tk >= 0 && tk < enD) { enD = tk; hedef = o; kafa = true; }
      const tg = BB.isinKutu(ex, ey, ez, dx, dy, dz, o.x - 0.3, o.y, o.z - 0.3, o.x + 0.3, o.y + 1.5, o.z + 0.3);
      if (tg >= 0 && tg < enD) { enD = tg; hedef = o; kafa = false; }
    }
    const ix = ex + dx * enD, iy = ey + dy * enD, iz = ez + dz * enD;
    if (hedef) {
      let m = W.hasar * (kafa ? (W.sinif === 'keskin' ? 2.4 : 1.8) : 1);
      if (enD > W.menzil * 0.6) m *= 0.75;
      PC.kan(ix, iy, iz);
      O.hasarVer(hedef, m, s, kafa, W.ad);
    } else if (hb) {
      if (hb.b === B.CAM) { D.blokDegistir(hb.x, hb.y, hb.z, 0); PC.toz(ix, iy, iz, [0.8, 0.9, 1], 10); }
      else { const c = BB.R.hex(BB.BLOK[hb.b][5]); PC.toz(ix, iy, iz, c, 5); }
    }
    if (!izsiz) PC.iz(ex + dx * 1.2, ey + dy * 1.2 - 0.1, ez + dz * 1.2, ix, iy, iz);
  }
  // Görünmeyen düşman ateşi: yön bildirimi / pusu uyarısı
  O.atesDuyuldu = function (s, mes) {
    const p = O.oyuncu; if (!p.canli || s.gorulme > O.zaman - 6) return;
    if (mes < 30) { O.soyle('pusu', 25); return; }
    const a = Math.atan2(s.x - p.x, -(s.z - p.z)) * 180 / Math.PI; // 0 = kuzey
    const yon = Math.abs(a) < 45 ? 'kuzey' : Math.abs(a) > 135 ? 'guney' : a > 0 ? 'dogu' : 'bati';
    if (O.sesler.yonGenel === undefined || O.zaman - O.sesler.yonGenel > 20) { O.sesler.yonGenel = O.zaman; SES.konus(yon); }
  };

  // ---------------- OYUNCU ----------------
  function oyuncuGuncelle(dt) {
    const p = O.oyuncu, D = O.dunya, A = BB.ayar;
    if (!p.canli) return;
    const w = p.silah(), W = w ? BB.silahOz(w) : null;
    const nisan = G.nisan && W && p.mod === 'silah' && !p.dolum && !p.dusmus;
    p.nisan = nisan;
    const zumK = nisan ? 1 / W.zum : 1;
    p.yaw -= G.bakDX * 0.0025 * A.hassasiyet * zumK;
    p.pitch -= G.bakDY * 0.0025 * A.hassasiyet * zumK;
    if (G.jiroYaw || G.jiroPitch) { p.yaw += G.jiroYaw * zumK; p.pitch += G.jiroPitch * zumK; G.jiroYaw = G.jiroPitch = 0; }
    if (!G.once) G.once = {};
    const tusBasildi = (k) => { if (G.tus[k] && !G.once[k]) { G.once[k] = true; return true; } if (!G.tus[k]) G.once[k] = false; return false; };
    if (p.ucakta) {
      p.pitch = BB.clamp(p.pitch, -1.2, 0.4); G.bakDX = 0; G.bakDY = 0;
      p.x = O.ucak.x; p.z = O.ucak.z; p.y = O.ucak.y;
      BB.Arayuz.istem('ATLA');
      if (tusBasildi('Space') || tusBasildi('KeyF') || tusBasildi('KeyE') || G.alIstek || G.zipla) { G.alIstek = false; atla(p); }
      return;
    }
    if (p.arac) {
      p.yaw += G.bakDX * 0.0025 * A.hassasiyet; // geri al: araçta bakış kamerayı döndürür
      p.bakYaw -= G.bakDX * 0.0035 * A.hassasiyet; p.bakYaw *= (1 - Math.min(1, dt * 0.6));
      p.pitch = BB.clamp(p.pitch, -0.9, 0.3);
      G.bakDX = 0; G.bakDY = 0;
      if (tusBasildi('KeyR') || G.sarjorIstek) { G.sarjorIstek = false; yakitDoldur(p); }
      aracSur(p.arac, dt);
      etkilesim(tusBasildi('KeyE') || G.alIstek, dt); G.alIstek = false;
      return;
    }
    p.pitch = BB.clamp(p.pitch, -1.5, 1.5);
    G.bakDX = 0; G.bakDY = 0;
    const ileri = (G.tus.KeyW || G.tus.ArrowUp ? 1 : 0) - (G.tus.KeyS || G.tus.ArrowDown ? 1 : 0) + G.joyY;
    const sag = (G.tus.KeyD || G.tus.ArrowRight ? 1 : 0) - (G.tus.KeyA || G.tus.ArrowLeft ? 1 : 0) + G.joyX;
    const kos = (G.tus.ShiftLeft || G.kos || Math.hypot(G.joyX, G.joyY) > 0.92) && ileri > 0.3 && !nisan;
    let hiz = p.dusmus ? 1.1 : kos ? 6.4 : 4.3;
    if (nisan) hiz *= 0.55; if (p.suda) hiz *= 0.6; if (p.tedavi) hiz *= 0.5;
    if (p.ucus) hiz *= 2.2;
    const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), rx = Math.cos(p.yaw), rz = -Math.sin(p.yaw);
    let mx = fx * ileri + rx * sag, mz = fz * ileri + rz * sag;
    const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
    const ivme = p.yerde || p.ucus ? 12 : p.parasut ? 2 : 3;
    const ph = p.parasut ? 6 : hiz;
    p.vx += (mx * ph - p.vx) * Math.min(1, dt * ivme);
    p.vz += (mz * ph - p.vz) * Math.min(1, dt * ivme);
    const zipla = G.tus.Space || G.zipla;
    if (p.ucus) p.vy = (zipla ? 7 : 0) - (G.tus.ControlLeft || G.tus.KeyC ? 7 : 0);
    else if (zipla && p.yerde && !p.dusmus) p.vy = 7.4;
    else if (zipla && p.suda) p.vy = 3.2;
    const f = BB.fizik(D, p, dt);
    if (p.parasut && (p.yerde || p.suda)) { p.parasut = false; BB.Arayuz.toast('İniş yapıldı'); }
    if (f.inis < -15 && !p.ucus) O.hasarVer(p, (-f.inis - 15) * 5, null, false, 'Düşme');
    if ((p.yerde) && Math.hypot(p.vx, p.vz) > 1) { p.yurume += dt * Math.hypot(p.vx, p.vz); if (p.yurume > 2.1) { p.yurume = 0; SES.adim(0.6); } }
    p.kamY = BB.lerp(p.kamY, p.y + (p.dusmus ? 0.4 : 1.62), Math.min(1, dt * 18));

    // Bölge dışı ve gizli alan
    if (O.gizliBulundu === false && D.gizli && Math.hypot(p.x - D.gizli.x, p.z - D.gizli.z) < 3 && Math.abs(p.y - D.gizli.y) < 3) {
      O.gizliBulundu = true; SES.konus('gizli'); O.sayac.gizli = 1;
    }
    if (p.dusmus) { p.kazma = null; return; }

    p.atesBekle -= dt; p.geriTepme = Math.max(0, p.geriTepme - dt * 6); p.yayilim = Math.max(0, (p.yayilim || 0) - dt * 0.08);
    // tedavi
    if (p.tedavi) {
      p.tedavi.kalan -= dt;
      if (G.ates) { p.tedavi = null; BB.Arayuz.toast('Tedavi iptal edildi'); }
      else if (p.tedavi.kalan <= 0) {
        if (p.tedavi.tur === 'ilkyardim') { p.ilkyardim--; p.hp = Math.min(100, p.hp + 75); } else { p.sargi--; p.hp = Math.min(75, Math.max(p.hp, p.hp + 15)); }
        p.tedavi = null; SES.topla();
      }
    }
    // şarjör
    if (p.dolum) {
      p.dolum -= dt;
      if (p.dolum <= 0) { p.dolum = 0; const tip = W.mermi; const n = Math.min(W.sarjor - w.icinde, p.mermi[tip]); w.icinde += n; p.mermi[tip] -= n; }
    }
    if (tusBasildi('KeyR') || G.sarjorIstek) { G.sarjorIstek = false; sarjorDegistir(); }
    if (tusBasildi('Digit1')) silahSec(0);
    if (tusBasildi('Digit2')) silahSec(1);
    if (tusBasildi('KeyB') || G.modIstek) { G.modIstek = false; p.mod = p.mod === 'silah' ? 'insa' : 'silah'; p.kazma = null; BB.Arayuz.toast(p.mod === 'insa' ? 'İnşa modu' : 'Silah modu'); }
    if (tusBasildi('KeyG') || G.bombaIstek) { G.bombaIstek = false; bombaAt(); }
    if (tusBasildi('KeyH') || G.tedaviIstek) { G.tedaviIstek = false; tedaviBasla(); }
    if (tusBasildi('KeyF') && p.sinirsiz) { p.ucus = !p.ucus; BB.Arayuz.toast(p.ucus ? 'Uçuş açık' : 'Uçuş kapalı'); }

    const dir = p.yon();
    const [ex, ey, ez] = [p.x, p.kamY, p.z];
    // hedef blok (inşa ve etkileşim için)
    p.hedefBlok = D.isin(ex, ey, ez, dir[0], dir[1], dir[2], 6, b => BB.BLOK[b][4] !== 4);

    if (p.mod === 'silah') {
      if ((G.ates || otoAtes(p, W)) && w && !p.dolum && !p.tedavi && !p.parasut) {
        if (w.icinde > 0) {
          if (p.atesBekle <= 0) {
            p.atesBekle = 60 / W.rpm;
            let sap = W.sapma * (nisan ? 0.35 : 1) * (Math.hypot(p.vx, p.vz) > 1 ? 1.6 : 1) * (p.yerde ? 1 : 2.5) + p.yayilim;
            if (W.sinif === 'keskin' && !nisan) sap += 0.04;
            const d = sapmaUygula(dir, sap);
            O.atesEt(p, d[0], d[1], d[2]);
            w.icinde--;
            p.pitch += W.geri * 0.012 * (nisan ? 0.6 : 1);
            p.yaw += (Math.random() - 0.5) * W.geri * 0.008;
            p.geriTepme = 1; p.yayilim = Math.min(0.05, p.yayilim + W.sapma * 0.3);
            const kalan = w.icinde + p.mermi[W.mermi];
            if (kalan < 12) O.soyle('mermiAz', 40);
          }
        } else if (p.atesBekle <= 0) { p.atesBekle = 0.3; SES.bos(); sarjorDegistir(); }
      }
      p.kazma = null;
    } else {
      // kırma (basılı tut)
      const hb = p.hedefBlok;
      if (G.ates && hb && hb.b !== B.ANAKAYA) {
        if (!p.kazma || p.kazma.x !== hb.x || p.kazma.y !== hb.y || p.kazma.z !== hb.z) p.kazma = { x: hb.x, y: hb.y, z: hb.z, t: 0 };
        p.kazma.t += dt / (p.sinirsiz ? 0.12 : BB.KIRMA(hb.b));
        if (p.kazma.t >= 1) {
          if (hb.b === B.SANDIK) O.sandikAc(hb.x, hb.y, hb.z);
          else if (hb.b === B.GOVDE) { const n = D.agacKes(hb.x, hb.z); if (!p.sinirsiz) p.bloklar[B.KUTUK] = (p.bloklar[B.KUTUK] || 0) + n; SES.kir(); BB.Arayuz.toast('Ağaç kesildi: +' + n + ' kütük'); }
          else {
            const d = BB.DUSEN(hb.b);
            D.blokDegistir(hb.x, hb.y, hb.z, 0);
            if (d && !p.sinirsiz && (hb.b !== B.YAPRAK || Math.random() < 0.4)) p.bloklar[d] = (p.bloklar[d] || 0) + 1;
            PC.toz(hb.x + 0.5, hb.y + 0.5, hb.z + 0.5, BB.R.hex(BB.BLOK[hb.b][5]), 10);
            SES.kir();
          }
          p.kazma = null;
        }
      } else p.kazma = null;
      if ((G.koy || tusBasildi('Mouse2')) && hb) {
        G.koy = false;
        const x = hb.x + hb.nx, y = hb.y + hb.ny, z = hb.z + hb.nz;
        const sayi = p.bloklar[p.secBlok] || 0;
        const mevcut = D.al(x, y, z);
        if (sayi > 0 && (mevcut === 0 || mevcut === B.SU) && !blokEngel(x, y, z)) {
          D.blokDegistir(x, y, z, p.secBlok); O.sayac.blok++;
          if (!p.sinirsiz) p.bloklar[p.secBlok]--;
          SES.koy();
        } else if (sayi <= 0) BB.Arayuz.toast('Bu bloktan yok: ' + BB.BLOK[p.secBlok][0]);
      }
    }
    etkilesim(tusBasildi('KeyE') || G.alIstek, dt);
    G.alIstek = false;
  }
  // Mobil otomatik ateş: nişangâhın üzerinde görünür düşman varsa ateş eder
  function otoAtes(p, W) {
    if (!BB.ayar.otoAtes || !W || !BB.Arayuz.dokunmatik || !p.silah() || p.silah().icinde <= 0) return false;
    const [ex, ey, ez] = [p.x, p.kamY, p.z], d = p.yon(), menzil = W.menzil * (W.sinif === 'keskin' ? 0.8 : 0.5);
    const hb = O.dunya.isin(ex, ey, ez, d[0], d[1], d[2], menzil, b => BB.BLOK[b][4] === 1 || BB.BLOK[b][4] === 3);
    const sinir = hb ? hb.d : menzil;
    for (const o of O.herkes) {
      if (!o.canli || o.takim === p.takim) continue;
      const t = BB.isinKutu(ex, ey, ez, d[0], d[1], d[2], o.x - 0.35, o.y, o.z - 0.35, o.x + 0.35, o.y + 1.95, o.z + 0.35);
      if (t >= 0 && t < sinir) return true;
    }
    return false;
  }
  function blokEngel(x, y, z) {
    for (const o of O.herkes) {
      if (!o.canli) continue;
      if (x + 1 > o.x - o.w && x < o.x + o.w && z + 1 > o.z - o.w && z < o.z + o.w && y + 1 > o.y && y < o.y + o.h) return true;
    }
    return false;
  }
  function sapmaUygula(d, s) {
    if (s <= 0) return d;
    const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * s;
    // d'ye dik iki eksen
    let ux = -d[2], uz = d[0]; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l;
    const vx = d[1] * uz, vy = d[2] * ux - d[0] * uz, vz = -d[1] * ux;
    const x = d[0] + (ux * Math.cos(a) + vx * Math.sin(a)) * r, y = d[1] + vy * Math.sin(a) * r, z = d[2] + (uz * Math.cos(a) + vz * Math.sin(a)) * r;
    const n = Math.hypot(x, y, z); return [x / n, y / n, z / n];
  }
  function sarjorDegistir() {
    const p = O.oyuncu, w = p.silah(); if (!w || p.dolum) return;
    const W = BB.silahOz(w);
    if (w.icinde >= W.sarjor) return;
    if (p.mermi[W.mermi] <= 0) { BB.Arayuz.toast(BB.MERMI_AD[W.mermi] + ' mermi yok'); return; }
    p.dolum = W.dolum; SES.sarjor();
  }
  function silahSec(i) { const p = O.oyuncu; if (p.silahlar[i] && p.aktif !== i) { p.aktif = i; p.dolum = 0; p.atesBekle = 0.4; p.mod = 'silah'; } }
  O.silahDegistir = () => { const p = O.oyuncu; silahSec(p.aktif ? 0 : 1); };
  function bombaAt() {
    const p = O.oyuncu; if (p.bomba <= 0 || p.dusmus) return;
    p.bomba--; const d = p.yon();
    O.bombalar.push({ x: p.x + d[0] * 0.6, y: p.kamY + d[1] * 0.6, z: p.z + d[2] * 0.6, vx: d[0] * 15 + p.vx, vy: d[1] * 15 + 3, vz: d[2] * 15 + p.vz, sure: 3, sahip: p });
  }
  function tedaviBasla() {
    const p = O.oyuncu; if (p.tedavi || p.dusmus) return;
    if (p.ilkyardim > 0 && (p.hp < 75 || p.sargi <= 0) && p.hp < 100) p.tedavi = { tur: 'ilkyardim', kalan: 4, toplam: 4 };
    else if (p.sargi > 0 && p.hp < 75) p.tedavi = { tur: 'sargi', kalan: 2, toplam: 2 };
    else BB.Arayuz.toast(p.hp >= 100 ? 'Canın tam' : 'Tedavi eşyası yok');
  }
  function etkilesim(bas, dt) {
    const p = O.oyuncu, D = O.dunya;
    let istem = null;
    // takım arkadaşı canlandırma
    const yarali = O.herkes.find(o => o !== p && o.dusmus && o.canli && o.takim === p.takim && Math.hypot(o.x - p.x, o.z - p.z) < 1.8);
    if (yarali) {
      istem = 'CANLANDIR: ' + yarali.ad + ' (basılı tut)';
      if (G.tus.KeyE || G.alBasili) { yarali.canlandirma += dt; istem = 'Canlandırılıyor… %' + Math.round(yarali.canlandirma / 5 * 100); if (yarali.canlandirma >= 5) canlandir(yarali); }
      BB.Arayuz.istem(istem); return;
    }
    // araç: in / bin
    if (p.arac) { BB.Arayuz.istem('İN: ' + BB.ARAC[p.arac.tur].ad); if (bas) aracIn(); return; }
    if (!p.dusmus) {
      const a = O.araclar.find(a => !a.surucu && Math.hypot(a.x - p.x, a.z - p.z) < BB.ARAC[a.tur].uz + 1.6 && Math.abs(a.y - p.y) < 2.5);
      if (a) { BB.Arayuz.istem('BİN: ' + BB.ARAC[a.tur].ad); if (bas) aracBin(a); return; }
    }
    // sandık
    const hb = p.hedefBlok;
    if (hb && hb.b === B.SANDIK && hb.d < 3.5) { istem = 'SANDIĞI AÇ'; if (bas) { O.sandikAc(hb.x, hb.y, hb.z); return; } }
    // yerdeki eşyalar
    let yakin = null, yd = 1.7;
    for (let i = O.esyalar.length - 1; i >= 0; i--) {
      const e = O.esyalar[i];
      const d = Math.hypot(e.x - p.x, e.z - p.z);
      if (d > 1.7 || Math.abs(e.y - p.y) > 1.6) continue;
      if (e.e.tur !== 'silah' || !p.silahlar[0] || !p.silahlar[1]) {
        if (esyaAl(p, e.e, false)) { O.esyalar.splice(i, 1); SES.topla(); BB.Arayuz.toast('+ ' + BB.esyaAdi(e.e)); continue; }
      }
      if (e.e.tur === 'silah' && d < yd) { yd = d; yakin = { e, i }; }
    }
    if (yakin && !istem) {
      istem = 'DEĞİŞTİR: ' + BB.esyaAdi(yakin.e.e);
      if (bas) { esyaAl(p, yakin.e.e, true); O.esyalar.splice(O.esyalar.indexOf(yakin.e), 1); SES.topla(); }
    }
    BB.Arayuz.istem(istem);
  }
  function canlandir(o) { o.dusmus = false; o.hp = 25; o.h = 1.8; o.canlandirma = 0; BB.Arayuz.akis(o.ad + ' canlandırıldı'); }

  // ---------------- YAPAY ZEKÂ ----------------
  function gorur(a, o) {
    const [ax, ay, az] = a.goz(), [bx, by, bz] = o.goz();
    const dx = bx - ax, dy = by - ay, dz = bz - az, d = Math.hypot(dx, dy, dz);
    if (d < 0.01) return true;
    const h = O.dunya.isin(ax, ay, az, dx / d, dy / d, dz / d, d, b => BB.BLOK[b][4] === 1);
    return !h || h.d >= d - 0.5;
  }
  function botDusun(b) {
    const Z = O.bolge, p = O.oyuncu, r = O.r, D = O.dunya;
    if (!b.silahlar[0] && O.zaman > b.silahAlZaman) {
      const liste = ['M416', 'AKM', 'UMP45', 'UZI', 'SCAR-L', 'Vector', 'Kar98K', 'M24', 'AUG', 'MPT-76', 'KNT-76', 'S686']; const k = liste[Math.floor(r() * liste.length)];
      b.silahlar[0] = { k, icinde: BB.SILAHLAR[k].sarjor }; b.mermi[BB.SILAHLAR[k].mermi] = 9999;
      if (r() < 0.4) b.yelek = 1 + Math.floor(r() * 2);
      if (r() < 0.4) b.kask = 1 + Math.floor(r() * 2);
    }
    let en = null, enD = 1e9;
    if (b.silahlar[0]) {
      const menzil = BB.SILAHLAR[b.silahlar[0].k].sinif === 'keskin' ? 110 : 60;
      for (const o of O.herkes) {
        if (!o.canli || o.takim === b.takim || o.ucakta) continue;
        const d = Math.hypot(o.x - b.x, o.y - b.y, o.z - b.z);
        if (d > menzil || d >= enD) continue;
        if (gorur(b, o)) { en = o; enD = d; }
      }
    }
    if (en !== b.dusman) b.tepki = 0.6 + r() * 0.9 + (enD > 40 ? 0.5 : 0);
    b.dusman = en; b.dusmanD = enD;
    if (en) { b.nokta = null; if (r() < 0.15) b.strafe = -b.strafe; return; }
    // yere düşmüş takım arkadaşı
    const yarali = O.herkes.find(o => o.dusmus && o.canli && o.takim === b.takim && Math.hypot(o.x - b.x, o.z - b.z) < 40);
    if (yarali) { b.nokta = { x: yarali.x, z: yarali.z }; b.canlandir = yarali; return; }
    b.canlandir = null;
    if (b.arac) {
      if (Z && (!b.nokta || b.nokta.arac)) { const a = r() * 6.28, m = Math.sqrt(r()) * Z.hR * 0.6; b.nokta = { x: Z.hx + Math.cos(a) * m, z: Z.hz + Math.sin(a) * m }; }
      else if (!b.nokta) b.nokta = { x: BB.clamp(b.x + (r() - 0.5) * 120, 5, D.S - 5), z: BB.clamp(b.z + (r() - 0.5) * 120, 5, D.S - 5) };
      return;
    }
    if (b.yolcuArac) return;
    if (b.aracHedef && !b.aracHedef.surucu && O.araclar.includes(b.aracHedef)) { b.nokta = { x: b.aracHedef.x, z: b.aracHedef.z, arac: b.aracHedef }; return; }
    b.aracHedef = null;
    if (b.takim !== 0 && Z && O.zaman > (b.aracBekle || 0)) {
      const uzakta = Math.hypot(b.x - Z.hx, b.z - Z.hz) > Math.max(35, Z.hR * 0.5);
      if (uzakta) {
        const a = O.araclar.find(a => !a.surucu && a.tur !== 'helikopter' && a.tur !== 'tekne' && a.yakit > 10 && Math.hypot(a.x - b.x, a.z - b.z) < 45);
        if (a) { b.aracHedef = a; b.nokta = { x: a.x, z: a.z, arac: a }; return; }
      }
    }
    // oyuncunun takımı: emirler
    if (b.takim === 0 && p.canli) {
      const e = O.emir;
      if (e.tur === 'savun') { if (Math.hypot(b.x - e.x, b.z - e.z) > 4) b.nokta = { x: e.x + (r() - 0.5) * 4, z: e.z + (r() - 0.5) * 4 }; return; }
      if (e.tur === 'ilerle' && Z) { if (!b.nokta || Math.hypot(b.nokta.x - Z.hx, b.nokta.z - Z.hz) > Z.hR) b.nokta = { x: Z.hx + (r() - 0.5) * 8, z: Z.hz + (r() - 0.5) * 8 }; return; }
      if (Math.hypot(b.x - p.x, b.z - p.z) > 6) b.nokta = { x: p.x + (r() - 0.5) * 4, z: p.z + (r() - 0.5) * 4 };
      return;
    }
    if (Z) {
      const hedefR = Z.durum === 'bekle' ? Z.hR : Z.R;
      const hx = Z.durum === 'bekle' ? Z.hx : Z.cx, hz = Z.durum === 'bekle' ? Z.hz : Z.cz;
      const disari = Math.hypot(b.x - hx, b.z - hz) > hedefR * 0.85;
      if (disari && (!b.nokta || Math.hypot(b.nokta.x - hx, b.nokta.z - hz) > hedefR * 0.85)) {
        const a = r() * 6.28, m = Math.sqrt(r()) * hedefR * 0.7;
        b.nokta = { x: hx + Math.cos(a) * m, z: hz + Math.sin(a) * m };
      }
    }
    if (!b.nokta && r() < 0.3) {
      b.nokta = { x: BB.clamp(b.x + (r() - 0.5) * 40, 3, D.S - 3), z: BB.clamp(b.z + (r() - 0.5) * 40, 3, D.S - 3) };
    }
  }
  function botGuncelle(b, dt) {
    const D = O.dunya;
    if (!b.canli) return;
    if (b.ucakta) { b.x = O.ucak.x; b.z = O.ucak.z; b.y = O.ucak.y; return; }
    if (b.dusmus) { b.vx = b.vz = 0; BB.fizik(D, b, dt); return; }
    b.dusunme -= dt; b.tepki -= dt; b.atesBekle -= dt;
    if (b.dusunme <= 0) { b.dusunme = 0.25 + O.r() * 0.15; botDusun(b); }
    if (b.arac) { botSurus(b, dt); return; }
    let mx = 0, mz = 0, hiz = 4.2, hedefYaw = b.yaw;
    const e = b.dusman;
    if (e && e.canli) {
      const dx = e.x - b.x, dz = e.z - b.z, d = Math.hypot(dx, dz) || 1;
      hedefYaw = Math.atan2(-dx, -dz);
      mx = (-dz / d) * b.strafe * 0.7; mz = (dx / d) * b.strafe * 0.7;
      if (d > 28) { mx += dx / d; mz += dz / d; } else if (d < 6) { mx -= dx / d * 0.5; mz -= dz / d * 0.5; }
      hiz = 3.4;
      // ateş
      const w = b.silahlar[0];
      if (w && b.tepki <= 0 && Math.abs(BB.acıFark(b.yaw, hedefYaw)) < 0.25) {
        const W = BB.SILAHLAR[w.k];
        if (b.dolum > 0) { b.dolum -= dt; if (b.dolum <= 0) w.icinde = W.sarjor; }
        else if (w.icinde <= 0) b.dolum = W.dolum;
        else if (b.atesBekle <= 0) {
          if (b.seri <= 0) { b.seri = W.sinif === 'keskin' ? 1 : 3 + Math.floor(O.r() * 5); }
          b.seri--;
          b.atesBekle = b.seri <= 0 ? (W.sinif === 'keskin' ? 2.2 + O.r() * 2 : 0.9 + O.r() * 1.0) : 60 / W.rpm;
          const [ex, ey, ez] = b.goz();
          const ty = e.dusmus ? e.y + 0.3 : e.y + (O.r() < 0.15 ? 1.7 : 1.15);
          let tx = e.x - ex, tyy = ty - ey, tz = e.z - ez; const l = Math.hypot(tx, tyy, tz);
          tx /= l; tyy /= l; tz /= l;
          const hata = (O.dereceli ? 0.85 : 1) * 0.055 + b.dusmanD * 0.0011 + (Math.hypot(e.vx, e.vz) > 1 ? 0.025 : 0) + (W.sinif === 'smg' && b.dusmanD > 35 ? 0.03 : 0) + (e.parasut ? 0.08 : 0);
          const d2 = sapmaUygula([tx, tyy, tz], hata);
          b.pitch = Math.asin(BB.clamp(tyy, -1, 1));
          O.atesEt(b, d2[0], d2[1], d2[2]);
          w.icinde--;
        }
      }
    } else if (b.nokta) {
      const dx = b.nokta.x - b.x, dz = b.nokta.z - b.z, d = Math.hypot(dx, dz);
      if (d < 1.6 && b.nokta.arac) {
        const a = b.nokta.arac;
        if (!a.surucu && O.araclar.includes(a)) { a.surucu = b; b.arac = a; b.h = 0.9; b.aracTakilma = 0; }
        b.nokta = null; b.aracHedef = null;
      } else if (d < 1.4) {
        b.nokta = null;
        if (b.canlandir && b.canlandir.dusmus) { b.canlandir.canlandirma += dt * 10; }
      } else { mx = dx / d; mz = dz / d; hedefYaw = Math.atan2(-dx, -dz); }
      if (b.canlandir && b.canlandir.dusmus && d < 1.8) {
        mx = mz = 0; b.canlandir.canlandirma += dt;
        if (b.canlandir.canlandirma >= 5) { canlandir(b.canlandir); if (b.canlandir === O.oyuncu) SES.konus('anlasildi', 'takim'); }
      }
    }
    b.yaw += BB.acıFark(b.yaw, hedefYaw) * Math.min(1, dt * 8);
    if (b.yolcuArac) return; // yolcu: araçla taşınır, yalnızca nişan alıp ateş eder
    b.vx += (mx * hiz - b.vx) * Math.min(1, dt * 8);
    b.vz += (mz * hiz - b.vz) * Math.min(1, dt * 8);
    const ox = b.x, oz = b.z;
    const f = BB.fizik(D, b, dt);
    if (b.parasut && (b.yerde || b.suda)) b.parasut = false;
    if ((f.carpti && b.yerde) || (b.suda && (mx || mz))) b.vy = b.suda ? 3 : 7.4;
    const hareket = Math.hypot(b.x - ox, b.z - oz);
    if ((mx || mz) && hareket < dt * 0.5) { b.takilma += dt; if (b.takilma > 1.5) { b.nokta = null; b.takilma = 0; b.strafe = -b.strafe; } } else b.takilma = 0;
    b.yurume += hareket * 2.2;
    // yakındaki ayak sesi
    const p = O.oyuncu;
    if (hareket > 0 && b.takim !== p.takim) {
      const d = Math.hypot(b.x - p.x, b.z - p.z);
      b.adimSayac = (b.adimSayac || 0) + hareket;
      if (b.adimSayac > 2.2) { b.adimSayac = 0; if (d < 22) SES.adim(0.5 * (1 - d / 22)); }
    }
  }

  // ---------------- DÜNYA GÜNCELLEME ----------------
  function bombaGuncelle(dt) {
    const D = O.dunya;
    for (let i = O.bombalar.length - 1; i >= 0; i--) {
      const g = O.bombalar[i];
      g.vy -= 20 * dt;
      for (const [k, vk] of [['x', 'vx'], ['y', 'vy'], ['z', 'vz']]) {
        const eski = g[k]; g[k] += g[vk] * dt;
        if (D.kati(g.x, g.y, g.z)) { g[k] = eski; g[vk] *= -0.35; if (k === 'y') { g.vx *= 0.7; g.vz *= 0.7; } }
      }
      g.sure -= dt;
      if (g.sure <= 0) {
        O.bombalar.splice(i, 1);
        D.patlat(g.x, g.y, g.z, 2.6);
        PC.patlama(g.x, g.y, g.z);
        const p = O.oyuncu;
        SES.patlama(Math.hypot(g.x - p.x, g.z - p.z));
        for (const o of O.herkes) {
          if (!o.canli) continue;
          const d = Math.hypot(o.x - g.x, o.y + 0.9 - g.y, o.z - g.z);
          if (d < 7) O.hasarVer(o, 110 * (1 - d / 7), g.sahip, false, 'El Bombası');
        }
        O.esyalar.forEach(e => { e.y = O.zeminAlti(e.x, e.y, e.z); });
        for (const a of O.araclar.slice()) { const d = Math.hypot(a.x - g.x, a.y - g.y, a.z - g.z); if (d < 6) aracHasar(a, 220 * (1 - d / 6), g.sahip); }
      }
    }
  }
  function ikmalGuncelle(dt) {
    const Z = O.bolge, D = O.dunya;
    if (O.ikmalSayac > 0) {
      O.ikmalSayac -= dt;
      if (O.ikmalSayac <= 0) {
        const a = O.r() * 6.28, m = Math.sqrt(O.r()) * Z.hR * 0.7;
        const x = BB.clamp(Z.hx + Math.cos(a) * m, 4, D.S - 4), z = BB.clamp(Z.hz + Math.sin(a) * m, 4, D.S - 4);
        O.ikmal = { x, z, y: D.H + 18, indi: false };
        SES.konus('ikmal');
      }
    }
    const k = O.ikmal;
    if (k && !k.indi) {
      k.y -= 3.5 * dt;
      const zemin = O.zeminAlti(k.x, k.y + 1, k.z);
      if (k.y <= zemin) {
        k.y = zemin; k.indi = true;
        [{ tur: 'silah', k: 'AWM' }, { tur: 'mermi', k: '.300', n: 15 }, { tur: 'ilkyardim', n: 2 }, { tur: 'yelek', n: 3 }, { tur: 'kask', n: 3 }, { tur: 'bomba', n: 2 }]
          .forEach((e, i) => O.esyaBirak(k.x + Math.cos(i) * 1.3, k.y, k.z + Math.sin(i) * 1.3, e));
      }
    }
    if (k && k.indi && Math.random() < dt * 25) PC.ekle(k.x, k.y + 1.2, k.z, (Math.random() - 0.5) * 0.6, 2 + Math.random(), (Math.random() - 0.5) * 0.6, 3, 0.85, 0.1, 0.12, 0.7, 70, -0.2);
  }
  function bolgeOlay(tur, faz) {
    if (tur === 'daraliyor') { SES.konus('daraliyor'); SES.uyari(); }
    if (tur === 'yeniBolge') {
      SES.konus('yeniBolge');
      if (faz === 1 || faz === 3 || faz === 5) { setTimeout(() => SES.konus('havaDestek'), 2500); O.ikmalSayac = 8; }
    }
  }

  O.guncelle = function (dt) {
    O.zaman += dt;
    O.gun = (O.gun + dt / 900) % 1;
    ucakGuncelle(dt);
    O.havaSayac -= dt;
    if (O.havaSayac <= 0) { O.havaSayac = 60 + O.r() * 60; O.havaAktif = O.hava !== 'acik' && O.r() < 0.6; }
    oyuncuGuncelle(dt);
    for (const b of O.botlar) botGuncelle(b, dt);
    // kanama, bölge hasarı
    const Z = O.bolge;
    O.bolgeSayac = (O.bolgeSayac || 0) + dt;
    const saniye = O.bolgeSayac >= 1; if (saniye) O.bolgeSayac -= 1;
    for (const o of O.herkes) {
      if (!o.canli) continue;
      if (o.dusmus) {
        const kurtariliyor = o.canlandirma > 0 && O.herkes.some(t => t !== o && t.canli && !t.dusmus && t.takim === o.takim && Math.hypot(t.x - o.x, t.z - o.z) < 2);
        if (!kurtariliyor) { o.kanama -= dt * 5; o.canlandirma = Math.max(0, o.canlandirma - dt); }
        if (o.kanama <= 0) O.olum(o, o.sonSaldiran, 'Kanama');
      }
      if (Z && saniye && !o.ucakta && Z.disarida(o.x, o.z)) {
        if (o.dusmus) o.kanama -= Z.hasar * 2;
        else { o.hp -= Z.hasar; o.sonHasar = O.zaman; if (o === O.oyuncu) SES.hasar(); if (o.hp <= 0) O.olum(o, null); }
      }
    }
    if (Z) Z.guncelle(dt, bolgeOlay);
    bombaGuncelle(dt);
    if (O.mod === 'br') ikmalGuncelle(dt);
    PC.guncelle(dt);
    // düşman tespiti ve sesli bildirimler
    O.tespitSayac = (O.tespitSayac || 0) - dt;
    const p = O.oyuncu;
    if (O.tespitSayac <= 0 && p.canli && !O.bitti && !p.parasut) {
      O.tespitSayac = 0.5;
      const d = p.yon();
      for (const b of O.botlar) {
        if (!b.canli || b.takim === p.takim || b.ucakta) continue;
        const dx = b.x - p.x, dz = b.z - p.z, dist = Math.hypot(dx, dz);
        if (dist > 80) continue;
        const ileri = (dx * d[0] + dz * d[2]) / (dist * Math.hypot(d[0], d[2]) || 1);
        if (ileri < 0.55 || !gorur(p, b)) continue;
        const yeni = !(b.gorulme > O.zaman - 15);
        b.gorulme = O.zaman;
        if (yeni) {
          const yan = (dx * Math.cos(p.yaw) - dz * Math.sin(p.yaw)) / dist;
          const anahtar = Math.abs(yan) < 0.35 ? 'onde' : yan > 0 ? 'sag' : 'sol';
          if (!O.sesler.tespit || O.zaman - O.sesler.tespit > 8) { O.sesler.tespit = O.zaman; SES.konus(O.r() < 0.3 ? 'dusmanGoruldu' : anahtar); }
          break;
        }
      }
      if (O.temizKontrol && O.zaman > O.temizKontrol) {
        O.temizKontrol = 0;
        const tehdit = O.botlar.some(b => b.canli && b.takim !== p.takim && b.gorulme > O.zaman - 8 && Math.hypot(b.x - p.x, b.z - p.z) < 60);
        if (!tehdit) SES.konus('temiz');
      }
    }
    // değişen parçaları yeniden oluştur
    let n = 0;
    for (const pc of O.dunya.parcalar) if (pc.kirli && n < 3) { const m = O.dunya.parcaAgi(pc); BB.R.parcaYukle(pc, m.o, m.t); pc.kirli = false; n++; }
  };

  // Hızlı mesajlar (mikrofonsuz takım iletişimi)
  O.mesajGonder = function (anahtar) {
    const p = O.oyuncu;
    SES.konus(anahtar, 'ben');
    if (O.durum !== 'oyun' || O.takimBoyu < 2) return;
    const takim = O.botlar.filter(b => b.takim === 0 && b.canli && !b.dusmus);
    if (!takim.length) return;
    let cevap = null;
    if (anahtar === 'buraya' || anahtar === 'benimle' || anahtar === 'yardim') { O.emir = { tur: 'takip' }; cevap = 'anlasildi'; }
    else if (anahtar === 'savun') { O.emir = { tur: 'savun', x: p.x, z: p.z }; cevap = 'anlasildi'; }
    else if (anahtar === 'ilerle') { O.emir = { tur: 'ilerle' }; cevap = 'anlasildi'; }
    else if (anahtar === 'mermiAz' && p.silah()) {
      cevap = 'bende';
      setTimeout(() => O.esyaBirak(p.x + 0.8, p.y, p.z, { tur: 'mermi', k: BB.SILAHLAR[p.silah().k].mermi, n: 30 }), 1500);
    } else if (anahtar === 'ilkyardim') { cevap = 'bende'; setTimeout(() => O.esyaBirak(p.x + 0.8, p.y, p.z, { tur: 'sargi', n: 3 }), 1500); }
    else if (anahtar === 'canlandir') { O.emir = { tur: 'takip' }; cevap = 'anlasildi'; }
    else if (anahtar === 'haziriz') cevap = 'haziriz';
    if (cevap) setTimeout(() => SES.konus(cevap, 'takim'), 900);
  };

  // ---------------- UÇAK VE ATLAYIŞ ----------------
  function atla(o) {
    const U = O.ucak; if (!o.ucakta) return;
    o.ucakta = false; o.parasut = true; o.vy = 0;
    o.x = BB.clamp(U.x + (Math.random() - 0.5) * 3, 2, O.dunya.S - 2); o.z = BB.clamp(U.z + (Math.random() - 0.5) * 3, 2, O.dunya.S - 2); o.y = U.y - 3;
    if (o.bot) o.silahAlZaman = O.zaman + (o.takim === 0 ? 2 : 20 + O.r() * 40);
    if (o === O.oyuncu) {
      o.pitch = -0.75; o.kamY = o.y + 1.62; BB.Ses.motor(null); BB.Arayuz.istem(null);
      BB.Arayuz.toast('Atladın! İnmek istediğin yere doğru süzül');
      O.botlar.forEach(b => { if (b.takim === o.takim && b.ucakta) { atla(b); b.x = BB.clamp(o.x + (Math.random() - 0.5) * 6, 2, O.dunya.S - 2); b.z = BB.clamp(o.z + (Math.random() - 0.5) * 6, 2, O.dunya.S - 2); } });
    }
  }
  function ucakGuncelle(dt) {
    const U = O.ucak; if (!U) return;
    U.t += dt / U.sure;
    const t = U.t;
    U.x = BB.lerp(U.x0, U.x1, t); U.z = BB.lerp(U.z0, U.z1, t);
    const p = O.oyuncu;
    for (const b of O.botlar) if (b.ucakta && b.takim !== p.takim && (t >= b.atlaT || t >= 0.98)) atla(b);
    if (p.ucakta) { BB.Ses.motor(9, 'ucak'); if (t >= 0.97) { atla(p); BB.Arayuz.toast('Uçak rotanın sonuna geldi: otomatik atlandı'); } }
  }
  function ucakKamera(p) {
    const U = O.ucak, yk = p.yaw, uz = 30;
    const cx = U.x + Math.sin(yk) * uz * Math.cos(-p.pitch), cy = U.y + 6 + Math.sin(-p.pitch) * uz, cz = U.z + Math.cos(yk) * uz * Math.cos(-p.pitch);
    const dx = U.x - cx, dy = U.y - 6 - cy, dz = U.z - cz, l = Math.hypot(dx, dy, dz);
    return [cx, cy, cz, [dx / l, dy / l, dz / l]];
  }
  function ucakCiz(U) {
    M.birim(taban); M.tasi(taban, U.x, U.y, U.z); M.donY(taban, U.yaw);
    const g = renk('#6b705c'), k = renk('#3f4236');
    parca(taban, 0, 0, 0, 0, 3, 3, 16, g);
    parca(taban, 0, 0.4, -8.6, 0, 2.4, 2.2, 1.4, renk('#8a8f78'));
    parca(taban, 0, 1.1, -0.5, 0, 22, 0.35, 3.2, g);
    parca(taban, 0, 2.6, 7.2, 0, 0.3, 3.2, 2.4, g);
    parca(taban, 0, 1.4, 7.4, 0, 7, 0.3, 1.8, g);
    for (const x of [-7, -3.5, 3.5, 7]) parca(taban, x, 0.6, -1.6, 0, 0.9, 0.9, 1.8, k);
    parca(taban, 0, 0.9, -1.0, 0, 3.05, 0.12, 10, renk('#c8102e'));
  }

  // ---------------- ARAÇLAR ----------------
  function yeniArac(tur, x, y, z, r) {
    const T = BB.ARAC[tur];
    return { tur, x, y, z, yaw: r() * 6.28, hiz: 0, vy: 0, hp: T.hp, yakit: 45 + Math.floor(r() * 55), surucu: null, renk: T.renkler[Math.floor(r() * T.renkler.length)] };
  }
  function aracYerlestir(r) {
    const D = O.dunya, S = D.S; let kara = 0, su = 0;
    const karaHedef = Math.min(26, Math.round(10 * D.af)), suHedef = D.af > 2 ? 5 : 3;
    for (let t = 0; t < 3000 && (kara < karaHedef || su < suHedef); t++) {
      const x = 5 + Math.floor(r() * (S - 10)), z = 5 + Math.floor(r() * (S - 10)), g = D.ust[z * S + x];
      if (D.al(x, g, z) === B.SU) {
        if (su >= suHedef) continue;
        let y = g; while (y > 0 && D.al(x, y, z) === B.SU) y--;
        if (g - y >= 2) { O.araclar.push(yeniArac('tekne', x + 0.5, D.SU + 0.65, z + 0.5, r)); su++; }
        continue;
      }
      if (kara >= karaHedef) continue;
      let ok = true;
      const bitki = (b) => !b || BB.BLOK[b][4] === 2;
      for (let dz = -2; dz <= 2 && ok; dz++) for (let dx = -1; dx <= 1; dx++) {
        const k = (z + dz) * S + x + dx;
        if (Math.abs(D.ust[k] - g) > 1 || D.al(x + dx, g, z + dz) === B.SU || !bitki(D.al(x + dx, g + 1, z + dz)) || !bitki(D.al(x + dx, g + 2, z + dz))) { ok = false; break; }
      }
      if (ok) for (let dz = -2; dz <= 2; dz++) for (let dx = -1; dx <= 1; dx++) for (let y = g + 1; y <= g + 3; y++) if (D.al(x + dx, y, z + dz)) D.blokDegistir(x + dx, y, z + dz, 0);
      if (ok) { O.araclar.push(yeniArac(['otomobil', 'otomobil', 'motosiklet', 'arazi', 'kamyon'][kara % 5], x + 0.5, g + 1, z + 0.5, r)); if (kara % 2 === 0) O.esyaBirak(x + 2.5, g + 1, z + 0.5, { tur: 'benzin', n: 1 }); kara++; }
    }
    // helikopter pisti
    for (let t = 0; t < 800; t++) {
      const x = 12 + Math.floor(r() * (S - 24)), z = 12 + Math.floor(r() * (S - 24)), g = D.ust[z * S + x];
      if (D.al(x, g, z) === B.SU || g <= D.SU) continue;
      let ok = true;
      for (let dz = -3; dz <= 3 && ok; dz++) for (let dx = -3; dx <= 3; dx++) {
        if (Math.abs(D.ust[(z + dz) * S + x + dx] - g) > 1 || D.al(x + dx, g + 3, z + dz)) { ok = false; break; }
      }
      if (!ok) continue;
      const H = ['  #  # ', '  #  # ', '  #### ', '  #  # ', '  #  # '];
      for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
        for (let y = g + 1; y <= g + 2; y++) D.blokDegistir(x + dx, y, z + dz, 0);
        const satir = H[dz + 2]; const isaret = satir && satir[dx + 3] === '#';
        D.blokDegistir(x + dx, g + 1, z + dz, isaret ? B.BADANA : (Math.abs(dx) === 3 || Math.abs(dz) === 3) ? B.KIREMIT : B.BETON);
      }
      O.araclar.push(yeniArac('helikopter', x + 0.5, g + 2, z + 0.5, r));
      D.yerler.push({ ad: 'Helikopter Pisti', x, z });
      break;
    }
  }
  function yuzey(x, z, y) {
    const D = O.dunya;
    let yy = Math.floor(y) + 2;
    while (yy > 0 && !D.kati(x, yy - 1, z)) yy--;
    while (yy < D.H && D.kati(x, yy, z)) yy++;
    const hs = D.yumusakYukseklik(x, z);
    return hs !== null && Math.abs(hs - yy) <= 1.01 ? hs : yy;
  }
  // Oyuncu girdisini araç komutuna çevirir
  function aracSur(a, dt) {
    const ileri = BB.clamp((G.tus.KeyW || G.tus.ArrowUp ? 1 : 0) - (G.tus.KeyS || G.tus.ArrowDown ? 1 : 0) + G.joyY, -1, 1);
    const sag = BB.clamp((G.tus.KeyD || G.tus.ArrowRight ? 1 : 0) - (G.tus.KeyA || G.tus.ArrowLeft ? 1 : 0) + G.joyX, -1, 1);
    const yuksel = (G.tus.Space || G.zipla ? 1 : 0) - (G.tus.ShiftLeft || G.tus.KeyC || G.alcal ? 1 : 0);
    aracFizik(a, dt, { ileri, sag, fren: !!(G.tus.Space || G.zipla), yuksel });
  }
  // Ortak araç fiziği (oyuncu veya bot sürücü)
  function aracFizik(a, dt, g) {
    const T = BB.ARAC[a.tur], D = O.dunya, p = O.oyuncu, s = a.surucu;
    const ileri = g.ileri, sag = g.sag;
    const yakitVar = a.yakit > 0;
    const gaz = yakitVar ? ileri : 0;
    a.yakit = Math.max(0, a.yakit - (Math.abs(gaz) * (a.tur === 'helikopter' ? 0.9 : 0.5) + (a.tur === 'helikopter' ? 0.35 : 0)) * dt);
    if (s === p) {
      if (!yakitVar && !a.yakitUyari) { a.yakitUyari = true; BB.Arayuz.toast('Yakıt bitti! Benzin bidonu bul (R ile doldur)'); }
      if (yakitVar) a.yakitUyari = false;
    }
    const ox0 = a.x, oz0 = a.z;
    a.hiz += gaz * T.ivme * dt * (gaz * a.hiz < 0 ? 2 : 1);
    a.hiz *= 1 - (Math.abs(ileri) < 0.1 ? 0.9 : 0.15) * dt;
    if (g.fren && a.tur !== 'helikopter') a.hiz *= 1 - 4 * dt;
    a.hiz = BB.clamp(a.hiz, -T.maks * 0.35, T.maks);
    a.yaw -= T.donus * sag * Math.min(1, Math.abs(a.hiz) / 4) * Math.sign(a.hiz || 1) * dt;
    const fx = -Math.sin(a.yaw), fz = -Math.cos(a.yaw), yon = Math.sign(a.hiz || 1);
    const nx = BB.clamp(a.x + fx * a.hiz * dt, 1.5, D.S - 1.5), nz = BB.clamp(a.z + fz * a.hiz * dt, 1.5, D.S - 1.5);
    const ox = nx + fx * T.uz * yon, oz = nz + fz * T.uz * yon;
    let engel = false;
    if (a.tur === 'helikopter') {
      const yuksel = a.yakit <= 0 ? -0.6 : g.yuksel;
      a.vy += (yuksel * 8 - a.vy) * Math.min(1, dt * 2.5);
      const zemin = Math.max(yuzey(nx, nz, a.y + 1), D.SU + 1);
      const ny = BB.clamp(a.y + a.vy * dt, zemin, D.H + 30);
      if (ny <= zemin + 0.01) { a.vy = Math.max(0, a.vy); if (Math.abs(ileri) < 0.1) a.hiz *= 1 - 3 * dt; }
      let carp = false;
      for (const [cx, cz] of [[nx, nz], [ox, oz]]) for (const yy of [ny + 0.3, ny + 1.4]) if (D.kati(cx, yy, cz)) carp = true;
      if (carp) engel = true; else { a.x = nx; a.z = nz; }
      a.y = ny; a.rotor = (a.rotor || 0) + dt * 28;
    } else if (a.tur === 'tekne') {
      const suda = (x, z) => D.al(Math.floor(x), D.SU, Math.floor(z)) === B.SU && !D.kati(x, D.SU + 1, z);
      if (suda(ox, oz) && suda(nx, nz)) { a.x = nx; a.z = nz; } else engel = true;
      a.y = D.SU + 0.65 + Math.sin(O.zaman * 2) * 0.05;
    } else {
      const gy = yuzey(ox, oz, a.y), g2 = yuzey(nx, nz, a.y);
      const suya = D.al(Math.floor(ox), gy, Math.floor(oz)) === B.SU || D.al(Math.floor(ox), gy - 1, Math.floor(oz)) === B.SU && gy <= D.SU;
      if (gy - a.y > 1.05 || suya || D.kati(ox, a.y + 1.3, oz)) engel = true;
      else {
        a.x = nx; a.z = nz;
        if (g2 < a.y - 0.05) { a.vy -= 22 * dt; a.y = Math.max(g2, a.y + a.vy * dt); if (a.y === g2) a.vy = 0; }
        else { a.y = BB.lerp(a.y, g2, Math.min(1, dt * 14)); a.vy = 0; }
      }
    }
    if (engel) { if (Math.abs(a.hiz) > 6) { if (s === p) BB.Ses.kir(); aracHasar(a, Math.abs(a.hiz) * 1.5, null); } a.hiz *= -0.25; }
    // ezme
    if (s && Math.abs(a.hiz) > 5) for (const o of O.herkes) {
      if (o === s || !o.canli || o.takim === s.takim || o.arac || o.yolcuArac) continue;
      if (Math.hypot(o.x - a.x, o.z - a.z) < T.gen + 0.9 && Math.abs(o.y - a.y) < 1.5) {
        O.hasarVer(o, Math.abs(a.hiz) * 5, s, false, T.ad);
        o.vx += fx * a.hiz * 0.6; o.vz += fz * a.hiz * 0.6; o.vy = 5; a.hiz *= 0.6;
      }
    }
    if (!O.araclar.includes(a)) return engel;
    if (s) { s.x = a.x; s.z = a.z; s.y = a.y + 0.2; s.vx = s.vy = s.vz = 0; }
    if (s === p) {
      p.yaw = a.yaw + p.bakYaw;
      O.sayac.yol += Math.hypot(a.x - ox0, a.z - oz0);
      p.kamY = p.y + 1.4;
      BB.Ses.motor(a.hiz, a.tur);
    }
    koltuklar(a);
    return engel;
  }
  // Yolcuları koltuklarına yerleştir
  const KOLTUK = [[0.4, 0.3], [-0.4, 0.8], [0.4, 0.8], [-0.4, 1.3], [0.4, 1.3]];
  function koltuklar(a) {
    if (!a.yolcular) return;
    const c = Math.cos(a.yaw), sn = Math.sin(a.yaw);
    a.yolcular.forEach((b, i) => {
      const [lx, lz] = KOLTUK[i] || [0, 1];
      b.x = a.x + c * lx + sn * lz; b.z = a.z - sn * lx + c * lz; b.y = a.y + 0.2; b.vx = b.vy = b.vz = 0;
    });
  }
  function yolcuIndir(a) {
    for (const b of a.yolcular || []) {
      b.yolcuArac = null; b.h = 1.8;
      b.x = BB.clamp(b.x + Math.cos(a.yaw) * 1.5, 1, O.dunya.S - 1); b.z = BB.clamp(b.z - Math.sin(a.yaw) * 1.5, 1, O.dunya.S - 1);
      b.y = a.tur === 'tekne' ? O.dunya.SU + 0.5 : O.zeminAlti(b.x, a.y + 2, b.z);
    }
    a.yolcular = [];
  }
  // Bot sürücü: hedef noktaya sürer; düşman, yakıt bitimi veya takılmada iner
  function botSurus(b, dt) {
    const a = b.arac, n = b.nokta;
    if (!n || (b.dusman && b.dusmanD < 45) || a.yakit <= 0 || (b.aracTakilma || 0) > 2) { botIn(b); return; }
    const dx = n.x - a.x, dz = n.z - a.z;
    if (Math.hypot(dx, dz) < 10) { botIn(b); return; }
    const fark = BB.acıFark(a.yaw, Math.atan2(-dx, -dz));
    const ox = a.x, oz = a.z;
    const engel = aracFizik(a, dt, { ileri: Math.abs(fark) > 1.2 ? 0.45 : 1, sag: BB.clamp(-fark * 2, -1, 1), fren: false, yuksel: 0 });
    if (engel || Math.hypot(a.x - ox, a.z - oz) < dt * 0.8) b.aracTakilma = (b.aracTakilma || 0) + dt; else b.aracTakilma = 0;
  }
  function botIn(b) {
    const a = b.arac; if (!a) return;
    a.surucu = null; b.arac = null; b.h = 1.8; b.aracTakilma = 0; b.aracBekle = O.zaman + 25; a.hiz = 0;
    b.x = BB.clamp(a.x + Math.cos(a.yaw) * 1.8, 1, O.dunya.S - 1); b.z = BB.clamp(a.z - Math.sin(a.yaw) * 1.8, 1, O.dunya.S - 1);
    b.y = O.zeminAlti(b.x, a.y + 2, b.z);
  }
  function yakitDoldur(p) {
    const a = p.arac;
    if (a.yakit >= 99) { BB.Arayuz.toast('Depo dolu'); return; }
    if (p.benzin <= 0) { BB.Arayuz.toast('Benzin bidonun yok'); return; }
    p.benzin--; a.yakit = Math.min(100, a.yakit + 50); SES.topla(); BB.Arayuz.toast('Yakıt dolduruldu: %' + Math.round(a.yakit));
  }
  function aracBin(a) {
    const p = O.oyuncu;
    a.surucu = p; p.arac = a; p.parasut = false; p.bakYaw = 0; p.pitch = -0.25; p.kazma = null; p.tedavi = null; p.dolum = 0; p.h = 0.9;
    G.ates = false; G.nisan = false;
    BB.Arayuz.toast(BB.ARAC[a.tur].ad + ': ileri/geri ve sağ/sol ile sür');
    a.yolcular = a.yolcular || [];
    const bos = BB.ARAC[a.tur].koltuk - 1 - a.yolcular.length;
    O.botlar.filter(b => b.takim === p.takim && b.canli && !b.dusmus && !b.arac && !b.yolcuArac && Math.hypot(b.x - p.x, b.z - p.z) < 30)
      .slice(0, Math.max(0, bos)).forEach(b => { b.yolcuArac = a; b.h = 0.9; a.yolcular.push(b); BB.Arayuz.akis(b.ad + ' araca bindi'); });
    if (a.yolcular.length) setTimeout(() => SES.konus('haziriz', 'takim'), 600);
  }
  function aracIn() {
    const p = O.oyuncu, a = p.arac; if (!a) return;
    a.surucu = null; p.arac = null; p.h = 1.8;
    yolcuIndir(a);
    const rx = Math.cos(a.yaw), rz = -Math.sin(a.yaw);
    p.x = BB.clamp(a.x + rx * 1.8, 1, O.dunya.S - 1); p.z = BB.clamp(a.z + rz * 1.8, 1, O.dunya.S - 1);
    p.y = a.tur === 'tekne' ? O.dunya.SU + 0.5 : O.zeminAlti(p.x, a.y + 2, p.z);
    if (a.tur === 'helikopter' && a.y - O.zeminAlti(a.x, a.y, a.z) > 3) { p.parasut = true; p.y = a.y - 1; BB.Arayuz.toast('Paraşüt açıldı'); }
    p.yaw = a.yaw; p.pitch = 0; p.kamY = p.y + 1.62;
    a.hiz = 0;
    BB.Ses.motor(null);
  }
  function aracHasar(a, m, k) {
    a.hp -= m;
    if (a.hp > 0) return;
    const i = O.araclar.indexOf(a); if (i < 0) return;
    O.araclar.splice(i, 1);
    PC.patlama(a.x, a.y + 0.6, a.z);
    SES.patlama(Math.hypot(a.x - O.oyuncu.x, a.z - O.oyuncu.z));
    const yolcular = (a.yolcular || []).slice(); yolcuIndir(a);
    yolcular.forEach(b => O.hasarVer(b, 70, k, false, 'Araç patlaması'));
    if (a.surucu === O.oyuncu) { const s = a.surucu; aracIn(); O.hasarVer(s, 70, k, false, 'Araç patlaması'); }
    else if (a.surucu) { const s = a.surucu; botIn(s); O.hasarVer(s, 70, k, false, 'Araç patlaması'); }
    BB.Arayuz.akis(BB.ARAC[a.tur].ad + ' patladı');
  }
  function aracKamera(p) {
    const a = p.arac, D = O.dunya, yk = a.yaw + p.bakYaw;
    const hx = a.x, hy = a.y + 1.4, hz = a.z;
    const uzak = a.tur === 'helikopter' ? 12 : a.tur === 'kamyon' ? 9 : 7;
    let mes = uzak;
    const bx = Math.sin(yk), bz = Math.cos(yk), by = a.tur === 'helikopter' ? 0.5 : 0.42;
    for (let m = 1; m <= uzak; m += 0.5) if (D.kati(hx + bx * m, hy + by * m, hz + bz * m)) { mes = Math.max(1.5, m - 0.6); break; }
    const cx = hx + bx * mes, cy = hy + by * mes, cz = hz + bz * mes;
    const dx = hx - cx, dy = hy + 0.3 - cy, dz = hz - cz, l = Math.hypot(dx, dy, dz);
    return [cx, cy, cz, [dx / l, dy / l, dz / l]];
  }
  O.aracCiz = function (a) { aracCiz(a); };
  function aracCiz(a) {
    M.birim(taban); M.tasi(taban, a.x, a.y, a.z); M.donY(taban, a.yaw);
    const govde = renk(a.renk), koyu = renk('#1a1a1a'), cam = renk('#9fc4dc'), far = renk('#fff3b0');
    const tek = (Math.abs(a.hiz) * O.zaman * 3) % 6.28;
    if (a.tur === 'otomobil') {
      parca(taban, 0, 0.55, 0, 0, 1.5, 0.55, 2.3, govde);
      parca(taban, 0, 1.05, 0.15, 0, 1.3, 0.5, 1.2, govde);
      parca(taban, 0, 1.05, -0.47, 0, 1.2, 0.4, 0.04, cam);
      parca(taban, 0, 1.05, 0.77, 0, 1.2, 0.4, 0.04, cam);
      if (a.renk === '#f4c20d') { parca(taban, 0, 1.38, 0.1, 0, 0.5, 0.16, 0.25, renk('#222')); }
      for (const [x, z] of [[-0.72, -0.75], [0.72, -0.75], [-0.72, 0.75], [0.72, 0.75]]) parca(taban, x, 0.3, z, tek, 0.22, 0.6, 0.6, koyu);
      parca(taban, -0.5, 0.6, -1.16, 0, 0.3, 0.15, 0.04, far); parca(taban, 0.5, 0.6, -1.16, 0, 0.3, 0.15, 0.04, far);
      parca(taban, -0.5, 0.6, 1.16, 0, 0.3, 0.12, 0.04, renk('#d01818')); parca(taban, 0.5, 0.6, 1.16, 0, 0.3, 0.12, 0.04, renk('#d01818'));
    } else if (a.tur === 'arazi') {
      parca(taban, 0, 0.8, 0, 0, 1.6, 0.6, 2.3, govde);
      parca(taban, 0, 1.35, 0.2, 0, 1.5, 0.55, 1.5, govde);
      parca(taban, 0, 1.35, -0.56, 0, 1.4, 0.42, 0.04, cam);
      parca(taban, 0, 1.68, 0.2, 0, 1.3, 0.08, 1.3, koyu);
      parca(taban, 0, 1.0, 1.22, 0, 0.6, 0.6, 0.2, koyu);
      for (const [x, z] of [[-0.78, -0.75], [0.78, -0.75], [-0.78, 0.75], [0.78, 0.75]]) parca(taban, x, 0.4, z, tek, 0.3, 0.8, 0.8, koyu);
      parca(taban, -0.5, 0.85, -1.16, 0, 0.3, 0.15, 0.04, far); parca(taban, 0.5, 0.85, -1.16, 0, 0.3, 0.15, 0.04, far);
    } else if (a.tur === 'kamyon') {
      parca(taban, 0, 1.05, -1.25, 0, 1.8, 1.3, 1.2, govde);
      parca(taban, 0, 1.25, -1.86, 0, 1.6, 0.5, 0.04, cam);
      parca(taban, 0, 0.55, 0.2, 0, 1.8, 0.25, 3.8, koyu);
      parca(taban, 0, 1.45, 0.75, 0, 1.9, 1.6, 2.6, renk('#d9d0b8'));
      for (const [x, z] of [[-0.85, -1.3], [0.85, -1.3], [-0.85, 0.4], [0.85, 0.4], [-0.85, 1.4], [0.85, 1.4]]) parca(taban, x, 0.38, z, tek, 0.3, 0.75, 0.75, koyu);
      parca(taban, -0.6, 0.8, -1.86, 0, 0.3, 0.15, 0.04, far); parca(taban, 0.6, 0.8, -1.86, 0, 0.3, 0.15, 0.04, far);
    } else if (a.tur === 'helikopter') {
      parca(taban, 0, 1.0, 0, 0, 1.6, 1.4, 2.6, govde);
      parca(taban, 0, 1.15, -1.32, 0, 1.3, 0.8, 0.06, cam);
      parca(taban, 0, 1.35, 2.6, 0, 0.3, 0.3, 3.0, govde);
      parca(taban, 0.2, 1.6, 4.0, (a.rotor || 0) * 1.3, 0.05, 1.2, 0.15, koyu);
      parca(taban, -0.7, 0.12, 0, 0, 0.08, 0.08, 2.6, koyu); parca(taban, 0.7, 0.12, 0, 0, 0.08, 0.08, 2.6, koyu);
      parca(taban, 0, 1.85, 0, 0, 0.15, 0.2, 0.15, koyu);
      for (const ek of [0, Math.PI / 2]) { mm.set(taban); M.tasi(mm, 0, 1.97, 0); M.donY(mm, (a.rotor || 0) + ek); M.olcekle(mm, 7.5, 0.04, 0.28); BB.R.kutu(mm, koyu); }
    } else if (a.tur === 'motosiklet') {
      parca(taban, 0, 0.7, 0, 0, 0.35, 0.35, 1.3, govde);
      parca(taban, 0, 0.95, 0.25, 0, 0.32, 0.12, 0.6, koyu);
      parca(taban, 0, 1.05, -0.62, 0, 0.75, 0.06, 0.06, renk('#888'));
      parca(taban, 0, 0.35, -0.65, tek, 0.14, 0.7, 0.7, koyu); parca(taban, 0, 0.35, 0.6, tek, 0.14, 0.7, 0.7, koyu);
      parca(taban, 0, 0.85, -0.82, 0, 0.18, 0.14, 0.05, far);
    } else {
      parca(taban, 0, 0.1, 0, 0, 1.7, 0.6, 3.4, renk('#f2f2f2'));
      if (a.surucu) { parca(taban, 0, 1.25, 0.4, 0, 1.2, 0.1, 1.1, renk('#c8102e')); }
      parca(taban, 0, 0.32, 0, 0, 1.72, 0.12, 3.42, renk('#1d4fa3'));
      parca(taban, 0, -0.1, -1.6, 0, 1.0, 0.4, 0.5, renk('#f2f2f2'));
      parca(taban, 0, 0.75, 0.4, 0, 1.1, 0.7, 1.0, renk('#e8e8e8'));
      parca(taban, 0, 0.8, -0.12, 0, 1.0, 0.35, 0.04, cam);
      parca(taban, 0, 1.25, 0.4, 0, 1.2, 0.1, 1.1, renk('#c8102e'));
    }
  }

  // ---------------- ÇİZİM ----------------
  const proj = M.yeni(), gorus = M.yeni(), vp = M.yeni(), mm = M.yeni(), taban = M.yeni();
  const koni = new BB.Koni();
  const RENK = {};
  const renk = (h, a) => { const k = h + (a === undefined ? '' : a); return RENK[k] || (RENK[k] = BB.R.hex(h, a)); };

  function parca(base, ox, oy, oz, rx, sx, sy, sz, r, pivot, rz) {
    mm.set(base); M.tasi(mm, ox, oy, oz);
    if (rz) M.donZ(mm, rz);
    if (rx) M.donX(mm, rx);
    if (pivot) M.tasi(mm, 0, -sy / 2, 0);
    M.olcekle(mm, sx, sy, sz);
    BB.R.kutu(mm, r);
  }
  // Bloklu asker modeli
  O.askerCiz = function (x, y, z, yaw, k, durum) {
    const d = durum || {};
    M.birim(taban); M.tasi(taban, x, y, z); M.donY(taban, yaw);
    if (d.dusmus) { M.tasi(taban, 0, 0.25, 0); M.donX(taban, -1.45); }
    const sal = Math.sin(d.yurume || 0) * 0.6;
    const ten = renk('#c99a6e'), govde = renk(k.govde), pant = renk(k.pantolon), kask = renk(k.kask), bot = renk('#2a2018');
    let solKol = -1.25, sagKol = -1.4, kolZ = 0, gov = 0;
    if (d.emote === 'selam') { sagKol = -2.9; solKol = 0; }
    else if (d.emote === 'halay') { solKol = sagKol = Math.sin(d.t * 8) * 0.3; gov = Math.abs(Math.sin(d.t * 4)) * 0.08; kolZ = 0.25; }
    else if (d.emote === 'zeybek') { solKol = sagKol = -0.3; kolZ = 1.25; }
    else if (!d.silah) { solKol = sal; sagKol = -sal; }
    const hy = gov;
    parca(taban, -0.12, 0.85 + hy, 0, sal, 0.22, 0.85, 0.24, pant, true);
    parca(taban, 0.12, 0.85 + hy, 0, -sal, 0.22, 0.85, 0.24, pant, true);
    parca(taban, -0.12, 0.06 + hy, 0.02, 0, 0.24, 0.12, 0.3, bot);
    parca(taban, 0.12, 0.06 + hy, 0.02, 0, 0.24, 0.12, 0.3, bot);
    parca(taban, 0, 1.2 + hy, 0, 0, 0.52, 0.7, 0.3, govde);
    parca(taban, 0, 1.7 + hy, 0, 0, 0.38, 0.38, 0.38, ten);
    parca(taban, 0, 1.86 + hy, 0, 0, 0.42, 0.14, 0.42, kask);
    parca(taban, 0, 1.72 + hy, -0.19, 0, 0.3, 0.06, 0.02, renk('#1b1b1b'));
    parca(taban, -0.34, 1.52 + hy, 0, solKol, 0.17, 0.68, 0.2, govde, true, -kolZ);
    parca(taban, 0.34, 1.52 + hy, 0, sagKol, 0.17, 0.68, 0.2, govde, true, kolZ);
    if (d.silah && !d.emote) {
      const W = BB.SILAHLAR[d.silah];
      parca(taban, 0.08, 1.33 + hy, -0.5, d.pitch || 0, 0.08, 0.13, W.sinif === 'keskin' ? 1.0 : 0.75, renk(W.renk));
    }
    if (d.isaret) parca(taban, 0, 2.35, 0, 0, 0.18, 0.18, 0.18, renk(d.isaret), false);
    if (d.parasut) { parca(taban, 0, 3.4, 0, 0, 2.6, 0.25, 2.2, renk('#d23b2b')); parca(taban, 0, 2.6, 0, 0, 0.04, 1.4, 0.04, renk('#ddd')); }
  };

  function gokRengi() {
    const gH = Math.sin((O.gun - 0.25) * Math.PI * 2);
    const isik = 0.32 + 0.68 * BB.smooth(-0.2, 0.3, gH);
    const gun = [0.56, 0.78, 1], gece = [0.04, 0.07, 0.16], safak = [0.95, 0.6, 0.38];
    const t = BB.smooth(-0.25, 0.35, gH), s = Math.max(0, 1 - Math.abs(gH) * 4) * 0.6;
    let c = [0, 1, 2].map(i => BB.lerp(BB.lerp(gece[i], gun[i], t), safak[i], s));
    if (O.havaAktif) {
      const gri = O.hava === 'toz' ? [0.78, 0.68, 0.52] : O.hava === 'kar' ? [0.82, 0.85, 0.9] : [0.6, 0.63, 0.68];
      c = c.map((v, i) => BB.lerp(v, gri[i] * isik, 0.65));
    }
    return { c, isik };
  }
  const HAVA_K = { sis: 0.4, kar: 0.55, yagmur: 0.8, toz: 0.7, acik: 1 };

  O.ciz = function (dt) {
    const gl = BB.R.gl, c = O.canvas, Rs = BB.R.sahne;
    gl.viewport(0, 0, c.width, c.height);
    const as = c.width / c.height;
    if (O.durum === 'menu' || !O.oyuncu || O.durum === 'yukleniyor') { lobiCiz(dt, as); return; }
    const p = O.oyuncu, D = O.dunya, Q = O.kalite();
    const w = p.silah(), W = w ? BB.silahOz(w) : null;
    const fov = BB.ayar.fov * Math.PI / 180 / (p.nisan ? W.zum : 1);
    M.perspektif(proj, fov, as, 0.08, 400);
    let d = p.yon();
    let ey = p.canli ? p.kamY : p.y + 6, ex = p.x, ez = p.z;
    if (p.ucakta) { const k = ucakKamera(p); ex = k[0]; ey = k[1]; ez = k[2]; d = k[3]; }
    else if (p.arac) { const k = aracKamera(p); ex = k[0]; ey = k[1]; ez = k[2]; d = k[3]; }
    M.bakis(gorus, ex, ey, ez, d[0], d[1], d[2]);
    M.carp(vp, proj, gorus);
    koni.guncelle(vp);
    const gk = gokRengi();
    Rs.vp = vp; Rs.eye = [ex, ey, ez]; Rs.sis = gk.c; Rs.isik = gk.isik;
    const uzak = p.ucakta ? Math.max(190, Q.gorus) : p.parasut ? Math.max(130, Q.gorus) : Q.gorus * (1 - 0.2 * BB.Perf.dengeSeviye) * (O.havaAktif ? HAVA_K[O.hava] : 1);
    Rs.sisUzak = uzak; Rs.sisYakin = uzak * 0.45;
    gl.clearColor(gk.c[0], gk.c[1], gk.c[2], 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.depthMask(true);

    // Opak dünya
    const gorunen = [];
    BB.R.dunyaBasla(1);
    for (const pc of D.parcalar) {
      const x0 = pc.cx * 16, z0 = pc.cz * 16;
      const dx = Math.max(0, Math.abs(p.x - (x0 + 8)) - 8), dz = Math.max(0, Math.abs(p.z - (z0 + 8)) - 8);
      const dd = Math.hypot(dx, dz);
      if (dd > uzak + 4) continue;
      if (!koni.kutu(x0, 0, z0, x0 + 16, D.H, z0 + 16)) continue;
      BB.R.parcaCiz(pc.vbO, pc.nO);
      if (pc.nT) gorunen.push([dd, pc]);
    }
    BB.R.dunyaBitir();

    // Varlıklar
    BB.R.varlikBasla();
    for (const b of O.botlar) {
      if (!b.canli || b.arac || b.yolcuArac || b.ucakta) continue;
      if (Math.hypot(b.x - p.x, b.z - p.z) > uzak + 5) continue;
      if (!koni.kutu(b.x - 1, b.y, b.z - 1, b.x + 1, b.y + 3.5, b.z + 1)) continue;
      O.askerCiz(b.x, b.y, b.z, b.yaw, b.kiyafet, { yurume: b.yurume, silah: b.silahlar[0] && b.silahlar[0].k, dusmus: b.dusmus, isaret: b.takim === p.takim ? '#29d3ff' : null, parasut: b.parasut, pitch: b.pitch });
    }
    for (const e of O.esyalar) {
      if (Math.abs(e.x - p.x) > 60 || Math.abs(e.z - p.z) > 60) continue;
      e.t += dt;
      M.birim(mm); M.tasi(mm, e.x, e.y + 0.3 + Math.sin(e.t * 2) * 0.06, e.z); M.donY(mm, e.t);
      if (e.e.tur === 'silah') M.olcekle(mm, 0.12, 0.16, 0.8); else M.olcekle(mm, 0.32, 0.32, 0.32);
      BB.R.kutu(mm, e.e.tur === 'blok' ? renk(BB.BLOK[e.e.id][5]) : e.e.tur === 'silah' ? renk(BB.SILAHLAR[e.e.k].renk) : renk(BB.ESYA_RENK[e.e.tur]));
    }
    for (const a of O.araclar) if (Math.hypot(a.x - p.x, a.z - p.z) < uzak + 6) {
      aracCiz(a);
      if (a.tur === 'motosiklet' && a.surucu) O.askerCiz(a.x, a.y + 0.25, a.z, a.yaw, a.surucu.kiyafet, {});
    }
    if (O.ucak && O.ucak.t < 1.4) ucakCiz(O.ucak);
    for (const g of O.bombalar) { M.birim(mm); M.tasi(mm, g.x, g.y, g.z); M.olcekle(mm, 0.18, 0.22, 0.18); BB.R.kutu(mm, renk('#3b5323')); }
    if (O.ikmal) {
      const k = O.ikmal;
      M.birim(mm); M.tasi(mm, k.x, k.y + 0.6, k.z); M.olcekle(mm, 1.2, 1.2, 1.2); BB.R.kutu(mm, renk('#c8102e'));
      M.birim(mm); M.tasi(mm, k.x, k.y + 0.6, k.z); M.olcekle(mm, 1.25, 0.2, 1.25); BB.R.kutu(mm, renk('#f2f2f2'));
      if (!k.indi) { M.birim(mm); M.tasi(mm, k.x, k.y + 4, k.z); M.olcekle(mm, 3, 0.3, 3); BB.R.kutu(mm, renk('#e8e8e8')); }
    }
    // hedef blok çerçevesi
    if (p.mod === 'insa' && p.hedefBlok && p.canli) {
      const h = p.hedefBlok, kr = renk('#000000', 0.9), t = 0.03;
      for (const [ox, oy, oz, sx, sy, sz] of [
        [0.5, 0, 0, 1, t, t], [0.5, 1, 0, 1, t, t], [0.5, 0, 1, 1, t, t], [0.5, 1, 1, 1, t, t],
        [0, 0.5, 0, t, 1, t], [1, 0.5, 0, t, 1, t], [0, 0.5, 1, t, 1, t], [1, 0.5, 1, t, 1, t],
        [0, 0, 0.5, t, t, 1], [1, 0, 0.5, t, t, 1], [0, 1, 0.5, t, t, 1], [1, 1, 0.5, t, t, 1]]) {
        M.birim(mm); M.tasi(mm, h.x + ox, h.y + oy, h.z + oz); M.olcekle(mm, sx + 0.01, sy + 0.01, sz + 0.01); BB.R.kutu(mm, kr, 1);
      }
      BB.R.gl.uniform1f(BB.R.pV.u.uUnlit, 0);
    }
    BB.R.varlikBitir();

    // Saydam: su ve cam (uzaktan yakına)
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.disable(gl.CULL_FACE);
    gorunen.sort((a, b) => b[0] - a[0]);
    BB.R.dunyaBasla(1);
    for (const [, pc] of gorunen) BB.R.parcaCiz(pc.vbT, pc.nT);
    BB.R.dunyaBitir();
    // güvenli bölge
    if (O.bolge) {
      const Z = O.bolge;
      BB.R.varlikBasla();
      BB.R.silindir(Z.cx, Z.cz, Math.max(0.1, Z.R), D.H + 60, renk('#3b8cff', 0.22));
      if (Z.durum === 'bekle') BB.R.silindir(Z.hx, Z.hz, Math.max(0.1, Z.hR), D.H + 60, renk('#ffffff', 0.08));
      BB.R.varlikBitir();
    }
    // parçacıklar + hava
    const arr = BB.R.pDizi; let n = 0;
    const yaz = (x, y, z, r, g, b, a, s) => { if (n >= 4000) return; const o = n * 8; arr[o] = x; arr[o + 1] = y; arr[o + 2] = z; arr[o + 3] = r; arr[o + 4] = g; arr[o + 5] = b; arr[o + 6] = a; arr[o + 7] = s; n++; };
    for (const q of PC.liste) yaz(q.x, q.y, q.z, q.r, q.g, q.b, q.a * Math.min(1, q.omur / q.maks * 2), q.boyut * 0.01);
    if (O.havaAktif && O.hava !== 'acik' && O.hava !== 'sis') {
      const sayi = Math.floor(900 * Q.parcacik), T = O.zaman;
      const hz = O.hava === 'yagmur' ? 18 : O.hava === 'kar' ? 1.6 : 0.8;
      const rr = O.hava === 'yagmur' ? [0.7, 0.75, 0.85, 0.55, 0.05] : O.hava === 'kar' ? [1, 1, 1, 0.9, 0.07] : [0.8, 0.68, 0.5, 0.5, 0.05];
      for (let i = 0; i < sayi; i++) {
        const hx = ((i * 37.17) % 40) - 20, hzz = ((i * 91.3) % 40) - 20;
        const yy = 20 - ((T * hz + i * 7.31) % 30);
        const sur = O.hava === 'yagmur' ? 0 : Math.sin(T + i) * 1.5;
        yaz(p.x + hx + sur, ey + yy, p.z + hzz + sur, rr[0], rr[1], rr[2], rr[3], rr[4]);
      }
    }
    BB.R.parcaciklar(n, (c.height / 2) / Math.tan(fov / 2));
    gl.depthMask(true); gl.disable(gl.BLEND); gl.enable(gl.CULL_FACE);

    // Birinci şahıs silah / blok
    if (p.canli && !p.dusmus && !p.arac && !p.ucakta && !(p.nisan && W && W.zum >= 4)) {
      gl.clear(gl.DEPTH_BUFFER_BIT);
      M.perspektif(proj, (as < 1 ? 100 : 70) * Math.PI / 180, as, 0.01, 10);
      BB.R.varlikBasla(proj, [0, 0, 0], false);
      const sal = Math.sin(O.zaman * 9) * Math.min(1, Math.hypot(p.vx, p.vz) / 4) * 0.015;
      M.birim(taban);
      if (p.mod === 'insa') {
        M.tasi(taban, 0.32, -0.3 + sal, -0.55); M.donY(taban, 0.5); M.donX(taban, 0.3);
        const kaz = p.kazma ? Math.sin(O.zaman * 25) * 0.1 : 0;
        M.donX(taban, kaz);
        mm.set(taban); M.olcekle(mm, 0.2, 0.2, 0.2); BB.R.kutu(mm, renk(BB.BLOK[p.secBlok][5]));
        mm.set(taban); M.tasi(mm, 0.05, -0.12, 0.12); M.olcekle(mm, 0.1, 0.1, 0.3); BB.R.kutu(mm, renk('#c99a6e'));
      } else if (w) {
        const nis = p.nisan ? 1 : 0;
        const dol = p.dolum ? Math.sin(Math.min(1, (W.dolum - p.dolum) / W.dolum) * Math.PI) : 0;
        M.tasi(taban, BB.lerp(0.26, 0, nis), BB.lerp(-0.25, -0.14, nis) + sal - dol * 0.18, BB.lerp(-0.68, -0.5, nis) + p.geriTepme * 0.06);
        M.donX(taban, p.geriTepme * 0.08 - dol * 0.5);
        M.donZ(taban, dol * 0.4);
        const L = W.sinif === 'keskin' ? 0.85 : W.sinif === 'smg' ? 0.45 : W.sinif === 'pompali' ? 0.72 : 0.62;
        const kap = BB.Ilerleme.kaplama();
        parca(taban, 0, 0, -L / 2 + 0.1, 0, 0.06, 0.09, L, renk(kap.renk || W.renk));
        if (kap.ikinci) { parca(taban, 0, 0.046, -L / 2 + 0.1, 0, 0.062, 0.012, L * 0.85, renk(kap.ikinci)); parca(taban, 0, -0.03, -L / 2 + 0.1, 0, 0.062, 0.012, L * 0.6, renk(kap.ikinci)); }
        const ek = w.ek || {};
        if (ek.nisan) parca(taban, 0, 0.085, -0.2, 0, 0.05, 0.05, ek.nisan === 'durbun4' ? 0.24 : 0.08, renk(ek.nisan === 'durbun4' ? '#111111' : '#333333'));
        if (ek.namlu) parca(taban, 0, 0.02, -L - 0.12, 0, 0.045, 0.045, 0.22, renk('#0a0a0a'));
        if (ek.sarjor) parca(taban, 0, -0.16, -0.12, 0.25, 0.045, 0.14, 0.07, renk('#151515'));
        parca(taban, 0, 0.02, -L + 0.05, 0, 0.025, 0.025, 0.25, renk('#111111'));
        parca(taban, 0, -0.09, -0.12, 0.25, 0.045, 0.14, 0.07, renk('#151515'));
        parca(taban, 0, 0.075, -0.15, 0, 0.04, 0.05, 0.16, renk('#0d0d0d'));
        parca(taban, 0, -0.07, 0.05, 0, 0.07, 0.12, 0.12, renk('#c99a6e'));
        parca(taban, -0.04, -0.05, -0.32, 0, 0.07, 0.07, 0.12, renk('#c99a6e'));
        if (p.geriTepme > 0.7) parca(taban, 0, 0.02, -L - 0.08, 0, 0.08, 0.08, 0.08, renk('#ffd27a', 1), false);
      }
      BB.R.varlikBitir();
    }
  };

  // Lobi: 3B karakter önizlemesi
  function lobiCiz(dt, as) {
    const gl = BB.R.gl, Rs = BB.R.sahne;
    O.lobiAci += dt * (O.lobiSurukle ? 0 : 0.35);
    if (O.lobiEmote) { O.lobiEmoteT += dt; if (O.lobiEmoteT > 4) O.lobiEmote = null; }
    const dar = as < 1;
    M.perspektif(proj, (dar ? 50 : 34) * Math.PI / 180, as, 0.1, 100);
    const cx = 0, cy = 1.3, cz = dar ? 6.5 : 6.2;
    const dx = 0, dy = (dar ? 1.45 : 1.05) - cy, dz = 0 - cz, l = Math.hypot(dx, dy, dz);
    M.bakis(gorus, cx, cy, cz, dx / l, dy / l, dz / l);
    M.carp(vp, proj, gorus);
    Rs.vp = vp; Rs.eye = [cx, cy, cz]; Rs.isik = 1; Rs.sis = [0.05, 0.1, 0.2];
    gl.clearColor(0.05, 0.09, 0.17, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.disable(gl.BLEND);
    BB.R.varlikBasla(vp, Rs.eye, false);
    const ax = 0;
    M.birim(mm); M.tasi(mm, ax, -0.15, 0); M.olcekle(mm, 2.4, 0.3, 2.4); BB.R.kutu(mm, renk('#2a3346'));
    M.birim(mm); M.tasi(mm, ax, -0.02, 0); M.olcekle(mm, 1.8, 0.05, 1.8); BB.R.kutu(mm, renk('#c8102e'));
    for (let i = 0; i < 7; i++) {
      const a = -1.2 + i * 0.4;
      M.birim(mm); M.tasi(mm, Math.sin(a) * 7, 1.5, -7 + Math.cos(a) * 0.5); M.olcekle(mm, 0.6, 3 + (i % 2) * 0.6, 0.6); BB.R.kutu(mm, renk('#c0b6a0'));
      M.birim(mm); M.tasi(mm, Math.sin(a) * 7, 3.2 + (i % 2) * 0.6, -7 + Math.cos(a) * 0.5); M.olcekle(mm, 0.9, 0.3, 0.9); BB.R.kutu(mm, renk('#7d828c'));
    }
    const k = BB.KIYAFETLER[BB.ayar.kiyafet] || BB.KIYAFETLER[0];
    const silah = O.lobiEmote ? null : 'M416';
    O.askerCiz(ax, 0, 0, O.lobiAci, k, { emote: O.lobiEmote, t: O.lobiEmoteT, silah, yurume: 0 });
    BB.R.varlikBitir();
  }

  // ---------------- ANA DÖNGÜ ----------------
  let son = 0;
  function dongu(t) {
    requestAnimationFrame(dongu);
    if (!BB.Perf.kareZamani(t, BB.ayar.fps)) return;
    const dt = Math.min(0.05, son ? (t - son) / 1000 : 0.016); son = t;
    try {
      if (O.durum === 'oyun') O.guncelle(dt);
      else if (O.durum === 'bitti') { PC.guncelle(dt); for (const b of O.botlar) botGuncelle(b, dt); }
      O.ciz(dt);
      BB.Arayuz.kare(O, dt);
    } catch (e) { console.error(e); BB.Arayuz.hata(e); }
    const Q = O.kalite();
    if (BB.Perf.kareSay_(t, BB.ayar.fps, BB.ayar.dinamik, Q.olcek)) O.boyutla();
  }
  O.dongu = () => requestAnimationFrame(dongu);
})();
