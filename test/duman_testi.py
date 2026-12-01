"""Duman testi: oyunu headless Chrome'da açar, 81 ilin haritasını üretir, maç başlatır ve ekran görüntüsü alır.

Kullanım:  python3 test/duman_testi.py   (proje kökünden; Playwright gerekir)
"""
import http.server, threading, functools, os, sys, json
from playwright.sync_api import sync_playwright

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CIKTI = os.path.join(KOK, 'test', 'cikti')
os.makedirs(CIKTI, exist_ok=True)

handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=KOK)
handler.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'

hatalar = []
with sync_playwright() as p:
    kw = dict(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'])
    if os.path.exists('/usr/bin/google-chrome'):
        kw['executable_path'] = '/usr/bin/google-chrome'
    tarayici = p.chromium.launch(**kw)
    sayfa = tarayici.new_page(viewport={'width': 1280, 'height': 720})
    sayfa.on('console', lambda m: hatalar.append(m.text) if m.type == 'error' else None)
    sayfa.on('pageerror', lambda e: hatalar.append(str(e)))
    sayfa.goto(URL)
    sayfa.wait_for_selector('#ekran-ana:not(.gizli)', timeout=30000)
    sayfa.evaluate('BB.ayar.gercek = false')  # bu test üretilmiş haritaları sınar (gerçek coğrafya: gercek_testi.py)
    sayfa.wait_for_timeout(800)
    sayfa.screenshot(path=os.path.join(CIKTI, '1_lobi.png'))

    # 81 ilin tamamı için harita üretimi
    sonuc = sayfa.evaluate('''() => {
      const D = new BB.Dunya(); const r = [];
      for (const b of BB.BOLGELER) for (const il of b.iller) {
        const t = performance.now(); D.uret(il, b);
        r.push({ il: il[1], ms: Math.round(performance.now() - t), loot: D.loot.length, yer: D.yerler.length, gizli: !!D.gizli });
      }
      return { sayi: BB.IL_SAYISI, r };
    }''')
    print('İl sayısı:', sonuc['sayi'])
    gizlisiz = [x['il'] for x in sonuc['r'] if not x['gizli']]
    print('Ortalama üretim süresi (ms):', sum(x['ms'] for x in sonuc['r']) // len(sonuc['r']))
    print('Gizli alanı olmayan iller:', gizlisiz or 'yok')
    imzalar = sayfa.evaluate('''() => { const D = new BB.Dunya(); const s = new Set();
      for (const b of BB.BOLGELER) for (const il of b.iller) { D.uret(il, b); let h = 0; for (let i = 0; i < D.v.length; i += 97) h = (h * 31 + D.v[i]) | 0; s.add(h); }
      return s.size; }''')
    print('Birbirinden farklı harita sayısı:', imzalar)
    ilce = sayfa.evaluate('''() => { const D = new BB.Dunya(); const s = new Set(); let n = 0;
      for (const p in BB.ILCELER) for (const x of BB.ILCELER[p]) { const k = BB.haritaBul(+p, x[0]); D.uret(k.il, k.bolge); n++;
        let h = 0; for (let i = 0; i < D.v.length; i += 97) h = (h * 31 + D.v[i]) | 0; s.add(h); }
      return { ilce: n, farkli: s.size }; }''')
    print('İlçe haritaları:', ilce)

    def mac(plaka, mod, takim, ad, ilce=''):
        sayfa.evaluate(f'BB.O.baslat({plaka}, "{mod}", {takim}, "{ilce}")')
        sayfa.wait_for_function('BB.O.durum === "oyun"', timeout=60000)
        sayfa.wait_for_timeout(2500)
        sayfa.screenshot(path=os.path.join(CIKTI, ad + '_inis.png'))
        # oyuncuyu yere indir ve ileri yürüt, ateş et
        sayfa.evaluate('''() => { const p = BB.O.oyuncu; const D = BB.O.dunya;
          p.parasut = false; p.ucakta = false; p.y = D.ust[Math.floor(p.z) * D.S + Math.floor(p.x)] + 1.2; p.kamY = p.y + 1.6;
          p.silahlar[0] = { k: 'M416', icinde: 30 }; p.mermi['5.56'] = 90; p.pitch = -0.15; }''')
        sayfa.keyboard.down('KeyW'); sayfa.wait_for_timeout(1500); sayfa.keyboard.up('KeyW')
        sayfa.evaluate('BB.Girdi.ates = true'); sayfa.wait_for_timeout(600); sayfa.evaluate('BB.Girdi.ates = false')
        sayfa.wait_for_timeout(500)
        sayfa.screenshot(path=os.path.join(CIKTI, ad + '_oyun.png'))
        return sayfa.evaluate('''() => ({ fps: BB.Perf.olculenFps, durum: BB.O.durum, canli: BB.O.herkes.filter(o=>o.canli).length,
          esya: BB.O.esyalar.length, mermi: BB.O.oyuncu.silahlar[0] && BB.O.oyuncu.silahlar[0].icinde, bolge: BB.O.bolge && BB.O.bolge.durum })''')

    print('İstanbul BR solo:', mac(34, 'br', 1, '2_istanbul'))
    sayfa.evaluate('BB.ayar.ilce = ""')
    print('Nevşehir BR takım:', mac(50, 'br', 4, '3_nevsehir'))
    print('Akçakoca BR:', mac(81, 'br', 2, '4b_akcakoca', 'Akçakoca'))
    print('Rize eğitim alanı:', mac(53, 'egitim', 1, '4_rize'))
    r = sayfa.evaluate('''() => { const O = BB.O, p = O.oyuncu; return { silah: p.silahlar.map(w => w && w.k), yerdeEsya: O.esyalar.length,
      insaYok: !('bloklar' in p) && !('hedefBlok' in p) }; }''')
    print('Eğitim testi:', r)
    # Asker modeli yakın çekim (yuvarlak PUBG tarzı model)
    sayfa.evaluate('''() => { const O = BB.O, p = O.oyuncu, D = O.dunya; const b = O.herkes.find(o => o !== p && o.canli) || null;
      if (!b) return; b.x = p.x; b.z = p.z - 3.2; b.y = p.y; b.yaw = 0; b.dur = true; b.silah = 0; p.pitch = -0.1; p.yaw = 0; }''')
    sayfa.wait_for_timeout(400)
    sayfa.screenshot(path=os.path.join(CIKTI, '5_asker.png'))

    # Araçlar: her türü sür
    arac = sayfa.evaluate('''() => { const O = BB.O, p = O.oyuncu, G = BB.Girdi, sonuc = {};
      O.oyuncu.hp = 1e9;
      for (const a of O.araclar.slice()) { if (sonuc[a.tur]) continue;
        p.arac = null; p.ucakta = false; p.x = a.x + 1; p.z = a.z; p.y = a.y; G.alIstek = true; O.guncelle(1 / 60);
        if (!p.arac) { sonuc[a.tur] = 'binilemedi'; continue; }
        G.joyY = 1; if (a.tur === 'helikopter') G.zipla = true;
        const x0 = a.x, z0 = a.z, y0 = a.y; for (let i = 0; i < 120; i++) O.guncelle(1 / 60);
        G.joyY = 0; G.zipla = false;
        sonuc[a.tur] = { yol: +Math.hypot(a.x - x0, a.z - z0).toFixed(1), yukseklik: +(a.y - y0).toFixed(1) };
        G.alIstek = true; O.guncelle(1 / 60); }
      return sonuc; }''')
    print('Araç testi:', arac)

    # 2 dakikalık hızlandırılmış BR simülasyonu (çökme kontrolü)
    sayfa.evaluate('BB.O.baslat(6, "br", 2)')
    sayfa.wait_for_function('BB.O.durum === "oyun"', timeout=60000)
    sim = sayfa.evaluate('''() => { const O = BB.O; O.oyuncu.hp = 1e9; const t0 = performance.now(); for (let i = 0; i < 30 * 1500 && !O.bitti; i++) { O.guncelle(1 / 30); if (i % 30 === 0) O.botSurucuSayisi = Math.max(O.botSurucuSayisi || 0, O.botlar.filter(b => b.arac).length); }
      return { sure: Math.round(O.zaman), canli: O.herkes.filter(o => o.canli).length, faz: O.bolge.faz, bitti: O.bitti, ikmal: !!O.ikmal, botSurucu: O.botSurucuSayisi || 0, oyuncu: O.herkes.length, harita: O.dunya.S, gercekSn: Math.round((performance.now() - t0) / 1000) }; }''')
    print('Ankara (büyük harita) maç simülasyonu simülasyon:', sim)
    sayfa.wait_for_timeout(2000)
    sayfa.screenshot(path=os.path.join(CIKTI, '6_ankara.png'))

    # Mobil görünüm
    mobil = tarayici.new_page(viewport={'width': 844, 'height': 390}, has_touch=True, is_mobile=True, device_scale_factor=2)
    mobil.on('pageerror', lambda e: hatalar.append('mobil: ' + str(e)))
    mobil.goto(URL)
    mobil.wait_for_selector('#ekran-ana:not(.gizli)', timeout=30000)
    mobil.evaluate('BB.ayar.gercek = false')
    mobil.wait_for_timeout(600)
    mobil.screenshot(path=os.path.join(CIKTI, '7_mobil_lobi.png'))
    mobil.evaluate('BB.O.baslat(61, "br", 1)')
    mobil.wait_for_function('BB.O.durum === "oyun"', timeout=60000)
    mobil.wait_for_timeout(2500)
    mobil.screenshot(path=os.path.join(CIKTI, '8_mobil_oyun.png'))
    tarayici.close()

srv.shutdown()
print('HATALAR:', json.dumps(hatalar, ensure_ascii=False, indent=1) if hatalar else 'yok')
sys.exit(1 if hatalar else 0)
