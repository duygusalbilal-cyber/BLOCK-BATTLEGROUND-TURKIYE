# BLOCK BATTLEGROUND: TÜRKİYE

**PUBG Mobile tarzı Battle Royale × Türk kültürü** — tarayıcıda çalışan, oynanabilir erken prototip (v0.12). İnşa özelliği yoktur.

Türkiye'nin **7 coğrafi bölgesi ve 81 ilinin tamamı** seçilebilir. Her il, kendi coğrafi özelliklerinden (Boğaz, göl, kanyon, peribacası, traverten, çay bahçesi, kale, liman…) üretilen ayrı bir harita olarak oynanır.

> ⚠️ Bu bir **erken prototiptir**. Çevrimiçi çok oyunculu sistem, mağaza, Battle Pass ve araçlar henüz yoktur. Neyin çalışıp neyin çalışmadığı [`DURUM.md`](DURUM.md) dosyasında dürüstçe listelenmiştir.

## Hızlı başlangıç

Kurulum gerekmez; hiçbir dış kütüphane, görsel ya da ses dosyası kullanılmaz. Dokular, sesler ve haritalar kod tarafından üretilir.

**En kolay yol (telefondan yükleme):** `index.html` dosyası tek başına yeterlidir; bütün kodlar içine gömülüdür. Depoya yalnızca onu yükleyip GitHub Pages'i açman yeter.

**GitHub Pages ile yayınlama:**
1. Bu klasördeki tüm dosyaları GitHub deposunun köküne yükle.
2. Depoda **Settings → Pages → Build and deployment → Source: Deploy from a branch** seç, dal olarak `main` ve klasör olarak `/ (root)` seç.
3. Birkaç dakika sonra oyun `https://KULLANICI_ADI.github.io/DEPO_ADI/` adresinde açılır. Telefonda bu adresi açıp “Ana ekrana ekle” diyerek tam ekran oynayabilirsin.

**Bilgisayarda yerel çalıştırma:**
```bash
python3 -m http.server 8000
# tarayıcıda: http://localhost:8000
```
(`index.html` dosyasına çift tıklamak da çoğu tarayıcıda çalışır.)

## Kontroller

| Bilgisayar | Eylem |
|---|---|
| W A S D · Shift · Boşluk | Hareket · Koş · Zıpla/Yüz |
| Sol tık / Sağ tık | Ateş / Nişan |
| R · 1 · 2 · Tekerlek | Şarjör · Silah seçimi · Silah değiştir |
| G · H · E | El bombası · Tedavi · Al / Canlandır |
| Tab · M · T · P/Esc | Envanter · Harita · Hızlı mesaj · Duraklat |
| E · Boşluk | Araca bin/in · Fren (helikopterde yüksel, Shift/C alçal) |

Telefonda: sol yarıda sanal kol, sağ yarıda kaydırarak bakış, ekrandaki düğmeler.

## Özellikler (v0.9)

- **v0.13 — Büyük haritalar:** Haritalar 5–6 kat büyüdü (ilçe 448 m, orta il 576 m, büyük il 768 m; ~15/22/28 dk; 40/52/64 oyuncu). Dünya parçaları yalnızca görüş mesafesinde oluşturulup uzaktakiler bellekten atıldığı için telefonda da akıcı. Daha çok araç, daha hızlı uçak. Botlar silaha ancak 35–105 sn ganimet topladıktan sonra sahip oluyor ve ilk dakikalarda daha geç tepki veriyor.
- **v0.12.1 — Yumruk ve silah bulma:** Silah yokken ateş düğmesi yumruk atar (PUBG gibi). Ekranda en yakın silahın uzaklığı ve yönü gösterilir. Haritalarda daha fazla ganimet noktası var.
- **v0.12 — Dürbünler, pürüzsüz kıyılar, son blok yapılar da model:** Kırmızı nokta, holografik, 2x, 3x, 4x, 6x ve 8x dürbünler; nişan alınca PUBG tarzı dürbün görünümü ve retiküller (keskin nişancı tüfekleri dahili dürbünlü). Yerden alınan silah çantadaki mermiyle dolu gelir ve elde silah yoksa hemen ele alınır. Mermiler artık duvarlardan geçmez. Deniz, göl ve nehirler tek parça su düzlemi: kıyılar testere dişi değil, araziyle doğal çizgide birleşiyor. Travertenler, antik kent (yivli sütunlar, krepis), liman (kazıklı iskele, konteynerler, vinç) ve yeraltı merdiven girişleri model oldu. Blok kırma kalıntıları koddan silindi.
- **v0.11 — Kale, han ve köprüler model oldu:** Kalede araziyi izleyen mazgallı surlar, yuvarlak burçlar, açık ahşap kapı kanatları, kurşun kubbeli mescit ve sarnıç. Handa mermer taçkapılar, çini kuşak, mermer sütunlu revaklı avlu, dört kurşun kubbe, şadırvan ve kiremit çatılı pazar tezgâhları. Boğaz köprüsü asma köprü: pilonlar, kirişler, sarkan ana halatlar, askılar, şeritli asfalt tabliye ve eğimli rampalar. Nehirde taş kemer köprü.
- **v0.10 — Gerçek ev, silah ve araç modelleri:** Evler artık blok değil model: sıvalı/tuğla/taş/ahşap duvarlar, çerçeveli camlı pencereler, denizlik ve söveler, Ege'de mavi kepenkler, kat silmeleri, saçaklar, köşe pilastrları, kapı ve giriş basamakları; içeride ahşap tavan, badanalı duvarlar, basamaklı merdiven, masa, dolap, sedir. 13 silahın her birinin kendi modeli var (AKM ahşap kundak ve eğik şarjör, AWM dürbün ve çatal ayak, S686 çift namlu, AUG bullpup…); yerdeki eşyalar gerçek nesneler (mermi kutusu, ilk yardım çantası, kask, yelek, bidon). Araçlar jantlı tekerlekli, eğik camlı yeni modeller (sedan, arazi aracı, brandalı kamyon, yuvarlak gövdeli helikopter, motosiklet, sürat teknesi).
- **v0.9 — PUBG Mobile görünümü:** İnşa (blok kırma/koyma, üretim, Serbest İnşa) tamamen kaldırıldı. Yollar araziyi izleyen asfalt şeritler, peribacaları pürüzsüz kaya modelleri, helikopter pisti zemine serili beton; 64 px yumuşak dokular, renk geçişli gökyüzü, yuvarlak hatlı asker modeli (kask, yelek, sırt çantası, iki parçalı kollar) ve namlulu/dürbünlü birinci şahıs silah modeli. Yerine **Eğitim Alanı** modu geldi: tüm silahlar ve eklentiler yerde, sınırsız mermi.

- **🌍 Gerçek coğrafya:** Akçakoca'yı seçersen gerçek Akçakoca kurulur: uydu verisinden arazi ve kıyı, OpenStreetMap'ten gerçek köyler (adlarıyla), yollar, ormanlar, dereler ve bina yoğunluğu. Veriler oyun açılırken cihazda indirilir; internet yoksa üretilmiş haritaya geçilir.
- **PUBG tarzı maç akışı:** Uçaktan istediğin yerde atla; her haritanın kendi boyutu, süresi ve oyuncu sayısı var (ilçe ~10 dk/32 oyuncu, orta il ~15 dk/48 oyuncu, büyük il ~20 dk/60 oyuncu); 8 aşamalı güvenli bölge.
- **PUBG tarzı görünüm:** Arazi tek parça pürüzsüz yüzey (blok yok), eğimli kiremit çatılar, yuvarlak çalılar, düşük poligonlu ağaçlar. Zemin basamaklı değil, eğimli ve pürüzsüz; yürüyüş ve sürüş yamaçları akıcı izler. Ağaçlar düşük poligonlu çam, yapraklı ve zeytin modelleridir.
- **127 ilçe haritası:** Akçakoca, Mengen, Mudurnu, Ayvalık, Bodrum, Kaş, Çaykara (Uzungöl), Derinkuyu, Safranbolu, Amasra gibi öne çıkan ilçeler ayrı haritalar olarak oynanır. Harita ekranında il veya ilçe adıyla arama yapılabilir.
- **Mobil:** Düğme boyutu, sol ateş düğmesi, otomatik ateş, jiroskopla nişan, Android'de tam ekran, iPhone'da “Ana Ekrana Ekle” ile tam ekran.
- **81 il, 7 bölge:** Her bölgenin kendi arazi profili, mimari stili (Karadeniz ahşap evleri, İç Anadolu kerpiç, Ege/Akdeniz badanalı evler, Güneydoğu Mardin taşı, Doğu kesme taş…), hava durumu ve oyun senaryosu var. 81 haritanın hepsi birbirinden farklıdır (otomatik testle doğrulanır).
- **Şehre özgü alanlar:** Boğaz ve köprü (İstanbul, Çanakkale), peribacaları ve yeraltı şehri (Nevşehir, Niğde), travertenler (Denizli), çay terasları (Rize), Van Gölü, kaleler, antik kentler, han ve çarşı, liman, sanayi bölgesi, maden ocağı. Her haritada bir **gizli oda** bulunur.
- **Battle Royale:** Paraşütle iniş, ganimet, 6 aşamada daralan güvenli bölge, ikmal paketi, 13 silah (yerli MPT-76 ve KNT-76, S686 pompalı, AKM, M416, SCAR-L, AUG, AWM, Kar98K, M24, UZI, Vector, UMP45), yelek, kask, ilk yardım, el bombası. Solo, İkili ve Takım (4 kişi) modları.
- **Yapay zekâ:** 23 bot rakip/takım arkadaşı; görüş hattı kontrolü, bölgeye göre hareket, yere düşen arkadaşı canlandırma, hızlı mesaj komutlarına uyma.
- **Araçlar:** Otomobil, motosiklet, arazi aracı, kamyon, tekne ve helikopter; yakıt ve benzin bidonu. Botlar araç kullanır; takım arkadaşları yolcu olarak biner. Her haritada bir helikopter pisti var.
- **İlerleme (çevrimdışı):** Jeton, mağaza, Kervan Sandığı, 30 seviyeli Battle Pass, günlük/haftalık görevler, dereceli lig (Bronz → Fatih), kişisel rekorlar. Gerçek parayla satın alma yoktur.
- **Silah eklentileri ve kaplamaları:** Kırmızı nokta, 4x dürbün, susturucu, uzatılmış şarjör, dipçik; Nazar, Lale, Çini, Altın Varak gibi kaplamalar.
- **Özgün müzik:** Hicaz makamından esinlenen, darbuka ritimli müzik; ayarlardan açılıp kısılabilir.
- **Türkçe sesli bildirimler:** “Düşman görüldü!”, “Güvenli bölge daralıyor!”, “Zafer bizim!” gibi 40'a yakın bildirim olaylara göre otomatik tetiklenir; hızlı mesaj paneli ile mikrofonsuz gönderilir. Kadın/erkek ses seçimi vardır. Sesler cihazın Türkçe konuşma sentezini kullanır.
- **Performans:** Ekran yenileme hızını ölçer; 30/45/60/90/120 FPS seçeneklerinden yalnızca ekranın desteklediklerini açar. Donanım algılayıp kalite önerir, dinamik çözünürlük ve uzun oturumda otomatik dengeleme yapar. Görüş konisi ve mesafe ayıklama kullanır.
- **Türk kültürü:** Millî bayramlar (23 Nisan, 19 Mayıs, 30 Ağustos, 29 Ekim) ile Ramazan ve Kurban Bayramı tarihlerinde etkinlik kıyafetleri açılır; lobide halay ve zeybek hareketleri.

## Proje yapısı

```
index.html            Giriş sayfası ve arayüz iskeleti
css/stil.css          Arayüz stilleri (masaüstü + mobil)
js/cekirdek.js        Matematik, gürültü, kayıt yardımcıları
js/veri/iller.js      7 bölge, 81 il ve harita özellikleri
js/veri/ilceler.js    Öne çıkan ilçeler (ayrı haritalar)
js/doku.js            Prosedürel blok dokuları ve blok tanımları
js/cizim.js           WebGL çizim katmanı
js/dunya.js           Harita üretimi, blok ağı, ışın izleme
js/gercek.js          Gerçek coğrafya: yükseklik + OpenStreetMap verisi
js/savas.js           Silahlar, eşyalar, fizik, güvenli bölge, parçacıklar
js/ilerleme.js        Jeton, mağaza, Battle Pass, görevler, dereceli lig
js/oyun.js            Oyun döngüsü, oyuncu, yapay zekâ, sahne çizimi
js/ses.js             Ses efektleri ve Türkçe sesli bildirimler
js/performans.js      FPS, yenileme hızı, dinamik çözünürlük
js/arayuz.js          Menüler, HUD, dokunmatik kontroller, etkinlikler
js/ana.js             Açılış
test/duman_testi.py   Otomatik tarayıcı testi
test/gercek_testi.py  Gerçek coğrafya testi (sahte servis yanıtlarıyla)
```

## Test

```bash
pip install playwright && python3 -m playwright install chromium
python3 test/duman_testi.py
```
Test; 81 haritanın hatasız ve birbirinden farklı üretildiğini, maç türlerinin ve Eğitim Alanının başladığını, araçların sürüldüğünü ve uzun bir Battle Royale simülasyonunun çökmeden ilerlediğini kontrol eder, `test/cikti/` klasörüne ekran görüntüleri kaydeder.

## Veri kaynakları

Gerçek coğrafya modu: harita verisi © [OpenStreetMap](https://www.openstreetmap.org/copyright) katkıda bulunanlar (ODbL); konum arama: Nominatim; yükseklik: [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) (AWS Open Data, Mapzen). Bu servislerin kullanım kurallarına uyulmalıdır (Nominatim için yoğun kullanımda kendi sunucunuzu kurun).

## Lisans

MIT — ayrıntılar için `LICENSE`. Silah adları yalnızca tanımlayıcı olarak kullanılmıştır.

## Ekran görüntüleri

| Lobi | Nevşehir — peribacaları |
|---|---|
| ![Lobi](ekran-goruntuleri/lobi.png) | ![Nevşehir](ekran-goruntuleri/nevsehir.png) |
| **Bolu — Mengen ormanı** | |
| ![Bolu](ekran-goruntuleri/bolu-orman.png) | |
| **Ankara** | **Telefon (Trabzon)** |
| ![Ankara](ekran-goruntuleri/ankara.png) | ![Mobil](ekran-goruntuleri/mobil.png) |
