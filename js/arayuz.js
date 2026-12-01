'use strict';
// Türkçe arayüz: menüler, lobi, harita seçimi, ayarlar, HUD, dokunmatik kontroller, etkinlikler.
(function () {
  const $ = (s, k) => (k || document).querySelector(s);
  const $$ = (s, k) => Array.from((k || document).querySelectorAll(s));
  const G = BB.Girdi, O = BB.O, A = BB.ayar, SES = BB.Ses;
  const UI = BB.Arayuz = {};
  let hudSayac = 0, aktifBolge = null, panelAcik = null, kilitIstegi = false;
  const dokunmatik = ('ontouchstart' in window) || matchMedia('(pointer: coarse)').matches;
  UI.dokunmatik = dokunmatik;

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
    const k = BB.haritaBul(A.il, A.ilce), o = BB.haritaOlcu(k);
    $('#harita-kart').innerHTML = '<div class="plaka">' + String(A.il).padStart(2, '0') + '</div><div><b>' + k.tamAd + '</b><small>' + (A.gercek ? '🌍 Gerçek coğrafya · ' : '') + o.tip + ' · ~' + o.dk + ' dk · ' + o.oyuncu + ' oyuncu · ' + k.il[3] + '</small></div><span class="degistir">Değiştir ▸</span>';
  }
  function modSecimi() {
    const m = A.mod === 'insa' ? 'insa' : A.dereceli ? 'dereceli' : 'br';
    $$('[data-mod]').forEach(b => b.classList.toggle('secili', b.dataset.mod === m));
    $$('[data-takim]').forEach(b => b.classList.toggle('secili', +b.dataset.takim === A.takim));
    $('#takim-secim').style.visibility = A.mod === 'br' ? 'visible' : 'hidden';
  }
  function kiyafetGoster() {
    const k = BB.KIYAFETLER[A.kiyafet] || BB.KIYAFETLER[0];
    const kilitli = !BB.Ilerleme.sahipKiyafet(A.kiyafet);
    const neden = k.etkinlik ? (k.etkinlik === 'milli' ? 'Millî bayramlarda açılır' : 'Ramazan/Kurban Bayramında açılır') : k.bp ? 'Battle Pass ödülü' : 'Mağazada ' + k.fiyat + ' jeton';
    $('#kiyafet-ad').innerHTML = k.ad + (kilitli ? ' <small>🔒 ' + neden + '</small>' : '');
    return kilitli;
  }
  function kiyafetDegistir(y) {
    const n = BB.KIYAFETLER.length;
    A.kiyafet = (A.kiyafet + y + n) % n;
    kiyafetGoster(); BB.ayarKaydet();
  }
  function profil() {
    const s = BB.depo.al('istatistik', { mac: 0, galibiyet: 0, oldurme: 0, enIyi: 99, sure: 0 });
    const IL = BB.Ilerleme, lig = IL.lig();
    $$('.jeton-goster').forEach(e => { e.textContent = '🪙 ' + IL.v.jeton; });
    const r1 = IL.alinabilir(), r2 = IL.gorevler().gunluk.concat(IL.gorevler().haftalik).filter(g => !g.alindi && g.ilerleme >= g.hedef).length;
    $('#bp-rozet').textContent = r1 ? r1 : ''; $('#gorev-rozet').textContent = r2 ? r2 : '';
    $('#profil').innerHTML = '<b>' + (A.ad || 'Oyuncu') + ' <span class="lig" style="color:' + lig.renk + '">' + lig.ad + ' · ' + IL.v.rp + ' RP</span></b><span>🪙 ' + IL.v.jeton + '</span><span>Pass Sv. ' + IL.seviye() + '</span><span>Maç: ' + s.mac + '</span><span>Zafer: ' + s.galibiyet + '</span><span>Öldürme: ' + s.oldurme + '</span><span>En iyi: ' + (s.enIyi < 99 ? '#' + s.enIyi : '—') + '</span>';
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
    $('#harita-ara').value = '';
    $('#a-gercek').checked = !!A.gercek;
    $('#a-gercek').onchange = e => { A.gercek = e.target.checked; BB.ayarKaydet(); haritaKart(); };
    $('#harita-ara').oninput = e => haritaAra(e.target.value);
    bolgeSec(BB.IL[A.il].bolge);
  }
  function haritaSec(plaka, ilce) { A.il = plaka; A.ilce = ilce || ''; BB.ayarKaydet(); haritaKart(); UI.goster('ana'); }
  function kart(plaka, ad, alt, secili, rozet, tikla) {
    const d = document.createElement('button');
    d.className = 'il' + (secili ? ' secili' : '');
    d.innerHTML = '<span class="plaka">' + String(plaka).padStart(2, '0') + '</span><b>' + ad + (rozet ? ' <i class="rozet">' + rozet + '</i>' : '') + '</b><small>' + alt + '</small>';
    d.onclick = tikla;
    return d;
  }
  function ilKarti(il) {
    const ilceler = BB.ILCELER[il[0]] || [];
    const o = BB.haritaOlcu({ il });
    return kart(il[0], il[1], o.tip + ' · ~' + o.dk + ' dk · ' + o.oyuncu + ' oyuncu — ' + il[3], il[0] === A.il, ilceler.length ? '+' + ilceler.length + ' ilçe' : '', () => ilceler.length ? ilceGoster(il) : haritaSec(il[0]));
  }
  function ilceGoster(il) {
    const L = $('#il-liste'); L.innerHTML = '';
    const geri = document.createElement('button'); geri.className = 'il-geri'; geri.textContent = '◀ ' + BB.IL[il[0]].bolge.ad + ' illerine dön';
    geri.onclick = () => bolgeSec(BB.IL[il[0]].bolge);
    L.appendChild(geri);
    L.appendChild(kart(il[0], il[1] + ' (il merkezi)', il[3], il[0] === A.il && !A.ilce, '', () => haritaSec(il[0])));
    for (const x of BB.ILCELER[il[0]]) L.appendChild(kart(il[0], x[0], 'Küçük harita · ~10 dk · 32 oyuncu — ' + x[2], il[0] === A.il && A.ilce === x[0], '', () => haritaSec(il[0], x[0])));
  }
  function bolgeSec(b) {
    aktifBolge = b;
    $$('#bolge-sekme button').forEach((d, i) => d.classList.toggle('secili', BB.BOLGELER[i] === b));
    $('#bolge-senaryo').textContent = 'Bölge senaryosu: ' + b.senaryo;
    const L = $('#il-liste'); L.innerHTML = '';
    b.iller.slice().sort((x, y) => x[1].localeCompare(y[1], 'tr')).forEach(il => L.appendChild(ilKarti(il)));
  }
  function haritaAra(q) {
    q = q.trim().toLocaleLowerCase('tr');
    if (q.length < 2) { bolgeSec(aktifBolge || BB.IL[A.il].bolge); return; }
    const L = $('#il-liste'); L.innerHTML = '';
    let n = 0;
    for (const b of BB.BOLGELER) for (const il of b.iller) {
      if ((il[1] + ' ' + il[3]).toLocaleLowerCase('tr').includes(q)) { L.appendChild(ilKarti(il)); n++; }
      for (const x of BB.ILCELER[il[0]] || []) if ((x[0] + ' ' + x[2]).toLocaleLowerCase('tr').includes(q)) { L.appendChild(kart(il[0], x[0] + ', ' + il[1], x[2], false, '', () => haritaSec(il[0], x[0]))); n++; }
    }
    if (!n) L.innerHTML = '<p class="not">Sonuç yok. Haritada henüz olmayan ilçeler ileride eklenecek.</p>';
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
      <section><h3>Mobil kontroller</h3>
        <label>Düğme boyutu: <b id="v-dugme">${Math.round(A.dugme * 100)}</b>%</label><input type="range" id="a-dugme" min="0.75" max="1.35" step="0.05" value="${A.dugme}">
        <label class="satir"><input type="checkbox" id="a-solates" ${A.solAtes ? 'checked' : ''}> Sol tarafta ikinci ateş düğmesi</label>
        <label class="satir"><input type="checkbox" id="a-otoates" ${A.otoAtes ? 'checked' : ''}> Otomatik ateş (nişangâh düşmanın üzerindeyken)</label>
        <label class="satir"><input type="checkbox" id="a-jiro" ${A.jiro ? 'checked' : ''}> Jiroskopla nişan (telefonu çevirerek bak)</label>
        <label>Jiroskop hassasiyeti: <b id="v-jiro">${A.jiroHassasiyet.toFixed(1)}</b></label><input type="range" id="a-jirohas" min="0.3" max="3" step="0.1" value="${A.jiroHassasiyet}">
        <label class="satir"><input type="checkbox" id="a-titresim" ${A.titresim ? 'checked' : ''}> Hasar alınca titreşim (Android)</label>
      </section>
      <section><h3>Ses</h3>
        <label>Ses seviyesi: <b id="v-hacim">${Math.round(A.hacim * 100)}</b>%</label><input type="range" id="a-hacim" min="0" max="1" step="0.05" value="${A.hacim}">
        <label>Müzik (Hicaz makamından esinlenen özgün müzik): <b id="v-muzik">${Math.round(A.muzik * 100)}</b>%</label><input type="range" id="a-muzik" min="0" max="1" step="0.05" value="${A.muzik}">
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
    $('#a-muzik').oninput = e => { A.muzik = SES.muzikHacim = +e.target.value; SES.baslat(); SES.muzikAyarla(O.durum === 'menu' ? 'lobi' : 'oyun'); $('#v-muzik').textContent = Math.round(A.muzik * 100); kaydet(); };
    $('#a-dugme').oninput = e => { A.dugme = +e.target.value; $('#v-dugme').textContent = Math.round(A.dugme * 100); UI.mobilUygula(); kaydet(); };
    $('#a-solates').onchange = e => { A.solAtes = e.target.checked; UI.mobilUygula(); kaydet(); };
    $('#a-otoates').onchange = e => { A.otoAtes = e.target.checked; kaydet(); };
    $('#a-jiro').onchange = async e => { A.jiro = e.target.checked; if (A.jiro) { if (!(await jiroAc())) e.target.checked = false; } kaydet(); };
    $('#a-jirohas').oninput = e => { A.jiroHassasiyet = +e.target.value; $('#v-jiro').textContent = A.jiroHassasiyet.toFixed(1); kaydet(); };
    $('#a-titresim').onchange = e => { A.titresim = e.target.checked; kaydet(); };
    $('#a-ad').onchange = e => { A.ad = e.target.value.trim() || 'Oyuncu'; kaydet(); profil(); };
  }

  // ---------------- MAĞAZA / PASS / GÖREV / LİG ----------------
  function jetonYenile() { $$('.jeton-goster').forEach(e => { e.textContent = '🪙 ' + BB.Ilerleme.v.jeton; }); }
  function kiyafetKart(k, i) {
    return '<i class="renkler"><b style="background:' + k.govde + '"></b><b style="background:' + k.pantolon + '"></b><b style="background:' + k.kask + '"></b></i>';
  }
  function magazaEkrani(sekme) {
    const IL = BB.Ilerleme;
    $('#magaza-sekme').innerHTML = [['kiyafet', 'Kıyafetler'], ['kaplama', 'Silah Kaplamaları'], ['sandik', 'Kervan Sandığı']].map(([k, a]) => '<button data-sek="' + k + '" class="' + (k === sekme ? 'secili' : '') + '">' + a + '</button>').join('');
    $$('[data-sek]').forEach(b => b.onclick = () => magazaEkrani(b.dataset.sek));
    let h = '<div class="vitrin">';
    if (sekme === 'kiyafet') {
      BB.KIYAFETLER.forEach((k, i) => {
        const sahip = IL.sahipKiyafet(i);
        let dug;
        if (sahip) dug = '<button data-giy="' + i + '" class="' + (A.kiyafet === i ? 'secili' : '') + '">' + (A.kiyafet === i ? 'Giyildi' : 'Giy') + '</button>';
        else if (k.fiyat) dug = '<button data-kal="' + i + '" ' + (IL.v.jeton < k.fiyat ? 'disabled' : '') + '>🪙 ' + k.fiyat + '</button>';
        else dug = '<button disabled>' + (k.bp ? 'Battle Pass' : 'Etkinlik') + '</button>';
        h += '<div class="urun">' + kiyafetKart(k, i) + '<b>' + k.ad + '</b>' + dug + '</div>';
      });
    } else if (sekme === 'kaplama') {
      BB.KAPLAMALAR.forEach(k => {
        const sahip = IL.v.sahip.kaplama.includes(k.id);
        let dug;
        if (sahip) dug = '<button data-kap="' + k.id + '" class="' + (IL.v.kaplama === k.id ? 'secili' : '') + '">' + (IL.v.kaplama === k.id ? 'Takılı' : 'Tak') + '</button>';
        else if (k.fiyat) dug = '<button data-kapal="' + k.id + '" ' + (IL.v.jeton < k.fiyat ? 'disabled' : '') + '>🪙 ' + k.fiyat + '</button>';
        else dug = '<button disabled>Battle Pass</button>';
        h += '<div class="urun"><i class="renkler"><b style="background:' + (k.renk || '#2b2b2b') + '"></b><b style="background:' + (k.ikinci || '#555') + '"></b></i><b>' + k.ad + '</b>' + dug + '</div>';
      });
    } else {
      const havuz = IL.sandikHavuzu();
      h += '<div class="sandik-kart"><div class="sandik-ikon">🧰</div><h3>Kervan Sandığı</h3><p>Sahip olmadığın mağaza kozmetiklerinden <b>birini</b> verir. Tekrar çıkmaz.</p>' +
        '<p class="not">İhtimaller: kalan ' + havuz.length + ' eşyanın her biri %' + (havuz.length ? (100 / havuz.length).toFixed(1) : 0) + '</p>' +
        '<button id="sandik-ac" class="buyuk" ' + (!havuz.length || IL.v.jeton < IL.SANDIK_FIYAT ? 'disabled' : '') + '>AÇ · 🪙 ' + IL.SANDIK_FIYAT + '</button><p id="sandik-sonuc"></p>' +
        '<p class="not">' + (havuz.length ? havuz.map(x => x.ad).join(' · ') : 'Bütün mağaza kozmetiklerine sahipsin!') + '</p></div>';
    }
    $('#magaza-icerik').innerHTML = h + '</div>';
    $$('[data-giy]').forEach(b => b.onclick = () => { A.kiyafet = +b.dataset.giy; BB.ayarKaydet(); kiyafetGoster(); magazaEkrani(sekme); });
    $$('[data-kal]').forEach(b => b.onclick = () => { if (IL.kiyafetAl(+b.dataset.kal)) { SES.baslat(); SES.topla(); A.kiyafet = +b.dataset.kal; BB.ayarKaydet(); kiyafetGoster(); } magazaEkrani(sekme); });
    $$('[data-kap]').forEach(b => b.onclick = () => { IL.kaplamaSec(b.dataset.kap); magazaEkrani(sekme); });
    $$('[data-kapal]').forEach(b => b.onclick = () => { if (IL.kaplamaAl(b.dataset.kapal)) { SES.baslat(); SES.topla(); IL.kaplamaSec(b.dataset.kapal); } magazaEkrani(sekme); });
    const sa = $('#sandik-ac');
    if (sa) sa.onclick = () => { const s = IL.sandikAc(); SES.baslat(); if (s) { SES.topla(); magazaEkrani('sandik'); $('#sandik-sonuc').innerHTML = '🎉 Çıktı: <b>' + s.ad + '</b>'; } };
    jetonYenile(); profil();
  }
  function bpEkrani() {
    const IL = BB.Ilerleme, S = IL.SEZON, sv = IL.seviye();
    const ilerleme = sv >= S.seviye ? 100 : (IL.v.xp % S.seviyeXp) / S.seviyeXp * 100;
    let h = '<div class="bp-ust"><h3>' + S.ad + '</h3><p>Seviye <b>' + sv + '</b> / ' + S.seviye + ' · ' + IL.v.xp + ' XP</p><div class="cubuk"><i style="width:' + ilerleme + '%"></i></div>' +
      (IL.v.premium ? '<p class="premium-var">⭐ Premium Pass aktif</p>' : '<button id="premium-al" ' + (IL.v.jeton < S.premiumFiyat ? 'disabled' : '') + '>⭐ Premium Pass · 🪙 ' + S.premiumFiyat + '</button>') + '</div><div class="bp-liste">';
    for (let s = 1; s <= S.seviye; s++) {
      const o = IL.oduller(s);
      const hucre = (hat) => {
        const al = IL.v.alinan[hat].includes(s), acik = s <= sv && (hat === 'ucretsiz' || IL.v.premium);
        return '<div class="bp-odul ' + hat + (al ? ' alindi' : '') + '"><span>' + IL.odulAdi(o[hat]) + '</span>' + (al ? '<small>✓ Alındı</small>' : acik ? '<button data-bp="' + s + '" data-hat="' + hat + '">Al</button>' : '<small>🔒</small>') + '</div>';
      };
      h += '<div class="bp-sv ' + (s <= sv ? 'acik' : '') + '"><b>' + s + '</b>' + hucre('ucretsiz') + hucre('premium') + '</div>';
    }
    $('#bp-icerik').innerHTML = h + '</div><p class="not">XP her maç sonunda kazanılır: hayatta kalma süresi, öldürme ve zafer. Premium Pass yalnızca oyun içi jetonla açılır.</p>';
    $$('[data-bp]').forEach(b => b.onclick = () => { if (IL.odulAl(+b.dataset.bp, b.dataset.hat)) { SES.baslat(); SES.topla(); } bpEkrani(); });
    const pa = $('#premium-al'); if (pa) pa.onclick = () => { IL.premiumAl(); bpEkrani(); };
    jetonYenile(); profil();
  }
  function gorevEkrani() {
    const IL = BB.Ilerleme, G2 = IL.gorevler();
    const satir = g => '<div class="gorev"><div><b>' + g.ad + '</b><div class="cubuk"><i style="width:' + Math.min(100, g.ilerleme / g.hedef * 100) + '%"></i></div><small>' + Math.min(g.ilerleme, g.hedef) + ' / ' + g.hedef + ' · 🪙 ' + g.jeton + ' · ⭐ ' + g.xp + ' XP</small></div>' +
      (g.alindi ? '<small>✓</small>' : '<button data-gorev="' + g.id + '" ' + (g.ilerleme >= g.hedef ? '' : 'disabled') + '>Al</button>') + '</div>';
    $('#gorev-icerik').innerHTML = '<h3>Günlük görevler</h3>' + G2.gunluk.map(satir).join('') + '<h3>Haftalık görevler</h3>' + G2.haftalik.map(satir).join('') +
      '<p class="not">Görev ilerlemesi maç bittiğinde güncellenir. Günlük görevler her gün, haftalık görevler pazartesi yenilenir.</p>';
    $$('[data-gorev]').forEach(b => b.onclick = () => { if (IL.gorevOdulAl(b.dataset.gorev)) { SES.baslat(); SES.topla(); } gorevEkrani(); });
    jetonYenile(); profil();
  }
  function ligEkrani() {
    const IL = BB.Ilerleme, lig = IL.lig();
    const sonraki = IL.LIGLER.find(l => l.min > IL.v.rp);
    let h = '<div class="lig-kart" style="border-color:' + lig.renk + '"><div class="lig-ad" style="color:' + lig.renk + '">' + lig.ad + '</div><div>' + IL.v.rp + ' RP</div>' +
      (sonraki ? '<small>' + sonraki.ad + ' ligine ' + (sonraki.min - IL.v.rp) + ' RP kaldı</small>' : '<small>En üst lig!</small>') + '</div>';
    h += '<div class="lig-basamak">' + IL.LIGLER.map(l => '<span style="color:' + l.renk + '">' + l.ad + '<small>' + l.min + '+</small></span>').join('') + '</div>';
    h += '<p class="not">Dereceli modda botlar daha isabetlidir. Sıralama, öldürme ve zafer RP kazandırır; erken elenmek RP kaybettirir.</p>';
    h += '<h3>Kişisel rekorlar</h3><table class="rekor"><tr><th>#</th><th>Sıra</th><th>Öldürme</th><th>Hasar</th><th>Harita</th><th>Tarih</th></tr>' +
      (IL.v.rekorlar.length ? IL.v.rekorlar.slice(0, 10).map((r, i) => '<tr><td>' + (i + 1) + '</td><td>#' + r.sira + '/' + r.toplam + (r.dereceli ? ' ★' : '') + '</td><td>' + r.oldurme + '</td><td>' + r.hasar + '</td><td>' + r.il + '</td><td>' + new Date(r.tarih).toLocaleDateString('tr-TR') + '</td></tr>').join('') : '<tr><td colspan="6">Henüz maç yok</td></tr>') + '</table>' +
      '<p class="not">Çevrimiçi liderlik tablosu bir oyun sunucusu gerektirir; bu tablo yalnızca bu cihazdaki maçlarını gösterir.</p>';
    $('#lig-icerik').innerHTML = h;
  }

  // ---------------- OYUN İÇİ ----------------
  let ayarDonus = 'ana';
  UI.oyunBasladi = function () {
    UI.goster(null);
    $('#hud').classList.remove('gizli');
    $('#dokunmatik').classList.toggle('gizli', !dokunmatik);
    $('#bolge-satir').style.display = O.mod === 'br' ? '' : 'none';
    $('#hud-il').textContent = O.tamAd + ' · ' + O.bolgeVeri.ad + (O.mod === 'br' ? '' : ' · Serbest İnşa');
    $('#akis').innerHTML = '';
    if (O.gercekNot) setTimeout(() => UI.toast(O.gercekNot), 2500);
    else if (O.gercek) setTimeout(() => UI.akis('🌍 Gerçek coğrafya: ' + O.tamAd + ' (OpenStreetMap + uydu yükseklik verisi)'), 1500);
    if (!dokunmatik) { UI.toast(O.mod === 'br' ? 'Uçaktasın: istediğin yerde Boşluk/E ile ATLA · ekrana tıklayıp fareyle bak' : 'Oyuna başlamak için ekrana tıkla · WASD hareket · Fare nişan'); }
    else UI.toast(innerHeight > innerWidth ? 'İpucu: telefonu yatay çevirirsen daha rahat oynarsın' : O.mod === 'br' ? 'Uçaktasın: haritaya bak, istediğin yerde ATLA' : 'Serbest inşa: ⛏ KIR / ▣ KOY');
  };
  UI.anaMenu = function () {
    O.durum = 'menu'; O.oyuncu = null; O.bolge = null; SES.motor(null); SES.muzikAyarla('lobi');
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
    if (Array.from(d.children).some(c => c.textContent.endsWith(m))) return;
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
    if (m !== UI._istem) { UI._istem = m; d.textContent = m ? (dokunmatik ? m : '[E] ' + m) : ''; d.style.display = m && !(dokunmatik && (m.startsWith('İN') || m === 'ATLA')) ? 'block' : 'none'; }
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
      ${s.odul ? '<div class="oduller">🪙 +' + s.odul.jeton + ' jeton · ⭐ +' + s.odul.xp + ' XP' + (s.dereceli ? ' · ' + (s.odul.rp >= 0 ? '+' : '') + s.odul.rp + ' RP (' + BB.Ilerleme.lig().ad + ')' : '') + (s.odul.seviyeAtladi ? '<br>🎖 Battle Pass seviye ' + s.odul.seviye + '!' : '') + (s.odul.tamam.length ? '<br>✅ ' + s.odul.tamam.join(' · ') : '') + '</div>' : ''}
      <button id="s-tekrar" class="buyuk">TEKRAR OYNA</button><button id="s-menu">Ana Menü</button></div>`;
    $('#s-tekrar').onclick = () => { panelKapat(); O.baslat(A.il, A.mod, A.takim, A.ilce); };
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
    O.durum = 'duraklat'; SES.motor(null);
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
    const silah = p.silahlar.map((w, i) => w ? '<div class="slot ' + (i === p.aktif ? 'secili' : '') + '"><b>' + (i + 1) + '. ' + BB.SILAHLAR[w.k].ad + '</b><small>' + BB.SILAHLAR[w.k].tur + ' · ' + BB.MERMI_AD[BB.SILAHLAR[w.k].mermi] + (w.ek && Object.keys(w.ek).length ? '<br>🔩 ' + Object.values(w.ek).map(k => BB.EKLENTILER[k].ad).join(', ') : '') + '</small></div>' : '<div class="slot bos">' + (i + 1) + '. Boş</div>').join('');
    const mermi = Object.keys(p.mermi).filter(k => p.mermi[k] > 0).map(k => '<span>' + BB.MERMI_AD[k] + ': <b>' + p.mermi[k] + '</b></span>').join('') || '<span>Mermi yok</span>';
    const bloklar = Object.keys(p.bloklar).filter(k => p.bloklar[k] > 0).map(k => '<button class="blok ' + (+k === p.secBlok ? 'secili' : '') + '" data-blok="' + k + '"><i style="background:' + BB.BLOK[k][5] + '"></i>' + BB.BLOK[k][0] + '<b>' + (p.sinirsiz ? '∞' : p.bloklar[k]) + '</b></button>').join('') || '<p class="not">Blok yok. İnşa modunda blok kırarak topla.</p>';
    const tarif = BB.TARIFLER.map((t, i) => {
      const ok = t.gerek.every(([id, n]) => (p.bloklar[id] || 0) >= n);
      return '<button data-tarif="' + i + '" ' + (ok ? '' : 'disabled') + '>' + t.ad + '<small>' + t.gerek.map(([id, n]) => n + ' ' + BB.BLOK[id][0]).join(' + ') + '</small></button>';
    }).join('');
    $('#panel-envanter').innerHTML = `<div class="ust"><h2>Envanter</h2><button class="kapat">✕</button></div>
      <div class="envanter">
        <section><h3>Silahlar</h3>${silah}<div class="mermiler">${mermi}</div></section>
        <section><h3>Ekipman</h3><div class="mermiler"><span>İlk Yardım: <b>${p.ilkyardim}</b></span><span>Sargı: <b>${p.sargi}</b></span><span>El Bombası: <b>${p.bomba}</b></span><span>Yelek: <b>${p.yelek ? 'Sv. ' + p.yelek : '—'}</b></span><span>Kask: <b>${p.kask ? 'Sv. ' + p.kask : '—'}</b></span><span>Benzin: <b>${p.benzin}</b></span></div></section>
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
    $('#panel-harita').innerHTML = '<div class="ust"><h2>' + O.tamAd + ' Haritası' + (O.gercek ? ' 🌍' : '') + '</h2><button class="kapat">✕</button></div><canvas id="buyuk-harita"></canvas>' + (O.gercek ? '<p class="not kaynak">' + BB.Gercek.KAYNAK + '</p>' : '');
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
    const U = O.ucak;
    if (U && O.oyuncu.ucakta) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 2 * olcek; g.setLineDash([6 * olcek, 4 * olcek]); g.beginPath(); g.moveTo(U.x0 * k, U.z0 * k); g.lineTo(U.x1 * k, U.z1 * k); g.stroke(); g.setLineDash([]); }
    for (const a of O.araclar || []) { g.fillStyle = a.surucu ? '#ffd24a' : '#d9d9d9'; g.fillRect(a.x * k - 2.5 * olcek, a.z * k - 2.5 * olcek, 5 * olcek, 5 * olcek); }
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
    const surus = !!p.arac;
    $('#dokunmatik').classList.toggle('ucak', !!p.ucakta);
    $('#dokunmatik').classList.toggle('surus', surus);
    $('#dokunmatik').classList.toggle('heli', surus && p.arac.tur === 'helikopter');
    $('#nisangah').style.visibility = surus || p.ucakta ? 'hidden' : '';
    if (surus) { $('#silah-ad').textContent = ({ tekne: '⛵ ', motosiklet: '🏍 ', helikopter: '🚁 ', kamyon: '🚚 ', arazi: '🚙 ' }[p.arac.tur] || '🚗 ') + BB.ARAC[p.arac.tur].ad + (p.arac.tur === 'helikopter' ? ' · ' + Math.round(p.arac.y - O.zeminAlti(p.arac.x, p.arac.y, p.arac.z)) + ' m' : ''); $('#mermi').textContent = Math.round(Math.abs(p.arac.hiz) * 3.6) + ' km/sa · ⛽' + Math.round(p.arac.yakit) + '% · 🔧' + Math.max(0, Math.round(p.arac.hp / BB.ARAC[p.arac.tur].hp * 100)) + '%'; }
    else if (p.ucakta) $('#silah-ad').textContent = '✈ Uçaktasın — istediğin yerde ATLA';
    else $('#silah-ad').textContent = p.mod === 'insa' ? '⛏ İnşa: ' + BB.BLOK[p.secBlok][0] : w ? W.ad : 'Silah yok';
    if (p.ucakta) $('#mermi').textContent = Math.round((1 - O.ucak.t) * O.ucak.sure) + ' sn';
    else if (!surus) $('#mermi').textContent = p.mod === 'insa' ? (p.sinirsiz ? '∞' : (p.bloklar[p.secBlok] || 0) + ' blok') : w ? (p.dolum ? 'Dolduruluyor…' : w.icinde + ' / ' + p.mermi[W.mermi]) : '';
    $('#slotlar').innerHTML = p.silahlar.map((s, i) => '<span class="' + (i === p.aktif && p.mod === 'silah' ? 'secili' : '') + '">' + (i + 1) + ' ' + (s ? BB.SILAHLAR[s.k].ad : '—') + '</span>').join('') +
      '<span>💣' + p.bomba + '</span><span>✚' + p.ilkyardim + '</span><span>🩹' + p.sargi + '</span>' + (p.benzin ? '<span>⛽' + p.benzin + '</span>' : '');
    const ted = $('#tedavi');
    if (p.tedavi) { ted.style.display = 'block'; ted.firstChild.style.width = (100 - p.tedavi.kalan / p.tedavi.toplam * 100) + '%'; } else ted.style.display = 'none';
    const kz = $('#kazma');
    kz.style.display = p.kazma ? 'block' : 'none'; if (p.kazma) kz.style.setProperty('--y', Math.round(p.kazma.t * 100) + '%');
    $('#durbun').classList.toggle('gor', !!(p.nisan && W && W.zum >= 4));
    $('#nisangah').style.display = p.nisan && W && W.zum >= 4 ? 'none' : '';
    $('#parasut-ipucu').style.display = p.parasut ? 'block' : 'none';
    $('#dusmus-ipucu').style.display = p.dusmus ? 'block' : 'none';
    if (dokunmatik) {
      $('[data-b="ates"]').textContent = $('[data-b="ates2"]').textContent = p.mod === 'insa' ? '⛏' : '🔥';
      $('[data-b="al"]').textContent = p.ucakta ? 'ATLA' : surus ? 'İN' : UI._istem && UI._istem.startsWith('BİN') ? 'BİN' : 'AL';
      $('[data-b="sarjor"]').textContent = surus ? '⛽' : 'R';
      $('[data-b="zipla"]').textContent = surus ? (p.arac.tur === 'helikopter' ? '⬆' : '⏹') : '⤒';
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
        case 'ates': case 'ates2': G.ates = durum; break;
        case 'zipla': G.zipla = durum; break;
        case 'alcal': G.alcal = durum; break;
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
          if (el.dataset.b === 'ates' || el.dataset.b === 'ates2') bak.set(t.identifier, { x: t.clientX, y: t.clientY });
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

  // ---------------- MOBİL ----------------
  UI.mobilUygula = function () {
    const k = $('#dokunmatik');
    k.style.setProperty('--dk', A.dugme);
    k.classList.toggle('sol-ates', !!A.solAtes);
  };
  let jiroAktif = false;
  function jiroIslem(e) {
    if (!A.jiro || O.durum !== 'oyun' || panelAcik) return;
    const r = e.rotationRate; if (!r) return;
    let dt = e.interval || 0.016; if (dt > 1) dt /= 1000;
    const k = Math.PI / 180 * dt * A.jiroHassasiyet * 1.2;
    const aci = (screen.orientation && screen.orientation.angle !== undefined) ? screen.orientation.angle : (window.orientation || 0);
    const b = r.beta || 0, g = r.gamma || 0;
    let yaw, pitch;
    if (aci === 90) { yaw = b; pitch = -g; } else if (aci === 270 || aci === -90) { yaw = -b; pitch = g; } else { yaw = g; pitch = b; }
    G.jiroYaw = (G.jiroYaw || 0) + yaw * k; G.jiroPitch = (G.jiroPitch || 0) + pitch * k;
  }
  async function jiroAc() {
    try {
      if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) {
        const s = await DeviceMotionEvent.requestPermission();
        if (s !== 'granted') { UI.toast('Jiroskop izni verilmedi'); A.jiro = false; BB.ayarKaydet(); return false; }
      }
      if (!('DeviceMotionEvent' in window)) { UI.toast('Bu cihaz jiroskobu desteklemiyor'); A.jiro = false; return false; }
      if (!jiroAktif) { addEventListener('devicemotion', jiroIslem); jiroAktif = true; }
      return true;
    } catch (e) { UI.toast('Jiroskop açılamadı'); A.jiro = false; return false; }
  }
  function tamEkranKur() {
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
    const bagimsiz = navigator.standalone || matchMedia('(display-mode: fullscreen)').matches || matchMedia('(display-mode: standalone)').matches;
    const ip = $('#mobil-ipucu');
    if (ios && !bagimsiz && !BB.depo.al('ipucuKapat', false)) {
      ip.innerHTML = '📲 Tam ekran oynamak için Safari’de <b>Paylaş ⬆</b> → <b>Ana Ekrana Ekle</b> de. <button id="ipucu-kapat">✕</button>';
      ip.classList.remove('gizli');
      $('#ipucu-kapat').onclick = () => { ip.classList.add('gizli'); BB.depo.koy('ipucuKapat', true); };
    }
    const tb = $('#btn-tamekran');
    if (document.fullscreenEnabled && !bagimsiz) {
      tb.classList.remove('gizli');
      tb.onclick = async () => {
        try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (e) { /* */ }
        try { if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape'); } catch (e) { /* desteklenmiyor */ }
      };
    }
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
    SES.tur = A.sesTuru; SES.bildirim = A.sesliBildirim; SES.hacim = A.hacim; SES.muzikHacim = A.muzik;
    etkinlikKur(); haritaKart(); modSecimi(); kiyafetGoster(); profil();
    $$('[data-mod]').forEach(b => b.onclick = () => { A.mod = b.dataset.mod === 'insa' ? 'insa' : 'br'; A.dereceli = b.dataset.mod === 'dereceli'; BB.ayarKaydet(); modSecimi(); });
    $$('[data-takim]').forEach(b => b.onclick = () => { A.takim = +b.dataset.takim; BB.ayarKaydet(); modSecimi(); });
    $('#harita-kart').onclick = () => { haritaEkrani(); UI.goster('harita'); };
    $('#btn-harita').onclick = () => { haritaEkrani(); UI.goster('harita'); };
    $('#btn-ayarlar').onclick = () => { ayarDonus = 'ana'; ayarEkrani(); UI.goster('ayarlar'); };
    $('#btn-nasil').onclick = () => UI.goster('nasil');
    $('#btn-magaza').onclick = () => { magazaEkrani('kiyafet'); UI.goster('magaza'); };
    $('#btn-bp').onclick = () => { bpEkrani(); UI.goster('bp'); };
    $('#btn-gorev').onclick = () => { gorevEkrani(); UI.goster('gorev'); };
    $('#btn-lig').onclick = () => { ligEkrani(); UI.goster('lig'); };
    $('#btn-durum').onclick = () => UI.goster('durum');
    $$('.geri').forEach(b => b.onclick = () => {
      if (b.closest('#ekran-ayarlar') && ayarDonus === 'duraklat') { UI.goster(null); O.durum = 'oyun'; duraklat(); return; }
      profil(); kiyafetGoster(); UI.goster('ana');
    });
    $('#btn-oyna').onclick = () => {
      SES.baslat();
      if (A.jiro && dokunmatik) jiroAc();
      if (!BB.Ilerleme.sahipKiyafet(A.kiyafet)) { A.kiyafet = 0; kiyafetGoster(); UI.toast('Kilitli kıyafet yerine Kurmay Yeşili giyildi'); }
      O.baslat(A.il, A.mod, A.takim, A.ilce);
    };
    $('#il-sayisi').textContent = BB.IL_SAYISI;
    $('#ilce-sayisi').textContent = BB.ILCE_SAYISI;
    girdiKur(); dokunmatikKur(); lobiKur(); UI.mobilUygula(); tamEkranKur();
    addEventListener('pointerdown', () => SES.baslat(), { once: true });
    addEventListener('keydown', () => SES.baslat(), { once: true });
    UI.goster('ana');
  };
})();
