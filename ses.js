'use strict';
// Ses sistemi: Web Audio ile üretilen efektler + Türkçe sesli bildirimler.
// Sesli bildirimler cihazın Türkçe konuşma sentezini (Web Speech API) kullanır.
// Bu, kayıtlı profesyonel seslendirme DEĞİLDİR; kalite cihaza ve tarayıcıya göre değişir.
(function () {
  const S = BB.Ses = { ctx: null, ana: null, hacim: 0.8, bildirim: true, tur: 'erkek', sesler: [], son: {} };

  // Bildirim anahtarları -> metin
  S.METIN = {
    dusmanGoruldu: 'Düşman görüldü!', dusmanTespit: 'Düşman tespit edildi!', onde: 'Önümüzde düşman var!',
    sag: 'Sağ tarafta düşman!', sol: 'Sol tarafta düşman!', kuzey: 'Kuzey yönünde hareketlilik!',
    guney: 'Güney yönünde hareketlilik!', dogu: 'Doğu yönünde hareketlilik!', bati: 'Batı yönünde hareketlilik!',
    keskin: 'Keskin nişancı tespit edildi!', atesAltinda: 'Ateş altındayız!', etkisiz: 'Düşman etkisiz hâle getirildi!',
    temiz: 'Bölge temiz!', pusu: 'Dikkat, pusu olabilir!',
    yardim: 'Yardıma ihtiyacım var!', canlandir: 'Beni canlandırın!', mermiAz: 'Mühimmatım azalıyor!',
    ilkyardim: 'İlk yardım lazım!', buraya: 'Buraya gelin!', benimle: 'Takım, benimle gelin!', savun: 'Bu bölgeyi savunun!',
    ilerle: 'Hedefe ilerleyin!', bende: 'Bende!', anlasildi: 'Anlaşıldı!', olumsuz: 'Olumsuz!', haziriz: 'Hazırız!',
    daraliyor: 'Güvenli bölge daralıyor!', yeniBolge: 'Yeni güvenli bölge belirlendi!', havaDestek: 'Hava desteği yaklaşıyor!',
    ikmal: 'İkmal paketi gönderildi!', sonTakim: 'Son takım kaldı!', sonOyuncu: 'Son oyuncular!', zafer: 'Zafer bizim!',
    bitti: 'Maç sona erdi!', gizli: 'Gizli alan keşfedildi!'
  };

  S.baslat = function () {
    if (S.ctx) { if (S.ctx.state === 'suspended') S.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    S.ctx = new AC();
    S.ana = S.ctx.createGain(); S.ana.gain.value = S.hacim; S.ana.connect(S.ctx.destination);
    const n = S.ctx.sampleRate * 1.5;
    S.gurultu = S.ctx.createBuffer(1, n, S.ctx.sampleRate);
    const d = S.gurultu.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    S.seslerYukle();
  };
  S.hacimAyarla = function (v) { S.hacim = v; if (S.ana) S.ana.gain.value = v; };

  function gurultuCal(sure, frek, q, tur, hacim, gecikme) {
    const c = S.ctx; if (!c) return;
    const t = c.currentTime + (gecikme || 0);
    const src = c.createBufferSource(); src.buffer = S.gurultu;
    const flt = c.createBiquadFilter(); flt.type = tur || 'lowpass'; flt.frequency.value = frek; flt.Q.value = q || 0.7;
    const g = c.createGain(); g.gain.setValueAtTime(hacim, t); g.gain.exponentialRampToValueAtTime(0.0008, t + sure);
    src.connect(flt); flt.connect(g); g.connect(S.ana);
    src.start(t, Math.random() * 0.5, sure + 0.05);
  }
  function ton(frek, sure, hacim, tip, bitisFrek) {
    const c = S.ctx; if (!c) return;
    const t = c.currentTime;
    const o = c.createOscillator(); o.type = tip || 'sine'; o.frequency.setValueAtTime(frek, t);
    if (bitisFrek) o.frequency.exponentialRampToValueAtTime(bitisFrek, t + sure);
    const g = c.createGain(); g.gain.setValueAtTime(hacim, t); g.gain.exponentialRampToValueAtTime(0.0008, t + sure);
    o.connect(g); g.connect(S.ana); o.start(t); o.stop(t + sure + 0.05);
  }

  // mesafe: metre; sinif: 'tufek' | 'smg' | 'keskin'
  S.ates = function (sinif, mesafe) {
    if (!S.ctx) return;
    const k = 1 / (1 + (mesafe || 0) / 18);
    if (k < 0.02) return;
    if (sinif === 'keskin') { gurultuCal(0.6, 1800, 0.8, 'lowpass', 1.0 * k); ton(90, 0.4, 0.6 * k, 'sine', 40); }
    else if (sinif === 'smg') { gurultuCal(0.12, 3200, 0.9, 'lowpass', 0.55 * k); ton(140, 0.08, 0.3 * k, 'square', 60); }
    else { gurultuCal(0.22, 2400, 0.9, 'lowpass', 0.75 * k); ton(110, 0.16, 0.45 * k, 'sine', 45); }
  };
  S.bos = () => ton(1800, 0.03, 0.15, 'square');
  S.sarjor = () => { gurultuCal(0.05, 4000, 2, 'bandpass', 0.4); gurultuCal(0.06, 3000, 2, 'bandpass', 0.4, 0.35); };
  S.isabet = (kafa) => ton(kafa ? 2400 : 1600, 0.06, 0.25, 'triangle');
  S.adim = (k) => gurultuCal(0.08, 400, 1, 'lowpass', 0.25 * (k === undefined ? 1 : k));
  S.patlama = (mesafe) => { const k = 1 / (1 + (mesafe || 0) / 25); gurultuCal(1.3, 700, 0.6, 'lowpass', 1.2 * k); ton(60, 0.9, 0.9 * k, 'sine', 25); };
  S.kir = () => gurultuCal(0.1, 1200, 1, 'bandpass', 0.4);
  S.koy = () => ton(220, 0.08, 0.35, 'triangle', 120);
  S.topla = () => { ton(660, 0.07, 0.2, 'sine'); setTimeout(() => ton(990, 0.08, 0.2, 'sine'), 70); };
  S.hasar = () => ton(180, 0.15, 0.3, 'sawtooth', 90);
  S.uyari = () => { ton(880, 0.12, 0.2, 'square'); setTimeout(() => ton(660, 0.15, 0.2, 'square'), 140); };

  // ---- Türkçe sesli bildirimler ----
  S.seslerYukle = function () {
    if (!('speechSynthesis' in window)) return;
    const al = () => { S.sesler = speechSynthesis.getVoices().filter(v => /^tr/i.test(v.lang)); };
    al();
    speechSynthesis.onvoiceschanged = al;
  };
  const ERKEK = /tolga|cem|ahmet|erkek|male(?!.*fe)/i;
  const KADIN = /yelda|emel|filiz|seda|kadın|female|google/i;
  S.sesSec = function (tur) {
    if (!S.sesler.length) return null;
    const re = tur === 'kadin' ? KADIN : ERKEK;
    return S.sesler.find(v => re.test(v.name)) || S.sesler[0];
  };
  S.turkceSesVar = () => S.sesler.length > 0;

  // anahtar: S.METIN anahtarı veya serbest metin. kim: 'ben' | 'takim'
  S.konus = function (anahtar, kim) {
    const metin = S.METIN[anahtar] || anahtar;
    if (BB.Arayuz) BB.Arayuz.bildirim(metin, kim);
    if (!S.bildirim || !('speechSynthesis' in window)) return;
    const simdi = performance.now();
    if (S.son[metin] && simdi - S.son[metin] < 4000) return;
    S.son[metin] = simdi;
    try {
      if (speechSynthesis.pending) speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(metin);
      u.lang = 'tr-TR';
      let tur = S.tur;
      if (kim === 'takim') tur = tur === 'erkek' ? 'kadin' : 'erkek';
      const v = S.sesSec(tur);
      if (v) u.voice = v;
      const eslesme = v && (tur === 'kadin' ? KADIN : ERKEK).test(v.name);
      u.pitch = eslesme ? 1 : (tur === 'erkek' ? 0.75 : 1.25);
      u.rate = 1.12;
      u.volume = Math.min(1, S.hacim + 0.2);
      speechSynthesis.speak(u);
    } catch (e) { /* konuşma sentezi yoksa yalnızca yazılı bildirim gösterilir */ }
  };
})();
