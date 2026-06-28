// Content lives in code for the MVP (no CMS yet). The schema is deliberately
// category-agnostic: nothing here is law-specific except the values, so adding
// "Medicine" or "Software Engineering" later is pure data, not code.
//
// Question schema:
//   id, category, topic, difficulty (1-3), tags[], prompt, choices[], answer (index), explanation

export const CATEGORIES = [
  { id: 'law', name: 'Hukuk', emoji: '⚖️', tagline: 'Türk hukuku', active: true },
  { id: 'general', name: 'Genel Kültür', emoji: '🌍', tagline: 'Karışık sorular', active: true }
  // Future verticals (medicine, tus, kpss, software, ...) plug in here with no
  // engine changes — see PRD §1 "generic social learning platform".
];

export const QUESTIONS = [
  // --- Anayasa Hukuku ---
  {
    id: 'law-001', category: 'law', topic: 'Anayasa Hukuku', difficulty: 1,
    tags: ['anayasa', 'temel haklar'],
    prompt: '1982 Anayasası’na göre egemenlik kayıtsız şartsız kime aittir?',
    choices: ['Cumhurbaşkanına', 'Millete', 'TBMM’ye', 'Anayasa Mahkemesine'],
    answer: 1,
    explanation: 'Anayasa md. 6: “Egemenlik, kayıtsız şartsız Milletindir.” Millet bu yetkisini yetkili organları eliyle kullanır.'
  },
  {
    id: 'law-002', category: 'law', topic: 'Anayasa Hukuku', difficulty: 2,
    tags: ['anayasa', 'yargı'],
    prompt: 'Anayasa Mahkemesi’ne bireysel başvuru yolu Türk hukukuna hangi yıl girmiştir?',
    choices: ['2004', '2010', '2017', '1982'],
    answer: 1,
    explanation: '2010 Anayasa değişikliği ile bireysel başvuru kabul edilmiş, fiilen başvurular 23 Eylül 2012’den itibaren alınmaya başlanmıştır.'
  },
  {
    id: 'law-003', category: 'law', topic: 'Anayasa Hukuku', difficulty: 3,
    tags: ['anayasa', 'temel haklar'],
    prompt: 'Temel hak ve hürriyetlerin sınırlanmasında “ölçülülük ilkesi” aşağıdakilerden hangisini kapsamaz?',
    choices: ['Elverişlilik', 'Gereklilik', 'Orantılılık', 'Geriye yürümezlik'],
    answer: 3,
    explanation: 'Ölçülülük; elverişlilik, gereklilik ve orantılılık alt ilkelerinden oluşur. Geriye yürümezlik ayrı bir ilkedir.'
  },

  // --- Medeni Hukuk ---
  {
    id: 'law-004', category: 'law', topic: 'Medeni Hukuk', difficulty: 1,
    tags: ['kişiler hukuku'],
    prompt: 'Türk Medeni Kanunu’na göre kişilik ne zaman sona erer?',
    choices: ['18 yaşın doldurulmasıyla', 'Ölümle', 'Vesayet altına alınmayla', 'Gaiplik kararıyla'],
    answer: 1,
    explanation: 'TMK md. 28: Kişilik, çocuğun sağ olarak tamamıyla doğduğu anda başlar ve ölümle sona erer.'
  },
  {
    id: 'law-005', category: 'law', topic: 'Medeni Hukuk', difficulty: 2,
    tags: ['aile hukuku'],
    prompt: 'TMK’ya göre yasal mal rejimi aşağıdakilerden hangisidir?',
    choices: ['Mal ayrılığı', 'Edinilmiş mallara katılma', 'Mal ortaklığı', 'Paylaşmalı mal ayrılığı'],
    answer: 1,
    explanation: 'TMK md. 202: Eşler arasındaki yasal mal rejimi edinilmiş mallara katılma rejimidir. Diğerleri sözleşmeyle seçilebilen rejimlerdir.'
  },
  {
    id: 'law-006', category: 'law', topic: 'Medeni Hukuk', difficulty: 2,
    tags: ['kişiler hukuku', 'ehliyet'],
    prompt: 'Ayırt etme gücüne sahip ve kısıtlı olmayan bir ergin için hangi ifade doğrudur?',
    choices: ['Sınırlı ehliyetsizdir', 'Tam ehliyetlidir', 'Tam ehliyetsizdir', 'Sınırlı ehliyetlidir'],
    answer: 1,
    explanation: 'Ergin, ayırt etme gücüne sahip ve kısıtlı değilse tam ehliyetlidir; haklara sahip olabilir ve borç altına girebilir.'
  },

  // --- Borçlar Hukuku ---
  {
    id: 'law-007', category: 'law', topic: 'Borçlar Hukuku', difficulty: 1,
    tags: ['sözleşme'],
    prompt: 'Bir sözleşmenin kurulabilmesi için tarafların karşılıklı ve birbirine uygun irade beyanları neyi oluşturur?',
    choices: ['İcap ve kabul', 'Sebepsiz zenginleşme', 'Haksız fiil', 'Vekaletsiz iş görme'],
    answer: 0,
    explanation: 'Sözleşme, tarafların iradelerini karşılıklı ve birbirine uygun olarak açıklamalarıyla (icap ve kabul) kurulur (TBK md. 1).'
  },
  {
    id: 'law-008', category: 'law', topic: 'Borçlar Hukuku', difficulty: 3,
    tags: ['haksız fiil', 'zamanaşımı'],
    prompt: 'TBK’ya göre haksız fiilden doğan tazminat istemi, zarar görenin zararı ve failini öğrendiği tarihten itibaren kaç yılda zamanaşımına uğrar?',
    choices: ['1 yıl', '2 yıl', '5 yıl', '10 yıl'],
    answer: 1,
    explanation: 'TBK md. 72: İstem, zararı ve faili öğrenmeden itibaren 2 yıl ve her hâlde fiilin işlendiği tarihten 10 yıl geçmesiyle zamanaşımına uğrar.'
  },
  {
    id: 'law-009', category: 'law', topic: 'Borçlar Hukuku', difficulty: 2,
    tags: ['sözleşme', 'geçersizlik'],
    prompt: 'Kesin hükümsüzlük (butlan) için aşağıdakilerden hangisi doğrudur?',
    choices: [
      'Sadece taraflarca ileri sürülebilir',
      'Hakim tarafından re’sen dikkate alınır',
      'Bir yıl içinde iptal edilmelidir',
      'Sözleşme geçerli kabul edilir'
    ],
    answer: 1,
    explanation: 'Kesin hükümsüzlük baştan itibaren sonuç doğurmaz, herkesçe ileri sürülebilir ve hâkim tarafından re’sen dikkate alınır.'
  },

  // --- Ceza Hukuku ---
  {
    id: 'law-010', category: 'law', topic: 'Ceza Hukuku', difficulty: 1,
    tags: ['genel hükümler'],
    prompt: '“Kanunsuz suç ve ceza olmaz” ilkesi aşağıdakilerden hangisidir?',
    choices: ['Kıyas yasağı', 'Suçta ve cezada kanunilik', 'Lehe kanun', 'Şahsilik'],
    answer: 1,
    explanation: 'TCK md. 2 — suçta ve cezada kanunilik ilkesi: Kanunun açıkça suç saymadığı fiil için ceza verilemez.'
  },
  {
    id: 'law-011', category: 'law', topic: 'Ceza Hukuku', difficulty: 2,
    tags: ['kusurluluk'],
    prompt: 'Failin işlediği fiilin haksızlık oluşturduğunu bilmesine rağmen hareket etmesi hangi kusurluluk biçimidir?',
    choices: ['Taksir', 'Kast', 'Olası kast yokluğu', 'Kaza'],
    answer: 1,
    explanation: 'Kast; suçun kanuni tanımındaki unsurların bilerek ve istenerek gerçekleştirilmesidir (TCK md. 21).'
  },
  {
    id: 'law-012', category: 'law', topic: 'Ceza Hukuku', difficulty: 3,
    tags: ['hukuka uygunluk'],
    prompt: 'Aşağıdakilerden hangisi bir hukuka uygunluk nedeni DEĞİLDİR?',
    choices: ['Meşru savunma', 'İlgilinin rızası', 'Hakkın kullanılması', 'Haksız tahrik'],
    answer: 3,
    explanation: 'Haksız tahrik bir hukuka uygunluk nedeni değil, cezada indirim sağlayan bir kusurluluğu etkileyen hâldir (TCK md. 29).'
  },

  // --- İdare Hukuku ---
  {
    id: 'law-013', category: 'law', topic: 'İdare Hukuku', difficulty: 2,
    tags: ['idari yargı'],
    prompt: 'İptal davası açabilmek için davacının taşıması gereken sübjektif koşul nedir?',
    choices: ['Menfaat ihlali', 'Hak ihlali', 'Mülkiyet', 'Vatandaşlık'],
    answer: 0,
    explanation: 'İptal davalarında “menfaat ihlali”, tam yargı davalarında ise “hak ihlali” aranır (İYUK md. 2).'
  },
  {
    id: 'law-014', category: 'law', topic: 'İdare Hukuku', difficulty: 1,
    tags: ['idari işlem'],
    prompt: 'İdari işlemin unsurlarından biri aşağıdakilerden hangisidir?',
    choices: ['Sebep', 'Teminat', 'İcap', 'Tescil'],
    answer: 0,
    explanation: 'İdari işlemin unsurları: yetki, şekil, sebep, konu ve maksat (amaç).'
  },

  // --- Ticaret Hukuku ---
  {
    id: 'law-015', category: 'law', topic: 'Ticaret Hukuku', difficulty: 2,
    tags: ['şirketler'],
    prompt: 'Anonim şirkette pay sahiplerinin sorumluluğu ile ilgili hangisi doğrudur?',
    choices: [
      'Tüm borçlardan sınırsız sorumludur',
      'Taahhüt ettikleri sermaye ile sınırlı sorumludur',
      'Müteselsilen sorumludur',
      'Hiç sorumlu değildir'
    ],
    answer: 1,
    explanation: 'Anonim şirkette pay sahibi, yalnızca taahhüt ettiği sermaye payı ile ve şirkete karşı sorumludur (TTK md. 329).'
  },
  {
    id: 'law-016', category: 'law', topic: 'Ticaret Hukuku', difficulty: 1,
    tags: ['kıymetli evrak'],
    prompt: 'Aşağıdakilerden hangisi bir kambiyo senedi DEĞİLDİR?',
    choices: ['Bono', 'Poliçe', 'Çek', 'Makbuz'],
    answer: 3,
    explanation: 'Kambiyo senetleri: poliçe, bono ve çek. Makbuz kambiyo senedi değildir.'
  },

  // --- Genel Kültür (ikinci kategori — motorun kategori bağımsızlığını gösterir) ---
  {
    id: 'gen-001', category: 'general', topic: 'Coğrafya', difficulty: 1,
    tags: ['türkiye'],
    prompt: 'Türkiye’nin yüzölçümü bakımından en büyük ili hangisidir?',
    choices: ['Ankara', 'Konya', 'Sivas', 'Erzurum'],
    answer: 1,
    explanation: 'Konya, yaklaşık 41.000 km² ile Türkiye’nin yüzölçümü en büyük ilidir.'
  },
  {
    id: 'gen-002', category: 'general', topic: 'Tarih', difficulty: 1,
    tags: ['cumhuriyet'],
    prompt: 'Türkiye Cumhuriyeti hangi yıl ilan edilmiştir?',
    choices: ['1920', '1923', '1922', '1924'],
    answer: 1,
    explanation: 'Cumhuriyet 29 Ekim 1923’te ilan edilmiştir.'
  },
  {
    id: 'gen-003', category: 'general', topic: 'Bilim', difficulty: 2,
    tags: ['fizik'],
    prompt: 'Işığın boşluktaki hızı yaklaşık olarak kaçtır?',
    choices: ['300.000 km/s', '150.000 km/s', '1.080 km/s', '3.000 km/s'],
    answer: 0,
    explanation: 'Işık boşlukta saniyede yaklaşık 299.792 km (≈300.000 km) yol alır.'
  },
  {
    id: 'gen-004', category: 'general', topic: 'Edebiyat', difficulty: 2,
    tags: ['türk edebiyatı'],
    prompt: '“Tutunamayanlar” romanının yazarı kimdir?',
    choices: ['Oğuz Atay', 'Yusuf Atılgan', 'Orhan Pamuk', 'Sabahattin Ali'],
    answer: 0,
    explanation: '“Tutunamayanlar” (1972), Oğuz Atay’ın başyapıtı kabul edilen romanıdır.'
  }
];

// Daily Cases — one curated legal scenario per day (PRD §14). Rotated by date.
export const DAILY_CASES = [
  {
    id: 'case-001', topic: 'Borçlar Hukuku', difficulty: 2,
    title: 'Kiralık Dairedeki Su Baskını',
    scenario:
      'Ahmet, Berk’e ait daireyi kiralamıştır. Üst kattaki tesisat arızası nedeniyle daire su basmış ve Ahmet’in eşyaları zarar görmüştür. Arıza Berk’in bakımını ihmal ettiği ana borudan kaynaklanmaktadır. Ahmet zararının tazminini istemektedir.',
    question: 'Bu olayda kiraya verenin sorumluluğu için en doğru değerlendirme hangisidir?',
    choices: [
      'Kiraya veren ayıptan sorumlu değildir, hasar kiracıya aittir',
      'Kiraya veren, kiralananı kullanıma elverişli hâlde bulundurma borcunu ihlal ettiğinden sorumludur',
      'Sadece üst kat malikine başvurulabilir',
      'Kiracı kira bedelini ödediği için tazminat isteyemez'
    ],
    answer: 1,
    explanation:
      'TBK md. 301 vd. uyarınca kiraya veren, kiralananı kullanıma elverişli hâlde teslim ve bu hâlde bulundurma borcu altındadır. Bakım ihmalinden doğan ayıplı durumdan sorumludur; kiracı zararının tazminini ve gerekirse kira indirimini talep edebilir.'
  },
  {
    id: 'case-002', topic: 'Ceza Hukuku', difficulty: 2,
    title: 'Gece Yarısı Gelen Davetsiz Misafir',
    scenario:
      'Can, gece evine giren bir hırsızı fark eder. Hırsız Can’a doğru bıçakla yönelince Can, kendisini korumak için onu iterek düşürür ve hırsız yaralanır. Hırsız Can hakkında şikayetçi olur.',
    question: 'Can’ın fiili ceza hukuku bakımından nasıl değerlendirilir?',
    choices: [
      'Kasten yaralama suçu oluşur',
      'Meşru savunma kapsamında hukuka uygundur',
      'Taksirle yaralama söz konusudur',
      'Haksız tahrik indirimi uygulanır'
    ],
    answer: 1,
    explanation:
      'TCK md. 25/1: Kendisine yönelen haksız bir saldırıyı, o anki durum ve imkânlarla orantılı biçimde defetmek meşru savunmadır ve fiili hukuka uygun hâle getirir. Saldırı ağır ve ani olduğundan, orantılı savunma cezalandırılmaz.'
  },
  {
    id: 'case-003', topic: 'Medeni Hukuk', difficulty: 1,
    title: 'İnternetten Alışveriş Yapan 16 Yaşındaki Genç',
    scenario:
      '16 yaşındaki Deniz, ailesinin izni olmadan internetten pahalı bir telefon sipariş eder. Ailesi bu işleme onay vermeyi reddeder.',
    question: 'Deniz’in yaptığı sözleşmenin akıbeti nedir?',
    choices: [
      'Sözleşme baştan geçerlidir',
      'Yasal temsilcinin onayına kadar askıda hükümsüzdür; onay verilmezse geçersizdir',
      'Kesin olarak geçerlidir, iade alınamaz',
      'Sözleşme yok hükmündedir, hiç kurulmamıştır'
    ],
    answer: 1,
    explanation:
      'Ayırt etme gücüne sahip küçük (sınırlı ehliyetsiz), kendisini borç altına sokan işlemleri yasal temsilcisinin rızasıyla yapabilir. Rıza yoksa işlem askıda hükümsüzdür; onay verilmezse geçersiz hâle gelir (TMK md. 16).'
  }
];

// Index for O(1) lookups.
export const QUESTION_BY_ID = Object.fromEntries(QUESTIONS.map(q => [q.id, q]));
export const CASE_BY_ID = Object.fromEntries(DAILY_CASES.map(c => [c.id, c]));
