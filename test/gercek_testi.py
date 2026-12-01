"""Gerçek coğrafya testi (çevrimdışı): Nominatim, Terrain Tiles ve Overpass yanıtları sahte verilerle taklit edilir.
Akçakoca benzeri kıyı: kuzeyde deniz, güneye doğru yükselen tepeler, köyler, yollar, orman, dere ve binalar.

Kullanım: python3 test/gercek_testi.py
"""
import http.server, threading, functools, os, io, math, json, re, sys
from PIL import Image
from playwright.sync_api import sync_playwright

KOK = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CIKTI = os.path.join(KOK, 'test', 'cikti'); os.makedirs(CIKTI, exist_ok=True)
h = functools.partial(http.server.SimpleHTTPRequestHandler, directory=KOK); h.log_message = lambda *a: None
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), h); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_address[1]}/index.html'
LAT, LON = 41.087, 31.117

def yukseklik(lat, lon):
    e = (41.094 - lat) * 15000 + 70 * math.sin(lon * 420) * math.cos(lat * 380)
    return max(-40.0, e)

def karo(z, x, y):
    im = Image.new('RGB', (256, 256)); px = im.load(); n = 256 * (1 << z)
    for j in range(256):
        lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * (y * 256 + j + 0.5) / n))))
        for i in range(256):
            lon = (x * 256 + i + 0.5) / n * 360 - 180
            v = yukseklik(lat, lon) + 32768
            px[i, j] = (int(v // 256), int(v % 256), int((v % 1) * 256))
    b = io.BytesIO(); im.save(b, 'PNG'); return b.getvalue()

def osm():
    d = lambda dlat, dlon: {'lat': LAT + dlat, 'lon': LON + dlon}
    el = [
        {'type': 'node', 'lat': LAT, 'lon': LON, 'tags': {'place': 'town', 'name': 'Akçakoca'}},
        {'type': 'node', 'lat': LAT - 0.02, 'lon': LON - 0.025, 'tags': {'place': 'village', 'name': 'Kirazlı'}},
        {'type': 'node', 'lat': LAT - 0.03, 'lon': LON + 0.02, 'tags': {'place': 'village', 'name': 'Dadalı'}},
        {'type': 'node', 'lat': LAT - 0.012, 'lon': LON + 0.035, 'tags': {'place': 'hamlet', 'name': 'Tahirli'}},
        {'type': 'way', 'tags': {'highway': 'primary'}, 'geometry': [d(0.004, -0.06), d(0.003, 0), d(0.002, 0.06)]},
        {'type': 'way', 'tags': {'highway': 'track'}, 'geometry': [d(0, 0), d(-0.02, -0.025), d(-0.03, 0.02)]},
        {'type': 'way', 'tags': {'landuse': 'forest'}, 'geometry': [d(-0.025, -0.06), d(-0.025, -0.01), d(-0.045, -0.01), d(-0.045, -0.06), d(-0.025, -0.06)]},
        {'type': 'way', 'tags': {'landuse': 'orchard'}, 'geometry': [d(-0.01, 0.01), d(-0.01, 0.05), d(-0.02, 0.05), d(-0.02, 0.01), d(-0.01, 0.01)]},
        {'type': 'way', 'tags': {'waterway': 'river'}, 'geometry': [d(-0.045, 0.005), d(-0.02, 0.01), d(0.004, 0.012)]},
    ]
    for i in range(60):
        el.append({'type': 'way', 'tags': {'building': 'yes'}, 'center': d(0.001 * (i % 8) - 0.004, 0.0012 * (i // 8) - 0.004)})
    return json.dumps({'elements': el})

hatalar = []
with sync_playwright() as p:
    kw = dict(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    if os.path.exists('/usr/bin/google-chrome'): kw['executable_path'] = '/usr/bin/google-chrome'
    b = p.chromium.launch(**kw)
    pg = b.new_page(viewport={'width': 1280, 'height': 720})
    pg.on('pageerror', lambda e: hatalar.append(str(e)))
    pg.route(re.compile(r'.*nominatim.*'), lambda r: r.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=json.dumps([{'lat': str(LAT), 'lon': str(LON)}])))
    def k(r):
        z, x, y = map(int, re.search(r'terrarium/(\d+)/(\d+)/(\d+)', r.request.url).groups())
        r.fulfill(status=200, content_type='image/png', headers={'Access-Control-Allow-Origin': '*'}, body=karo(z, x, y))
    pg.route(re.compile(r'.*elevation-tiles-prod.*'), k)
    pg.route(re.compile(r'.*overpass.*'), lambda r: r.fulfill(status=200, content_type='application/json', headers={'Access-Control-Allow-Origin': '*'}, body=osm()))
    pg.goto(URL); pg.wait_for_selector('#ekran-ana:not(.gizli)', timeout=30000)
    pg.evaluate('BB.ayar.gercek = true; BB.ayar.kalite = "yuksek"; BB.ayar.dinamik = false; BB.O.kaliteUygula(); BB.depo.koy("konum_Akçakoca, Düzce", null); BB.O.baslat(81, "br", 1, "Akçakoca")')
    pg.wait_for_function('BB.O.durum === "oyun"', timeout=120000)
    s = pg.evaluate('''() => { const D = BB.O.dunya; let su = 0, deniz = 0, yol = 0;
      for (let z = 0; z < D.S; z++) for (let x = 0; x < D.S; x++) { const k = z * D.S + x; if (D.gercek.yol[k]) yol++; if (D.zem[k] - 1 < D.SU) deniz++; }
      return { gercek: !!D.gercek, S: D.S, yerler: D.yerler.map(y => y.ad), agac: D.agaclar.length, denizHucre: deniz, yolHucre: yol, not: BB.O.gercekNot,
        kuzeyDeniz: D.zem[5 * D.S + 96] - 1 < D.SU, guneyKara: D.zem[185 * D.S + 96] - 1 > D.SU, dikey: D.gercek.dikey.toFixed(1) }; }''')
    print('Gerçek Akçakoca:', s)
    pg.evaluate('''() => { const O = BB.O, p = O.oyuncu; p.ucakta = false; p.parasut = false; O.gun = 0.42; O.havaAktif = false;
      const D = O.dunya; p.x = 100; p.z = 150; p.y = D.zem[150 * D.S + 100] + 25; p.kamY = p.y + 1.6; p.yaw = 0; p.pitch = -0.35; p.parasut = true; p.vy = 0; p.hp = 1e9; }''')
    pg.wait_for_timeout(2000); pg.screenshot(path=os.path.join(CIKTI, 'gercek_akcakoca.png'))
    pg.evaluate('BB.Girdi.tus.KeyM = false'); pg.keyboard.press('KeyM'); pg.wait_for_timeout(600)
    pg.screenshot(path=os.path.join(CIKTI, 'gercek_harita.png'))
    # Ağ hatası: üretilmiş haritaya geri dönüş
    pg2 = b.new_page(); pg2.on('pageerror', lambda e: hatalar.append(str(e)))
    pg2.route(re.compile(r'.*(nominatim|elevation-tiles|overpass).*'), lambda r: r.abort())
    pg2.goto(URL); pg2.wait_for_selector('#ekran-ana:not(.gizli)', timeout=30000)
    pg2.evaluate('BB.ayar.gercek = true; BB.depo.koy("konum_Akçakoca, Düzce", null); BB.O.baslat(81, "br", 1, "Akçakoca")')
    pg2.wait_for_function('BB.O.durum === "oyun"', timeout=120000)
    print('Çevrimdışı geri dönüş:', pg2.evaluate('({ gercek: BB.O.gercek, not: BB.O.gercekNot })'))
    b.close()
srv.shutdown()
print('HATALAR:', hatalar or 'yok'); sys.exit(1 if hatalar else 0)
