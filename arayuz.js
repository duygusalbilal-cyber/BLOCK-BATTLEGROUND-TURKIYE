'use strict';
// Türkçe arayüz: menüler, lobi, harita seçimi, ayarlar, HUD, dokunmatik kontroller, etkinlikler.
(function () {
  const $ = (s, k) => (k || document).querySelector(s);
  const $$ = (s, k) => Array.from((k || document).querySelectorAll(s));
  const G = BB.Girdi, O = BB.O, A = BB.ayar, SES = BB.Ses;
  const UI = BB.Arayuz = {};
  let hudSayac = 0, aktifBolge = null, panelAcik = null, kilitIstegi = false;
  const dokunmatik = ('ontouchstart' in window) || matchMedia('(pointer: coarse)').matches;

  // ---------------- ETKİNLİKLER ----------------
  const MILLI = [
    { ad: '23 Nisan Ulusal Egemenlik ve Çocuk Bayramı', ay: 4, gun: 23 },
    { ad: "19 Mayıs Atatürk'ü Anma, Gençlik ve Spor Bayramı", ay: 5, gun: 19 },
    { ad: '30 Ağustos Zafer Bayramı', ay: 8, gun: 30 },
    { ad: '29 Ekim Cumhuriyet Bayramı', ay: 10, gun: 29 }
  ];
  UI.etkinlikBul = function (tarih) {
    const aktif = [];
    for (const e of MILLI) {
      const t = new Date(tarih.getFullYear(), e.ay - 1, e.gun);
      const fark = (tarih - t) / 864e5;
      if (fark >= -3 && fark < 4) aktif.push({ ad: e.ad, tur: 'milli' });
    }
    try {
      const parca = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', { month: 'numeric', day: 'numeric' }).formatToParts(tarih);
      const ay = +parca.find(p => p.type === 'month').value, gun = +parca.find(p => p.type === 'day').value;
      if (ay === 9) aktif.push({ ad: 'Ramazan ayı etkinliği', tur: 'dini' });
      if (ay === 10 && gun <= 3) aktif.push({ ad: 'Ramazan Bayramı etkinliği', tur: 'dini' });
      if (ay === 12 && gun >= 10 && gun <= 13) aktif.push({ ad: 'Kurban Bayramı etkinliği', tur: 'dini' });
    } catch (e) { /* takvim desteği yoksa dinî etkinlikler gösterilmez */ }
    let sonraki = null;
    for (let y = 0; y < 2 && !sonraki; y++) for (const e of MILLI) {
      const t = new Date(tarih.getFullYear() + y, e.ay - 1, e.gun);
      if (t > tarih && (!sonraki || t < sonraki.t)) sonraki = { ad: e.ad, t };
    }
    return { aktif, sonraki };
  };
  function etkinlikKur() {
    const E = UI.etkinlikBul(new Date());
    const acik = BB.depo.al('acikKiyafet', []);
    E.aktif.forEach(e => { if (!acik.includes(e.tur)) acik.push(e.tur); });
    BB.depo.koy('acikKiyafet', acik);
    UI.acikKiyafet = acik;
    const el = $('#etkinlik-bant');
    if (E.aktif.length) el.innerHTML = '🎉 <b>' + E.aktif.map(e => e.ad).join(' · ') + '</b> — özel kıyafet açıldı!';
    else if (E.sonraki) {
      const gun = Math.ceil((E.sonraki.t - new Date()) / 864e5);
      el.innerHTML = 'Yaklaşan etkinlik: <b>' + E.sonraki.ad + '</b> (' + gun + ' gün sonra)';
    }
  }

  // ---------------- EKRANLAR ----------------
  UI.goster = function (ad) {
    $$('.ekran').forEach(e => e.classList.add('gizli'));
    if (ad) $('#ekran-' + ad).classList.remove('gizli');
  };
  UI.yukleniyor = function (m) { UI.goster('yukleniyor'); $('#yukleme-yazi').textContent = m; panelKapat(); };

  function haritaKart() {
    const k = BB.IL[A.il];
    $('#harita-kart').innerHTML = '<div class="plaka">' + String(k.il[0]).padStart(2, '0') + '</div><div><b>' + k.il[1] + '</b><small>' + k.bolge.ad + ' Bölgesi · ' + k.il[3] + '</small></div><span class="degistir">Değiştir ▸</span>';
  }
  function modSecimi() {
    $$('[data-mod]').forEach(b => b.classList.toggle('secili', b.dataset.mod === A.mod));
    $$('[data-takim]').forEach(b => b.classList.toggle('secili', +b.dataset.takim === A.takim));
    $('#takim-secim').style.visibility = A.mod === 'br' ? 'visible' : 'hidden';
  }
  function kiyafetGoster() {
    const k = BB.KIYAFETLER[A.kiyafet];
    const kilitli = k.etkinlik && !(UI.acikKiyafet || []).includes(k.etkinlik);
    $('#kiyafet-ad').innerHTML = k.ad + (kilitli ? ' <small>🔒 ' + (k.etkinlik === 'milli' ? 'Millî bayramlarda' : 'Ramazan/Kurban Bayramında') + ' açılır</small>' : '');
    return kilitli;
  }
  function kiyafetDegistir(y) {
    const n = BB.KIYAFETLER.length;
    A.kiyafet = (A.kiyafet + y + n) % n;
    kiyafetGoster(); BB.ayarKaydet();
  }
  function profil() {
    const s = BB.depo.al('istatistik', { mac: 0, galibiyet: 0, oldurme: 0, enIyi: 99, sure: 0 });
    $('#profil').innerHTML = '<b>' + (A.ad || 'Oyuncu') + '</b><span>Maç: ' + s.mac + '</span><span>Zafer: ' + s.galibiyet + '</span><span>Öldürme: ' + s.oldurme + '</span><span>En iyi: ' + (s.enIyi < 99 ? '#' + s.enIyi : '—') + '</span>';
  }

  function haritaEkrani() {
    const sek = $('#bolge-sekme');
    sek.innerHTML = '';
    BB.BOLGELER.forEach(b => {
      const d = document.createElement('button');
      d.textContent = b.ad + ' (' + b.iller.length + ')'; d.style.setProperty('--renk', b.renk);
      d.onclick = () => bolgeSec(b);
      sek.appendChild(d);
    });
    bolgeSec(BB.IL[A.il].bolge);
  }
  function bolgeSec(b) {
    aktifBolge = b;
    $$('#bolge-sekme button').forEach((d, i) => d.classList.toggle('secili', BB.BOLGELER[i] === b));
    $('#bolge-senaryo').textContent = 'Bölge senaryosu: ' + b.senaryo;
    const L = $('#il-liste'); L.innerHTML = '';
    b.iller.slice().sort((x, y) => x[1].localeCompare(y[1], 'tr')).forEach(il => {
      const d = document.createElement('button');
      d.className = 'il' + (il[0] === A.il ? ' secili' : '');
      d.innerHTML = '<span class="plaka">' + String(il[0]).padStart(2, '0') + '</span><b>' + il[1] + '</b><small>' + il[3] + '</small>';
      d.onclick = () => { A.il = il[0]; BB.ayarKaydet(); haritaKart(); UI.goster('ana'); };
      L.appendChild(d);
    });
  }

  // ---------------- AYARLAR ----------------
  function ayarEkrani() {
    const P = BB.Perf, c = P.cihaz || {};
    const fps = P.FPS_SECENEK.map(f => {
      const ok = P.desteklenir(f);
      return '<button data-fps="' + f + '" ' + (ok ? '' : 'disabled title="Ekranınız bunu desteklemiyor"') + ' class="' + (A.fps === f ? 'secili' : '') + '">' + f + '</button>';
    }).join('');
    const kal = ['otomatik', 'dusuk', 'orta', 'yuksek', 'ultra'].map(k => '<button data-kalite="' + k + '" class="' + (A.kalite === k ? 'secili' : '') + '">' + (k === 'otomatik' ? 'Otomatik' : P.KALITE[k].ad) + '</button>').join('');
    $('#ayar-icerik').innerHTML = `
      <section><h3>Performans</h3>
        <p class="bilgi">Ekran: <b>${P.hz} Hz</b> · İşlemci çekirdeği: <b>${c.cekirdek}</b> · Bellek: <b>${c.bellek} GB${navigator.deviceMemory ? '' : ' (tahmini)'}</b><br>GPU: <b>${c.gpu}</b><br>Önerilen kalite: <b>${P.KALITE[c.kalite].ad}</b></p>
        <label>Kare hızı sınırı (FPS)</label><div class="secim">${fps}</div>
        <p class="not">Ekranınızın yenileme hızını aşan seçenekler kapalıdır; sahte FPS gösterilmez. Sağ üstteki sayaç ölçülen gerçek değeri gösterir.</p>
        <label>Grafik kalitesi</label><div class="secim">${kal}</div>
        <label class="satir"><input type="checkbox" id="a-dinamik" ${A.dinamik ? 'checked' : ''}> Dinamik çözünürlük (FPS düşünce çözünürlüğü azaltır)</label>
        <label class="satir"><input type="checkbox" id="a-fpsgoster" ${A.fpsGoster ? 'checked' : ''}> FPS sayacını göster</label>
      </section>
      <section><h3>Kontrol</h3>
        <label>Görüş alanı (FOV): <b id="v-fov">${A.fov}</b>°</label><input type="range" id="a-fov" min="60" max="100" value="${A.fov}">
        <label>Fare hassasiyeti: <b id="v-has">${A.hassasiyet.toFixed(1)}</b></label><input type="range" id="a-has" min="0.2" max="3" step="0.1" value="${A.hassasiyet}">
        <label>Dokunmatik hassasiyet: <b id="v-dhas">${A.dokunHassasiyet.toFixed(1)}</b></label><input type="range" id="a-dhas" min="0.2" max="3" step="0.1" value="${A.dokunHassasiyet}">
      </section>
      <section><h3>Ses</h3>
        <label>Ses seviyesi: <b id="v-hacim">${Math.round(A.hacim * 100)}</b>%</label><input type="range" id="a-hacim" min="0" max="1" step="0.05" value="${A.hacim}">
        <label class="satir"><input type="checkbox" id="a-bildirim" ${A.sesliBildirim ? 'checked' : ''}> Türkçe sesli bildirimler</label>
        <label>Ses türü</label><div class="secim"><button data-ses="erkek" class="${A.sesTuru === 'erkek' ? 'secili' : ''}">Erkek</button><button data-ses="kadin" class="${A.sesTuru === 'kadin' ? 'secili' : ''}">Kadın</button><button id="ses-dene">▶ Dene</button></div>
        <p class="not">${SES.turkceSesVar() ? 'Cihazınızda Türkçe ses bulundu: ' + SES.sesler.map(v => v.name).join(', ') : 'Türkçe ses listesi henüz yüklenmedi ya da cihazda yok; bildirimler yazılı olarak da gösterilir.'}</p>
      </section>
      <section><h3>Profil</h3>
        <label>Oyuncu adı</label><input type="text" id="a-ad" maxlength="16" value="${A.ad}">
      </section>`;
    const kaydet = () => { BB.ayarKaydet(); };
    $$('[data-fps]').forEach(b => b.onclick = () => { A.fps = +b.dataset.fps; BB.Perf.sonraki = 0; kaydet(); ayarEkrani(); });
    $$('[data-kalite]').forEach(b => b.onclick = () => { A.kalite = b.dataset.kalite; O.kaliteUygula(); kaydet(); ayarEkrani(); });
    $$('[data-ses]').forEach(b => b.onclick = () => { A.sesTuru = b.dataset.ses; SES.tur = A.sesTuru; kaydet(); ayarEkrani(); });
    $('#ses-dene').onclick = () => { SES.baslat(); const b = SES.bildirim; SES.bildirim = true; SES.son = {}; SES.konus('dusmanGoruldu'); SES.bildirim = b; };
    $('#a-dinamik').onchange = e => { A.dinamik = e.target.checked; kaydet(); };
    $('#a-fpsgoster').onchange = e => { A.fpsGoster = e.target.checked; kaydet(); };
    $('#a-bildirim').onchange = e => { A.sesliBildirim = SES.bildirim = e.target.checked; kaydet(); };
    $('#a-fov').oninput = e => { A.fov = +e.target.value; $('#v-fov').textContent = A.fov; kaydet(); };
    $('#a-has').oninput = e => { A.hassasiyet = +e.target.value; $('#v-has').textContent = A.hassasiyet.toFixed(1); kaydet(); };
    $('#a-dhas').oninput = e => { A.dokunHassasiyet = +e.target.value; $('#v-dhas').textContent = A.dokunHassasiyet.toFixed(1); kaydet(); };
    $('#a-hacim').oninput = e => { A.hacim = +e.target.value; SES.hacimAyarla(A.hacim); $('#v-hacim').textContent = Math.round(A.hacim * 100); kaydet(); };
    $('#a-ad').onchange = e => { A.ad = e.target.value.trim() || 'Oyuncu'; kaydet(); profil(); };
  }

  // ---------------- OYUN İÇİ ----------------
  let ayarDonus = 'ana';
  UI.oyunBasladi = function () {
    UI.goster(null);
    $('#hud').classList.remove('gizli');
    $('#dokunmatik').classList.toggle('gizli', !dokunmatik);
    $('#bolge-satir').style.display = O.mod === 'br' ? '' : 'none';
    $('#hud-il').textContent = O.il[1] + ' · ' + O.bolgeVeri.ad + (O.mod === 'br' ? '' : ' · Serbest İnşa');
    $('#akis').innerHTML = '';
    if (!dokunmatik) { UI.toast('Oyuna başlamak için ekrana tıkla · WASD hareket · Fare nişan'); }
    else UI.toast(O.mod === 'br' ? 'Paraşütle iniyorsun! Sol: hareket · Sağ: bakış' : 'Serbest inşa: ⛏ KIR / ▣ KOY');
  };
  UI.anaMenu = function () {
    O.durum = 'menu'; O.oyuncu = null; O.bolge = null;
    $('#hud').classList.add('gizli'); $('#dokunmatik').classList.add('gizli');
    panelKapat(); profil(); haritaKart(); UI.goster('ana');
    if (document.pointerLockElement) document.exitPointerLock();
  };
  UI.toast = function (m) {
    const t = $('#toast'); t.textContent = m; t.classList.add('gor');
    clearTimeout(UI._tt); UI._tt = setTimeout(() => t.classList.remove('gor'), 2200);
  };
  UI.bildirim = function (m, kim) {
    const d = $('#bildirim'); if (!d) return;
    const s = document.createElement('div'); s.className = 'bil ' + (kim === 'takim' ? 'takim' : '');
    s.textContent = (kim === 'takim' ? '📻 Takım: ' : '📻 ') + m;
    d.prepend(s); while (d.children.length > 3) d.lastChild.remove();
    setTimeout(() => s.remove(), 3500);
  };
  UI.akis = function (m) {
    const d = $('#akis'); const s = document.createElement('div'); s.textContent = m; d.prepend(s);
    while (d.children.length > 5) d.lastChild.remove();
    setTimeout(() => s.remove(), 7000);
  };
  UI.istem = function (m) {
    const d = $('#istem');
    if (m !== UI._istem) { UI._istem = m; d.textContent = m ? (dokunmatik ? m : '[E] ' + m) : ''; d.style.display = m ? 'block' : 'none'; }
  };
  UI.isabet = function (kafa) {
    const d = $('#isabet'); d.className = kafa ? 'gor kafa' : 'gor';
    clearTimeout(UI._it); UI._it = setTimeout(() => { d.className = ''; }, 150);
  };
  UI.hasarYonu = function (a) {
    const d = $('#hasar-yon'); d.style.transform = 'translate(-50%,-50%) rotate(' + (-a * 180 / Math.PI + 180) + 'deg)'; d.style.opacity = 1;
    clearTimeout(UI._ht); UI._ht = setTimeout(() => { d.style.opacity = 0; }, 700);
  };
  UI.hata = function (e) {
    const d = $('#hata'); d.classList.remove('gizli'); d.textContent = 'Hata: ' + (e && e.message ? e.message : e);
  };
  UI.sonuc = function (s) {
    panelAc('sonuc');
    const dk = Math.floor(s.sure / 60), sn = Math.floor(s.sure % 60);
    $('#panel-sonuc').innerHTML = `<div class="sonuc ${s.kazandi ? 'zafer' : ''}">
      <h2>${s.kazandi ? 'ZAFER BİZİM!' : 'MAÇ SONA ERDİ'}</h2>
      <p class="alt">${s.kazandi ? 'Bu akşam kebap bizden!' : 'Bir dahaki sefere!'} · ${s.il}</p>
      <div class="sira">#${s.sira}<small>/${s.toplam}</small></div>
      <div class="ist"><div><b>${s.oldurme}</b>Öldürme</div><div><b>${s.hasar}</b>Hasar</div><div><b>${dk}:${String(sn).padStart(2, '0')}</b>Süre</div></div>
      <button id="s-tekrar" class="buyuk">TEKRAR OYNA</button><button id="s-menu">Ana Menü</button></div>`;
    $('#s-tekrar').onclick = () => { panelKapat(); O.baslat(A.il, A.mod, A.takim); };
    $('#s-menu').onclick = () => UI.anaMenu();
  };

  function panelAc(ad) {
    panelKapat();
    panelAcik = ad;
    $('#panel-' + ad).classList.remove('gizli');
    if (document.pointerLockElement) { kilitIstegi = true; document.exitPointerLock(); }
    G.ates = false; G.nisan = false; G.tus = {};
  }
  function panelKapat() {
    $$('.panel').forEach(p => p.classList.add('gizli'));
    panelAcik = null;
  }
  UI.panelAcik = () => panelAcik;

  function duraklat() {
    if (O.durum !== 'oyun') return;
    O.durum = 'duraklat';
    panelAc('duraklat');
    $('#panel-duraklat').innerHTML = '<h2>Duraklatıldı</h2><button id="d-devam" class="buyuk">Devam Et</button><button id="d-ayar">Ayarlar</button><button id="d-menu">Ana Menüye Dön</button>' +
      '<p class="not">Not: Bu maç çevrimdışıdır; rakipler yapay zekâ botlarıdır.</p>';
    $('#d-devam').onclick = devam;
    $('#d-ayar').onclick = () => { panelKapat(); ayarDonus = 'duraklat'; ayarEkrani(); UI.goster('ayarlar'); };
    $('#d-menu').onclick = () => UI.anaMenu();
  }
  function devam() { panelKapat(); UI.goster(null); O.durum = 'oyun'; if (!dokunmatik) kilitle(); }
  function kilitle() { const c = O.canvas; if (c.requestPointerLock && !document.pointerLockElement) { try { const p = c.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* */ } } }

  function envanter() {
    if (panelAcik === 'envanter') { panelKapat(); return; }
    panelAc('envanter'); envanterCiz();
  }
  function envanterCiz() {
    const p = O.oyuncu; if (!p) return;
    const silah = p.silahlar.map((w, i) => w ? '<div class="slot ' + (i === p.aktif ? 'secili' : '') + '"><b>' + (i + 1) + '. ' + BB.SILAHLAR[w.k].ad + '</b><small>' + BB.SILAHLAR[w.k].tur + ' · ' + BB.MERMI_AD[BB.SILAHLAR[w.k].mermi] + '</small></div>' : '<div class="slot bos">' + (i + 1) + '. Boş</div>').join('');
    const mermi = Object.keys(p.mermi).filter(k => p.mermi[k] > 0).map(k => '<span>' + BB.MERMI_AD[k] + ': <b>' + p.mermi[k] + '</b></span>').join('') || '<span>Mermi yok</span>';
    const bloklar = Object.keys(p.bloklar).filter(k => p.bloklar[k] > 0).map(k => '<button class="blok ' + (+k === p.secBlok ? 'secili' : '') + '" data-blok="' + k + '"><i style="background:' + BB.BLOK[k][5] + '"></i>' + BB.BLOK[k][0] + '<b>' + (p.sinirsiz ? '∞' : p.bloklar[k]) + '</b></button>').join('') || '<p class="not">Blok yok. İnşa modunda blok kırarak topla.</p>';
    const tarif = BB.TARIFLER.map((t, i) => {
      const ok = t.gerek.every(([id, n]) => (p.bloklar[id] || 0) >= n);
      return '<button data-tarif="' + i + '" ' + (ok ? '' : 'disabled') + '>' + t.ad + '<small>' + t.gerek.map(([id, n]) => n + ' ' + BB.BLOK[id][0]).join(' + ') + '</small></button>';
    }).join('');
    $('#panel-envanter').innerHTML = `<div class="ust"><h2>Envanter</h2><button class="kapat">✕</button></div>
      <div class="envanter">
        <section><h3>Silahlar</h3>${silah}<div class="mermiler">${mermi}</div></section>
        <section><h3>Ekipman</h3><div class="mermiler"><span>İlk Yardım: <b>${p.ilkyardim}</b></span><span>Sargı: <b>${p.sargi}</b></span><span>El Bombası: <b>${p.bomba}</b></span><span>Yelek: <b>${p.yelek ? 'Sv. ' + p.yelek : '—'}</b></span><span>Kask: <b>${p.kask ? 'Sv. ' + p.kask : '—'}</b></span></div></section>
        <section><h3>Bloklar <small>(inşa için seç)</small></h3><div class="bloklar">${bloklar}</div></section>
        <section><h3>Üretim</h3><div class="tarifler">${tarif}</div></section>
      </div>`;
    $('#panel-envanter .kapat').onclick = panelKapat;
    $$('[data-blok]').forEach(b => b.onclick = () => { p.secBlok = +b.dataset.blok; p.mod = 'insa'; envanterCiz(); });
    $$('[data-tarif]').forEach(b => b.onclick = () => {
      const t = BB.TARIFLER[+b.dataset.tarif];
      t.gerek.forEach(([id, n]) => { p.bloklar[id] -= n; });
      if (t.ver.tur === 'blok') p.bloklar[t.ver.id] = (p.bloklar[t.ver.id] || 0) + t.ver.n; else p.sargi += t.ver.n;
      SES.topla(); envanterCiz();
    });
  }
  function mesajPaneli() {
    if (panelAcik === 'mesaj') { panelKapat(); return; }
    panelAc('mesaj');
    const takim = ['yardim', 'canlandir', 'mermiAz', 'ilkyardim', 'buraya', 'benimle', 'savun', 'ilerle', 'bende', 'anlasildi', 'olumsuz', 'haziriz'];
    const dusman = ['dusmanGoruldu', 'dusmanTespit', 'onde', 'sag', 'sol', 'kuzey', 'keskin', 'atesAltinda', 'pusu', 'etkisiz', 'temiz'];
    const btn = k => '<button data-msj="' + k + '">' + SES.METIN[k] + '</button>';
    $('#panel-mesaj').innerHTML = '<div class="ust"><h2>Hızlı Mesaj</h2><button class="kapat">✕</button></div>' +
      (O.takimBoyu > 1 ? '' : '<p class="not">Solo modda mesajlar yalnızca sesli bildirim olarak çalınır. İkili/Takım modunda bot takım arkadaşların komutlara uyar.</p>') +
      '<h3>Takım</h3><div class="mesajlar">' + takim.map(btn).join('') + '</div><h3>Düşman</h3><div class="mesajlar">' + dusman.map(btn).join('') + '</div>';
    $('#panel-mesaj .kapat').onclick = panelKapat;
    $$('[data-msj]').forEach(b => b.onclick = () => { O.mesajGonder(b.dataset.msj); panelKapat(); });
  }
  function buyukHarita() {
    if (panelAcik === 'harita') { panelKapat(); return; }
    panelAc('harita');
    $('#panel-harita').innerHTML = '<div class="ust"><h2>' + O.il[1] + ' Haritası</h2><button class="kapat">✕</button></div><canvas id="buyuk-harita"></canvas>';
    $('#panel-harita .kapat').onclick = panelKapat;
    buyukHaritaCiz();
  }
  function buyukHaritaCiz() {
    const c = $('#buyuk-harita'); if (!c) return;
    const boy = Math.min(innerWidth - 40, innerHeight - 110);
    c.width = c.height = boy * (window.devicePixelRatio || 1); c.style.width = c.style.height = boy + 'px';
    const g = c.getContext('2d'), D = O.dunya, k = c.width / D.S;
    g.imageSmoothingEnabled = false;
    g.drawImage(D.harita, 0, 0, c.width, c.height);
    g.font = 'bold ' + Math.round(12 * k / 3.2) + 'px sans-serif'; g.textAlign = 'center';
    for (const y of D.yerler) {
      g.fillStyle = 'rgba(0,0,0,.55)'; const t = y.ad; const w = g.measureText(t).width + 10;
      g.fillRect(y.x * k - w / 2, y.z * k - 9 * k / 3.2, w, 14 * k / 3.2);
      g.fillStyle = y.ana ? '#ffd24a' : '#fff'; g.fillText(t, y.x * k, y.z * k + 2);
    }
    haritaUstu(g, k, 1);
  }
  function haritaUstu(g, k, olcek) {
    const Z = O.bolge, p = O.oyuncu;
    if (Z) {
      g.lineWidth = 2 * olcek;
      g.strokeStyle = '#3b8cff'; g.beginPath(); g.arc(Z.cx * k, Z.cz * k, Z.R * k, 0, 7); g.stroke();
      if (Z.durum === 'bekle') { g.strokeStyle = '#fff'; g.beginPath(); g.arc(Z.hx * k, Z.hz * k, Z.hR * k, 0, 7); g.stroke(); }
    }
    if (O.ikmal) { g.fillStyle = '#c8102e'; g.fillRect(O.ikmal.x * k - 4 * olcek, O.ikmal.z * k - 4 * olcek, 8 * olcek, 8 * olcek); }
    for (const b of O.botlar) if (b.canli && b.takim === p.takim) { g.fillStyle = '#29d3ff'; g.beginPath(); g.arc(b.x * k, b.z * k, 3.5 * olcek, 0, 7); g.fill(); }
    for (const b of O.botlar) if (b.canli && b.takim !== p.takim && b.gorulme > O.zaman - 3) { g.fillStyle = '#ff3b3b'; g.beginPath(); g.arc(b.x * k, b.z * k, 3 * olcek, 0, 7); g.fill(); }
    g.save(); g.translate(p.x * k, p.z * k); g.rotate(-p.yaw);
    g.fillStyle = '#ffd24a'; g.strokeStyle = '#000'; g.lineWidth = 1;
    g.beginPath(); g.moveTo(0, -8 * olcek); g.lineTo(5 * olcek, 6 * olcek); g.lineTo(0, 3 * olcek); g.lineTo(-5 * olcek, 6 * olcek); g.closePath(); g.fill(); g.stroke();
    g.restore();
  }
  function miniHarita() {
    const c = $('#mini-harita'), g = c.getContext('2d'), D = O.dunya, p = O.oyuncu;
    const W = c.width, alan = 70, k = W / alan;
    g.fillStyle = '#111'; g.fillRect(0, 0, W, W);
    g.save(); g.translate(W / 2 - p.x * k, W / 2 - p.z * k);
    g.imageSmoothingEnabled = false;
    g.drawImage(D.harita, 0, 0, D.S * k, D.S * k);
    haritaUstu(g, k, 0.8);
    g.restore();
  }
  function pusula() {
    const c = $('#pusula'), g = c.getContext('2d'), p = O.oyuncu;
    const W = c.width, H = c.height;
    g.clearRect(0, 0, W, H);
    const yon = ((-p.yaw * 180 / Math.PI) % 360 + 360) % 360;
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = 'bold 13px sans-serif';
    const ad = { 0: 'K', 45: 'KD', 90: 'D', 135: 'GD', 180: 'G', 225: 'GB', 270: 'B', 315: 'KB' };
    for (let a = -90; a <= 90; a += 15) {
      const d = Math.round((yon + a) / 15) * 15;
      const x = W / 2 + (d - yon) * (W / 180);
      const n = ((d % 360) + 360) % 360;
      g.globalAlpha = 1 - Math.abs(x - W / 2) / (W / 2);
      if (ad[n] !== undefined) { g.fillStyle = n === 0 ? '#ffd24a' : '#fff'; g.fillText(ad[n], x, 14); }
      else { g.fillStyle = '#ddd'; g.fillRect(x, 6, 1, 7); }
    }
    g.globalAlpha = 1; g.fillStyle = '#ffd24a'; g.fillText(Math.round(yon) + '°', W / 2, 30);
  }

  UI.kare = function (O, dt) {
    const fpsEl = $('#fps');
    fpsEl.style.display = A.fpsGoster ? '' : 'none';
    if (A.fpsGoster) fpsEl.textContent = BB.Perf.olculenFps + ' FPS · ' + Math.round(BB.Perf.olcek * 100) + '%';
    if (O.durum !== 'oyun' && O.durum !== 'duraklat') return;
    hudSayac -= dt; if (hudSayac > 0) return; hudSayac = 0.1;
    const p = O.oyuncu, w = p.silah(), W = w ? BB.SILAHLAR[w.k] : null;
    $('#can').style.width = Math.max(0, p.dusmus ? p.kanama : p.hp) + '%';
    $('#can').classList.toggle('dusmus', p.dusmus);
    $('#can').classList.toggle('az', p.hp < 30);
    $('#zirh').textContent = (p.yelek ? '🦺' + p.yelek + ' ' : '') + (p.kask ? '⛑' + p.kask : '');
    const canli = O.herkes.filter(o => o.canli).length;
    $('#kalan').textContent = O.mod === 'br' ? 'Kalan: ' + canli : 'Serbest İnşa';
    $('#oldurme').textContent = O.mod === 'br' ? 'Öldürme: ' + p.oldurme : (p.ucus ? 'Uçuş: AÇIK (F)' : 'Uçuş: KAPALI (F)');
    if (O.bolge) {
      const Z = O.bolge, s = Math.max(0, Math.ceil(Z.sayac));
      $('#bolge-yazi').textContent = Z.durum === 'bekle' ? 'Bölge ' + s + ' sn sonra daralacak' : Z.durum === 'daral' ? 'Bölge daralıyor! ' + s + ' sn' : 'Son bölge';
      $('#bolge-yazi').classList.toggle('uyari', Z.disarida(p.x, p.z));
    }
    $('#silah-ad').textContent = p.mod === 'insa' ? '⛏ İnşa: ' + BB.BLOK[p.secBlok][0] : w ? W.ad : 'Silah yok';
    $('#mermi').textContent = p.mod === 'insa' ? (p.sinirsiz ? '∞' : (p.bloklar[p.secBlok] || 0) + ' blok') : w ? (p.dolum ? 'Dolduruluyor…' : w.icinde + ' / ' + p.mermi[W.mermi]) : '';
    $('#slotlar').innerHTML = p.silahlar.map((s, i) => '<span class="' + (i === p.aktif && p.mod === 'silah' ? 'secili' : '') + '">' + (i + 1) + ' ' + (s ? BB.SILAHLAR[s.k].ad : '—') + '</span>').join('') +
      '<span>💣' + p.bomba + '</span><span>✚' + p.ilkyardim + '</span><span>🩹' + p.sargi + '</span>';
    const ted = $('#tedavi');
    if (p.tedavi) { ted.style.display = 'block'; ted.firstChild.style.width = (100 - p.tedavi.kalan / p.tedavi.toplam * 100) + '%'; } else ted.style.display = 'none';
    const kz = $('#kazma');
    kz.style.display = p.kazma ? 'block' : 'none'; if (p.kazma) kz.style.setProperty('--y', Math.round(p.kazma.t * 100) + '%');
    $('#durbun').classList.toggle('gor', !!(p.nisan && W && W.zum >= 4));
    $('#nisangah').style.display = p.nisan && W && W.zum >= 4 ? 'none' : '';
    $('#parasut-ipucu').style.display = p.parasut ? 'block' : 'none';
    $('#dusmus-ipucu').style.display = p.dusmus ? 'block' : 'none';
    if (dokunmatik) {
      $('[data-b="ates"]').textContent = p.mod === 'insa' ? '⛏' : '🔥';
      $('[data-b="koy"]').style.display = p.mod === 'insa' ? '' : 'none';
      $('[data-b="nisan"]').classList.toggle('aktif', G.nisan);
      $('[data-b="kos"]').classList.toggle('aktif', G.kos);
    }
    miniHarita(); pusula();
    if (panelAcik === 'harita') buyukHaritaCiz();
  };

  // ---------------- GİRDİ: KLAVYE / FARE ----------------
  function girdiKur() {
    const c = O.canvas;
    addEventListener('keydown', e => {
      if (e.target.tagName === 'INPUT') return;
      if (O.durum !== 'oyun' && O.durum !== 'duraklat') return;
      if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
      if (e.code === 'Escape') { if (panelAcik && panelAcik !== 'duraklat') panelKapat(); else if (O.durum === 'duraklat') devam(); return; }
      if (O.durum !== 'oyun') return;
      if (e.code === 'Tab' || e.code === 'KeyI') { envanter(); return; }
      if (e.code === 'KeyM') { buyukHarita(); return; }
      if (e.code === 'KeyT') { mesajPaneli(); return; }
      if (e.code === 'KeyP') { duraklat(); return; }
      if (panelAcik) return;
      G.tus[e.code] = true;
    });
    addEventListener('keyup', e => { G.tus[e.code] = false; });
    c.addEventListener('click', () => { SES.baslat(); if (O.durum === 'oyun' && !panelAcik && !dokunmatik) kilitle(); });
    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement && O.durum === 'oyun' && !kilitIstegi && !panelAcik) duraklat();
      kilitIstegi = false;
    });
    addEventListener('mousemove', e => { if (document.pointerLockElement === c) { G.bakDX += e.movementX; G.bakDY += e.movementY; } });
    addEventListener('mousedown', e => {
      if (document.pointerLockElement !== c) return;
      if (e.button === 0) G.ates = true;
      if (e.button === 2) { G.nisan = true; G.tus.Mouse2 = true; }
    });
    addEventListener('mouseup', e => { if (e.button === 0) G.ates = false; if (e.button === 2) { G.nisan = false; G.tus.Mouse2 = false; } });
    addEventListener('contextmenu', e => { if (O.durum === 'oyun') e.preventDefault(); });
    addEventListener('wheel', e => {
      if (O.durum !== 'oyun' || !O.oyuncu || panelAcik) return;
      const p = O.oyuncu;
      if (p.mod === 'insa') {
        const ids = Object.keys(p.bloklar).filter(k => p.bloklar[k] > 0).map(Number);
        if (!ids.length) return;
        const i = ids.indexOf(p.secBlok);
        p.secBlok = ids[(i + (e.deltaY > 0 ? 1 : -1) + ids.length) % ids.length];
      } else O.silahDegistir();
    }, { passive: true });
    addEventListener('blur', () => { G.tus = {}; G.ates = false; });
    document.addEventListener('visibilitychange', () => { if (document.hidden) duraklat(); });
    addEventListener('resize', () => { O.boyutla(); if (panelAcik === 'harita') buyukHaritaCiz(); });
  }

  // ---------------- GİRDİ: DOKUNMATİK ----------------
  function dokunmatikKur() {
    const kok = $('#dokunmatik');
    const joy = $('#joy'), top = $('#joy-top');
    let joyId = null, jx = 0, jy = 0;
    const bak = new Map();
    const bas = (b, durum) => {
      switch (b) {
        case 'ates': G.ates = durum; break;
        case 'zipla': G.zipla = durum; break;
        case 'al': G.alBasili = durum; if (durum) G.alIstek = true; break;
        case 'nisan': if (durum) G.nisan = !G.nisan; break;
        case 'kos': if (durum) G.kos = !G.kos; break;
        case 'sarjor': if (durum) G.sarjorIstek = true; break;
        case 'mod': if (durum) G.modIstek = true; break;
        case 'koy': if (durum) G.koy = true; break;
        case 'bomba': if (durum) G.bombaIstek = true; break;
        case 'tedavi': if (durum) G.tedaviIstek = true; break;
        case 'silah': if (durum) O.silahDegistir(); break;
        case 'envanter': if (durum) envanter(); break;
        case 'harita': if (durum) buyukHarita(); break;
        case 'mesaj': if (durum) mesajPaneli(); break;
        case 'duraklat': if (durum) duraklat(); break;
      }
    };
    kok.addEventListener('touchstart', e => {
      SES.baslat();
      for (const t of e.changedTouches) {
        const el = t.target.closest && t.target.closest('[data-b]');
        if (el) {
          el.classList.add('basili'); el.dataset.id = t.identifier;
          bas(el.dataset.b, true);
          if (el.dataset.b === 'ates') bak.set(t.identifier, { x: t.clientX, y: t.clientY });
          continue;
        }
        if (t.clientX < innerWidth * 0.42 && joyId === null) {
          joyId = t.identifier; jx = t.clientX; jy = t.clientY;
          joy.style.left = jx + 'px'; joy.style.top = jy + 'px'; joy.classList.add('aktif');
        } else bak.set(t.identifier, { x: t.clientX, y: t.clientY });
      }
      e.preventDefault();
    }, { passive: false });
    kok.addEventListener('touchmove', e => {
      for (const t of e.changedTouches) {
        if (t.identifier === joyId) {
          let dx = (t.clientX - jx) / 55, dy = (t.clientY - jy) / 55;
          const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
          G.joyX = dx; G.joyY = -dy;
          top.style.transform = 'translate(' + dx * 40 + 'px,' + dy * 40 + 'px)';
        } else if (bak.has(t.identifier)) {
          const b = bak.get(t.identifier);
          G.bakDX += (t.clientX - b.x) * 2.2 * A.dokunHassasiyet;
          G.bakDY += (t.clientY - b.y) * 2.2 * A.dokunHassasiyet;
          b.x = t.clientX; b.y = t.clientY;
        }
      }
      e.preventDefault();
    }, { passive: false });
    const bitir = e => {
      for (const t of e.changedTouches) {
        if (t.identifier === joyId) { joyId = null; G.joyX = G.joyY = 0; top.style.transform = ''; joy.classList.remove('aktif'); }
        bak.delete(t.identifier);
        const el = $$('[data-b]', kok).find(x => x.dataset.id === String(t.identifier));
        if (el) { el.classList.remove('basili'); delete el.dataset.id; bas(el.dataset.b, false); }
      }
    };
    kok.addEventListener('touchend', bitir); kok.addEventListener('touchcancel', bitir);
  }

  // ---------------- LOBİ ----------------
  function lobiKur() {
    const c = O.canvas;
    let sur = null;
    c.addEventListener('pointerdown', e => { if (O.durum === 'menu') { sur = e.clientX; O.lobiSurukle = true; } });
    addEventListener('pointermove', e => { if (sur !== null && O.durum === 'menu') { O.lobiAci += (e.clientX - sur) * 0.01; sur = e.clientX; } });
    addEventListener('pointerup', () => { sur = null; O.lobiSurukle = false; });
    $$('[data-emote]').forEach(b => b.onclick = () => { O.lobiEmote = b.dataset.emote; O.lobiEmoteT = 0; });
    $('#kiyafet-sol').onclick = () => kiyafetDegistir(-1);
    $('#kiyafet-sag').onclick = () => kiyafetDegistir(1);
  }

  // ---------------- BAŞLAT ----------------
  UI.baslat = function () {
    SES.tur = A.sesTuru; SES.bildirim = A.sesliBildirim; SES.hacim = A.hacim;
    etkinlikKur(); haritaKart(); modSecimi(); kiyafetGoster(); profil();
    $$('[data-mod]').forEach(b => b.onclick = () => { A.mod = b.dataset.mod; BB.ayarKaydet(); modSecimi(); });
    $$('[data-takim]').forEach(b => b.onclick = () => { A.takim = +b.dataset.takim; BB.ayarKaydet(); modSecimi(); });
    $('#harita-kart').onclick = () => { haritaEkrani(); UI.goster('harita'); };
    $('#btn-harita').onclick = () => { haritaEkrani(); UI.goster('harita'); };
    $('#btn-ayarlar').onclick = () => { ayarDonus = 'ana'; ayarEkrani(); UI.goster('ayarlar'); };
    $('#btn-nasil').onclick = () => UI.goster('nasil');
    $('#btn-durum').onclick = () => UI.goster('durum');
    $$('.geri').forEach(b => b.onclick = () => {
      if (b.closest('#ekran-ayarlar') && ayarDonus === 'duraklat') { UI.goster(null); O.durum = 'oyun'; duraklat(); return; }
      UI.goster('ana');
    });
    $('#btn-oyna').onclick = () => {
      SES.baslat();
      let kilitli = BB.KIYAFETLER[A.kiyafet].etkinlik && !(UI.acikKiyafet || []).includes(BB.KIYAFETLER[A.kiyafet].etkinlik);
      if (kilitli) { A.kiyafet = 0; kiyafetGoster(); }
      O.baslat(A.il, A.mod, A.takim);
    };
    $('#il-sayisi').textContent = BB.IL_SAYISI;
    girdiKur(); dokunmatikKur(); lobiKur();
    UI.goster('ana');
  };
})();
