# Geliştirme Durumu — v0.12

> v0.12: Tüm yapılar model; blok olarak çizilen yapı kalmadı (yeraltı odalarının iç duvarları düz taş yüzeydir). Dürbün sistemi (1x–8x), pürüzsüz su düzlemi, dolu gelen silahlar, duvardan geçmeyen mermiler.

> v0.11: Kale, han, Boğaz asma köprüsü ve taş köprü blok yerine model olarak çizilir (çarpışma görünmez gövdeyle). 

> v0.10: Evler (ve sanayi binası) blok yerine gerçek bina modeli olarak çizilir; çarpışma görünmez gövdeyle yapılır. Her silahın ayrı modeli, yerdeki eşyaların gerçek modelleri ve yeni araç modelleri eklendi. 

> v0.9: İnşa sistemi tamamen kaldırıldı (blok kırma/koyma, üretim, sandık, Serbest İnşa). Yerine Eğitim Alanı geldi. Görünüm PUBG Mobile'a yaklaştırıldı: yol şeritleri, kaya modeli peribacaları, model helikopter pisti, 64 px dokular, gökyüzü geçişi, yuvarlak asker ve silah modelleri.

Proje belgesinin 15. maddesi gereği: **hiçbir özellik çalışıyormuş gibi gösterilmez.** Aşağıdaki tablo bu sürümde gerçekte neyin olduğunu gösterir.

Simgeler: ✅ çalışıyor · ⚠️ kısmen / basitleştirilmiş · ❌ yok

## 1. Grafik ve motor
| Özellik | Durum | Not |
|---|---|---|
| Gerçek zamanlı 3B motor | ✅ | Bağımlılıksız WebGL 1; telefonda ve bilgisayarda tarayıcıda çalışır |
| Blok dünyası | ✅ | 160×160×64 blok harita, 16×16 parçalara bölünmüş ağ |
| PUBG tarzı arazi | ✅ | Arazi bloklardan değil tek parça pürüzsüz yüzey ağıyla çizilir (dik yamaçlar kaya dokulu), çatılar eğimli kırma çatı modelleri, çalılar yuvarlak modeller; doğal zemin eğimli ve pürüzsüz çizilir, karakterler/araçlar yamaçları basamaksız izler; arazi üretimi yumuşatıldı; ağaçlar düşük poligonlu modeller (çam, yapraklı, zeytin), kesilebilir. Binalar blok yapıdadır |
| Dokular | ⚠️ | Prosedürel, döşenebilir 64 px yumuşak dokular (gürültü tabanlı); fotoğraf gerçekçiliğinde doku yok |
| Işıklandırma / gölge | ⚠️ | Köşe gölgelendirmesi (ambient occlusion) ve yüz bazlı ışık var; gerçek zamanlı gölge haritası yok |
| Su, ateş, duman, sis, patlama | ⚠️ | Saydam su, parçacıklı patlama/duman, mesafe sisi; yansıma ve dalga yok |
| Dinamik hava | ✅ | Bölgeye göre yağmur, sis, kar, toz; zamanla açılıp kapanır |
| Gece-gündüz döngüsü | ✅ | 8 dakikalık döngü |
| Karakter / silah animasyonu | ⚠️ | Yuvarlak hatlı asker modeli (küre baş, kask, yelek, sırt çantası, silindir kol/bacak): yürüme, yere düşme, paraşüt, selam/halay/zeybek; birinci şahıs silahta geri tepme ve şarjör animasyonu. İskelet animasyonu yok |
| AAA kalite modeller | ❌ | Düşük poligonlu modeller; PUBG Mobile seviyesinde taranmış modeller yok |

## 2. Performans
| Özellik | Durum | Not |
|---|---|---|
| 30/45/60/90/120 FPS | ✅ | Ekranın ölçülen yenileme hızını aşan seçenek kapalıdır; sayaç ölçülen gerçek FPS'i gösterir |
| Donanım algılama | ⚠️ | Çekirdek sayısı, bellek (tarayıcı izin verirse) ve GPU adı okunur; iOS Safari GPU modelini gizler |
| Dinamik çözünürlük | ✅ | FPS düşünce %50'ye kadar iner, toparlanınca yükselir |
| Isınma kontrolü | ⚠️ | Tarayıcı sıcaklık okuyamaz; uzun süreli FPS düşüşünde görüş mesafesi otomatik azaltılır |
| Görüş konisi + mesafe ayıklama | ✅ | |
| LOD, texture streaming, çok çekirdek | ❌ | Harita boyutu bunlara henüz ihtiyaç duymuyor; Web Worker ile üretim yol haritasında |

## 3–4, 13. Türkçe ve seslendirme
| Özellik | Durum | Not |
|---|---|---|
| Tamamen Türkçe arayüz | ✅ | Menü, lobi, envanter, harita, ayarlar, eğitim, maç sonucu |
| Sesli bildirimler | ⚠️ | Tüm bildirim metinleri olaylara bağlı ve çalışıyor; ses, cihazın **Türkçe konuşma sentezi** ile üretilir. **Profesyonel ses kaydı yoktur.** Cihazda Türkçe ses yoksa bildirim yazılı gösterilir |
| Kadın/erkek ses | ⚠️ | Cihazda ilgili ses varsa o seçilir, yoksa perde ayarıyla ayrıştırılır |
| Hızlı mesaj | ✅ | 23 mesaj; İkili/Takım modunda bot arkadaşlar komutlara uyar ve yanıt verir |
| Silah/çevre efektleri | ⚠️ | Web Audio ile sentezlenir; kayıtlı ses dosyası yok |

## 5–7. Harita, kültür, etkinlikler
| Özellik | Durum | Not |
|---|---|---|
| 81 il ayrı ayrı tanımlı | ✅ | Her ilin plakası, bölgesi, özellik listesi ve tanımı var |
| İlçe haritaları | ✅ | 127 öne çıkan ilçe (Akçakoca, Mengen, Ayvalık, Bodrum, Çaykara/Uzungöl, Derinkuyu…) ayrı harita olarak oynanır; arama ile bulunur. Türkiye'deki 973 ilçenin tamamı henüz yok |
| 81 ilin tamamı oynanabilir | ✅ | Her il seçildiğinde kendi haritası üretilir; 81 haritanın birbirinden farklı olduğu testle doğrulanır |
| Gerçek coğrafya (varsayılan açık) | ✅ | Seçilen yerin çevresindeki yaklaşık 8 km × 8 km alan, oyuncunun cihazında indirilen gerçek verilerle kurulur: uydu yükseklik verisi (dağlar, vadiler, kıyı, deniz derinliği), OpenStreetMap köy/mahalle adları ve konumları, yollar, ormanlar ve meyve bahçeleri, dereler, göller, bina yoğunluğuna göre evler. Ölçek: 1 blok ≈ 25–42 m, yükseklik orantılı sıkıştırılır. Binalar birebir kopya değil, gerçek yoğunluğa göre yerleştirilmiş blok evlerdir. İnternet yoksa üretilmiş haritaya geçilir. Not: Bu özellik geliştirme ortamında sahte verilerle test edildi; canlı servislerle ilk deneme oyuncunun cihazında yapılacak |
| Üretilmiş harita (gerçek coğrafya kapalıyken) | ⚠️ | Boğaz, göl, kanyon, peribacası, traverten, çay terası, kale gibi öğeler var; şehirlerin gerçek sokak planı ya da ölçekli arazisi değil |
| Gizli alanlar | ✅ | Her haritada çini döşeli gizli oda ve nadir sandık |
| Bölgesel mimari | ✅ | 7 yapı stili + han/çarşı (kurşun kubbe, çini bant), kale, antik kent, liman, fabrika |
| Bölgesel hava ve senaryo | ⚠️ | Her bölgenin kendi havası ve senaryo açıklaması var; mevsim döngüsü yok |
| Türkçe tabelalar | ⚠️ | Haritada yer adları Türkçe etiketlenir; 3B dünya içinde yazılı tabela yok |
| Özgün müzik | ⚠️ | Hicaz makamından esinlenen, darbuka ritimli prosedürel müzik (Web Audio). Kayıtlı stüdyo müziği değil |
| 23 Nisan / 19 Mayıs / 30 Ağustos / 29 Ekim | ✅ | Tarihe göre otomatik etkinlik bandı ve kıyafet |
| Ramazan ve bayramlar | ✅ | Hicri takvim tarayıcıdan hesaplanır (Ümmü'l-Kurâ); Diyanet takviminden bir gün farklı olabilir |
| Şehir temalı sezonlar, görev koleksiyonları | ❌ | |

## 8. Lobi
| Özellik | Durum | Not |
|---|---|---|
| 3B lobi, karakter döndürme, kıyafet | ✅ | 6 kıyafet (2'si etkinlikle açılır) |
| Emote / dans | ✅ | Selam, halay, zeybek |
| Profil ve istatistik | ✅ | Cihazda yerel olarak saklanır |
| Arkadaş davet, takım kurma, hazır ol | ❌ | Sunucu gerektirir |

## 9–10. Savaş
| Özellik | Durum | Not |
|---|---|---|
| 13 silah, geri tepme, sapma, şarjör, dürbün | ✅ | Yerli MPT-76 ve KNT-76, saçmalı S686 dahil |
| Kafa vuruşu, mesafe düşüşü, zırh | ✅ | |
| Silah kaplaması / eklenti | ✅ | 9 kaplama; 5 eklenti (kırmızı nokta, 4x dürbün, susturucu, uzatılmış şarjör, dipçik) gerçekten silah özelliklerini değiştirir |
| Araçlar | ✅ | Otomobil (sarı taksi dahil), motosiklet, arazi aracı, kamyon, tekne ve helikopter (her haritada pist). Ezme hasarı, araç patlaması, yakıt ve benzin bidonu, motor sesi, üçüncü şahıs kamera. Botlar araçlara binip güvenli bölgeye sürer; oyuncu araca binince takım arkadaşları yolcu olur ve araçtan ateş eder |
| Blok kırma/koyma, kaynak, üretim, sandık | ✅ | 6 üretim tarifi |
| Yapı hasarı | ✅ | El bombası blokları yıkar, mermi camı kırar |

## 11–12, 14. Çevrimiçi, mağaza, altyapı
| Özellik | Durum | Not |
|---|---|---|
| Solo / İkili / Takım | ✅ | **Botlarla, çevrimdışı** |
| Güvenli bölge, ikmal, canlandırma | ✅ | PUBG'deki gibi 8 aşamalı bölge; süre haritaya göre ölçeklenir |
| Haritaya göre süre ve boyut | ✅ | İlçe: 448×448 m, ~15 dk, 40 oyuncu · Orta il: 576×576 m, ~22 dk, 52 oyuncu · Büyük il (İstanbul, Ankara, İzmir…): 768×768 m, ~28 dk, 64 oyuncu. Parçalar görüş mesafesine göre akışla yüklenir |
| Uçaktan atlama | ✅ | Uçak haritayı rastgele bir rotada geçer; oyuncu istediği anda atlar, takım arkadaşları birlikte atlar, botlar rota boyunca dağılır |
| 100 oyunculu gerçek çok oyunculu | ❌ | Maç başına haritaya göre 32–60 katılımcı (1 oyuncu + botlar) |
| Eşleştirme, özel oda, arkadaş, klan, sesli sohbet | ❌ | |
| Hile önleme, sunucu doğrulama, çevrimiçi liderlik | ❌ | Kişisel rekor tablosu var (yerel) |
| Hesap sistemi, veritabanı | ❌ | Yalnızca tarayıcıda yerel kayıt |
| Mağaza, jeton, sandık, Battle Pass | ✅ | Çevrimdışı ve cihazda saklanır: jeton oynayarak kazanılır; kıyafet/kaplama mağazası, Kervan Sandığı (ihtimaller gösterilir), 30 seviyeli ücretsiz + premium Pass |
| Günlük / haftalık görevler | ✅ | Her gün 3, her hafta 3 görev; maç sonunda ilerler |
| Dereceli | ✅ | Bronz'dan Fatih'e 6 lig, RP sistemi; dereceli modda botlar daha isabetli (yerel, sunucusuz) |
| Gerçek parayla ödeme | ❌ | Ödeme şirketi ve şirket hesabı gerektirir |
| Android / iOS | ⚠️ | Tarayıcıdan ve “Ana ekrana ekle” ile tam ekran; mağaza uygulaması paketi yok |
| Dokunmatik + klavye/fare | ✅ | |
| Mobil uyarlama | ✅ | Dikey/yatay düzen, düğme boyutu, sol ateş düğmesi, otomatik ateş, jiroskopla nişan, titreşim (Android), tam ekran (Android) ve “Ana Ekrana Ekle” ipucu (iPhone); telefonlarda kalite en fazla Orta önerilir |
| Otomatik test | ✅ | `test/duman_testi.py` |

## Yol haritası (önerilen sıra)
1. **Varlık kalitesi:** Kayıtlı profesyonel Türkçe ses dosyaları (`assets/ses/erkek|kadin/<anahtar>.ogg` olarak bağlanacak şekilde `ses.js` genişletilecek), özgün müzik, yüksek çözünürlüklü doku paketi.
2. **Araçlar:** Botların helikopter ve tekne kullanması.
3. **Büyük haritalar:** Web Worker ile parça üretimi, parça akışı (streaming), LOD; 512×512 ve üzeri haritalar.
4. **Çevrimiçi:** Yetkili (authoritative) oyun sunucusu (ör. Node.js + WebSocket), eşleştirme, hesap ve veritabanı, sunucu taraflı vuruş doğrulama.
5. **Gerçek ödeme:** Mağaza ve Battle Pass hazır; gerçek para için önce sunucu, hesap ve ödeme şirketi entegrasyonu gerekir.
6. **Motor geçişi (isteğe bağlı):** AAA hedefi için Unity veya Unreal'a taşıma; harita üretim kuralları ve 81 il verisi doğrudan aktarılabilir.
