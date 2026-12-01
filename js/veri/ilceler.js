'use strict';
// Öne çıkan ilçeler: her biri il haritasından farklı, kendi özellikleriyle üretilen ayrı bir haritadır.
// Biçim: plaka -> [[ilçe adı, [harita özellikleri], kısa tanım], ...]
BB.ILCELER = {
  1: [['Kozan', ['kale', 'dag'], 'Kozan Kalesi ve Toros eteği'], ['Karataş', ['sahil', 'ova'], 'Akdeniz kıyısı ve sahil köyleri'], ['Ceyhan', ['nehir', 'ova'], 'Ceyhan Nehri ve verimli ova']],
  2: [['Kâhta', ['antik', 'dag', 'gol'], 'Nemrut Dağı yolu ve baraj gölü']],
  3: [['Sandıklı', ['ova', 'koy'], 'Kaplıcalar ve geniş ova'], ['Dinar', ['ova', 'nehir'], 'Ova ve su kaynakları']],
  4: [['Doğubayazıt', ['dag', 'kale', 'karli'], 'İshak Paşa Sarayı ve Ağrı Dağı eteği']],
  5: [['Merzifon', ['ova', 'sehir'], 'Geniş ova ve tarihî çarşı']],
  6: [['Beypazarı', ['koy', 'kanyon'], 'Tarihî konaklar ve vadiler'], ['Polatlı', ['ova', 'antik'], 'Gordion antik kenti ve ova'], ['Kızılcahamam', ['orman', 'dag'], 'Soğuksu ormanları ve kaplıcalar']],
  7: [['Alanya', ['sahil', 'kale', 'sehir'], 'Alanya Kalesi ve plajlar'], ['Kaş', ['yarimada', 'antik'], 'Koylar ve antik tiyatro'], ['Manavgat', ['sahil', 'nehir', 'antik'], 'Manavgat Şelalesi ve Side antik kenti'], ['Kemer', ['sahil', 'dag', 'orman'], 'Toroslar denize iniyor']],
  8: [['Hopa', ['sahil', 'dag', 'cay'], 'Karadeniz kıyısı ve çay bahçeleri'], ['Şavşat', ['orman', 'gol', 'dag'], 'Karagöl ve ahşap köyler'], ['Yusufeli', ['kanyon', 'nehir', 'dag'], 'Çoruh vadisi']],
  9: [['Kuşadası', ['sahil', 'liman', 'sehir'], 'Liman ve tatil kıyıları'], ['Didim', ['sahil', 'antik'], 'Apollon Tapınağı ve plajlar']],
  10: [['Ayvalık', ['sahil', 'zeytin', 'sehir'], 'Taş evler, zeytinlikler ve adalar'], ['Edremit', ['zeytin', 'dag', 'sahil'], 'Kaz Dağları ve körfez'], ['Bandırma', ['liman', 'sanayi', 'sahil'], 'Liman şehri ve sanayi']],
  11: [['Söğüt', ['koy', 'orman'], 'Tarihî kasaba ve köyler']],
  13: [['Ahlat', ['gol', 'antik'], 'Selçuklu mezar taşları ve Van Gölü kıyısı'], ['Tatvan', ['gol', 'dag', 'liman'], 'Nemrut kalderası ve iskele']],
  14: [['Mengen', ['orman', 'koy'], 'Aşçılar diyarı ve ormanlar'], ['Mudurnu', ['koy', 'orman'], 'Tarihî ahşap evler'], ['Göynük', ['koy', 'orman', 'gol'], 'Ahşap evler ve Çubuk Gölü'], ['Gerede', ['ova', 'dag'], 'Yayla ve geçit yolu']],
  15: [['Ağlasun', ['antik', 'dag'], 'Sagalassos antik kenti']],
  16: [['İznik', ['gol', 'antik', 'kale'], 'İznik Gölü, surlar ve çini'], ['Mudanya', ['sahil', 'liman'], 'Marmara kıyısı'], ['İnegöl', ['ova', 'sanayi'], 'Ova ve mobilya sanayisi']],
  17: [['Gelibolu', ['yarimada', 'orman', 'liman'], 'Tarihî yarımada ve kıyılar'], ['Bozcaada', ['yarimada', 'kale'], 'Ada, kale ve bağlar'], ['Ayvacık', ['sahil', 'antik', 'zeytin'], 'Assos antik kenti']],
  18: [['Ilgaz', ['dag', 'orman', 'kar'], 'Ilgaz Dağı ve kayak merkezi']],
  19: [['Boğazkale', ['antik', 'dag'], 'Hitit başkenti Hattuşa']],
  20: [['Buldan', ['koy', 'dag'], 'Dokuma evleri ve dağ yamaçları']],
  21: [['Eğil', ['kale', 'gol'], 'Eğil Kalesi ve baraj gölü']],
  22: [['Enez', ['sahil', 'kale', 'nehir'], 'Enez Kalesi ve Meriç deltası'], ['Keşan', ['ova', 'sehir'], 'Trakya ovası']],
  23: [['Keban', ['gol', 'dag'], 'Keban Barajı gölü']],
  24: [['Kemaliye', ['kanyon', 'nehir', 'koy'], 'Karanlık Kanyon ve taş yol']],
  25: [['Tortum', ['dag', 'gol', 'kanyon'], 'Tortum Şelalesi ve gölü']],
  26: [['Sivrihisar', ['kale', 'ova'], 'Kayalık tepeler ve kale']],
  27: [['Nizip', ['nehir', 'antik'], 'Fırat kıyısı ve Zeugma']],
  28: [['Tirebolu', ['sahil', 'kale', 'findik'], 'Kıyı kalesi ve fındık bahçeleri']],
  29: [['Torul', ['kanyon', 'kale'], 'Torul Kalesi ve vadi']],
  30: [['Yüksekova', ['ova', 'dag', 'karli'], 'Yüksek ova ve karlı dağlar']],
  31: [['İskenderun', ['sahil', 'liman', 'sehir'], 'Körfez ve liman'], ['Samandağ', ['sahil', 'ova'], 'Uzun kumsal ve ova']],
  32: [['Eğirdir', ['gol', 'kale', 'dag'], 'Göl kıyısında yarımada kasabası']],
  33: [['Silifke', ['sahil', 'kale', 'nehir'], 'Göksu deltası ve kale'], ['Tarsus', ['sehir', 'antik', 'ova'], 'Tarihî şehir ve şelale'], ['Anamur', ['sahil', 'kale'], 'Mamure Kalesi ve muz bahçeleri']],
  34: [['Şile', ['sahil', 'orman'], 'Karadeniz kıyısı ve fener'], ['Adalar', ['yarimada', 'orman'], 'Ahşap köşkler ve çam ormanları'], ['Beykoz', ['bogaz', 'orman'], 'Boğaz kıyısı ve korular'], ['Silivri', ['sahil', 'ova'], 'Marmara kıyısı ve ova']],
  35: [['Çeşme', ['yarimada', 'kale'], 'Çeşme Kalesi ve rüzgârlı koylar'], ['Selçuk', ['antik', 'ova'], 'Efes antik kenti'], ['Foça', ['sahil', 'kale', 'liman'], 'Kıyı kalesi ve liman'], ['Bergama', ['antik', 'kale', 'dag'], 'Bergama akropolü']],
  36: [['Sarıkamış', ['orman', 'karli', 'dag'], 'Sarıçam ormanları ve kayak']],
  37: [['İnebolu', ['sahil', 'liman'], 'Liman kasabası'], ['Pınarbaşı', ['kanyon', 'orman'], 'Valla ve Horma kanyonları']],
  38: [['Yahyalı', ['kanyon', 'dag'], 'Kapuzbaşı şelaleleri']],
  39: [['Demirköy', ['sahil', 'orman', 'gol'], 'İğneada longoz ormanları'], ['Vize', ['antik', 'orman'], 'Tarihî kasaba ve ormanlar']],
  40: [['Kaman', ['ova', 'antik'], 'Kalehöyük kazı alanı']],
  41: [['Kartepe', ['dag', 'orman', 'kar'], 'Kayak merkezi ve ormanlar'], ['Gebze', ['sanayi', 'sehir'], 'Sanayi şehri']],
  42: [['Beyşehir', ['gol', 'antik'], 'Beyşehir Gölü ve tarihî yapılar'], ['Akşehir', ['gol', 'dag'], 'Nasreddin Hoca’nın şehri'], ['Çumra', ['antik', 'ova'], 'Çatalhöyük']],
  43: [['Çavdarhisar', ['antik', 'ova'], 'Aizanoi antik kenti']],
  44: [['Darende', ['kanyon', 'nehir'], 'Tohma Kanyonu']],
  45: [['Kula', ['dag', 'koy'], 'Volkanik arazi ve tarihî evler']],
  46: [['Elbistan', ['ova', 'sanayi'], 'Geniş ova']],
  47: [['Midyat', ['tasyamac', 'kale', 'antik'], 'Taş konaklar ve telkari']],
  48: [['Bodrum', ['yarimada', 'kale'], 'Bodrum Kalesi ve koylar'], ['Marmaris', ['sahil', 'orman', 'liman'], 'Koy, çam ormanı ve liman'], ['Fethiye', ['sahil', 'antik', 'dag'], 'Ölüdeniz ve kaya mezarları'], ['Datça', ['yarimada', 'zeytin'], 'Dar yarımada ve zeytinlikler'], ['Ortaca', ['sahil', 'nehir', 'antik'], 'Dalyan kanalı ve kaya mezarları']],
  49: [['Malazgirt', ['ova', 'kale'], 'Malazgirt Ovası ve kale']],
  50: [['Ürgüp', ['peribacasi', 'koy'], 'Peribacaları ve taş evler'], ['Avanos', ['peribacasi', 'nehir'], 'Kızılırmak kıyısı ve çömlekçiler'], ['Derinkuyu', ['yeralti', 'ova'], 'Derin yeraltı şehri']],
  51: [['Çamardı', ['dag', 'kanyon', 'karli'], 'Aladağlar ve Demirkazık']],
  52: [['Ünye', ['sahil', 'kale', 'findik'], 'Kıyı ve Ünye Kalesi']],
  53: [['Çamlıhemşin', ['dag', 'orman', 'cay', 'nehir'], 'Fırtına Vadisi ve yaylalar'], ['Ardeşen', ['sahil', 'cay'], 'Çay bahçeleri ve sahil']],
  54: [['Sapanca', ['gol', 'orman'], 'Sapanca Gölü kıyısı'], ['Karasu', ['sahil', 'orman'], 'Karadeniz kumsalları']],
  55: [['Bafra', ['ova', 'nehir', 'sahil'], 'Kızılırmak deltası'], ['Çarşamba', ['ova', 'nehir'], 'Yeşilırmak ovası']],
  57: [['Gerze', ['sahil', 'liman'], 'Küçük liman kasabası']],
  58: [['Divriği', ['kale', 'dag', 'antik'], 'Tarihî taş işçiliği ve kale']],
  59: [['Şarköy', ['sahil', 'koy'], 'Bağlar ve kıyı'], ['Çorlu', ['sanayi', 'sehir'], 'Sanayi şehri']],
  60: [['Zile', ['kale', 'ova'], 'Zile Kalesi ve ova'], ['Niksar', ['kale', 'nehir'], 'Niksar Kalesi ve Kelkit Çayı']],
  61: [['Çaykara', ['gol', 'dag', 'orman'], 'Uzungöl ve yaylalar'], ['Maçka', ['dag', 'orman'], 'Altındere Vadisi ve ormanlar'], ['Akçaabat', ['sahil', 'sehir'], 'Kıyı şehri']],
  62: [['Ovacık', ['dag', 'nehir', 'orman'], 'Munzur gözeleri']],
  63: [['Harran', ['ova', 'antik'], 'Kümbet evler ve antik kalıntılar'], ['Halfeti', ['gol', 'nehir', 'koy'], 'Sular altındaki köy ve Fırat']],
  65: [['Erciş', ['gol', 'ova'], 'Van Gölü kuzeyi'], ['Gevaş', ['gol', 'antik'], 'Akdamar Adası karşısı']],
  67: [['Ereğli', ['sahil', 'sanayi', 'liman'], 'Liman ve demir-çelik']],
  68: [['Güzelyurt', ['peribacasi', 'yeralti', 'kanyon'], 'Ihlara Vadisi ve kaya oyma yapılar']],
  70: [['Ermenek', ['kanyon', 'dag', 'gol'], 'Baraj gölü ve dağ kasabası']],
  72: [['Hasankeyf', ['nehir', 'antik', 'kanyon'], 'Dicle kıyısında tarihî kasaba']],
  73: [['Cizre', ['nehir', 'ova'], 'Dicle kıyısı']],
  74: [['Amasra', ['yarimada', 'kale'], 'Amasra Kalesi ve koylar']],
  75: [['Çıldır', ['gol', 'karli'], 'Çıldır Gölü']],
  76: [['Tuzluca', ['ova', 'dag', 'yeralti'], 'Tuz mağaraları']],
  77: [['Termal', ['orman', 'dag'], 'Kaplıcalar ve ormanlık vadiler'], ['Çınarcık', ['sahil'], 'Marmara kıyısı']],
  78: [['Safranbolu', ['koy', 'kanyon'], 'Tarihî Safranbolu konakları']],
  80: [['Kadirli', ['ova', 'antik'], 'Karatepe-Aslantaş açık hava müzesi']],
  81: [['Akçakoca', ['sahil', 'findik', 'orman'], 'Fındık bahçeleri, sahil ve şelaleler'], ['Yığılca', ['orman', 'dag'], 'Sık ormanlar']]
};
BB.ILCE_SAYISI = Object.values(BB.ILCELER).reduce((t, l) => t + l.length, 0);

// Harita ölçüsü (PUBG'deki gibi haritaya göre boyut, süre ve oyuncu sayısı)
BB.BUYUK_IL = [34, 6, 35, 42, 25, 58, 16, 7, 1, 27, 21, 65, 38, 33, 61, 55];
BB.haritaOlcu = function (kayit) {
  // 1 birim = 1 m. PUBG Mobile ölçeğine yakın: Livik ~2 km, Sanhok ~4 km (tarayıcı/telefon sınırları içinde)
  if (kayit.il[4]) return { S: 448, dk: 15, oyuncu: 40, tip: 'Küçük harita' };
  if (BB.BUYUK_IL.includes(kayit.il[0])) return { S: 768, dk: 28, oyuncu: 64, tip: 'Büyük harita' };
  return { S: 576, dk: 22, oyuncu: 52, tip: 'Orta harita' };
};
// Harita anahtarı: il merkezi için yalnızca plaka, ilçe için plaka + ilçe adı
BB.haritaBul = function (plaka, ilce) {
  const k = BB.IL[plaka]; if (!k) return null;
  if (!ilce) return { il: k.il, bolge: k.bolge, ad: k.il[1], tamAd: k.il[1] };
  const x = (BB.ILCELER[plaka] || []).find(i => i[0] === ilce);
  if (!x) return { il: k.il, bolge: k.bolge, ad: k.il[1], tamAd: k.il[1] };
  return { il: [plaka, x[0], x[1], x[2], k.il[1]], bolge: k.bolge, ad: x[0], tamAd: x[0] + ', ' + k.il[1] };
};
