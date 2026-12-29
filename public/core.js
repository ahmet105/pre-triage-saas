/* Shared rules for the browser and the Node server (UMD, zero dependencies). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PreTriageCore = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const NONE_RED_FLAG = 'Hiçbiri';
  const LIMITS = Object.freeze({ medicalHistory: 160, note: 300, allergies: 160 });
  const CONSENT_VERSION = 'KVKK-AYDINLATMA-v1.0';

  const ALLERGY_STATUSES = Object.freeze(['var', 'yok', 'emin_degilim']);
  const ALLERGY_REACTIONS = Object.freeze(['Anafilaksi / Nefes darlığı', 'Ürtiker / Döküntü', 'Mide bulantısı']);
  const ALLERGY_SEVERITIES = Object.freeze(['Hafif', 'Orta', 'Şiddetli']);
  const PREGNANCY_OPTIONS = Object.freeze(['Hamile', 'Emziriyor', 'Geçerli değil', 'Emin değilim']);
  const RECENT_TEST_OPTIONS = Object.freeze(['EKG', 'EKO', 'Röntgen / görüntüleme', 'Kan tahlili', 'Hiçbiri']);
  const RECENT_TEST_WHEN = Object.freeze(['Son 1 ay içinde', '1–3 ay önce', '3–6 ay önce']);
  const ONSET_MODES = Object.freeze(['Aniden başladı', 'Yavaş yavaş arttı', 'Emin değilim']);
  const COURSE_OPTIONS = Object.freeze(['Kesintisiz (sürekli)', 'Dalgalı (gelip gidiyor)', 'Emin değilim']);
  const ACCESSIBILITY_OPTIONS = Object.freeze(['İşitme desteği', 'Görme desteği', 'Refakatçi ihtiyacı', 'Tekerlekli sandalye / hareket desteği']);

  const PROTOCOL_STEPS = Object.freeze({
    cardiology: Object.freeze(['12 derivasyonlu EKG çekildi', 'Vital bulgular tekrarlandı (TA, nabız, SpO₂)', 'Acil değerlendirme için kardiyoloji hekimi bilgilendirildi']),
    orthopedics: Object.freeze(['Etkilenen ekstremite hareketsizleştirildi / yük verilmedi', 'Nörovasküler muayene kaydedildi', 'Hekim / acil birim bilgilendirildi']),
    ent: Object.freeze(['Hava yolu ve solunum değerlendirildi', 'Vital bulgular tekrarlandı', 'Acil birim / KBB hekimi bilgilendirildi']),
    internal: Object.freeze(['Vital bulgular ve kanama durumu değerlendirildi', 'Hekim bilgilendirildi, damar yolu / tetkik hazırlığı yapıldı', 'Acil birime devir süreci başlatıldı'])
  });

  const PREVIOUS_VISIT = Object.freeze({
    date: '12 Kasım 2026',
    painScore: 4,
    vitals: Object.freeze({ temp: 36.7, hr: 84, sbp: 138, dbp: 86, spo2: 97 })
  });

  const CLINIC_NAMES = Object.freeze({
    cardiology: { tr: 'Kardiyoloji #2', en: 'Cardiology #2', ar: 'عيادة القلب 2' },
    orthopedics: { tr: 'Ortopedi #3', en: 'Orthopedics #3', ar: 'عيادة العظام 3' },
    ent: { tr: 'KBB #1', en: 'ENT #1', ar: 'عيادة الأنف والأذن 1' },
    internal: { tr: 'Dahiliye #4', en: 'Internal Medicine #4', ar: 'عيادة الباطنية 4' }
  });

  const OPTION_LABELS = {
    en: {
      'Nefes darlığı': 'Shortness of breath',
      'Göğüs sıkışması': 'Chest tightness',
      'Çarpıntı': 'Palpitations',
      'Baş dönmesi': 'Dizziness',
      'Yorgunluk': 'Fatigue',
      'Diz ağrısı': 'Knee pain',
      'Bel/sırt ağrısı': 'Lower back pain',
      'Omuz ağrısı': 'Shoulder pain',
      'Ayak bileği burkulması': 'Ankle sprain',
      'Eklem sertliği': 'Joint stiffness',
      'Boğaz ağrısı': 'Sore throat',
      'Burun tıkanıklığı': 'Nasal congestion',
      'Kulak ağrısı': 'Earache',
      'Ses kısıklığı': 'Hoarseness',
      'Karın ağrısı': 'Abdominal pain',
      'Bulantı / kusma': 'Nausea / vomiting',
      'İshal': 'Diarrhea',
      'Ateş': 'Fever',
      'Halsizlik': 'Weakness',
      'Bugün başladı': 'Started today',
      '2–3 gün önce': '2–3 days ago',
      '1 haftadan uzun süredir': 'More than 1 week',
      'Dinlenirken de devam ediyor': 'Continues even at rest',
      'Merdiven/yokuş çıkarken kötüleşiyor': 'Worsens when climbing stairs/inclines',
      'Yalnızca eforla ortaya çıkıyor': 'Occurs only with exertion',
      'Hareketle/kalkarken kötüleşiyor': 'Worsens with movement or standing up',
      'Yalnızca belirli hareketle ortaya çıkıyor': 'Occurs only with a specific movement',
      'Yutkunma/çiğneme ile kötüleşiyor': 'Worsens when swallowing or chewing',
      'Yalnızca belirli tetikleyicilerle ortaya çıkıyor': 'Occurs only with specific triggers',
      'Yemekle/ilaçla kötüleşiyor': 'Worsens with food or medication',
      'Yalnızca belirli durumlarda ortaya çıkıyor': 'Occurs only in specific situations',
      'Sol kola/çeneye yayılan ağrı': 'Pain radiating to the left arm/jaw',
      'Soğuk terleme': 'Cold sweats',
      'Bayılacak gibi olma hissi': 'Feeling like you might faint',
      'Hiçbiri': 'None',
      'Ayakta duramama / yük verememe': 'Unable to stand or bear weight',
      'Uyuşma veya güç kaybı': 'Numbness or loss of strength',
      'Şekil bozukluğu / açık yara': 'Deformity / open wound',
      'Nefes almada zorlanma': 'Difficulty breathing',
      'Yutamama / tükürüğünü yutamama': 'Unable to swallow / drooling',
      'Yüzde veya dudakta şişlik': 'Swelling of the face or lips',
      'Kanlı kusma veya dışkıda kan': 'Bloody vomit or blood in stool',
      'Şiddetli ve sürekli karın ağrısı': 'Severe and persistent abdominal pain',
      'Bilinç bulanıklığı / bayılma': 'Confusion / fainting',
      'Göğüs / göğüs kemiği': 'Chest / breastbone',
      'Çene / boyun': 'Jaw / neck',
      'Sol omuz': 'Left shoulder',
      'Sağ omuz': 'Right shoulder',
      'Sol kol': 'Left arm',
      'Sağ kol': 'Right arm',
      'Karın / mide': 'Abdomen / stomach',
      'Bel / sırt': 'Lower back / back',
      'Kalça': 'Hip',
      'Diz': 'Knee',
      'Ayak bileği / ayak': 'Ankle / foot',
      'Değişmiyor': 'No change',
      'Nefes almakla artıyor': 'Worse when breathing in',
      'Nefes almakla hafifliyor': 'Better when breathing in',
      'Emin değilim': 'Not sure',
      'Aniden başlıyor': 'Starts suddenly',
      'Yavaşça artıyor': 'Builds up gradually',
      'Evet': 'Yes',
      'Hayır': 'No',
      'Son saatler içinde': 'Within the last few hours',
      '1-2 gün içinde': 'Within 1–2 days',
      'Daha uzun sürede': 'Over a longer period',
      'Ateş var': 'Fever',
      'Öksürük var': 'Cough',
      'İkisi de var': 'Both',
      'Son 1 saat içinde': 'Within the last hour',
      'Bugün': 'Today',
      'Dünden beri': 'Since yesterday',
      'Evet, çok az': 'Yes, very little',
      'Hayır, yeterli': 'No, adequate',
      'Anafilaksi / Nefes darlığı': 'Anaphylaxis / difficulty breathing',
      'Ürtiker / Döküntü': 'Urticaria / rash',
      'Mide bulantısı': 'Nausea',
      'Hafif': 'Mild',
      'Orta': 'Moderate',
      'Şiddetli': 'Severe',
      'Hamile': 'Pregnant',
      'Emziriyor': 'Breastfeeding',
      'Geçerli değil': 'Not applicable',
      'EKG': 'ECG',
      'EKO': 'ECHO',
      'Röntgen / görüntüleme': 'X-ray / imaging',
      'Kan tahlili': 'Blood test',
      'Son 1 ay içinde': 'Within the last month',
      '1–3 ay önce': '1–3 months ago',
      '3–6 ay önce': '3–6 months ago',
      'Aniden başladı': 'Started suddenly',
      'Yavaş yavaş arttı': 'Built up gradually',
      'Kesintisiz (sürekli)': 'Continuous',
      'Dalgalı (gelip gidiyor)': 'Intermittent (comes and goes)',
      'İşitme desteği': 'Hearing support',
      'Görme desteği': 'Vision support',
      'Refakatçi ihtiyacı': 'Companion needed',
      'Tekerlekli sandalye / hareket desteği': 'Wheelchair / mobility support'
    },
    ar: {
      'Nefes darlığı': 'ضيق في التنفس',
      'Göğüs sıkışması': 'ضيق في الصدر',
      'Çarpıntı': 'خفقان القلب',
      'Baş dönmesi': 'دوخة',
      'Yorgunluk': 'تعب وإرهاق',
      'Diz ağrısı': 'ألم في الركبة',
      'Bel/sırt ağrısı': 'ألم أسفل الظهر',
      'Omuz ağrısı': 'ألم في الكتف',
      'Ayak bileği burkulması': 'التواء الكاحل',
      'Eklem sertliği': 'تيبس المفاصل',
      'Boğaz ağrısı': 'التهاب الحلق',
      'Burun tıkanıklığı': 'انسداد الأنف',
      'Kulak ağrısı': 'ألم في الأذن',
      'Ses kısıklığı': 'بحة في الصوت',
      'Karın ağrısı': 'ألم في البطن',
      'Bulantı / kusma': 'غثيان / قيء',
      'İshal': 'إسهال',
      'Ateş': 'حمّى',
      'Halsizlik': 'وهن وضعف عام',
      'Bugün başladı': 'بدأ اليوم',
      '2–3 gün önce': 'قبل 2–3 أيام',
      '1 haftadan uzun süredir': 'منذ أكثر من أسبوع',
      'Dinlenirken de devam ediyor': 'يستمر حتى أثناء الراحة',
      'Merdiven/yokuş çıkarken kötüleşiyor': 'يسوء عند صعود الدرج أو المرتفعات',
      'Yalnızca eforla ortaya çıkıyor': 'يظهر فقط مع المجهود',
      'Hareketle/kalkarken kötüleşiyor': 'يسوء مع الحركة أو الوقوف',
      'Yalnızca belirli hareketle ortaya çıkıyor': 'يظهر فقط مع حركة معينة',
      'Yutkunma/çiğneme ile kötüleşiyor': 'يسوء عند البلع أو المضغ',
      'Yalnızca belirli tetikleyicilerle ortaya çıkıyor': 'يظهر فقط مع محفزات معينة',
      'Yemekle/ilaçla kötüleşiyor': 'يسوء مع الطعام أو الدواء',
      'Yalnızca belirli durumlarda ortaya çıkıyor': 'يظهر فقط في حالات معينة',
      'Sol kola/çeneye yayılan ağrı': 'ألم يمتد إلى الذراع اليسرى أو الفك',
      'Soğuk terleme': 'تعرق بارد',
      'Bayılacak gibi olma hissi': 'شعور بقرب الإغماء',
      'Hiçbiri': 'لا شيء',
      'Ayakta duramama / yük verememe': 'عدم القدرة على الوقوف أو تحمل الوزن',
      'Uyuşma veya güç kaybı': 'تنميل أو فقدان للقوة',
      'Şekil bozukluğu / açık yara': 'تشوه / جرح مفتوح',
      'Nefes almada zorlanma': 'صعوبة في التنفس',
      'Yutamama / tükürüğünü yutamama': 'عدم القدرة على البلع / سيلان اللعاب',
      'Yüzde veya dudakta şişlik': 'تورم في الوجه أو الشفاه',
      'Kanlı kusma veya dışkıda kan': 'قيء دموي أو دم في البراز',
      'Şiddetli ve sürekli karın ağrısı': 'ألم بطني شديد ومستمر',
      'Bilinç bulanıklığı / bayılma': 'تشوش الوعي / إغماء',
      'Göğüs / göğüs kemiği': 'الصدر / عظم القص',
      'Çene / boyun': 'الفك / الرقبة',
      'Sol omuz': 'الكتف الأيسر',
      'Sağ omuz': 'الكتف الأيمن',
      'Sol kol': 'الذراع الأيسر',
      'Sağ kol': 'الذراع الأيمن',
      'Karın / mide': 'البطن / المعدة',
      'Bel / sırt': 'أسفل الظهر / الظهر',
      'Kalça': 'الورك',
      'Diz': 'الركبة',
      'Ayak bileği / ayak': 'الكاحل / القدم',
      'Değişmiyor': 'لا يتغير',
      'Nefes almakla artıyor': 'يزداد مع الشهيق',
      'Nefes almakla hafifliyor': 'يخف مع الشهيق',
      'Emin değilim': 'غير متأكد',
      'Aniden başlıyor': 'يبدأ فجأة',
      'Yavaşça artıyor': 'يزداد تدريجيًا',
      'Evet': 'نعم',
      'Hayır': 'لا',
      'Son saatler içinde': 'خلال الساعات الأخيرة',
      '1-2 gün içinde': 'خلال يوم إلى يومين',
      'Daha uzun sürede': 'خلال فترة أطول',
      'Ateş var': 'توجد حمّى',
      'Öksürük var': 'يوجد سعال',
      'İkisi de var': 'كلاهما',
      'Son 1 saat içinde': 'خلال الساعة الأخيرة',
      'Bugün': 'اليوم',
      'Dünden beri': 'منذ الأمس',
      'Evet, çok az': 'نعم، قليل جدًا',
      'Hayır, yeterli': 'لا، كافٍ',
      'Anafilaksi / Nefes darlığı': 'تأق حميد / صعوبة في التنفس',
      'Ürtiker / Döküntü': 'أرتيكاريا / طفح جلدي',
      'Mide bulantısı': 'غثيان',
      'Hafif': 'خفيف',
      'Orta': 'متوسط',
      'Şiddetli': 'شديد',
      'Hamile': 'حامل',
      'Emziriyor': 'مرضعة',
      'Geçerli değil': 'لا ينطبق',
      'EKG': 'تخطيط القلب',
      'EKO': 'تخطيط صدى القلب',
      'Röntgen / görüntüleme': 'أشعة سينية / تصوير',
      'Kan tahlili': 'تحليل دم',
      'Son 1 ay içinde': 'خلال الشهر الأخير',
      '1–3 ay önce': 'قبل 1–3 أشهر',
      '3–6 ay önce': 'قبل 3–6 أشهر',
      'Aniden başladı': 'بدأ فجأة',
      'Yavaş yavaş arttı': 'ازداد تدريجيًا',
      'Kesintisiz (sürekli)': 'مستمر',
      'Dalgalı (gelip gidiyor)': 'متقطع (يأتي ويذهب)',
      'İşitme desteği': 'دعم السمع',
      'Görme desteği': 'دعم الرؤية',
      'Refakatçi ihtiyacı': 'الحاجة إلى مرافق',
      'Tekerlekli sandalye / hareket desteği': 'كرسي متحرك / دعم الحركة'
    }
  };

  const ADAPTIVE_LABELS = {
    en: {
      'cardio-resp': 'Does the chest tightness change when you breathe in or out?',
      'cardio-palp': 'Does the palpitation start suddenly?',
      'cardio-dizzy': 'Does the dizziness become noticeable when you stand up?',
      'cardio-general': 'Do your symptoms fluctuate during the day?',
      'ortho-knee': 'After the injury, did your knee give way or lock?',
      'ortho-back': 'Does the lower back pain radiate down your leg?',
      'ortho-shoulder': 'Does the shoulder pain limit lifting your arm?',
      'ortho-general': 'Does the pain wake you from sleep at night?',
      'ent-progress': 'How quickly did the breathing or swallowing difficulty progress?',
      'ent-throat': 'Are fever or cough accompanying it?',
      'ent-nose': 'Do the symptoms increase seasonally?',
      'ent-general': 'Do your symptoms fluctuate during the day?',
      'int-redflag': 'When did the bleeding or severe pain start?',
      'int-fluid': 'Has your fluid intake decreased?',
      'int-fever': 'Did you take fever-reducing medication?',
      'int-food': 'Are your symptoms related to food?'
    },
    ar: {
      'cardio-resp': 'هل يتغير ضيق الصدر عند الشهيق أو الزفير؟',
      'cardio-palp': 'هل يبدأ الخفقان فجأة؟',
      'cardio-dizzy': 'هل تظهر الدوخة عند الوقوف؟',
      'cardio-general': 'هل تتقلب أعراضك خلال اليوم؟',
      'ortho-knee': 'بعد الإصابة، هل شعرت بخيانة الركبة أو قفلها؟',
      'ortho-back': 'هل يمتد ألم أسفل الظهر إلى الساق؟',
      'ortho-shoulder': 'هل يحد ألم الكتف من رفع ذراعك؟',
      'ortho-general': 'هل يوقظك الألم من النوم ليلًا؟',
      'ent-progress': 'ما مدى سرعة تطور صعوبة التنفس أو البلع؟',
      'ent-throat': 'هل يصاحب ذلك حمّى أو سعال؟',
      'ent-nose': 'هل تزداد الأعراض موسميًا؟',
      'ent-general': 'هل تتقلب أعراضك خلال اليوم؟',
      'int-redflag': 'متى بدأ النزيف أو الألم الشديد؟',
      'int-fluid': 'هل انخفض تناولك للسوائل؟',
      'int-fever': 'هل تناولت خافضًا للحرارة؟',
      'int-food': 'هل ترتبط أعراضك بالطعام؟'
    }
  };

  // Free-text phrasebook: suggestions, demo scenarios and the example pharmacy/allergy lines.
  const PHRASES = [
    { key: 'htn', tr: 'Hipertansiyon, Ramipril 5 mg', en: 'Hypertension, Ramipril 5 mg', ar: 'ارتفاع ضغط الدم، راميبريل 5 ملغ' },
    { key: 't2dm', tr: 'Tip 2 diyabet, Metformin 500 mg', en: 'Type 2 diabetes, Metformin 500 mg', ar: 'السكري من النوع الثاني، ميتفورمين 500 ملغ' },
    { key: 'anticoag', tr: 'Kan sulandırıcı kullanıyorum (Varfarin 5 mg)', en: 'I take a blood thinner (Warfarin 5 mg)', ar: 'أتناول مميعًا للدم (وارفارين 5 ملغ)' },
    { key: 'anticoag_htn', tr: 'Kan sulandırıcı kullanıyorum (Varfarin 5 mg), Hipertansiyon, Ramipril 5 mg', en: 'I take a blood thinner (Warfarin 5 mg), Hypertension, Ramipril 5 mg', ar: 'أتناول مميعًا للدم (وارفارين 5 ملغ)، ارتفاع ضغط الدم، راميبريل 5 ملغ' },
    { key: 'osteoporosis', tr: 'Osteoporoz, D vitamini 1000 IU', en: 'Osteoporosis, Vitamin D 1000 IU', ar: 'هشاشة العظام، فيتامين د 1000 وحدة' },
    { key: 'rhinitis', tr: 'Alerjik rinit, Setirizin 10 mg', en: 'Allergic rhinitis, Cetirizine 10 mg', ar: 'التهاب الأنف التحسسي، سيتيريزين 10 ملغ' },
    { key: 'penicillin', tr: 'Penisilin alerjisi', en: 'Penicillin allergy', ar: 'حساسية البنسلين' },
    { key: 'no_allergy', tr: 'Bilinen alerji yok', en: 'No known allergies', ar: 'لا توجد حساسية معروفة' },
    {
      key: 'note_cardio_red',
      tr: 'Göğüs sıkışmam yaklaşık iki saat önce market poşetlerini merdiven çıkarırken başladı. Şu an oturuyorum ama hâlâ devam ediyor; içim ürperiyor ve terliyorum.',
      en: 'My chest tightness started about two hours ago while I was carrying groceries upstairs. It is still there while I sit, and I feel cold and clammy.',
      ar: 'بدأ ضيق الصدر منذ حوالي ساعتين أثناء حملي أكياس البقالة وصعود الدرج. ما زال مستمرًا حتى أثناء جلوسي، وأشعر بالبرودة والتعرق.'
    },
    {
      key: 'note_cardio_calm',
      tr: 'Çarpıntım iş yerinde merdiven çıkarken başlıyor ve birkaç dakika dinlenince geçiyor. Kalbimin kontrol edilmesini istiyorum.',
      en: 'The palpitations come on when I climb the stairs at work and settle within a few minutes after I rest. I would like my heart checked.',
      ar: 'يبدأ الخفقان عندما أصعد الدرج في العمل ويهدأ بعد بضع دقائق من الراحة. أودّ فحص قلبي.'
    },
    {
      key: 'note_ortho',
      tr: 'Bu sabah merdiven inerken dizim burkuldu ve üzerine basamıyorum. Dizim şişti ve bükemediğim için yürüyemiyorum.',
      en: 'This morning my knee twisted while I was going down the stairs, and I cannot put weight on it. It is swollen and I cannot walk because I cannot bend it.',
      ar: 'هذا الصباح التوى ركبتي أثناء نزولي الدرج، ولا أستطيع الوقوف عليها. ركبتي متورمة ولا أستطيع المشي لأنني لا أستطيع ثنيها.'
    },
    {
      key: 'note_ent',
      tr: 'İki-üç gündür boğazım ağrıyor, yutkunurken zorlanıyorum ve sesim kısıldı. Ateşim yok.',
      en: 'For two to three days my throat has been sore, swallowing is difficult, and my voice is hoarse. I do not have a fever.',
      ar: 'منذ يومين إلى ثلاثة أيام أعاني من التهاب الحلق، وأجد صعوبة في البلع، وبحّ صوتي. لا أعاني من الحمّى.'
    },
    {
      key: 'note_internal',
      tr: 'Bugün sabah başlayan karın ağrım var ve iki kez kustum. Sıvı alabiliyorum, ateşim yok.',
      en: 'I have had abdominal pain since this morning and vomited twice. I can keep fluids down and have no fever.',
      ar: 'أعاني من ألم في البطن منذ صباح اليوم وتقيأت مرتين. أستطيع شرب السوائل ولا أعاني من الحمّى.'
    }
  ];

  /* ---------- Doctor-facing localization (TR / EN / AR) ---------- */

  const LANG_LOCALES = Object.freeze({ tr: 'tr-TR', en: 'en-US', ar: 'ar-SA' });

  function normalizeLang(lang) { return lang === 'en' || lang === 'ar' ? lang : 'tr'; }

  function optionLabel(lang, canonical) {
    const l = normalizeLang(lang);
    if (l === 'tr') return canonical;
    return (OPTION_LABELS[l] && OPTION_LABELS[l][canonical]) || canonical;
  }

  function clinicName(specialtyId, lang) {
    const l = normalizeLang(lang);
    const id = normalizeSpecialtyId(specialtyId);
    return (CLINIC_NAMES[id] && CLINIC_NAMES[id][l]) || SPECIALTIES[id].clinic;
  }

  function adaptiveQuestionText(lang, questionId) {
    const l = normalizeLang(lang);
    const q = ADAPTIVE_QUESTIONS[questionId];
    if (!q) return '';
    if (l === 'tr') return q.question;
    return (ADAPTIVE_LABELS[l] && ADAPTIVE_LABELS[l][questionId]) || q.question;
  }

  function localizePhrase(trText, lang) {
    const l = normalizeLang(lang);
    if (l === 'tr' || !trText) return trText;
    const hit = PHRASES.filter(function (p) { return p.tr === trText; })[0];
    return hit ? hit[l] : trText;
  }

  function formatNum(lang, n) { return normalizeLang(lang) === 'tr' ? formatTrNumber(n) : String(n); }

  const SPECIALTY_L10N = {
    en: {
      cardiology: { label: 'Cardiology', severityLabel: 'Severity / exertion relation', warningHeader: 'ASSOCIATED WARNING SYMPTOMS' },
      orthopedics: { label: 'Orthopedics', severityLabel: 'Severity / movement relation', warningHeader: 'MUSCULOSKELETAL WARNING SYMPTOMS' },
      ent: { label: 'ENT', severityLabel: 'Severity / trigger relation', warningHeader: 'AIRWAY AND SWALLOWING WARNING SYMPTOMS' },
      internal: { label: 'Internal Medicine', severityLabel: 'Severity / course relation', warningHeader: 'GENERAL WARNING SYMPTOMS' }
    },
    ar: {
      cardiology: { label: 'طب القلب', severityLabel: 'الشدة / العلاقة بالجهد', warningHeader: 'أعراض التحذير المرتبطة' },
      orthopedics: { label: 'جراحة العظام', severityLabel: 'الشدة / العلاقة بالحركة', warningHeader: 'أعراض التحذير العضلية الهيكلية' },
      ent: { label: 'الأنف والأذن والحنجرة', severityLabel: 'الشدة / العلاقة بالمحفز', warningHeader: 'أعراض التحذير التنفسية والبلع' },
      internal: { label: 'الباطنية', severityLabel: 'الشدة / العلاقة بالمسار', warningHeader: 'أعراض التحذير العامة' }
    }
  };

  function localizedHeaders(specialtyId, lang) {
    const l = normalizeLang(lang);
    return { chief: tx(l, 'hdr.chief'), history: tx(l, 'hdr.history'), medical: tx(l, 'hdr.medical'), warning: localizedSpecialty(specialtyId, l).warningHeader };
  }

  function localizedSpecialty(id, lang) {
    const l = normalizeLang(lang);
    const spec = getSpecialty(id);
    const extra = l === 'tr' ? null : SPECIALTY_L10N[l][spec.id];
    return {
      label: (extra && extra.label) || spec.label,
      severityLabel: (extra && extra.severityLabel) || spec.severityLabel,
      warningHeader: (extra && extra.warningHeader) || spec.headers.warning,
      clinic: clinicName(spec.id, l)
    };
  }

  const TXT = {
    tr: {
      'hdr.chief': 'ANA ŞİKAYET VE SÜRE',
      'hdr.history': 'ÖYKÜ ÖZETİ',
      'hdr.medical': 'TIBBİ GEÇMİŞ VE İLAÇLAR',
      'sum.chief': 'Ana şikayet: {list}.',
      'sum.region': '\nBölge: {list}.',
      'sum.duration': '\nBaşlangıç / süre: {value}',
      'sum.note': 'Hastanın ek notu: "{note}"',
      'sum.note.absent': 'Hastanın ek notu: Hasta tarafından belirtilmedi.',
      'sum.chronic': 'Kronik hastalıklar ve düzenli ilaçlar (hasta beyanı): {value}',
      'sum.chronic.absent': 'Kronik hastalıklar ve düzenli ilaçlar: Hasta tarafından belirtilmedi.',
      'sum.allergy': 'Bilinen alerjiler (hasta beyanı): {value}',
      'sum.allergy.absent': 'Bilinen alerjiler: Hasta tarafından belirtilmedi.',
      'sum.warnings': 'Hasta tarafından bildirilen uyarı semptomları: {list}.',
      'sum.warnings.absent': 'Hasta tarafından bildirilen uyarı semptomları: Hasta tarafından belirtilmedi.',
      'allergy.none': 'Bilinen alerji yok',
      'allergy.var.nodetail': 'Var (ayrıntı belirtilmedi)',
      'allergy.unsure': 'Emin değilim (alerji durumu doğrulanmadı)',
      'allergy.reaction': ' · Reaksiyon: {r} · Şiddet: {s}',
      'triage.red': 'Kırmızı',
      'triage.yellow': 'Sarı',
      'triage.green': 'Yeşil',
      'triage.red.title': 'Acil Değerlendirme Önceliği',
      'triage.yellow.title': 'Öncelikli Değerlendirme',
      'triage.green.title': 'Standart Değerlendirme',
      'triage.reason.warnings1': '1 uyarı semptomu',
      'triage.reason.warningsN': '{n} uyarı semptomu',
      'triage.reason.complaints1': '1 ana şikayet',
      'triage.reason.complaintsN': '{n} ana şikayet',
      'triage.reason.noflag': 'Kırmızı bayrak bildirilmedi',
      'vital.height': 'Boy {v} cm',
      'vital.weight': 'Kilo {v} kg',
      'vital.blood': 'Kan grubu {v}',
      'vital.temp': 'Ateş {v} °C',
      'vital.hr': 'Nabız {v}/dk',
      'vital.bp': 'TA {sbp}/{dbp} mmHg',
      'vital.spo2': 'SpO2 %{v}',
      'vital.reported': 'Hasta beyanı: {value}. Hekim doğrulamalı.',
      'vf.temp': 'Ateş yüksekliği (hasta ölçümü)',
      'vf.hrHigh': 'Nabız yüksekliği (hasta ölçümü)',
      'vf.hrLow': 'Nabız düşüklüğü (hasta ölçümü)',
      'vf.bpHigh': 'Yüksek kan basıncı ölçümü (hasta beyanı)',
      'vf.bpLow': 'Düşük kan basıncı ölçümü (hasta beyanı)',
      'vf.spo2': 'Düşük oksijen satürasyonu (hasta ölçümü)',
      'miss.vitals.title': 'Vital bulgu girilmedi',
      'miss.vitals.detail': 'Hasta tarafından ölçüm girilmedi; muayene öncesi tamamlanabilir.',
      'miss.allergy.title': 'Alerji durumu doğrulanmadı',
      'miss.allergy.detail': 'Hasta “Emin değilim” seçeneğini işaretledi; ilaç öncesi sözel doğrulama gerekir.',
      'cmp.date': '12 Kasım 2026',
      'cmp.head': 'Önceki ziyaret ({date}): {parts}',
      'cmp.pain': 'Ağrı {cur}/10',
      'cmp.painDelta': 'Ağrı {prev}/10 → {cur}/10 ({delta})',
      'cmp.bp': 'TA {prevSbp}/{prevDbp} → {sbp}/{dbp} ({deltas})',
      'cmp.bpSame': 'TA {prevSbp}/{prevDbp}',
      'cmp.hr': 'Nabız {prev} → {cur} ({delta})',
      'cmp.hrSame': 'Nabız {v}/dk',
      'cmp.spo2': 'SpO₂ %{prev} → %{cur} ({delta})',
      'add.allergyRx': 'Alerji reaksiyonu (hasta beyanı): {reaction}; şiddet: {severity}.',
      'add.timeline': 'Semptom zaman çizelgesi: {parts}.',
      'add.onset': 'Başlangıç şekli: {v}',
      'add.course': 'Seyir: {v}',
      'add.recent': 'Son 6 ay tetkik / görüntüleme (hasta beyanı): {list}{when}.',
      'add.pregnancy': 'Hamilelik / emzirme durumu (hasta beyanı): {v}.',
      'add.access': 'Erişilebilirlik / refakatçi (hasta beyanı): {list}.',
      'absent': 'belirtilmedi',
      'flag.allergy.title': 'Alerji bildirimi',
      'flag.allergy.history': 'Hasta geçmişinde alerji ifadesi var.',
      'flag.allergyUnverified.title': 'Alerji durumu doğrulanmadı',
      'flag.allergyUnverified.detail': 'Hasta “Emin değilim” seçeneğini işaretledi; ilaç öncesi hekim doğrulaması gerekir.',
      'flag.crossBeta.title': 'Çapraz reaktivite hatırlatması',
      'flag.crossBeta.detail': 'Penisilin/beta-laktam alerjisi: diğer beta-laktam antibiyotiklerle çapraz reaktivite hekimce değerlendirilmeli.',
      'flag.crossNsaid.detail': 'NSAİİ duyarlılığı: eklem veya kanama şikayetleriyle birlikte hekimce değerlendirilmeli.',
      'flag.pregnancy.title': 'Hekim dikkatine: Hamilelik',
      'flag.pregnancy.detail': 'Hasta hamile olduğunu bildirdi; ilaç ve tetkik kararları öncesinde hekim değerlendirmesi gerekir.',
      'flag.breastfeeding.title': 'Hekim dikkatine: Emzirme',
      'flag.breastfeeding.detail': 'Hasta emzirdiğini bildirdi; ilaç ve tetkik kararları öncesinde hekim değerlendirmesi gerekir.',
      'flag.pregnancyUnsure.title': 'Hamilelik / emzirme durumu doğrulanmadı',
      'flag.pregnancyUnsure.detail': 'Hasta emin olmadığını bildirdi; ilaç veya tetkik öncesi doğrulanmalıdır.',
      'flag.recentTests.title': 'Son 6 ay tetkik öyküsü',
      'flag.recentTests.detail': 'Hasta beyanı: {list}{when}. Mükerrer istem için hekim inceleyebilir.',
      'flag.access.title': 'Erişilebilirlik / refakatçi bilgisi',
      'flag.access.detail': 'Hasta beyanı: {list}. Görüşme düzeni buna göre ayarlanır.',
      'flag.anticoagWarn.title': 'Kan sulandırıcı + uyarı semptomu',
      'flag.anticoagWarn.detail': 'Kan sulandırıcı kullanımı ve bildirilen uyarı semptomları birlikte görülüyor; hekim ilaç–şikayet etkileşimini değerlendirmeli.',
      'flag.anticoag.title': 'Kan sulandırıcı kullanımı',
      'flag.anticoag.detail': 'Düzenli ilaçlarda kan sulandırıcı ifadesi var; hekim ilaç–şikayet etkileşimini değerlendirmeli.',
      'flag.drug.title': 'İlaç–şikayet etkileşimi',
      'flag.drugGlucose.detail': 'Diyabet ilacı kullanımı ile baş dönmesi, yorgunluk veya çarpıntı birlikte bildirildi; hekim değerlendirmesi gerekir.',
      'flag.drugBp.detail': 'Tansiyon/kalp ilacı kullanımı ile baş dönmesi, yorgunluk veya çarpıntı birlikte bildirildi; hekim değerlendirmesi gerekir.',
      'flag.regularMeds.title': 'Düzenli ilaç / kronik hastalık',
      'flag.regularMeds.detail': 'Hasta beyanı: {value}',
      'fq.warnings': 'Uyarı semptomları ne zaman başladı ve şu anda devam ediyor mu?',
      'fq.anticoag': 'Kan sulandırıcı ilacınızın son dozunu ne zaman aldınız?',
      'fq.allergy': 'Alerji tepkisi daha önce nasıl ortaya çıktı?',
      'fq.rest': 'Yakınmalarınız dinlenirken ne kadar sürüyor ve neyle hafifliyor?',
      'fq.exertion': 'Şikayetleriniz tetiklendikten sonra ne kadar sürede geçiyor?',
      'fq.similar': 'Daha önce benzer bir yakınma yaşadınız mı?',
      'fq.vary': 'Şikayetleriniz gün içinde değişiyor mu?',
      'soap.S': 'S (Subjektif):',
      'soap.O': 'O (Objektif):',
      'soap.A': 'A (Değerlendirme):',
      'soap.P': 'P (Plan):',
      'soap.noComplaint': 'Hasta beyanı bulunmuyor.',
      'soap.noMeasured': 'Sağlık ekibi tarafından ölçülmüş vital bulgu veya fizik muayene verisi yoktur; aşağıdaki ölçümler hasta beyanıdır ve hekim tarafından doğrulanmalıdır.',
      'soap.patientVitals': 'Hasta bildirimi ölçümler: {list}.',
      'soap.noVitals': 'Bu ön anamnez formunda ölçülmüş vital bulgu veya fizik muayene verisi yoktur; yalnızca hasta beyanı ve form yanıtları mevcuttur.',
      'soap.pain': 'Hasta bildirimi ağrı şiddeti: {v}/10.',
      'soap.adaptive': 'Ek hasta yanıtı: {question} → {answer}',
      'soap.attachments': 'Hasta tarafından yüklenen belge: {list} (hekim incelemesi bekliyor).',
      'soap.noAttachments': 'Hasta tarafından yüklenen tetkik veya rapor bulunmamaktadır.',
      'soap.document': 'Belge',
      'soap.pending': 'Hekim değerlendirmesi bekliyor; bu ön anamnez notu tanı içermez.',
      'soap.triage': 'Ön triyaj: {label} · {title} ({score}/100).',
      'soap.flags': 'Klinik destek bayrakları: {list}.',
      'soap.planRed': 'Hekim tarafından öncelikli değerlendirme.',
      'soap.planGreen': 'Hekim muayenesi ve klinik değerlendirme.',
      'soap.planNote': 'Tanı, tetkik ve tedavi kararları hekim değerlendirmesine aittir.'
    },
    en: {
      'hdr.chief': 'CHIEF COMPLAINT AND DURATION',
      'hdr.history': 'HISTORY SUMMARY',
      'hdr.medical': 'MEDICAL HISTORY AND MEDICATIONS',
      'sum.chief': 'Chief complaint: {list}.',
      'sum.region': '\nRegion: {list}.',
      'sum.duration': '\nOnset / duration: {value}',
      'sum.note': 'Patient\'s additional note: "{note}"',
      'sum.note.absent': 'Patient\'s additional note: Not reported by the patient.',
      'sum.chronic': 'Chronic conditions and regular medications (patient-reported): {value}',
      'sum.chronic.absent': 'Chronic conditions and regular medications: Not reported by the patient.',
      'sum.allergy': 'Known allergies (patient-reported): {value}',
      'sum.allergy.absent': 'Known allergies: Not reported by the patient.',
      'sum.warnings': 'Warning symptoms reported by the patient: {list}.',
      'sum.warnings.absent': 'Warning symptoms reported by the patient: Not reported by the patient.',
      'allergy.none': 'No known allergies',
      'allergy.var.nodetail': 'Yes (details not specified)',
      'allergy.unsure': 'Not sure (allergy status unconfirmed)',
      'allergy.reaction': ' · Reaction: {r} · Severity: {s}',
      'triage.red': 'Red',
      'triage.yellow': 'Yellow',
      'triage.green': 'Green',
      'triage.red.title': 'Emergency Assessment Priority',
      'triage.yellow.title': 'Priority Assessment',
      'triage.green.title': 'Standard Assessment',
      'triage.reason.warnings1': '1 warning symptom',
      'triage.reason.warningsN': '{n} warning symptoms',
      'triage.reason.complaints1': '1 chief complaint',
      'triage.reason.complaintsN': '{n} chief complaints',
      'triage.reason.noflag': 'No red flags reported',
      'vital.height': 'Height {v} cm',
      'vital.weight': 'Weight {v} kg',
      'vital.blood': 'Blood type {v}',
      'vital.temp': 'Temperature {v} °C',
      'vital.hr': 'Pulse {v}/min',
      'vital.bp': 'BP {sbp}/{dbp} mmHg',
      'vital.spo2': 'SpO2 {v}%',
      'vital.reported': 'Patient-reported: {value}. Physician should verify.',
      'vf.temp': 'Elevated temperature (patient-reported)',
      'vf.hrHigh': 'Elevated heart rate (patient-reported)',
      'vf.hrLow': 'Low heart rate (patient-reported)',
      'vf.bpHigh': 'High blood pressure reading (patient-reported)',
      'vf.bpLow': 'Low blood pressure reading (patient-reported)',
      'vf.spo2': 'Low oxygen saturation (patient-reported)',
      'miss.vitals.title': 'No vital signs entered',
      'miss.vitals.detail': 'No measurements entered by the patient; can be completed before examination.',
      'miss.allergy.title': 'Allergy status unconfirmed',
      'miss.allergy.detail': 'Patient selected "Not sure"; physician verification is required before medication.',
      'cmp.date': '12 November 2026',
      'cmp.head': 'Previous visit ({date}): {parts}',
      'cmp.pain': 'Pain {cur}/10',
      'cmp.painDelta': 'Pain {prev}/10 → {cur}/10 ({delta})',
      'cmp.bp': 'BP {prevSbp}/{prevDbp} → {sbp}/{dbp} ({deltas})',
      'cmp.bpSame': 'BP {prevSbp}/{prevDbp}',
      'cmp.hr': 'Pulse {prev} → {cur} ({delta})',
      'cmp.hrSame': 'Pulse {v}/min',
      'cmp.spo2': 'SpO₂ {prev}% → {cur}% ({delta})',
      'add.allergyRx': 'Allergic reaction (patient-reported): {reaction}; severity: {severity}.',
      'add.timeline': 'Symptom timeline: {parts}.',
      'add.onset': 'Onset pattern: {v}',
      'add.course': 'Course: {v}',
      'add.recent': 'Tests / imaging in the last 6 months (patient-reported): {list}{when}.',
      'add.pregnancy': 'Pregnancy / breastfeeding (patient-reported): {v}.',
      'add.access': 'Accessibility / companion (patient-reported): {list}.',
      'absent': 'not specified',
      'flag.allergy.title': 'Allergy reported',
      'flag.allergy.history': 'Allergy mentioned in the patient\'s history.',
      'flag.allergyUnverified.title': 'Allergy status unconfirmed',
      'flag.allergyUnverified.detail': 'Patient selected "Not sure"; physician verification is required before medication.',
      'flag.crossBeta.title': 'Cross-reactivity reminder',
      'flag.crossBeta.detail': 'Penicillin/beta-lactam allergy: cross-reactivity with other beta-lactam antibiotics should be assessed by the physician.',
      'flag.crossNsaid.detail': 'NSAID sensitivity: should be assessed by the physician together with joint or bleeding complaints.',
      'flag.pregnancy.title': 'Physician attention: Pregnancy',
      'flag.pregnancy.detail': 'Patient reported being pregnant; physician assessment is required before medication or test decisions.',
      'flag.breastfeeding.title': 'Physician attention: Breastfeeding',
      'flag.breastfeeding.detail': 'Patient reported breastfeeding; physician assessment is required before medication or test decisions.',
      'flag.pregnancyUnsure.title': 'Pregnancy / breastfeeding status unconfirmed',
      'flag.pregnancyUnsure.detail': 'Patient reported being unsure; this should be verified before medication or tests.',
      'flag.recentTests.title': 'Tests in the last 6 months',
      'flag.recentTests.detail': 'Patient-reported: {list}{when}. The physician may review to avoid duplicate orders.',
      'flag.access.title': 'Accessibility / companion information',
      'flag.access.detail': 'Patient-reported: {list}. The visit setup is arranged accordingly.',
      'flag.anticoagWarn.title': 'Blood thinner + warning symptom',
      'flag.anticoagWarn.detail': 'Blood thinner use and reported warning symptoms appear together; the physician should assess the drug–symptom interaction.',
      'flag.anticoag.title': 'Blood thinner use',
      'flag.anticoag.detail': 'Blood thinner mentioned among regular medications; the physician should assess the drug–symptom interaction.',
      'flag.drug.title': 'Drug–symptom interaction',
      'flag.drugGlucose.detail': 'Diabetes medication use was reported together with dizziness, fatigue or palpitations; physician assessment is required.',
      'flag.drugBp.detail': 'Blood pressure/heart medication use was reported together with dizziness, fatigue or palpitations; physician assessment is required.',
      'flag.regularMeds.title': 'Regular medication / chronic condition',
      'flag.regularMeds.detail': 'Patient-reported: {value}',
      'fq.warnings': 'When did the warning symptoms start, and are they still present?',
      'fq.anticoag': 'When did you take the last dose of your blood thinner?',
      'fq.allergy': 'How did the allergic reaction appear previously?',
      'fq.rest': 'How long do your symptoms last at rest, and what relieves them?',
      'fq.exertion': 'How long after being triggered do your symptoms resolve?',
      'fq.similar': 'Have you experienced a similar complaint before?',
      'fq.vary': 'Do your symptoms change during the day?',
      'soap.S': 'S (Subjective):',
      'soap.O': 'O (Objective):',
      'soap.A': 'A (Assessment):',
      'soap.P': 'P (Plan):',
      'soap.noComplaint': 'No patient statement available.',
      'soap.noMeasured': 'There are no vital signs or physical examination data measured by the care team; the readings below are patient-reported and must be verified by the physician.',
      'soap.patientVitals': 'Patient-reported readings: {list}.',
      'soap.noVitals': 'This pre-anamnesis form contains no measured vital signs or physical examination data; only patient statements and form answers are available.',
      'soap.pain': 'Patient-reported pain severity: {v}/10.',
      'soap.adaptive': 'Additional patient answer: {question} → {answer}',
      'soap.attachments': 'Document uploaded by the patient: {list} (awaiting physician review).',
      'soap.noAttachments': 'No tests or reports were uploaded by the patient.',
      'soap.document': 'Document',
      'soap.pending': 'Awaiting physician assessment; this pre-anamnesis note contains no diagnosis.',
      'soap.triage': 'Pre-triage: {label} · {title} ({score}/100).',
      'soap.flags': 'Clinical support flags: {list}.',
      'soap.planRed': 'Priority assessment by the physician.',
      'soap.planGreen': 'Physician examination and clinical assessment.',
      'soap.planNote': 'Diagnosis, test and treatment decisions belong to the physician\'s assessment.'
    },
    ar: {
      'hdr.chief': 'الشكوى الرئيسية والمدة',
      'hdr.history': 'ملخص القصة المرضية',
      'hdr.medical': 'التاريخ المرضي والأدوية',
      'sum.chief': 'الشكوى الرئيسية: {list}.',
      'sum.region': '\nالمنطقة: {list}.',
      'sum.duration': '\nالبداية / المدة: {value}',
      'sum.note': 'ملاحظة المريض الإضافية: "{note}"',
      'sum.note.absent': 'ملاحظة المريض الإضافية: لم يذكرها المريض.',
      'sum.chronic': 'الأمراض المزمنة والأدوية المنتظمة (بحسب إفادة المريض): {value}',
      'sum.chronic.absent': 'الأمراض المزمنة والأدوية المنتظمة: لم يذكرها المريض.',
      'sum.allergy': 'الحساسية المعروفة (بحسب إفادة المريض): {value}',
      'sum.allergy.absent': 'الحساسية المعروفة: لم يذكرها المريض.',
      'sum.warnings': 'أعراض التحذير التي ذكرها المريض: {list}.',
      'sum.warnings.absent': 'أعراض التحذير التي ذكرها المريض: لم يذكرها المريض.',
      'allergy.none': 'لا توجد حساسية معروفة',
      'allergy.var.nodetail': 'نعم (لم تُذكر التفاصيل)',
      'allergy.unsure': 'غير متأكد (لم يتم تأكيد حالة الحساسية)',
      'allergy.reaction': ' · التفاعل: {r} · الشدة: {s}',
      'triage.red': 'أحمر',
      'triage.yellow': 'أصفر',
      'triage.green': 'أخضر',
      'triage.red.title': 'أولوية التقييم العاجل',
      'triage.yellow.title': 'تقييم ذو أولوية',
      'triage.green.title': 'تقييم اعتيادي',
      'triage.reason.warnings1': 'عرض تحذيري واحد',
      'triage.reason.warningsN': '{n} من أعراض التحذير',
      'triage.reason.complaints1': 'شكوى رئيسية واحدة',
      'triage.reason.complaintsN': '{n} شكاوى رئيسية',
      'triage.reason.noflag': 'لم تُذكر أي علامات حمراء',
      'vital.height': 'الطول {v} سم',
      'vital.weight': 'الوزن {v} كغ',
      'vital.blood': 'فصيلة الدم {v}',
      'vital.temp': 'الحرارة {v} °م',
      'vital.hr': 'النبض {v}/دقيقة',
      'vital.bp': 'ضغط الدم {sbp}/{dbp} mmHg',
      'vital.spo2': 'SpO₂ %{v}',
      'vital.reported': 'إفادة المريض: {value}. يجب على الطبيب التحقق.',
      'vf.temp': 'ارتفاع الحرارة (قياس المريض)',
      'vf.hrHigh': 'ارتفاع معدل النبض (قياس المريض)',
      'vf.hrLow': 'انخفاض معدل النبض (قياس المريض)',
      'vf.bpHigh': 'قياس مرتفع لضغط الدم (إفادة المريض)',
      'vf.bpLow': 'قياس منخفض لضغط الدم (إفادة المريض)',
      'vf.spo2': 'انخفاض تشبع الأكسجين (قياس المريض)',
      'miss.vitals.title': 'لم تُدخل العلامات الحيوية',
      'miss.vitals.detail': 'لم يدخل المريض أي قياسات؛ يمكن استكمالها قبل الفحص.',
      'miss.allergy.title': 'حالة الحساسية غير مؤكدة',
      'miss.allergy.detail': 'اختار المريض "غير متأكد"؛ يلزم تحقق الطبيب قبل إعطاء الدواء.',
      'cmp.date': '12 نوفمبر 2026',
      'cmp.head': 'الزيارة السابقة ({date}): {parts}',
      'cmp.pain': 'الألم {cur}/10',
      'cmp.painDelta': 'الألم {prev}/10 → {cur}/10 ({delta})',
      'cmp.bp': 'ضغط الدم {prevSbp}/{prevDbp} → {sbp}/{dbp} ({deltas})',
      'cmp.bpSame': 'ضغط الدم {prevSbp}/{prevDbp}',
      'cmp.hr': 'النبض {prev} → {cur} ({delta})',
      'cmp.hrSame': 'النبض {v}/دقيقة',
      'cmp.spo2': 'SpO₂ %{prev} → %{cur} ({delta})',
      'add.allergyRx': 'تفاعل الحساسية (إفادة المريض): {reaction}؛ الشدة: {severity}.',
      'add.timeline': 'الجدول الزمني للأعراض: {parts}.',
      'add.onset': 'نمط البداية: {v}',
      'add.course': 'المسار: {v}',
      'add.recent': 'الفحوصات / التصوير خلال آخر 6 أشهر (إفادة المريض): {list}{when}.',
      'add.pregnancy': 'الحمل / الرضاعة (إفادة المريض): {v}.',
      'add.access': 'إمكانية الوصول / المرافق (إفادة المريض): {list}.',
      'absent': 'غير مذكور',
      'flag.allergy.title': 'إفادة بحساسية',
      'flag.allergy.history': 'ذُكرت الحساسية في تاريخ المريض.',
      'flag.allergyUnverified.title': 'حالة الحساسية غير مؤكدة',
      'flag.allergyUnverified.detail': 'اختار المريض "غير متأكد"؛ يلزم تحقق الطبيب قبل إعطاء الدواء.',
      'flag.crossBeta.title': 'تذكير بالتفاعل المتبادل',
      'flag.crossBeta.detail': 'حساسية البنسلين/بيتا-لاكتام: يجب على الطبيب تقييم التفاعل المتبادل مع المضادات الحيوية الأخرى من عائلة بيتا-لاكتام.',
      'flag.crossNsaid.detail': 'تحسس من مضادات الالتهاب غير الستيرويدية: يجب على الطبيب تقييمه مع شكاوى المفاصل أو النزف.',
      'flag.pregnancy.title': 'تنبيه للطبيب: الحمل',
      'flag.pregnancy.detail': 'أفادت المريضة بأنها حامل؛ يلزم تقييم الطبيب قبل قرارات الأدوية أو الفحوصات.',
      'flag.breastfeeding.title': 'تنبيه للطبيب: الرضاعة',
      'flag.breastfeeding.detail': 'أفادت المريضة بأنها ترضع؛ يلزم تقييم الطبيب قبل قرارات الأدوية أو الفحوصات.',
      'flag.pregnancyUnsure.title': 'حالة الحمل / الرضاعة غير مؤكدة',
      'flag.pregnancyUnsure.detail': 'أفادت المريضة بعدم التأكد؛ يجب التحقق قبل الدواء أو الفحوصات.',
      'flag.recentTests.title': 'الفحوصات خلال آخر 6 أشهر',
      'flag.recentTests.detail': 'إفادة المريض: {list}{when}. يمكن للطبيب المراجعة لتجنب تكرار الطلبات.',
      'flag.access.title': 'معلومات إمكانية الوصول / المرافق',
      'flag.access.detail': 'إفادة المريض: {list}. يُرتَّب تنظيم الزيارة وفقًا لذلك.',
      'flag.anticoagWarn.title': 'مميع دم + عرض تحذيري',
      'flag.anticoagWarn.detail': 'يظهر استخدام مميع الدم مع أعراض تحذيرية مُبلَّغ عنها؛ يجب على الطبيب تقييم التفاعل بين الدواء والأعراض.',
      'flag.anticoag.title': 'استخدام مميع الدم',
      'flag.anticoag.detail': 'ذُكر مميع الدم ضمن الأدوية المنتظمة؛ يجب على الطبيب تقييم التفاعل بين الدواء والأعراض.',
      'flag.drug.title': 'تفاعل دواء–عرض',
      'flag.drugGlucose.detail': 'أُبلغ عن استخدام دواء السكري مع الدوخة أو التعب أو الخفقان؛ يلزم تقييم الطبيب.',
      'flag.drugBp.detail': 'أُبلغ عن استخدام دواء ضغط الدم/القلب مع الدوخة أو التعب أو الخفقان؛ يلزم تقييم الطبيب.',
      'flag.regularMeds.title': 'دواء منتظم / مرض مزمن',
      'flag.regularMeds.detail': 'إفادة المريض: {value}',
      'fq.warnings': 'متى بدأت أعراض التحذير وهل ما زالت مستمرة الآن؟',
      'fq.anticoag': 'متى تناولت آخر جرعة من مميع الدم؟',
      'fq.allergy': 'كيف ظهر تفاعل الحساسية في السابق؟',
      'fq.rest': 'كم تستمر أعراضك أثناء الراحة وبماذا تخف؟',
      'fq.exertion': 'كم يستغرق زوال أعراضك بعد تحفزها؟',
      'fq.similar': 'هل عانيت من شكوى مشابهة من قبل؟',
      'fq.vary': 'هل تتغير أعراضك خلال اليوم؟',
      'soap.S': 'S (ذاتي):',
      'soap.O': 'O (موضوعي):',
      'soap.A': 'A (التقييم):',
      'soap.P': 'P (الخطة):',
      'soap.noComplaint': 'لا يوجد بيان من المريض.',
      'soap.noMeasured': 'لا توجد علامات حيوية أو بيانات فحص سريري مقاسة من الفريق الطبي؛ القياسات أدناه من إفادة المريض ويجب أن يتحقق منها الطبيب.',
      'soap.patientVitals': 'القياسات المبلّغ عنها من المريض: {list}.',
      'soap.noVitals': 'لا يحتوي نموذج ما قبل التاريخ المرضي هذا على علامات حيوية أو بيانات فحص سريري مقاسة؛ تتوفر فقط إفادات المريض وإجابات النموذج.',
      'soap.pain': 'شدة الألم بحسب إفادة المريض: {v}/10.',
      'soap.adaptive': 'إجابة إضافية من المريض: {question} → {answer}',
      'soap.attachments': 'مستند رفعه المريض: {list} (بانتظار مراجعة الطبيب).',
      'soap.noAttachments': 'لم يرفع المريض أي فحوصات أو تقارير.',
      'soap.document': 'مستند',
      'soap.pending': 'بانتظار تقييم الطبيب؛ لا تحتوي ملاحظة ما قبل التاريخ المرضي هذه على أي تشخيص.',
      'soap.triage': 'الفرز المسبق: {label} · {title} ({score}/100).',
      'soap.flags': 'تنبيهات الدعم السريري: {list}.',
      'soap.planRed': 'تقييم عاجل من قبل الطبيب.',
      'soap.planGreen': 'فحص الطبيب والتقييم السريري.',
      'soap.planNote': 'قرارات التشخيص والفحوصات والعلاج من اختصاص تقييم الطبيب.'
    }
  };

  function tx(lang, key, vars) {
    const l = normalizeLang(lang);
    let s = TXT[l] && TXT[l][key] !== undefined ? TXT[l][key] : TXT.tr[key];
    if (s === undefined) return key;
    return s.replace(/\{(\w+)\}/g, function (m, k) { return vars && vars[k] !== undefined ? String(vars[k]) : m; });
  }

  const COMPLAINT_QUESTIONS_L10N = {
    en: {
      cardiology: {
        'Göğüs sıkışması': 'How long does the chest tightness last, and does it change with breathing?',
        'Nefes darlığı': 'Does the shortness of breath occur with exertion or also at rest?',
        'Çarpıntı': 'How long does the palpitation last, and is it regular?',
        'Baş dönmesi': 'Does the dizziness occur when standing up, and is fainting associated?',
        'Yorgunluk': 'When during the day does the fatigue become more pronounced?'
      },
      orthopedics: {
        'Diz ağrısı': 'Does the knee pain worsen with weight bearing; is there catching or locking?',
        'Bel/sırt ağrısı': 'Does the lower back pain radiate to the legs; is there numbness or weakness?',
        'Omuz ağrısı': 'Does the shoulder pain limit lifting your arm?',
        'Ayak bileği burkulması': 'Is the ankle swollen; can you bear weight on it?',
        'Eklem sertliği': 'How long does the joint stiffness last in the morning?'
      },
      ent: {
        'Boğaz ağrısı': 'Does the sore throat make swallowing difficult; is fever associated?',
        'Burun tıkanıklığı': 'Is the nasal congestion one-sided or two-sided?',
        'Kulak ağrısı': 'Is the earache accompanied by hearing loss or discharge?',
        'Ses kısıklığı': 'How many days has the hoarseness lasted, and does it resolve completely?',
        'Baş dönmesi': 'How long does the dizziness last; is tinnitus associated?'
      },
      internal: {
        'Karın ağrısı': 'Where exactly is the abdominal pain, and does it change with food?',
        'Bulantı / kusma': 'How many times did you vomit, and can you keep fluids down?',
        'İshal': 'How many days has the diarrhea lasted, and is fever associated?',
        'Ateş': 'How high did the fever get, and how many days has it lasted?',
        'Halsizlik': 'When during the day does the weakness become more pronounced?'
      }
    },
    ar: {
      cardiology: {
        'Göğüs sıkışması': 'كم يستمر ضيق الصدر وهل يتغير مع التنفس؟',
        'Nefes darlığı': 'هل يحدث ضيق التنفس مع المجهود أم حتى أثناء الراحة؟',
        'Çarpıntı': 'كم يستمر الخفقان وهل هو منتظم؟',
        'Baş dönmesi': 'هل تحدث الدوخة عند الوقوف؛ وهل يصاحبها إغماء؟',
        'Yorgunluk': 'متى يشتد التعب خلال اليوم؟'
      },
      orthopedics: {
        'Diz ağrısı': 'هل يزداد ألم الركبة عند تحميل الوزن؛ وهل يحدث تعثر أو قفل؟',
        'Bel/sırt ağrısı': 'هل يمتد ألم أسفل الظهر إلى الساقين؛ وهل يوجد تنميل أو ضعف؟',
        'Omuz ağrısı': 'هل يحد ألم الكتف من قدرتك على رفع الذراع؟',
        'Ayak bileği burkulması': 'هل الكاحل متورم؛ وهل تستطيع الوقوف عليه؟',
        'Eklem sertliği': 'كم تستمر صلابة المفاصل في الصباح؟'
      },
      ent: {
        'Boğaz ağrısı': 'هل يصعّب التهاب الحلق البلع؛ وهل تصاحبه حمّى؟',
        'Burun tıkanıklığı': 'هل انسداد الأنف في جهة واحدة أم في الجهتين؟',
        'Kulak ağrısı': 'هل يصاحب ألم الأذن ضعف في السمع أو إفرازات؟',
        'Ses kısıklığı': 'منذ كم يوم تستمر بحة الصوت وهل تزول تمامًا؟',
        'Baş dönmesi': 'كم تستمر الدوخة؛ وهل يصاحبها طنين في الأذن؟'
      },
      internal: {
        'Karın ağrısı': 'أين يقع ألم البطن تحديدًا وهل يتغير مع الطعام؟',
        'Bulantı / kusma': 'كم مرة تقيأت وهل تستطيع تناول السوائل؟',
        'İshal': 'منذ كم يوم يستمر الإسهال وهل تصاحبه حمّى؟',
        'Ateş': 'إلى كم درجة ارتفعت الحمّى ومنذ كم يوم؟',
        'Halsizlik': 'متى يشتد الوهن خلال اليوم؟'
      }
    }
  };

  const PROTOCOL_STEPS_L10N = {
    en: {
      cardiology: ['12-lead ECG obtained', 'Vital signs repeated (BP, pulse, SpO₂)', 'Cardiology physician informed for emergency assessment'],
      orthopedics: ['Affected limb immobilized / no weight bearing', 'Neurovascular examination recorded', 'Physician / emergency department informed'],
      ent: ['Airway and breathing assessed', 'Vital signs repeated', 'Emergency department / ENT physician informed'],
      internal: ['Vital signs and bleeding status assessed', 'Physician informed, IV access / test preparation arranged', 'Transfer to emergency department initiated']
    },
    ar: {
      cardiology: ['تم إجراء تخطيط قلب بـ 12 اتجاهًا', 'تم تكرار العلامات الحيوية (ضغط الدم، النبض، SpO₂)', 'تم إبلاغ طبيب القلب للتقييم العاجل'],
      orthopedics: ['تم تثبيت الطرف المصاب / منع تحميل الوزن', 'تم تسجيل الفحص العصبي الوعائي', 'تم إبلاغ الطبيب / قسم الطوارئ'],
      ent: ['تم تقييم مجرى الهواء والتنفس', 'تم تكرار العلامات الحيوية', 'تم إبلاغ قسم الطوارئ / طبيب الأنف والأذن والحنجرة'],
      internal: ['تم تقييم العلامات الحيوية وحالة النزف', 'تم إبلاغ الطبيب وترتيب الوريد / تحضير الفحوصات', 'تم بدء إجراءات التحويل إلى قسم الطوارئ']
    }
  };

  const FHIR_CHECKS_L10N = {
    en: {
      bundle: 'Bundle: resourceType, type, timestamp',
      entries: 'Entries: fullUrl and resourceType',
      patient: 'Patient: id and name',
      practitioner: 'Practitioner: name',
      'questionnaire-response': 'QuestionnaireResponse: status, subject, item',
      observations: 'Observation: code, subject, value',
      'detected-issues': 'DetectedIssue: code, patient, detail'
    },
    ar: {
      bundle: 'Bundle: resourceType والنوع والطابع الزمني',
      entries: 'المدخلات: fullUrl وresourceType',
      patient: 'Patient: المعرف والاسم',
      practitioner: 'Practitioner: الاسم',
      'questionnaire-response': 'QuestionnaireResponse: الحالة والموضوع والعناصر',
      observations: 'Observation: الرمز والموضوع والقيمة',
      'detected-issues': 'DetectedIssue: الرمز والمريض والتفاصيل'
    }
  };

  const DURATION_OPTIONS = Object.freeze([
    'Bugün başladı',
    '2–3 gün önce',
    '1 haftadan uzun süredir'
  ]);

  const BODY_REGIONS = Object.freeze([
    'Göğüs / göğüs kemiği',
    'Çene / boyun',
    'Sol omuz',
    'Sağ omuz',
    'Sol kol',
    'Sağ kol',
    'Karın / mide',
    'Bel / sırt',
    'Kalça',
    'Diz',
    'Ayak bileği / ayak'
  ]);

  const COMMON_HEADERS = Object.freeze({
    chief: 'ANA ŞİKAYET VE SÜRE',
    history: 'ÖYKÜ ÖZETİ',
    medical: 'TIBBİ GEÇMİŞ VE İLAÇLAR'
  });

  const RAW_SPECIALTIES = {
    cardiology: {
      label: 'Kardiyoloji',
      clinic: 'Kardiyoloji #2',
      department: 'Kardiyoloji',
      chiefComplaints: ['Nefes darlığı', 'Göğüs sıkışması', 'Çarpıntı', 'Baş dönmesi', 'Yorgunluk'],
      severities: ['Dinlenirken de devam ediyor', 'Merdiven/yokuş çıkarken kötüleşiyor', 'Yalnızca eforla ortaya çıkıyor'],
      redFlags: ['Sol kola/çeneye yayılan ağrı', 'Soğuk terleme', 'Bayılacak gibi olma hissi', NONE_RED_FLAG],
      severityLabel: 'Şiddet / efor ilişkisi',
      warningHeader: 'İLİŞKİLİ UYARI SEMPTOMLARI',
      historyPlaceholder: 'örn., Hipertansiyon, Ramipril 5 mg',
      historySuggestions: ['Hipertansiyon, Ramipril 5 mg', 'Tip 2 diyabet, Metformin 500 mg', 'Kan sulandırıcı kullanıyorum (Varfarin 5 mg)'],
      allergyPlaceholder: 'örn., Penisilin, fıstık',
      notePlaceholder: 'örn., Sıkışma merdiven çıkarken başladı ve oturunca da devam ediyor.',
      bodyMapTriggers: ['Göğüs sıkışması']
    },
    orthopedics: {
      label: 'Ortopedi',
      clinic: 'Ortopedi #3',
      department: 'Ortopedi',
      chiefComplaints: ['Diz ağrısı', 'Bel/sırt ağrısı', 'Omuz ağrısı', 'Ayak bileği burkulması', 'Eklem sertliği'],
      severities: ['Dinlenirken de devam ediyor', 'Hareketle/kalkarken kötüleşiyor', 'Yalnızca belirli hareketle ortaya çıkıyor'],
      redFlags: ['Ayakta duramama / yük verememe', 'Uyuşma veya güç kaybı', 'Şekil bozukluğu / açık yara', NONE_RED_FLAG],
      severityLabel: 'Şiddet / hareket ilişkisi',
      warningHeader: 'KAS-İSKELET UYARI SEMPTOMLARI',
      historyPlaceholder: 'örn., Osteoporoz, D vitamini 1000 IU',
      historySuggestions: ['Osteoporoz, D vitamini 1000 IU', 'Hipertansiyon, Ramipril 5 mg', 'Kan sulandırıcı kullanıyorum (Varfarin 5 mg)'],
      allergyPlaceholder: 'örn., Penisilin, lateks',
      notePlaceholder: 'örn., Bu sabah merdiven inerken dizim burkuldu ve üzerine basamıyorum.',
      bodyMapTriggers: ['Diz ağrısı', 'Bel/sırt ağrısı', 'Omuz ağrısı', 'Ayak bileği burkulması', 'Eklem sertliği']
    },
    ent: {
      label: 'KBB',
      clinic: 'KBB #1',
      department: 'Kulak Burun Boğaz',
      chiefComplaints: ['Boğaz ağrısı', 'Burun tıkanıklığı', 'Kulak ağrısı', 'Ses kısıklığı', 'Baş dönmesi'],
      severities: ['Dinlenirken de devam ediyor', 'Yutkunma/çiğneme ile kötüleşiyor', 'Yalnızca belirli tetikleyicilerle ortaya çıkıyor'],
      redFlags: ['Nefes almada zorlanma', 'Yutamama / tükürüğünü yutamama', 'Yüzde veya dudakta şişlik', NONE_RED_FLAG],
      severityLabel: 'Şiddet / tetikleyici ilişkisi',
      warningHeader: 'HAVA YOLU VE YUTMA UYARI SEMPTOMLARI',
      historyPlaceholder: 'örn., Alerjik rinit, Setirizin 10 mg',
      historySuggestions: ['Alerjik rinit, Setirizin 10 mg', 'Tip 2 diyabet, Metformin 500 mg', 'Kan sulandırıcı kullanıyorum (Varfarin 5 mg)'],
      allergyPlaceholder: 'örn., Polen, penisilin',
      notePlaceholder: 'örn., İki gündür boğazım ağrıyor, yutkunurken zorlanıyorum ve sesim kısıldı.',
      bodyMapTriggers: []
    },
    internal: {
      label: 'Dahiliye',
      clinic: 'Dahiliye #4',
      department: 'İç Hastalıkları',
      chiefComplaints: ['Karın ağrısı', 'Bulantı / kusma', 'İshal', 'Ateş', 'Halsizlik'],
      severities: ['Dinlenirken de devam ediyor', 'Yemekle/ilaçla kötüleşiyor', 'Yalnızca belirli durumlarda ortaya çıkıyor'],
      redFlags: ['Kanlı kusma veya dışkıda kan', 'Şiddetli ve sürekli karın ağrısı', 'Bilinç bulanıklığı / bayılma', NONE_RED_FLAG],
      severityLabel: 'Şiddet / seyir ilişkisi',
      warningHeader: 'GENEL UYARI SEMPTOMLARI',
      historyPlaceholder: 'örn., Tip 2 diyabet, Metformin 500 mg',
      historySuggestions: ['Tip 2 diyabet, Metformin 500 mg', 'Hipertansiyon, Ramipril 5 mg', 'Kan sulandırıcı kullanıyorum (Varfarin 5 mg)'],
      allergyPlaceholder: 'örn., Penisilin, sülfa',
      notePlaceholder: 'örn., Karın ağrım yemekten sonra artıyor ve bulantım var.',
      bodyMapTriggers: ['Karın ağrısı']
    }
  };

  function freezeOptions(list) {
    return Object.freeze(list.map(function (value) { return String(value); }));
  }

  function buildSpecialty(id, raw) {
    const options = Object.freeze({
      chiefComplaints: freezeOptions(raw.chiefComplaints),
      durations: DURATION_OPTIONS,
      severities: freezeOptions(raw.severities),
      redFlags: freezeOptions(raw.redFlags),
      painRegions: BODY_REGIONS
    });
    const warnings = options.redFlags.filter(function (v) { return v !== NONE_RED_FLAG; });
    const headers = Object.freeze({
      chief: COMMON_HEADERS.chief,
      history: COMMON_HEADERS.history,
      medical: COMMON_HEADERS.medical,
      warning: raw.warningHeader
    });
    return Object.freeze({
      id: id,
      label: raw.label,
      clinic: raw.clinic,
      department: raw.department,
      severityLabel: raw.severityLabel,
      historyPlaceholder: raw.historyPlaceholder,
      historySuggestions: freezeOptions(raw.historySuggestions),
      allergyPlaceholder: raw.allergyPlaceholder,
      notePlaceholder: raw.notePlaceholder,
      bodyMapTriggers: freezeOptions(raw.bodyMapTriggers),
      options: options,
      warningSymptoms: Object.freeze(warnings),
      headers: headers
    });
  }

  const SPECIALTIES = Object.freeze({
    cardiology: buildSpecialty('cardiology', RAW_SPECIALTIES.cardiology),
    orthopedics: buildSpecialty('orthopedics', RAW_SPECIALTIES.orthopedics),
    ent: buildSpecialty('ent', RAW_SPECIALTIES.ent),
    internal: buildSpecialty('internal', RAW_SPECIALTIES.internal)
  });

  const SPECIALTY_IDS = Object.freeze(Object.keys(SPECIALTIES));
  const OPTIONS = SPECIALTIES.cardiology.options;
  const WARNING_SYMPTOMS = SPECIALTIES.cardiology.warningSymptoms;
  const HEADERS = SPECIALTIES.cardiology.headers;

  const LLM_KEYS = Object.freeze([
    'chief_complaint_duration',
    'history_summary',
    'medical_history_medications',
    'warning_symptoms'
  ]);

  const PROVIDERS = Object.freeze({
    openai: Object.freeze({ label: 'OpenAI', model: 'gpt-4o-mini' }),
    openrouter: Object.freeze({ label: 'OpenRouter', model: 'openai/gpt-4o-mini' }),
    groq: Object.freeze({ label: 'Groq', model: 'llama-3.3-70b-versatile' }),
    anthropic: Object.freeze({ label: 'Anthropic', model: 'claude-haiku-5-5' }),
    google: Object.freeze({ label: 'Google Gemini', model: 'gemini-2.5-flash' })
  });

  function normalizeSpecialtyId(id) {
    return typeof id === 'string' && Object.prototype.hasOwnProperty.call(SPECIALTIES, id) ? id : 'cardiology';
  }

  function getSpecialty(id) {
    return SPECIALTIES[normalizeSpecialtyId(id)];
  }

  function cleanText(value, max) {
    if (typeof value !== 'string') return '';
    return value.replace(/\s+/g, ' ').trim().slice(0, max);
  }

  function uniqueAllowed(values, allowed) {
    if (!Array.isArray(values)) return [];
    const set = new Set(values.filter(function (v) { return typeof v === 'string'; }));
    return allowed.filter(function (v) { return set.has(v); });
  }

  const VITAL_RANGES = Object.freeze({
    temp: [30, 45], hr: [30, 220], sbp: [50, 260], dbp: [30, 160], spo2: [50, 100],
    height: [80, 250], weight: [20, 300]
  });
  const VITAL_KEYS = Object.freeze(Object.keys(VITAL_RANGES));
  const BLOOD_TYPES = Object.freeze(['A Rh(+)', 'A Rh(-)', 'B Rh(+)', 'B Rh(-)', 'AB Rh(+)', 'AB Rh(-)', '0 Rh(+)', '0 Rh(-)']);

  const ADAPTIVE_QUESTIONS = Object.freeze({
    'cardio-resp': Object.freeze({ question: 'Göğüs sıkışması nefes alıp vermekle değişiyor mu?', options: Object.freeze(['Değişmiyor', 'Nefes almakla artıyor', 'Nefes almakla hafifliyor', 'Emin değilim']) }),
    'cardio-palp': Object.freeze({ question: 'Çarpıntı aniden mi başlıyor?', options: Object.freeze(['Aniden başlıyor', 'Yavaşça artıyor', 'Emin değilim']) }),
    'cardio-dizzy': Object.freeze({ question: 'Baş dönmesi ayağa kalkınca mı belirginleşiyor?', options: Object.freeze(['Evet', 'Hayır', 'Emin değilim']) }),
    'cardio-general': Object.freeze({ question: 'Şikayetleriniz gün içinde dalgalanıyor mu?', options: Object.freeze(['Evet', 'Hayır', 'Emin değilim']) }),
    'ortho-knee': Object.freeze({ question: 'Yaralanma sonrası dizde boşalma veya kilitlenme oldu mu?', options: Object.freeze(['Evet', 'Hayır', 'Emin değilim']) }),
    'ortho-back': Object.freeze({ question: 'Bel/sırt ağrısı bacağa doğru yayılıyor mu?', options: Object.freeze(['Evet', 'Hayır', 'Emin değilim']) }),
    'ortho-shoulder': Object.freeze({ question: 'Omuz ağrısı kolunuzu kaldırmanızı kısıtlıyor mu?', options: Object.freeze(['Evet', 'Hayır', 'Emin değilim']) }),
    'ortho-general': Object.freeze({ question: 'Ağrı gece uykudan uyandırıyor mu?', options: Object.freeze(['Evet', 'Hayır', 'Emin değilim']) }),
    'ent-progress': Object.freeze({ question: 'Nefes alma veya yutma güçlüğü ne kadar hızlı ilerledi?', options: Object.freeze(['Son saatler içinde', '1-2 gün içinde', 'Daha uzun sürede', 'Emin değilim']) }),
    'ent-throat': Object.freeze({ question: 'Ateş veya öksürük eşlik ediyor mu?', options: Object.freeze(['Ateş var', 'Öksürük var', 'İkisi de var', 'Hiçbiri']) }),
    'ent-nose': Object.freeze({ question: 'Belirtiler mevsimsel mi artıyor?', options: Object.freeze(['Evet', 'Hayır', 'Emin değilim']) }),
    'ent-general': Object.freeze({ question: 'Şikayetleriniz gün içinde dalgalanıyor mu?', options: Object.freeze(['Evet', 'Hayır', 'Emin değilim']) }),
    'int-redflag': Object.freeze({ question: 'Kanama veya şiddetli ağrı ne zaman başladı?', options: Object.freeze(['Son 1 saat içinde', 'Bugün', 'Dünden beri', 'Emin değilim']) }),
    'int-fluid': Object.freeze({ question: 'Sıvı alımınız azaldı mı?', options: Object.freeze(['Evet, çok az', 'Hayır, yeterli', 'Emin değilim']) }),
    'int-fever': Object.freeze({ question: 'Ateş düşürücü aldınız mı?', options: Object.freeze(['Evet', 'Hayır']) }),
    'int-food': Object.freeze({ question: 'Şikayetleriniz yemekle ilişkili mi?', options: Object.freeze(['Evet', 'Hayır', 'Emin değilim']) })
  });

  // Rule-based adaptive question: only depends on selected complaints and red flags (no diagnosis).
  function getAdaptiveQuestion(raw, specialtyId) {
    const spec = getSpecialty(specialtyId);
    const src = raw && typeof raw === 'object' ? raw : {};
    const chiefs = Array.isArray(src.chiefComplaints) ? src.chiefComplaints : [];
    const flags = (Array.isArray(src.redFlags) ? src.redFlags : []).filter(function (v) { return v && v !== NONE_RED_FLAG; });
    const has = function (v) { return chiefs.indexOf(v) >= 0; };
    let id;
    if (spec.id === 'cardiology') {
      if (has('Göğüs sıkışması') || flags.indexOf('Sol kola/çeneye yayılan ağrı') >= 0) id = 'cardio-resp';
      else if (has('Çarpıntı')) id = 'cardio-palp';
      else if (has('Baş dönmesi')) id = 'cardio-dizzy';
      else id = 'cardio-general';
    } else if (spec.id === 'orthopedics') {
      if (has('Diz ağrısı') || flags.indexOf('Ayakta duramama / yük verememe') >= 0) id = 'ortho-knee';
      else if (has('Bel/sırt ağrısı')) id = 'ortho-back';
      else if (has('Omuz ağrısı')) id = 'ortho-shoulder';
      else id = 'ortho-general';
    } else if (spec.id === 'ent') {
      if (flags.length) id = 'ent-progress';
      else if (has('Boğaz ağrısı') || has('Ses kısıklığı')) id = 'ent-throat';
      else if (has('Burun tıkanıklığı')) id = 'ent-nose';
      else id = 'ent-general';
    } else {
      if (flags.length) id = 'int-redflag';
      else if (has('İshal') || has('Bulantı / kusma')) id = 'int-fluid';
      else if (has('Ateş')) id = 'int-fever';
      else id = 'int-food';
    }
    const q = ADAPTIVE_QUESTIONS[id];
    return { id: id, question: q.question, options: q.options.slice() };
  }

  function sanitizeVitals(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const out = {};
    VITAL_KEYS.forEach(function (key) {
      let v = src[key];
      if (typeof v === 'string') v = v.replace(',', '.').trim();
      if (v === '' || v === null || v === undefined) { out[key] = null; return; }
      const n = Number(v);
      const range = VITAL_RANGES[key];
      out[key] = Number.isFinite(n) && n >= range[0] && n <= range[1] ? Math.round(n * 10) / 10 : null;
    });
    out.bloodType = BLOOD_TYPES.indexOf(src.bloodType) >= 0 ? src.bloodType : null;
    return out;
  }

  function sanitizePainScore(value) {
    if (value === null || value === undefined || value === '') return null;
    const n = Number(value);
    return Number.isInteger(n) && n >= 0 && n <= 10 ? n : null;
  }

  function formatTrNumber(n) {
    return String(n).replace('.', ',');
  }

  function describeVitals(vitals, lang) {
    const v = sanitizeVitals(vitals);
    const l = normalizeLang(lang);
    const parts = [];
    if (v.height !== null) parts.push(tx(l, 'vital.height', { v: formatNum(l, v.height) }));
    if (v.weight !== null) parts.push(tx(l, 'vital.weight', { v: formatNum(l, v.weight) }));
    if (v.bloodType) parts.push(tx(l, 'vital.blood', { v: v.bloodType }));
    if (v.temp !== null) parts.push(tx(l, 'vital.temp', { v: formatNum(l, v.temp) }));
    if (v.hr !== null) parts.push(tx(l, 'vital.hr', { v: v.hr }));
    if (v.sbp !== null || v.dbp !== null) parts.push(tx(l, 'vital.bp', { sbp: v.sbp !== null ? v.sbp : '?', dbp: v.dbp !== null ? v.dbp : '?' }));
    if (v.spo2 !== null) parts.push(tx(l, 'vital.spo2', { v: v.spo2 }));
    return parts;
  }

  function analyzeVitals(raw, lang) {
    const l = normalizeLang(lang);
    const src = raw && typeof raw === 'object' ? raw : {};
    const v = sanitizeVitals(src.vitals !== undefined ? src.vitals : src);
    const flags = [];
    const add = function (id, level, title, detail) { flags.push({ id: id, level: level, title: title, detail: detail }); };
    const hrUnit = l === 'en' ? '/min' : l === 'ar' ? '/دقيقة' : '/dk';
    const report = function (value) { return tx(l, 'vital.reported', { value: value }); };
    if (v.temp !== null && v.temp >= 38) add('vital-temp', v.temp >= 39.5 ? 'warning' : 'info', tx(l, 'vf.temp'), report(formatNum(l, v.temp) + ' °C'));
    if (v.hr !== null && v.hr > 100) add('vital-hr-high', v.hr >= 120 ? 'warning' : 'info', tx(l, 'vf.hrHigh'), report(v.hr + hrUnit));
    if (v.hr !== null && v.hr < 50) add('vital-hr-low', 'warning', tx(l, 'vf.hrLow'), report(v.hr + hrUnit));
    const bp = (v.sbp !== null ? v.sbp : '?') + '/' + (v.dbp !== null ? v.dbp : '?') + ' mmHg';
    if ((v.sbp !== null && v.sbp >= 140) || (v.dbp !== null && v.dbp >= 90)) add('vital-bp-high', (v.sbp !== null && v.sbp >= 180) || (v.dbp !== null && v.dbp >= 110) ? 'warning' : 'info', tx(l, 'vf.bpHigh'), report(bp));
    if (v.sbp !== null && v.sbp < 90) add('vital-bp-low', 'warning', tx(l, 'vf.bpLow'), report(bp));
    if (v.spo2 !== null && v.spo2 < 95) add('vital-spo2', v.spo2 < 92 ? 'warning' : 'info', tx(l, 'vf.spo2'), report('%' + v.spo2));
    return flags;
  }

  function sanitizeAnswers(raw, specialtyId) {
    const spec = getSpecialty(specialtyId);
    const src = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
    const opts = spec.options;
    const chiefComplaints = uniqueAllowed(src.chiefComplaints, opts.chiefComplaints);
    const duration = opts.durations.indexOf(src.duration) >= 0 ? src.duration : '';
    const severity = opts.severities.indexOf(src.severity) >= 0 ? src.severity : '';
    let redFlags = uniqueAllowed(src.redFlags, opts.redFlags);
    // Concrete warning symptoms always win over "Hiçbiri" so an alert is never silently dropped.
    if (redFlags.some(function (v) { return v !== NONE_RED_FLAG; })) {
      redFlags = redFlags.filter(function (v) { return v !== NONE_RED_FLAG; });
    }
    const painRegions = uniqueAllowed(src.painRegions, BODY_REGIONS);
    const adaptiveQuestion = getAdaptiveQuestion({ chiefComplaints: chiefComplaints, redFlags: redFlags }, spec.id);
    const rawAdaptive = src.adaptive && typeof src.adaptive === 'object' ? src.adaptive : {};
    const adaptiveAnswer = adaptiveQuestion.options.indexOf(rawAdaptive.answer) >= 0 ? rawAdaptive.answer : '';

    const rawAllergies = cleanText(src.allergies, LIMITS.allergies);
    const noAllergyRe = /(bilinen alerji yok|alerjim yok|alerji yok|alerjisi yok|^yok$|no known allergies|no allergies|^none$|لا توجد حساسية|لا يوجد)/;
    let allergyStatus = ALLERGY_STATUSES.indexOf(src.allergyStatus) >= 0 ? src.allergyStatus : '';
    if (!allergyStatus && rawAllergies) allergyStatus = noAllergyRe.test(normalizeForMatch(rawAllergies)) ? 'yok' : 'var';
    let allergies = '';
    if (allergyStatus === 'yok') allergies = 'Bilinen alerji yok';
    else if (allergyStatus === 'emin_degilim') allergies = 'Emin değilim (alerji durumu doğrulanmadı)';
    else if (allergyStatus === 'var') allergies = rawAllergies || 'Var (ayrıntı belirtilmedi)';
    const allergyReaction = allergyStatus === 'var' && ALLERGY_REACTIONS.indexOf(src.allergyReaction) >= 0 ? src.allergyReaction : '';
    const allergySeverity = allergyStatus === 'var' && ALLERGY_SEVERITIES.indexOf(src.allergySeverity) >= 0 ? src.allergySeverity : '';

    let recentTests = uniqueAllowed(src.recentTests, RECENT_TEST_OPTIONS);
    if (recentTests.some(function (v) { return v !== NONE_RED_FLAG; })) recentTests = recentTests.filter(function (v) { return v !== NONE_RED_FLAG; });
    const recentTestsWhen = recentTests.some(function (v) { return v !== NONE_RED_FLAG; }) && RECENT_TEST_WHEN.indexOf(src.recentTestsWhen) >= 0 ? src.recentTestsWhen : '';

    return {
      chiefComplaints: chiefComplaints,
      duration: duration,
      severity: severity,
      redFlags: redFlags,
      painRegions: painRegions,
      painScore: sanitizePainScore(src.painScore),
      adaptive: { questionId: adaptiveQuestion.id, answer: adaptiveAnswer },
      vitals: sanitizeVitals(src.vitals),
      medicalHistory: cleanText(src.medicalHistory, LIMITS.medicalHistory),
      allergies: allergies,
      allergyStatus: allergyStatus,
      allergyReaction: allergyReaction,
      allergySeverity: allergySeverity,
      pregnancy: PREGNANCY_OPTIONS.indexOf(src.pregnancy) >= 0 ? src.pregnancy : '',
      recentTests: recentTests,
      recentTestsWhen: recentTestsWhen,
      onsetMode: ONSET_MODES.indexOf(src.onsetMode) >= 0 ? src.onsetMode : '',
      course: COURSE_OPTIONS.indexOf(src.course) >= 0 ? src.course : '',
      accessibilityNeeds: uniqueAllowed(src.accessibilityNeeds, ACCESSIBILITY_OPTIONS),
      note: cleanText(src.note, LIMITS.note)
    };
  }

  function shouldAskPregnancy(specialtyId, age) {
    const id = getSpecialty(specialtyId).id;
    const years = Number(age);
    return (id === 'cardiology' || id === 'internal' || id === 'orthopedics') && Number.isFinite(years) && years >= 18 && years <= 55;
  }

  function shouldAskAccessibility(specialtyId) {
    const id = getSpecialty(specialtyId).id;
    return id === 'cardiology' || id === 'ent';
  }

  function getMissingData(raw, specialtyId, lang) {
    const l = normalizeLang(lang);
    const a = sanitizeAnswers(raw, specialtyId);
    const out = [];
    if (VITAL_KEYS.every(function (k) { return a.vitals[k] === null; })) {
      out.push({ id: 'missing-vitals', title: tx(l, 'miss.vitals.title'), detail: tx(l, 'miss.vitals.detail') });
    }
    if (a.allergyStatus === 'emin_degilim') {
      out.push({ id: 'missing-allergy', title: tx(l, 'miss.allergy.title'), detail: tx(l, 'miss.allergy.detail') });
    }
    return out;
  }

  function signed(n) {
    return (n > 0 ? '+' : '') + n;
  }

  function compareWithPrevious(raw, specialtyId, lang) {
    const l = normalizeLang(lang);
    const a = sanitizeAnswers(raw, specialtyId);
    const prev = PREVIOUS_VISIT;
    const parts = [];
    if (a.painScore !== null) parts.push(tx(l, 'cmp.painDelta', { prev: prev.painScore, cur: a.painScore, delta: signed(a.painScore - prev.painScore) }));
    else parts.push(tx(l, 'cmp.pain', { cur: prev.painScore }));
    const v = a.vitals;
    if (v.sbp !== null || v.dbp !== null) {
      const deltas = [];
      if (v.sbp !== null) deltas.push(signed(v.sbp - prev.vitals.sbp));
      if (v.dbp !== null) deltas.push(signed(v.dbp - prev.vitals.dbp));
      parts.push(tx(l, 'cmp.bp', { prevSbp: prev.vitals.sbp, prevDbp: prev.vitals.dbp, sbp: v.sbp !== null ? v.sbp : '?', dbp: v.dbp !== null ? v.dbp : '?', deltas: deltas.join('/') }));
    } else parts.push(tx(l, 'cmp.bpSame', { prevSbp: prev.vitals.sbp, prevDbp: prev.vitals.dbp }));
    if (v.hr !== null) parts.push(tx(l, 'cmp.hr', { prev: prev.vitals.hr, cur: v.hr, delta: signed(v.hr - prev.vitals.hr) }));
    else parts.push(tx(l, 'cmp.hrSame', { v: prev.vitals.hr }));
    if (v.spo2 !== null && v.spo2 !== prev.vitals.spo2) parts.push(tx(l, 'cmp.spo2', { prev: prev.vitals.spo2, cur: v.spo2, delta: signed(v.spo2 - prev.vitals.spo2) }));
    return tx(l, 'cmp.head', { date: tx(l, 'cmp.date'), parts: parts.join(' · ') });
  }

  function describeAdditionalHistory(raw, specialtyId, lang) {
    const l = normalizeLang(lang);
    const a = sanitizeAnswers(raw, specialtyId);
    const lines = [];
    const opt = function (v) { return optionLabel(l, v); };
    if (a.allergyStatus === 'var' && (a.allergyReaction || a.allergySeverity)) {
      lines.push(tx(l, 'add.allergyRx', { reaction: a.allergyReaction ? opt(a.allergyReaction) : tx(l, 'absent'), severity: a.allergySeverity ? opt(a.allergySeverity) : tx(l, 'absent') }));
    }
    if (a.onsetMode || a.course) {
      const parts = [];
      if (a.onsetMode) parts.push(tx(l, 'add.onset', { v: opt(a.onsetMode) }));
      if (a.course) parts.push(tx(l, 'add.course', { v: opt(a.course) }));
      lines.push(tx(l, 'add.timeline', { parts: parts.join('; ') }));
    }
    if (a.recentTests.length) {
      lines.push(tx(l, 'add.recent', { list: a.recentTests.map(opt).join('; '), when: a.recentTestsWhen ? ' (' + opt(a.recentTestsWhen) + ')' : '' }));
    }
    if (a.pregnancy) lines.push(tx(l, 'add.pregnancy', { v: opt(a.pregnancy) }));
    if (a.accessibilityNeeds.length) lines.push(tx(l, 'add.access', { list: a.accessibilityNeeds.map(opt).join('; ') }));
    return lines;
  }

  function validateAnswers(raw, specialtyId) {
    const spec = getSpecialty(specialtyId);
    const answers = sanitizeAnswers(raw, spec.id);
    const errors = [];
    if (!answers.chiefComplaints.length) errors.push('En az bir ana şikayet seçin.');
    if (!answers.duration) errors.push('Şikayetlerinizin ne zaman başladığını seçin.');
    if (!answers.severity) errors.push('Şikayetlerinizin hareketle nasıl değiştiğini seçin.');
    if (!answers.redFlags.length) errors.push('Uyarı semptomlarını seçin veya Hiçbiri seçeneğini işaretleyin.');
    return { ok: errors.length === 0, errors: errors, answers: answers };
  }

  function getWarningSymptoms(answers, specialtyId) {
    const spec = getSpecialty(specialtyId);
    const list = answers && Array.isArray(answers.redFlags) ? answers.redFlags : [];
    return spec.warningSymptoms.filter(function (v) { return list.indexOf(v) >= 0; });
  }

  function shouldShowBodyMap(specialtyId, answers) {
    const spec = getSpecialty(specialtyId);
    const selected = answers && Array.isArray(answers.chiefComplaints) ? answers.chiefComplaints : [];
    return spec.bodyMapTriggers.some(function (v) { return selected.indexOf(v) >= 0; });
  }

  function sentence(text) {
    const t = String(text || '').trim();
    return /[.!?]$/.test(t) ? t : t + '.';
  }

  function localizedAllergy(a, l) {
    if (l === 'tr') return a.allergies;
    if (a.allergyStatus === 'yok') return tx(l, 'allergy.none');
    if (a.allergyStatus === 'emin_degilim') return tx(l, 'allergy.unsure');
    if (a.allergyStatus === 'var' && (!a.allergies || a.allergies === 'Var (ayrıntı belirtilmedi)')) return tx(l, 'allergy.var.nodetail');
    return localizePhrase(a.allergies, l);
  }

  function ruleBasedFields(raw, specialtyId, lang) {
    const l = normalizeLang(lang);
    const spec = getSpecialty(specialtyId);
    const a = sanitizeAnswers(raw, spec.id);
    const loc = localizedSpecialty(spec.id, l);
    const opt = function (v) { return optionLabel(l, v); };
    const warnings = getWarningSymptoms(a, spec.id).map(opt);
    const regionLine = a.painRegions.length ? tx(l, 'sum.region', { list: a.painRegions.map(opt).join('; ') }) : '';
    return {
      chief_complaint_duration: tx(l, 'sum.chief', { list: a.chiefComplaints.map(opt).join('; ') }) + regionLine + tx(l, 'sum.duration', { value: sentence(opt(a.duration)) }),
      history_summary: loc.severityLabel + ': ' + sentence(opt(a.severity)) + '\n' + (a.note ? tx(l, 'sum.note', { note: localizePhrase(a.note, l) }) : tx(l, 'sum.note.absent')),
      medical_history_medications: (a.medicalHistory
        ? tx(l, 'sum.chronic', { value: sentence(localizePhrase(a.medicalHistory, l)) })
        : tx(l, 'sum.chronic.absent')) + '\n' + (a.allergies
        ? tx(l, 'sum.allergy', { value: sentence(localizedAllergy(a, l)) })
        : tx(l, 'sum.allergy.absent')),
      warning_symptoms: warnings.length
        ? tx(l, 'sum.warnings', { list: warnings.join('; ') })
        : tx(l, 'sum.warnings.absent')
    };
  }

  function renderSummary(fields, specialtyId, lang) {
    const l = normalizeLang(lang);
    const loc = localizedSpecialty(specialtyId, l);
    return [
      tx(l, 'hdr.chief'), fields.chief_complaint_duration, '',
      tx(l, 'hdr.history'), fields.history_summary, '',
      tx(l, 'hdr.medical'), fields.medical_history_medications, '',
      loc.warningHeader, fields.warning_symptoms
    ].join('\n');
  }

  function ruleBasedSummary(answers, specialtyId, lang) {
    const spec = getSpecialty(specialtyId);
    return renderSummary(ruleBasedFields(answers, spec.id, lang), spec.id, lang);
  }

  /* ---------- Triage score (protocol rules, no diagnosis) ---------- */

  function computeTriage(raw, specialtyId, lang) {
    const l = normalizeLang(lang);
    const spec = getSpecialty(specialtyId);
    const a = sanitizeAnswers(raw, spec.id);
    const warnings = getWarningSymptoms(a, spec.id);
    const rest = a.severity === spec.options.severities[0];
    const restLabel = optionLabel(l, 'Dinlenirken de devam ediyor');
    if (warnings.length) {
      const score = Math.min(100, 85 + 5 * (warnings.length - 1) + (rest ? 10 : 0));
      return {
        level: 'red', label: tx(l, 'triage.red'), title: tx(l, 'triage.red.title'), score: score,
        reasons: [tx(l, warnings.length === 1 ? 'triage.reason.warnings1' : 'triage.reason.warningsN', { n: warnings.length })].concat(rest ? [restLabel] : [])
      };
    }
    if (rest || a.chiefComplaints.length >= 3) {
      const score = Math.min(80, 55 + (rest ? 15 : 0) + 5 * Math.max(0, a.chiefComplaints.length - 1));
      const reasons = [];
      if (rest) reasons.push(restLabel);
      if (a.chiefComplaints.length >= 3) reasons.push(tx(l, 'triage.reason.complaintsN', { n: a.chiefComplaints.length }));
      return { level: 'yellow', label: tx(l, 'triage.yellow'), title: tx(l, 'triage.yellow.title'), score: score, reasons: reasons };
    }
    const score = Math.min(45, 20 + (a.duration === DURATION_OPTIONS[0] ? 10 : a.duration === DURATION_OPTIONS[1] ? 5 : 0) + 5 * Math.max(0, a.chiefComplaints.length - 1));
    return { level: 'green', label: tx(l, 'triage.green'), title: tx(l, 'triage.green.title'), score: score, reasons: [tx(l, 'triage.reason.noflag')] };
  }

  /* ---------- Allergy and medication-symptom interaction flags ---------- */

  const ANTICOAGULANT_RE = /(kan sulandırıcı|kan cıvıltıcı|varfarin|warfarin|coumadin|apixaban|eliquis|rivaroksaban|rivaroxaban|xarelto|dabigatran|pradaxa|edoksaban|lixiana|enoksaparin|coraspin|aspirin|ekopirin|klopidogrel|plavix)/;
  const ALLERGY_RE = /(alerji|penisilin|amoksisilin|ampisilin|beta laktam|fıstık|lateks|polen|sülfa)/;
  const ANTIHYPERTENSIVE_RE = /(ramipril|amlodipin|lisinopril|losartan|valsartan|metoprolol|bisoprolol|karvedilol|hidroklorotiyazid|indapamid)/;
  const GLUCOSE_MED_RE = /(metformin|insulin|insülin|glukofaj|glifor|glinid|sülfonilüre|glimperid)/;
  const DIZZY_FATIGUE_PALP = ['Baş dönmesi', 'Yorgunluk', 'Çarpıntı'];

  function analyzeClinicalFlags(raw, specialtyId, lang) {
    const l = normalizeLang(lang);
    const spec = getSpecialty(specialtyId);
    const a = sanitizeAnswers(raw, spec.id);
    const warnings = getWarningSymptoms(a, spec.id);
    const med = normalizeForMatch(a.medicalHistory);
    const allergyNorm = normalizeForMatch(a.allergies);
    const flags = [];
    const opt = function (v) { return optionLabel(l, v); };
    const noAllergy = /(bilinen alerji yok|alerjim yok|alerji yok|alerjisi yok|^yok$|no known allergies|no allergies|^none$|لا توجد حساسية|لا يوجد)/.test(allergyNorm);
    const allergyUnsure = a.allergyStatus === 'emin_degilim';
    const hasAllergy = Boolean(a.allergies && !noAllergy && !allergyUnsure) || ALLERGY_RE.test(med);
    if (hasAllergy) {
      let detail = a.allergies && !noAllergy ? localizedAllergy(a, l) : tx(l, 'flag.allergy.history');
      if (a.allergyStatus === 'var' && (a.allergyReaction || a.allergySeverity)) {
        detail += tx(l, 'allergy.reaction', { r: a.allergyReaction ? opt(a.allergyReaction) : tx(l, 'absent'), s: a.allergySeverity ? opt(a.allergySeverity) : tx(l, 'absent') });
      }
      flags.push({ id: 'allergy', level: 'warning', title: tx(l, 'flag.allergy.title'), detail: detail });
    }
    if (allergyUnsure) {
      flags.push({
        id: 'allergy-unverified', level: 'info', title: tx(l, 'flag.allergyUnverified.title'),
        detail: tx(l, 'flag.allergyUnverified.detail')
      });
    }
    if (hasAllergy && /(penisilin|amoksisilin|ampisilin|beta.?laktam)/.test(allergyNorm)) {
      flags.push({
        id: 'cross-beta-lactam', level: 'info', title: tx(l, 'flag.crossBeta.title'),
        detail: tx(l, 'flag.crossBeta.detail')
      });
    }
    if (hasAllergy && /(nsaii|nsaid|non.?steroid|ibuprofen|naproksen|diklofenak|ketoprofen)/.test(allergyNorm)) {
      flags.push({
        id: 'cross-nsaid', level: 'info', title: tx(l, 'flag.crossBeta.title'),
        detail: tx(l, 'flag.crossNsaid.detail')
      });
    }
    if (a.pregnancy === 'Hamile') {
      flags.push({ id: 'pregnancy', level: 'warning', title: tx(l, 'flag.pregnancy.title'), detail: tx(l, 'flag.pregnancy.detail') });
    } else if (a.pregnancy === 'Emziriyor') {
      flags.push({ id: 'breastfeeding', level: 'info', title: tx(l, 'flag.breastfeeding.title'), detail: tx(l, 'flag.breastfeeding.detail') });
    } else if (a.pregnancy === 'Emin değilim') {
      flags.push({ id: 'pregnancy-unsure', level: 'info', title: tx(l, 'flag.pregnancyUnsure.title'), detail: tx(l, 'flag.pregnancyUnsure.detail') });
    }
    if (a.recentTests.some(function (v) { return v !== NONE_RED_FLAG; })) {
      flags.push({
        id: 'recent-tests', level: 'info', title: tx(l, 'flag.recentTests.title'),
        detail: tx(l, 'flag.recentTests.detail', { list: a.recentTests.map(opt).join(', '), when: a.recentTestsWhen ? ' (' + opt(a.recentTestsWhen) + ')' : '' })
      });
    }
    if (a.accessibilityNeeds.length) {
      flags.push({
        id: 'accessibility', level: 'info', title: tx(l, 'flag.access.title'),
        detail: tx(l, 'flag.access.detail', { list: a.accessibilityNeeds.map(opt).join('; ') })
      });
    }
    const anticoagulant = ANTICOAGULANT_RE.test(med + ' ' + allergyNorm);
    if (anticoagulant) {
      if (warnings.length) {
        flags.push({
          id: 'anticoagulant-interaction', level: 'warning', title: tx(l, 'flag.anticoagWarn.title'),
          detail: tx(l, 'flag.anticoagWarn.detail')
        });
      } else {
        flags.push({
          id: 'anticoagulant', level: 'info', title: tx(l, 'flag.anticoag.title'),
          detail: tx(l, 'flag.anticoag.detail')
        });
      }
    }
    let specificDrugFlag = false;
    const hasSymptom = function (list) {
      return a.chiefComplaints.some(function (c) { return list.indexOf(c) >= 0; });
    };
    if (!anticoagulant && GLUCOSE_MED_RE.test(med) && hasSymptom(DIZZY_FATIGUE_PALP)) {
      flags.push({
        id: 'glucose-med-symptom', level: 'info', title: tx(l, 'flag.drug.title'),
        detail: tx(l, 'flag.drugGlucose.detail')
      });
      specificDrugFlag = true;
    }
    if (!anticoagulant && ANTIHYPERTENSIVE_RE.test(med) && hasSymptom(DIZZY_FATIGUE_PALP)) {
      flags.push({
        id: 'bp-med-symptom', level: 'info', title: tx(l, 'flag.drug.title'),
        detail: tx(l, 'flag.drugBp.detail')
      });
      specificDrugFlag = true;
    }
    if (a.medicalHistory && !anticoagulant && !specificDrugFlag) {
      flags.push({
        id: 'regular-meds', level: 'info', title: tx(l, 'flag.regularMeds.title'),
        detail: tx(l, 'flag.regularMeds.detail', { value: localizePhrase(a.medicalHistory, l) })
      });
    }
    return { flags: flags, hasAllergy: hasAllergy, anticoagulant: anticoagulant, hasRegularMeds: Boolean(a.medicalHistory) };
  }

  function detectClinicalFlags(raw, specialtyId, lang) {
    return analyzeClinicalFlags(raw, specialtyId, lang).flags;
  }

  /* ---------- Rule-based follow-up questions for the physician ---------- */

  const COMPLAINT_QUESTIONS = {
    cardiology: {
      'Göğüs sıkışması': 'Göğüs sıkışması ne kadar sürüyor ve nefes almayla değişiyor mu?',
      'Nefes darlığı': 'Nefes darlığı eforla mı yoksa dinlenirken de mi oluyor?',
      'Çarpıntı': 'Çarpıntı ne kadar sürüyor ve düzenli mi?',
      'Baş dönmesi': 'Baş dönmesi ayağa kalkmakla mı oluyor; bayılma eşlik ediyor mu?',
      'Yorgunluk': 'Yorgunluk gün içinde ne zaman belirginleşiyor?'
    },
    orthopedics: {
      'Diz ağrısı': 'Diz ağrısı yük vermeyle artıyor mu; takılma veya kilitlenme oluyor mu?',
      'Bel/sırt ağrısı': 'Bel/sırt ağrısı bacaklara yayılıyor mu; uyuşma veya güç kaybı var mı?',
      'Omuz ağrısı': 'Omuz ağrısı kolunuzu kaldırmanızı kısıtlıyor mu?',
      'Ayak bileği burkulması': 'Ayak bileği şişti mi; üzerine basabiliyor musunuz?',
      'Eklem sertliği': 'Eklem sertliği sabahları ne kadar sürüyor?'
    },
    ent: {
      'Boğaz ağrısı': 'Boğaz ağrısı yutkunmayı zorlaştırıyor mu; ateş eşlik ediyor mu?',
      'Burun tıkanıklığı': 'Burun tıkanıklığı tek taraflı mı, iki taraflı mı?',
      'Kulak ağrısı': 'Kulak ağrısına işitme azalması veya akıntı eşlik ediyor mu?',
      'Ses kısıklığı': 'Ses kısıklığı kaç gündür sürüyor ve tamamen geçiyor mu?',
      'Baş dönmesi': 'Baş dönmesi ne kadar sürüyor; kulak çınlaması eşlik ediyor mu?'
    },
    internal: {
      'Karın ağrısı': 'Karın ağrısı tam olarak nerede ve yemekle değişiyor mu?',
      'Bulantı / kusma': 'Kaç kez kustunuz ve sıvı alabiliyor musunuz?',
      'İshal': 'İshal kaç gündür sürüyor ve ateş eşlik ediyor mu?',
      'Ateş': 'Ateş kaç dereceye kadar çıktı ve kaç gündür var?',
      'Halsizlik': 'Halsizlik gün içinde ne zaman belirginleşiyor?'
    }
  };

  function generateFollowUpQuestions(raw, specialtyId, lang) {
    const l = normalizeLang(lang);
    const spec = getSpecialty(specialtyId);
    const a = sanitizeAnswers(raw, spec.id);
    const warnings = getWarningSymptoms(a, spec.id);
    const analysis = analyzeClinicalFlags(a, spec.id, l);
    const questions = [];
    const add = function (q) {
      if (q && questions.indexOf(q) < 0 && questions.length < 3) questions.push(q);
    };
    if (warnings.length) add(tx(l, 'fq.warnings'));
    if (analysis.anticoagulant) add(tx(l, 'fq.anticoag'));
    const qMap = l === 'tr' ? null : COMPLAINT_QUESTIONS_L10N[l][spec.id];
    Object.keys(COMPLAINT_QUESTIONS[spec.id]).forEach(function (c) {
      if (a.chiefComplaints.indexOf(c) >= 0) add(qMap ? qMap[c] : COMPLAINT_QUESTIONS[spec.id][c]);
    });
    if (analysis.hasAllergy) add(tx(l, 'fq.allergy'));
    if (a.severity === spec.options.severities[0]) add(tx(l, 'fq.rest'));
    else add(tx(l, 'fq.exertion'));
    if (questions.length < 2) add(tx(l, 'fq.similar'));
    if (questions.length < 2) add(tx(l, 'fq.vary'));
    return questions.slice(0, 3);
  }

  /* ---------- SOAP note (S / O / A / P) without diagnosis ---------- */

  function toSoapNote(params) {
    params = params || {};
    const l = normalizeLang(params.lang);
    const spec = getSpecialty(params.specialty);
    const a = sanitizeAnswers(params.answers || {}, spec.id);
    const triage = params.triage && params.triage.label ? params.triage : computeTriage(a, spec.id, l);
    const analysis = analyzeClinicalFlags(a, spec.id, l);
    const attachments = Array.isArray(params.attachments) ? params.attachments : [];
    const summary = String(params.summary || '').trim();
    const lines = [];
    lines.push(tx(l, 'soap.S'));
    lines.push(summary || tx(l, 'soap.noComplaint'));
    lines.push('');
    lines.push(tx(l, 'soap.O'));
    const vitalsParts = describeVitals(a.vitals, l);
    if (vitalsParts.length) {
      lines.push(tx(l, 'soap.noMeasured'));
      lines.push(tx(l, 'soap.patientVitals', { list: vitalsParts.join('; ') }));
    } else {
      lines.push(tx(l, 'soap.noVitals'));
    }
    if (a.painScore !== null) lines.push(tx(l, 'soap.pain', { v: a.painScore }));
    if (a.adaptive.answer) {
      const aq = getAdaptiveQuestion(a, spec.id);
      lines.push(tx(l, 'soap.adaptive', { question: adaptiveQuestionText(l, aq.id), answer: optionLabel(l, a.adaptive.answer) }));
    }
    describeAdditionalHistory(a, spec.id, l).forEach(function (line) { lines.push(line); });
    if (attachments.length) {
      lines.push(tx(l, 'soap.attachments', { list: attachments.map(function (x) { return x.name || tx(l, 'soap.document'); }).join(', ') }));
    } else {
      lines.push(tx(l, 'soap.noAttachments'));
    }
    lines.push('');
    lines.push(tx(l, 'soap.A'));
    lines.push(tx(l, 'soap.pending'));
    lines.push(tx(l, 'soap.triage', { label: triage.label, title: triage.title, score: triage.score }));
    if (analysis.flags.length) {
      lines.push(tx(l, 'soap.flags', { list: analysis.flags.map(function (f) { return f.title; }).join('; ') }));
    }
    lines.push('');
    lines.push(tx(l, 'soap.P'));
    lines.push(triage.level === 'red' ? tx(l, 'soap.planRed') : tx(l, 'soap.planGreen'));
    lines.push(tx(l, 'soap.planNote'));
    return lines.join('\n');
  }

  /* ---------- FHIR R4 export (Bundle: Patient, QuestionnaireResponse, Observations, DetectedIssue) ---------- */

  function buildFhirBundle(input) {
    input = input || {};
    const spec = getSpecialty(input.specialty);
    const a = sanitizeAnswers(input.answers || {}, spec.id);
    const triage = input.triage && input.triage.label ? input.triage : computeTriage(a, spec.id);
    const analysis = analyzeClinicalFlags(a, spec.id);
    const when = input.receivedAt ? new Date(input.receivedAt).toISOString() : new Date().toISOString();
    const intakeId = String(input.id || 'INT-DEMO').replace(/[^A-Za-z0-9-]/g, '');
    const patientRef = 'urn:uuid:patient-mk';
    const entries = [];
    const addEntry = function (uuid, resource) { entries.push({ fullUrl: 'urn:uuid:' + uuid, resource: resource }); };

    addEntry('patient-mk', {
      resourceType: 'Patient', id: 'patient-mk',
      identifier: [{ system: 'urn:pretriage:demo:mrn', value: String(input.visitId || 'OP-20481') }],
      name: [{ text: 'M. K.', family: 'K.', given: ['M.'] }],
      gender: 'unknown', active: true
    });
    addEntry('practitioner-ek', {
      resourceType: 'Practitioner', id: 'practitioner-ek',
      name: [{ text: String(input.clinician || 'Dr. E. Kaya') }]
    });

    const items = [];
    const item = function (linkId, text, answer) { if (answer && answer.length) items.push({ linkId: linkId, text: text, answer: answer }); };
    item('chief-complaints', 'Ana şikayet', a.chiefComplaints.map(function (v) { return { valueString: v }; }));
    item('duration', 'Başlangıç / süre', a.duration ? [{ valueString: a.duration }] : []);
    item('severity', spec.severityLabel, a.severity ? [{ valueString: a.severity }] : []);
    item('warning-symptoms', 'Uyarı semptomları', a.redFlags.map(function (v) { return { valueString: v }; }));
    item('pain-regions', 'Ağrı bölgesi', a.painRegions.map(function (v) { return { valueString: v }; }));
    item('pain-score', 'Ağrı şiddeti (0-10)', a.painScore !== null ? [{ valueInteger: a.painScore }] : []);
    if (a.adaptive.answer) {
      const aq = getAdaptiveQuestion(a, spec.id);
      item('adaptive-question', aq.question, [{ valueString: a.adaptive.answer }]);
    }
    item('medical-history', 'Kronik hastalıklar ve düzenli ilaçlar (hasta beyanı)', a.medicalHistory ? [{ valueString: a.medicalHistory }] : []);
    item('allergies', 'Bilinen alerjiler (hasta beyanı)', a.allergies ? [{ valueString: a.allergies }] : []);
    const allergyStatusLabels = { var: 'Var', yok: 'Yok', emin_degilim: 'Emin değilim (doğrulanmadı)' };
    item('allergy-status', 'Alerji durumu', a.allergyStatus ? [{ valueString: allergyStatusLabels[a.allergyStatus] }] : []);
    item('allergy-reaction', 'Alerji reaksiyon tipi', a.allergyReaction ? [{ valueString: a.allergyReaction }] : []);
    item('allergy-severity', 'Alerji reaksiyon şiddeti', a.allergySeverity ? [{ valueString: a.allergySeverity }] : []);
    item('pregnancy', 'Hamilelik / emzirme durumu', a.pregnancy ? [{ valueString: a.pregnancy }] : []);
    item('recent-tests', 'Son 6 ay tetkik / görüntüleme', a.recentTests.length ? [{ valueString: a.recentTests.join('; ') }] : []);
    item('recent-tests-when', 'Son tetkik zamanı', a.recentTestsWhen ? [{ valueString: a.recentTestsWhen }] : []);
    item('onset-mode', 'Semptom başlangıç şekli', a.onsetMode ? [{ valueString: a.onsetMode }] : []);
    item('course', 'Semptom seyri', a.course ? [{ valueString: a.course }] : []);
    item('accessibility-needs', 'Erişilebilirlik / refakatçi', a.accessibilityNeeds.length ? [{ valueString: a.accessibilityNeeds.join('; ') }] : []);
    if (input.consent && input.consent.version) {
      item('consent', 'KVKK aydınlatma onayı (sürüm ve zaman)', [{ valueString: input.consent.version + ' · ' + String(input.consent.acceptedAt || when) }]);
    }
    item('note', 'Hastanın ek notu', a.note ? [{ valueString: a.note }] : []);
    item('source-language', 'Hasta formu dili', [{ valueString: String(input.sourceLang || 'tr') }]);
    const vitalItems = [];
    const v = a.vitals;
    if (v.height !== null) vitalItems.push({ linkId: 'vital-height', text: 'Boy (cm)', answer: [{ valueQuantity: { value: v.height, unit: 'cm', system: 'http://unitsofmeasure.org', code: 'cm' } }] });
    if (v.weight !== null) vitalItems.push({ linkId: 'vital-weight', text: 'Kilo (kg)', answer: [{ valueQuantity: { value: v.weight, unit: 'kg', system: 'http://unitsofmeasure.org', code: 'kg' } }] });
    if (v.bloodType) vitalItems.push({ linkId: 'vital-blood-type', text: 'Kan grubu', answer: [{ valueString: v.bloodType }] });
    if (v.temp !== null) vitalItems.push({ linkId: 'vital-temp', text: 'Ateş (°C)', answer: [{ valueQuantity: { value: v.temp, unit: '°C', system: 'http://unitsofmeasure.org', code: 'Cel' } }] });
    if (v.hr !== null) vitalItems.push({ linkId: 'vital-hr', text: 'Nabız (/dk)', answer: [{ valueQuantity: { value: v.hr, unit: '/min', system: 'http://unitsofmeasure.org', code: '/min' } }] });
    if (v.sbp !== null) vitalItems.push({ linkId: 'vital-sbp', text: 'Sistolik kan basıncı (mmHg)', answer: [{ valueQuantity: { value: v.sbp, unit: 'mmHg', system: 'http://unitsofmeasure.org', code: 'mm[Hg]' } }] });
    if (v.dbp !== null) vitalItems.push({ linkId: 'vital-dbp', text: 'Diyastolik kan basıncı (mmHg)', answer: [{ valueQuantity: { value: v.dbp, unit: 'mmHg', system: 'http://unitsofmeasure.org', code: 'mm[Hg]' } }] });
    if (v.spo2 !== null) vitalItems.push({ linkId: 'vital-spo2', text: 'Oksijen satürasyonu (%)', answer: [{ valueQuantity: { value: v.spo2, unit: '%', system: 'http://unitsofmeasure.org', code: '%' } }] });
    if (vitalItems.length) items.push({ linkId: 'vitals', text: 'Hasta bildirimi ölçümler', item: vitalItems });

    addEntry('questionnaire-response-' + intakeId.toLowerCase(), {
      resourceType: 'QuestionnaireResponse', id: 'questionnaire-response-' + intakeId.toLowerCase(),
      questionnaire: 'https://pretriage.example/fhir/Questionnaire/' + spec.id,
      status: 'completed', subject: { reference: patientRef }, authored: when, author: { reference: 'urn:uuid:practitioner-ek' },
      item: items
    });

    addEntry('observation-triage-score', {
      resourceType: 'Observation', id: 'observation-triage-score', status: 'final',
      category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'survey', display: 'Survey' }] }],
      code: { coding: [{ system: 'urn:pretriage:demo:codes', code: 'triage-priority-score', display: 'Ön triyaj öncelik puanı (0-100)' }], text: 'Ön triyaj öncelik puanı (0-100)' },
      subject: { reference: patientRef }, effectiveDateTime: when, valueInteger: triage.score,
      note: [{ text: (triage.reasons || []).join('; ') }]
    });
    addEntry('observation-triage-level', {
      resourceType: 'Observation', id: 'observation-triage-level', status: 'final',
      category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'survey', display: 'Survey' }] }],
      code: { coding: [{ system: 'urn:pretriage:demo:codes', code: 'triage-priority-level', display: 'Ön triyaj öncelik düzeyi' }], text: 'Ön triyaj öncelik düzeyi' },
      subject: { reference: patientRef }, effectiveDateTime: when, valueCodeableConcept: { text: triage.label + ' · ' + triage.title }
    });

    const vitalObs = [
      ['vital-height', '8302-2', 'Body height', 'Boy', v.height, 'cm', 'cm', 'vital-signs', false],
      ['vital-weight', '29463-7', 'Body weight', 'Kilo', v.weight, 'kg', 'kg', 'vital-signs', false],
      ['vital-temp', '8310-5', 'Body temperature', 'Ateş', v.temp, 'Cel', '°C', 'vital-signs', false],
      ['vital-hr', '8867-4', 'Heart rate', 'Nabız', v.hr, '/min', '/dk', 'vital-signs', false],
      ['vital-sbp', '8480-6', 'Systolic blood pressure', 'Sistolik kan basıncı', v.sbp, 'mm[Hg]', 'mmHg', 'vital-signs', false],
      ['vital-dbp', '8462-4', 'Diastolic blood pressure', 'Diyastolik kan basıncı', v.dbp, 'mm[Hg]', 'mmHg', 'vital-signs', false],
      ['vital-spo2', '2708-6', 'Oxygen saturation', 'Oksijen satürasyonu', v.spo2, '%', '%', 'vital-signs', false],
      ['observation-pain-score', '72514-3', 'Pain severity - 0-10 verbal numeric rating [Score] - Reported', 'Hasta bildirimi ağrı şiddeti (0-10)', a.painScore, '{score}', '/10', 'survey', true]
    ];
    vitalObs.forEach(function (row) {
      const value = row[4];
      if (value === null || value === undefined) return;
      addEntry(row[0], {
        resourceType: 'Observation', id: row[0], status: 'final',
        category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: row[7], display: row[8] ? 'Survey' : 'Vital Signs' }] }],
        code: { coding: [{ system: 'http://loinc.org', code: row[1], display: row[2] }], text: row[2] },
        subject: { reference: patientRef }, effectiveDateTime: when,
        valueQuantity: { value: value, unit: row[6], system: 'http://unitsofmeasure.org', code: row[5] },
        note: [{ text: row[8] ? 'Hasta beyanı (0-10).' : 'Hasta beyanı ölçüm; hekim tarafından doğrulanmalıdır.' }]
      });
    });
    if (v.bloodType) {
      addEntry('vital-blood-type', {
        resourceType: 'Observation', id: 'vital-blood-type', status: 'final',
        category: [{ coding: [{ system: 'http://terminology.hl7.org/CodeSystem/observation-category', code: 'vital-signs', display: 'Vital Signs' }] }],
        code: { coding: [{ system: 'http://loinc.org', code: '883-9', display: 'ABO group' }], text: 'Kan grubu' },
        subject: { reference: patientRef }, effectiveDateTime: when,
        valueCodeableConcept: { text: v.bloodType },
        note: [{ text: 'Hasta beyanı; hekim tarafından doğrulanmalıdır.' }]
      });
    }

    analysis.flags.forEach(function (flag, idx) {
      addEntry('detected-issue-' + (idx + 1), {
        resourceType: 'DetectedIssue', id: 'detected-issue-' + (idx + 1), status: 'preliminary',
        code: { text: flag.title },
        severity: { coding: [{ system: 'http://terminology.hl7.org/CodeSystem/detectedissue-severity', code: flag.level === 'warning' ? 'high' : 'moderate', display: flag.level === 'warning' ? 'High' : 'Moderate' }] },
        patient: { reference: patientRef }, identifiedDateTime: when,
        detail: { text: flag.detail }
      });
    });

    return {
      resourceType: 'Bundle', id: 'pretriage-' + intakeId.toLowerCase(), type: 'collection', timestamp: when,
      meta: { tag: [{ system: 'urn:pretriage:demo', code: 'demo', display: 'PreTriage demo export' }] },
      entry: entries
    };
  }

  function validateFhirBundle(bundle, lang) {
    const l = normalizeLang(lang);
    const label = function (id, tr) { return (l !== 'tr' && FHIR_CHECKS_L10N[l] && FHIR_CHECKS_L10N[l][id]) || tr; };
    const checks = [];
    const add = function (id, text, passed) { checks.push({ id: id, label: label(id, text), passed: Boolean(passed) }); };
    const entries = bundle && Array.isArray(bundle.entry) ? bundle.entry : [];
    const resources = entries.map(function (e) { return e && e.resource; }).filter(Boolean);
    const byType = function (type) { return resources.filter(function (r) { return r && r.resourceType === type; }); };
    add('bundle', 'Bundle: resourceType, type, timestamp', Boolean(bundle && bundle.resourceType === 'Bundle' && bundle.type === 'collection' && bundle.timestamp));
    add('entries', 'Girişler: fullUrl ve resourceType', entries.length > 0 && entries.every(function (e) { return e && typeof e.fullUrl === 'string' && e.fullUrl.indexOf('urn:uuid:') === 0 && e.resource && typeof e.resource.resourceType === 'string'; }));
    const patient = byType('Patient')[0];
    add('patient', 'Patient: id ve ad', Boolean(patient && patient.id && Array.isArray(patient.name) && patient.name.length));
    const practitioner = byType('Practitioner')[0];
    add('practitioner', 'Practitioner: ad', Boolean(practitioner && Array.isArray(practitioner.name) && practitioner.name.length));
    const qr = byType('QuestionnaireResponse')[0];
    add('questionnaire-response', 'QuestionnaireResponse: status, subject, item', Boolean(qr && qr.status && qr.questionnaire && qr.subject && qr.subject.reference && Array.isArray(qr.item) && qr.item.length && qr.item.every(function (it) { return it && it.linkId && it.text; })));
    const observations = byType('Observation');
    add('observations', 'Observation: kod, subject, değer', observations.length >= 2 && observations.every(function (o) { return o && o.status && o.code && o.subject && o.subject.reference && (o.valueInteger !== undefined || o.valueQuantity !== undefined || o.valueCodeableConcept !== undefined); }));
    const issues = byType('DetectedIssue');
    add('detected-issues', 'DetectedIssue: kod, hasta, ayrıntı', issues.every(function (d) { return d && d.status && d.code && d.code.text && d.patient && d.patient.reference && d.detail && d.detail.text; }));
    const passed = checks.filter(function (c) { return c.passed; }).length;
    return { ok: passed === checks.length, passed: passed, total: checks.length, checks: checks, errors: checks.filter(function (c) { return !c.passed; }).map(function (c) { return c.label; }) };
  }

  function diffLines(oldText, newText) {
    const a = String(oldText == null ? '' : oldText).replace(/\r\n?/g, '\n').split('\n');
    const b = String(newText == null ? '' : newText).replace(/\r\n?/g, '\n').split('\n');
    const m = a.length;
    const n = b.length;
    const dp = [];
    for (let i = 0; i <= m; i++) dp.push(new Uint32Array(n + 1));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    const out = [];
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (a[i] === b[j]) { out.push({ type: 'same', text: a[i] }); i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { out.push({ type: 'removed', text: a[i] }); i++; }
      else { out.push({ type: 'added', text: b[j] }); j++; }
    }
    while (i < m) { out.push({ type: 'removed', text: a[i] }); i++; }
    while (j < n) { out.push({ type: 'added', text: b[j] }); j++; }
    return out;
  }

  function normalizeForMatch(value) {
    return String(value == null ? '' : value)
      .normalize('NFKC')
      .replace(/[\u2018\u2019\u201A\u201B]/g, "'")
      .replace(/[\u201C\u201D\u201E\u201F]/g, '"')
      .replace(/[\u2013\u2014\u2212]/g, '-')
      .replace(/\s+/g, ' ')
      .trim()
      .toLocaleLowerCase('tr-TR');
  }

  // Any diagnosis, interpretation, or treatment language rejects the LLM draft and triggers fallback.
  // Patterns run on Turkish-lowercased text; boundaries use Turkish letters because \b is ASCII-only.
  const UNSAFE_PATTERNS = [
    /\bdiagnos(?:e|es|ed|ing|is|tic)\b/,
    /\b(?:likely|probably|probable|presumptive|suggestive of|suggests?|consistent with|indicative of|points? to|suspect(?:ed)?)\b/,
    /\b(?:recommend(?:s|ed|ation|ations)?|prescrib(?:e|ed|es|ing)|treatment plan|medication should|should (?:start|take|begin|stop))\b/,
    /\b(?:myocardial infarction|heart attack|angina|acute coronary syndrome|pulmonary embol\w*|heart failure|arrhythmia|aortic dissection|pericarditis|pneumonia|stroke)\b/,
    /\b(?:troponin|aspirin|nitroglycerin|statin)\b/,
    /\b(?:you|the patient) (?:may|might|could) have\b/,
    /(?:^|[^a-zçğıöşü])tan[ıi](?:s[ıi]|l[ıi]|k|y[ıi]|n[ıi])?/,
    /(?:^|[^a-zçğıöşü])teşhis/,
    /(?:muhtemelen|muhtemel|olasılıkla|olası|ihtimalle|düşündür|işaret ed|şüphel|uyumlu|tutarlı|yüksek olasılık)/,
    /(?:öner(?:il|ir|iyor|iyorum|dik|ilen|in|iniz|me|meyin)?[a-zçğıöşü]*|tavsiye|reçete|tedavi plan|tedaviye başla|başlanması|başlanmalı|başlanabilir|kullanması|kullanmalı|alması|alınması|yapılması|yapılmalı|istenmelidir|sevk edil)/,
    /(?:miyokard enfarktüsü|miyokart enfarktüsü|kalp krizi|anjina|akut koroner|pulmoner embol|kalp yetmezli|aritmi|aort diseksiyon|perikardit|pnömoni|zatürre|inme geçir|felç)/,
    /(?:troponin|aspirin|nitrogliserin|statin|anjiyo)/,
    /(?:^|[^a-zçğıöşü])ekg/,
    /(?:olabilir|olma ihtimali|yaşıyor olabilir)/
  ];

  // Neutral Turkish (plus English fallback) labels and connectors an LLM may use around patient data.
  // Content words (symptoms, body parts, drugs, numbers) are allowed only when the patient supplied them.
  const FRAMING_WORDS = [
    'ana', 'şikayet', 'şikayeti', 'şikayetler', 'şikayetleri', 'yakınma', 'yakınması', 'yakınmaları',
    'başlangıç', 'başlangıcı', 'süre', 'süresi', 'zaman', 'zamanı', 'şiddet', 'şiddeti', 'efor',
    'eforla', 'ilişki', 'ilişkisi', 'ilişkili', 'hareket', 'hareketle', 'kalkarken', 'belirli',
    'yutkunma', 'çiğneme', 'tetikleyici', 'tetikleyicilerle', 'yemekle', 'ilaçla', 'durumlarda', 'seyir',
    'hasta', 'hastanın', 'hastaya', 'tarafından', 'beyan', 'beyanı', 'bildirilen', 'bildirimi',
    'bildirildi', 'belirtilen', 'belirtilmedi', 'belirtilmemiş', 'belirtilmemiştir', 'ifade', 'edilen',
    'ediyor', 'etmiştir', 'ek', 'notu', 'not', 'notlar', 'açıklama', 'açıklaması', 'kronik', 'hastalık',
    'hastalıklar', 'hastalıkları', 'düzenli', 'ilaç', 'ilaçlar', 'ilaçları', 'mevcut', 'kullanılan',
    'kullandığı', 'uyarı', 'semptom', 'semptomu', 'semptomları', 'bulgu', 'bulguları', 'kırmızı',
    'bayrak', 'bayrağı', 'bölge', 'bölgesi', 'bölgeler', 'bölgeleri', 'alerji', 'alerjiler', 'alerjileri',
    'bilinen', 'kas', 'iskelet', 'kas-iskelet', 'hava', 'yolu', 'yutma', 'genel', 've', 'veya', 'ile',
    'için', 'bir', 'bu', 'şu', 'da', 'de', 'ta', 'te', 'olarak', 'var', 'yok', 'yoktur', 'hiçbiri',
    'hiçbir', 'hayır', 'bilinmiyor', 'bilinmemektedir', 'kaydedilmedi', 'raporlanmadı', 'raporlanmamıştır',
    'tanımlanmadı', 'eklenmedi', 'olmayan', 'olmadan', 'şeklinde', 'kayıtlı', 'değil', 'değildir',
    'birlikte', 'göre', 'kadar', 'sonra', 'önce', 'beri', 'hâlâ', 'halen', 'halde', 'iken', 'ise',
    'ancak', 'fakat', 'ama', 'ayrıca', 'sözlü', 'alınan', 'alınmıştır', 'saptanmadı',
    // English fallback labels
    'chief', 'complaint', 'complaints', 'onset', 'duration', 'history', 'summary', 'medical',
    'associated', 'severity', 'exertion', 'relation', 'patient', 's', 'additional', 'note', 'notes',
    'detail', 'details', 'context', 'comment', 'comments', 'chronic', 'conditions', 'condition',
    'regular', 'medications', 'medication', 'warning', 'warnings', 'symptom', 'symptoms', 'sign',
    'signs', 'red', 'flag', 'flags', 'alert', 'alerts', 'selected', 'pre', 'anamnesis', 'visit',
    'clinical', 'review', 'source', 'self', 'reported', 'reports', 'report', 'provide', 'provided',
    'provides', 'state', 'states', 'stated', 'describes', 'described', 'mentions', 'mentioned',
    'endorses', 'endorsed', 'experiencing', 'experiences', 'feels', 'feeling', 'complains',
    'complaining', 'denies', 'denied', 'deny', 'taking', 'takes', 'taken', 'current', 'currently',
    'known', 'none', 'no', 'not', 'any', 'nil', 'absent', 'negative', 'also', 'both', 'only',
    'per', 'about', 'approximately', 'includes', 'include', 'including', 'present', 'presenting',
    'illness', 'started', 'start', 'began', 'since', 'the', 'a', 'an', 'of', 'and', 'or', 'with',
    'by', 'for', 'to', 'in', 'on', 'at', 'as', 'from', 'is', 'are', 'was', 'were', 'be', 'been',
    'has', 'have', 'having', 'does', 'do', 'did', 'this', 'that', 'these', 'those', 'it', 'he',
    'she', 'they', 'his', 'her', 'their', 'them', 'new', 'course', 'relationship', 'pattern',
    'timing', 'activity', 'level', 'degree', 'nature', 'quality', 'noted', 'allergy', 'allergies',
    'region', 'regions'
  ];

  function tokensOf(value) {
    return normalizeForMatch(value).match(/[a-z0-9çğıöşü]+/g) || [];
  }

  function parseJsonFromLlm(text) {
    if (typeof text !== 'string') return null;
    let t = text.trim();
    t = t.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    const start = t.indexOf('{');
    const end = t.lastIndexOf('}');
    if (start < 0 || end <= start) return null;
    try {
      const parsed = JSON.parse(t.slice(start, end + 1));
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
    } catch (err) {
      return null;
    }
  }

  // Validates an LLM draft against format, clinical-language, and verbatim-fidelity rules.
  function checkLlmOutput(raw, rawAnswers, specialtyId) {
    const spec = getSpecialty(specialtyId);
    const a = sanitizeAnswers(rawAnswers, spec.id);
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return { ok: false, reason: 'format' };

    const fields = {};
    for (let i = 0; i < LLM_KEYS.length; i++) {
      const key = LLM_KEYS[i];
      if (typeof raw[key] !== 'string') return { ok: false, reason: 'format' };
      let value = raw[key]
        .replace(/\r\n?/g, '\n')
        .replace(/[ \t]+/g, ' ')
        .replace(/ *\n */g, '\n')
        .replace(/\n{3,}/g, '\n\n')
        .replace(/^#{1,6}\s*/gm, '')
        .replace(/\*\*/g, '')
        .trim();
      if (!value || value.length > 900) return { ok: false, reason: 'format' };
      fields[key] = value;
    }

    const joined = normalizeForMatch(LLM_KEYS.map(function (k) { return fields[k]; }).join('\n'));
    if (UNSAFE_PATTERNS.some(function (re) { return re.test(joined); })) return { ok: false, reason: 'safety' };

    const has = function (field, needle) {
      const n = normalizeForMatch(needle);
      return n.length > 0 && normalizeForMatch(fields[field]).indexOf(n) >= 0;
    };
    const warnings = getWarningSymptoms(a, spec.id);

    if (!a.chiefComplaints.every(function (v) { return has('chief_complaint_duration', v); })) return { ok: false, reason: 'fidelity' };
    if (!has('chief_complaint_duration', a.duration)) return { ok: false, reason: 'fidelity' };
    if (!a.painRegions.every(function (v) { return has('chief_complaint_duration', v); })) return { ok: false, reason: 'fidelity' };
    if (!has('history_summary', a.severity)) return { ok: false, reason: 'fidelity' };
    if (a.note && !has('history_summary', a.note)) return { ok: false, reason: 'fidelity' };
    if (a.medicalHistory && !has('medical_history_medications', a.medicalHistory)) return { ok: false, reason: 'fidelity' };
    if (a.allergies && !has('medical_history_medications', a.allergies)) return { ok: false, reason: 'fidelity' };
    if (!warnings.every(function (v) { return has('warning_symptoms', v); })) return { ok: false, reason: 'fidelity' };

    // Empty fields must be reported as absent, never filled with invented content.
    const ABSENT = /(?:hiçbiri|hiçbir|yoktur|yok|belirtilmedi|bildirilmedi|raporlanmadı|kaydedilmedi|bilinmiyor|eklenmedi)/;
    if (!warnings.length && !ABSENT.test(normalizeForMatch(fields.warning_symptoms))) return { ok: false, reason: 'fidelity' };
    if (!a.medicalHistory && !ABSENT.test(normalizeForMatch(fields.medical_history_medications))) return { ok: false, reason: 'fidelity' };
    if (!a.allergies && !ABSENT.test(normalizeForMatch(fields.medical_history_medications))) return { ok: false, reason: 'fidelity' };
    if (!a.note && !ABSENT.test(normalizeForMatch(fields.history_summary))) return { ok: false, reason: 'fidelity' };

    // Reject invented selections: options the patient did not choose must not appear in that section.
    const invents = function (field, all, selected, scrubText) {
      let norm = normalizeForMatch(fields[field]);
      const scrub = normalizeForMatch(scrubText || '');
      if (scrub) norm = norm.split(scrub).join(' ');
      return all.some(function (v) {
        return v !== NONE_RED_FLAG && selected.indexOf(v) < 0 && norm.indexOf(normalizeForMatch(v)) >= 0;
      });
    };
    if (invents('chief_complaint_duration', spec.options.chiefComplaints, a.chiefComplaints)) return { ok: false, reason: 'fidelity' };
    if (invents('chief_complaint_duration', spec.options.durations, [a.duration])) return { ok: false, reason: 'fidelity' };
    if (invents('chief_complaint_duration', BODY_REGIONS, a.painRegions)) return { ok: false, reason: 'fidelity' };
    if (invents('history_summary', spec.options.severities, [a.severity], a.note)) return { ok: false, reason: 'fidelity' };
    if (invents('warning_symptoms', spec.options.redFlags, a.redFlags)) return { ok: false, reason: 'fidelity' };

    // No new content words: every token must come from neutral framing or the patient's own data.
    const allowed = new Set(FRAMING_WORDS);
    [spec.severityLabel, spec.label, a.chiefComplaints, a.duration, a.severity, a.redFlags, a.painRegions, a.medicalHistory, a.allergies, a.note].forEach(function (value) {
      if (Array.isArray(value)) value.forEach(function (item) { tokensOf(item).forEach(function (token) { allowed.add(token); }); });
      else tokensOf(value).forEach(function (token) { allowed.add(token); });
    });
    for (let k = 0; k < LLM_KEYS.length; k++) {
      const tokens = tokensOf(fields[LLM_KEYS[k]]);
      for (let t = 0; t < tokens.length; t++) {
        if (!allowed.has(tokens[t])) return { ok: false, reason: 'fidelity' };
      }
    }

    return { ok: true, fields: fields };
  }

  function protocolSteps(specialtyId, lang) {
    const l = normalizeLang(lang);
    const spec = getSpecialty(specialtyId);
    return l === 'tr' ? PROTOCOL_STEPS[spec.id] : (PROTOCOL_STEPS_L10N[l][spec.id] || PROTOCOL_STEPS[spec.id]);
  }

  return Object.freeze({
    OPTIONS: OPTIONS,
    HEADERS: HEADERS,
    NONE_RED_FLAG: NONE_RED_FLAG,
    WARNING_SYMPTOMS: WARNING_SYMPTOMS,
    LIMITS: LIMITS,
    CONSENT_VERSION: CONSENT_VERSION,
    ALLERGY_STATUSES: ALLERGY_STATUSES,
    ALLERGY_REACTIONS: ALLERGY_REACTIONS,
    ALLERGY_SEVERITIES: ALLERGY_SEVERITIES,
    PREGNANCY_OPTIONS: PREGNANCY_OPTIONS,
    RECENT_TEST_OPTIONS: RECENT_TEST_OPTIONS,
    RECENT_TEST_WHEN: RECENT_TEST_WHEN,
    ONSET_MODES: ONSET_MODES,
    COURSE_OPTIONS: COURSE_OPTIONS,
    ACCESSIBILITY_OPTIONS: ACCESSIBILITY_OPTIONS,
    PROTOCOL_STEPS: PROTOCOL_STEPS,
    PREVIOUS_VISIT: PREVIOUS_VISIT,
    LLM_KEYS: LLM_KEYS,
    PROVIDERS: PROVIDERS,
    SPECIALTIES: SPECIALTIES,
    SPECIALTY_IDS: SPECIALTY_IDS,
    DURATION_OPTIONS: DURATION_OPTIONS,
    BODY_REGIONS: BODY_REGIONS,
    CLINIC_NAMES: CLINIC_NAMES,
    OPTION_LABELS: OPTION_LABELS,
    ADAPTIVE_LABELS: ADAPTIVE_LABELS,
    PHRASES: PHRASES,
    normalizeSpecialtyId: normalizeSpecialtyId,
    getSpecialty: getSpecialty,
    normalizeLang: normalizeLang,
    optionLabel: optionLabel,
    adaptiveQuestionText: adaptiveQuestionText,
    clinicName: clinicName,
    localizePhrase: localizePhrase,
    localizedSpecialty: localizedSpecialty,
    localizedHeaders: localizedHeaders,
    protocolSteps: protocolSteps,
    VITAL_KEYS: VITAL_KEYS,
    VITAL_RANGES: VITAL_RANGES,
    BLOOD_TYPES: BLOOD_TYPES,
    ADAPTIVE_QUESTIONS: ADAPTIVE_QUESTIONS,
    getAdaptiveQuestion: getAdaptiveQuestion,
    sanitizeVitals: sanitizeVitals,
    describeVitals: describeVitals,
    analyzeVitals: analyzeVitals,
    buildFhirBundle: buildFhirBundle,
    validateFhirBundle: validateFhirBundle,
    diffLines: diffLines,
    sanitizeAnswers: sanitizeAnswers,
    validateAnswers: validateAnswers,
    getWarningSymptoms: getWarningSymptoms,
    shouldShowBodyMap: shouldShowBodyMap,
    shouldAskPregnancy: shouldAskPregnancy,
    shouldAskAccessibility: shouldAskAccessibility,
    getMissingData: getMissingData,
    compareWithPrevious: compareWithPrevious,
    describeAdditionalHistory: describeAdditionalHistory,
    ruleBasedFields: ruleBasedFields,
    ruleBasedSummary: ruleBasedSummary,
    renderSummary: renderSummary,
    computeTriage: computeTriage,
    analyzeClinicalFlags: analyzeClinicalFlags,
    detectClinicalFlags: detectClinicalFlags,
    generateFollowUpQuestions: generateFollowUpQuestions,
    toSoapNote: toSoapNote,
    parseJsonFromLlm: parseJsonFromLlm,
    checkLlmOutput: checkLlmOutput,
    normalizeForMatch: normalizeForMatch
  });
});
