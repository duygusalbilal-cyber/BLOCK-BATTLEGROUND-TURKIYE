'use strict';
// Türkiye'nin 7 coğrafi bölgesi ve 81 ili.
// Her il: [plaka, ad, [harita özellikleri], kısa tanım]
// Özellikler harita üreticisinde (dunya.js) gerçek arazi/yapı farklarına dönüşür:
// sahil, yarimada, bogaz, gol, nehir, kanyon, dag, ova, orman, karli, kar, kale, sehir, koy,
// antik, sanayi, liman, peribacasi, yeralti, traverten, cay, findik, zeytin, meyve, tasyamac
BB.BOLGELER = [
  {
    id: 'marmara', ad: 'Marmara', renk: '#2f7fc1',
    profil: { taban: 19, genlik: 15, olcek: 0.018, yuzey: 'cimen', agac: 'yaprakli', agacYog: 0.010, stil: 'tugla', hava: 'yagmur', karEsik: 99 },
    senaryo: 'Yağmurlu hava, kıyı çatışmaları ve yoğun yapılaşma.',
    iller: [
      [34, 'İstanbul', ['bogaz', 'sehir', 'kale'], 'Boğaz, köprü, sur kalıntıları ve yoğun şehir dokusu'],
      [22, 'Edirne', ['ova', 'nehir', 'koy'], 'Meriç kıyısı ve geniş Trakya ovası'],
      [39, 'Kırklareli', ['orman', 'dag', 'koy'], 'Istranca ormanları ve sınır köyleri'],
      [59, 'Tekirdağ', ['sahil', 'ova'], 'Marmara kıyısı ve bağlar'],
      [17, 'Çanakkale', ['bogaz', 'antik', 'koy'], 'Boğaz kıyıları, köprü ve antik kent kalıntıları'],
      [10, 'Balıkesir', ['sahil', 'zeytin', 'orman'], 'Kaz Dağları eteği ve zeytinlikler'],
      [16, 'Bursa', ['dag', 'kar', 'sehir'], 'Uludağ yamaçları ve tarihî şehir'],
      [77, 'Yalova', ['sahil', 'orman'], 'Kaplıca vadileri ve kıyı şeridi'],
      [41, 'Kocaeli', ['sahil', 'sanayi', 'liman'], 'Körfez, sanayi bölgesi ve limanlar'],
      [54, 'Sakarya', ['nehir', 'orman', 'gol'], 'Sakarya Nehri ve Sapanca Gölü'],
      [11, 'Bilecik', ['kanyon', 'koy'], 'Dar vadiler ve Söğüt çevresi köyleri']
    ]
  },
  {
    id: 'karadeniz', ad: 'Karadeniz', renk: '#2e7d4f',
    profil: { taban: 22, genlik: 22, olcek: 0.024, yuzey: 'cimen', agac: 'kozalakli', agacYog: 0.022, stil: 'ahsap', hava: 'sis', karEsik: 44 },
    senaryo: 'Yoğun sis görüşü kısaltır; yakın mesafe çatışmaları öne çıkar.',
    iller: [
      [61, 'Trabzon', ['sahil', 'dag', 'kale'], 'Kıyı şeridi, yamaçlar ve kale surları'],
      [53, 'Rize', ['cay', 'dag', 'sahil'], 'Teraslı çay bahçeleri ve yaylalar'],
      [8, 'Artvin', ['kanyon', 'dag', 'orman'], 'Çoruh vadisi ve dik yamaçlar'],
      [28, 'Giresun', ['sahil', 'findik', 'orman'], 'Fındık bahçeleri ve sahil'],
      [52, 'Ordu', ['sahil', 'dag', 'findik'], 'Boztepe yamaçları ve sahil şeridi'],
      [55, 'Samsun', ['sahil', 'ova', 'liman'], 'Bafra ve Çarşamba ovaları, liman'],
      [57, 'Sinop', ['yarimada', 'kale', 'liman'], 'Yarımada, kale ve doğal liman'],
      [37, 'Kastamonu', ['orman', 'kanyon', 'kale'], 'Kanyonlar, kale ve ormanlar'],
      [74, 'Bartın', ['sahil', 'orman', 'nehir'], 'Amasra koyları ve Bartın Çayı'],
      [67, 'Zonguldak', ['sahil', 'sanayi', 'yeralti'], 'Maden ocakları ve kıyı sanayisi'],
      [78, 'Karabük', ['sanayi', 'koy', 'dag'], 'Demir-çelik sanayisi ve Safranbolu evleri'],
      [81, 'Düzce', ['orman', 'ova'], 'Ova ve sık ormanlar'],
      [14, 'Bolu', ['orman', 'gol', 'dag'], 'Abant Gölü ve sık ormanlar'],
      [5, 'Amasya', ['nehir', 'kanyon', 'kale'], 'Yeşilırmak vadisi ve kaya mezarları'],
      [60, 'Tokat', ['nehir', 'kale', 'koy'], 'Yeşilırmak kıyısı ve tarihî kale'],
      [19, 'Çorum', ['ova', 'antik'], 'Hitit kalıntıları ve geniş ova'],
      [29, 'Gümüşhane', ['dag', 'kanyon', 'yeralti'], 'Dağ geçitleri ve mağaralar'],
      [69, 'Bayburt', ['dag', 'kale', 'kar'], 'Yüksek yaylalar ve Bayburt Kalesi']
    ]
  },
  {
    id: 'icanadolu', ad: 'İç Anadolu', renk: '#c99a3b',
    profil: { taban: 22, genlik: 9, olcek: 0.012, yuzey: 'kuruot', agac: 'yaprakli', agacYog: 0.003, stil: 'kerpic', hava: 'toz', karEsik: 99 },
    senaryo: 'Geniş açık alanlar; uzun menzilli silahlar ve siper inşası belirleyici.',
    iller: [
      [6, 'Ankara', ['sehir', 'kale', 'ova'], 'Başkent, Ankara Kalesi ve geniş bozkır'],
      [42, 'Konya', ['ova', 'sehir'], 'Uçsuz bucaksız ova ve tarihî şehir'],
      [38, 'Kayseri', ['dag', 'kar', 'sehir'], 'Erciyes eteği ve şehir'],
      [26, 'Eskişehir', ['nehir', 'sehir'], 'Porsuk Çayı ve modern şehir'],
      [58, 'Sivas', ['ova', 'kar', 'kale'], 'Yüksek ova, sert kış ve tarihî yapılar'],
      [66, 'Yozgat', ['orman', 'koy'], 'Çamlık ve bozkır köyleri'],
      [71, 'Kırıkkale', ['nehir', 'sanayi'], 'Kızılırmak kıyısı ve sanayi'],
      [40, 'Kırşehir', ['ova', 'koy'], 'Bozkır ve kerpiç köyler'],
      [50, 'Nevşehir', ['peribacasi', 'yeralti'], 'Kapadokya peribacaları ve yeraltı şehri'],
      [51, 'Niğde', ['peribacasi', 'dag', 'yeralti'], 'Aladağlar ve yeraltı şehirleri'],
      [68, 'Aksaray', ['kanyon', 'dag'], 'Ihlara Vadisi ve Hasandağı'],
      [70, 'Karaman', ['ova', 'kale', 'koy'], 'Karaman Kalesi ve ova'],
      [18, 'Çankırı', ['yeralti', 'kanyon'], 'Tuz mağaraları ve kayalık yamaçlar']
    ]
  },
  {
    id: 'ege', ad: 'Ege', renk: '#2aa6b8',
    profil: { taban: 19, genlik: 16, olcek: 0.02, yuzey: 'cimen', agac: 'zeytin', agacYog: 0.012, stil: 'beyaz', hava: 'acik', karEsik: 99 },
    senaryo: 'Açık hava ve uzun görüş mesafesi; zeytinlikler arasında gizlenme.',
    iller: [
      [35, 'İzmir', ['sahil', 'sehir', 'liman'], 'Körfez, kordon ve liman'],
      [45, 'Manisa', ['dag', 'ova'], 'Spil Dağı ve Gediz ovası'],
      [9, 'Aydın', ['zeytin', 'antik', 'ova'], 'Zeytinlikler ve antik kentler'],
      [20, 'Denizli', ['traverten', 'antik'], 'Pamukkale travertenleri ve antik kent'],
      [48, 'Muğla', ['yarimada', 'orman'], 'Koylar, yarımadalar ve çam ormanları'],
      [64, 'Uşak', ['kanyon', 'ova'], 'Ulubey Kanyonu ve ova'],
      [43, 'Kütahya', ['dag', 'antik', 'sanayi'], 'Çini atölyeleri ve antik kent'],
      [3, 'Afyonkarahisar', ['kale', 'ova'], 'Kayalık tepedeki kale ve ova']
    ]
  },
  {
    id: 'akdeniz', ad: 'Akdeniz', renk: '#e07a2f',
    profil: { taban: 19, genlik: 20, olcek: 0.02, yuzey: 'cimen', agac: 'kozalakli', agacYog: 0.010, stil: 'beyaz', hava: 'acik', karEsik: 46 },
    senaryo: 'Sahil ile dağ arasında hızlı yükseklik değişimi; hâkim tepeler değerli.',
    iller: [
      [7, 'Antalya', ['sahil', 'dag', 'antik'], 'Falezler, Toroslar ve antik limanlar'],
      [33, 'Mersin', ['sahil', 'liman', 'ova'], 'Liman şehri ve narenciye bahçeleri'],
      [1, 'Adana', ['ova', 'nehir', 'sehir'], 'Çukurova ve Seyhan Nehri'],
      [31, 'Hatay', ['dag', 'sehir', 'antik'], 'Amanos Dağları ve tarihî sokaklar'],
      [46, 'Kahramanmaraş', ['dag', 'kale'], 'Dağlık yamaçlar ve kale'],
      [80, 'Osmaniye', ['ova', 'dag', 'kale'], 'Ova ve Toprakkale'],
      [15, 'Burdur', ['gol', 'dag'], 'Burdur Gölü ve kayalık tepeler'],
      [32, 'Isparta', ['gol', 'dag', 'orman'], 'Eğirdir Gölü ve gül bahçeleri']
    ]
  },
  {
    id: 'doguanadolu', ad: 'Doğu Anadolu', renk: '#7a5cc4',
    profil: { taban: 26, genlik: 22, olcek: 0.016, yuzey: 'cimen', agac: 'kozalakli', agacYog: 0.004, stil: 'tas_dogu', hava: 'kar', karEsik: 36 },
    senaryo: 'Kar fırtınası ve yüksek dağlar; görüş azalır, sığınak önem kazanır.',
    iller: [
      [25, 'Erzurum', ['dag', 'karli', 'kale'], 'Palandöken, karlı yamaçlar ve kale'],
      [24, 'Erzincan', ['ova', 'dag', 'kanyon'], 'Kemaliye kanyonu ve ova'],
      [36, 'Kars', ['karli', 'kale', 'antik'], 'Kars Kalesi ve Ani harabeleri'],
      [75, 'Ardahan', ['karli', 'ova', 'gol'], 'Çıldır Gölü ve yüksek yaylalar'],
      [76, 'Iğdır', ['ova', 'dag'], 'Ova ve Ağrı Dağı manzarası'],
      [4, 'Ağrı', ['dag', 'karli'], 'Ağrı Dağı eteği ve karlı zirveler'],
      [65, 'Van', ['gol', 'kale'], 'Van Gölü ve Van Kalesi'],
      [13, 'Bitlis', ['dag', 'kanyon', 'kale'], 'Dar vadiler ve tarihî kale'],
      [49, 'Muş', ['ova', 'karli'], 'Muş Ovası ve sert kış'],
      [12, 'Bingöl', ['dag', 'gol', 'orman'], 'Dağ gölleri ve ormanlık yamaçlar'],
      [62, 'Tunceli', ['kanyon', 'nehir', 'orman'], 'Munzur Vadisi ve ormanlar'],
      [23, 'Elazığ', ['gol', 'kale', 'dag'], 'Hazar Gölü ve Harput Kalesi'],
      [44, 'Malatya', ['ova', 'meyve'], 'Kayısı bahçeleri ve ova'],
      [30, 'Hakkâri', ['dag', 'kanyon', 'karli'], 'Cilo Dağları ve derin vadiler']
    ]
  },
  {
    id: 'guneydogu', ad: 'Güneydoğu Anadolu', renk: '#b5523b',
    profil: { taban: 20, genlik: 9, olcek: 0.014, yuzey: 'kuru', agac: 'zeytin', agacYog: 0.003, stil: 'tas_gd', hava: 'toz', karEsik: 99 },
    senaryo: 'Sıcak ve tozlu ova; taş mimari güçlü siper sağlar.',
    iller: [
      [27, 'Gaziantep', ['sehir', 'kale', 'antik'], 'Gaziantep Kalesi ve Zeugma çevresi'],
      [63, 'Şanlıurfa', ['ova', 'antik', 'gol'], 'Harran ovası, Balıklıgöl ve antik tepeler'],
      [21, 'Diyarbakır', ['kale', 'nehir', 'sehir'], 'Tarihî surlar ve Dicle kıyısı'],
      [47, 'Mardin', ['kale', 'dag', 'tasyamac'], 'Yamaçta taş evler ve Mezopotamya manzarası'],
      [72, 'Batman', ['nehir', 'sanayi', 'antik'], 'Hasankeyf ve Dicle'],
      [56, 'Siirt', ['dag', 'nehir'], 'Botan vadisi ve dağlar'],
      [73, 'Şırnak', ['dag', 'kanyon'], 'Cudi Dağı ve sarp vadiler'],
      [79, 'Kilis', ['ova', 'zeytin'], 'Zeytinlikler ve sınır ovası'],
      [2, 'Adıyaman', ['dag', 'antik', 'gol'], 'Nemrut Dağı ve baraj gölü kıyısı']
    ]
  }
];

// Hızlı erişim: plaka -> {il, bolge}
BB.IL = {};
BB.BOLGELER.forEach(b => b.iller.forEach(il => { BB.IL[il[0]] = { il, bolge: b }; }));
BB.IL_SAYISI = Object.keys(BB.IL).length; // 81 olmalı

// Haritada özel adla gösterilen yeraltı alanları
BB.YERALTI_ADI = { 50: 'Yeraltı Şehri', 51: 'Yeraltı Şehri', 67: 'Maden Ocağı', 18: 'Tuz Mağarası', 29: 'Mağara' };
BB.KOPRU_ADI = { 34: 'Boğaz Köprüsü', 17: '1915 Çanakkale Köprüsü' };
