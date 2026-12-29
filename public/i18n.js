/* Patient-facing localization (TR / EN / AR) with a built-in demo phrasebook.
   Doctor-facing notes are always Turkish; free text is mapped back to Turkish through PHRASES. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./core.js'));
  else root.PreTriageI18n = factory(root.PreTriageCore);
})(typeof self !== 'undefined' ? self : this, function (Core) {
  'use strict';

  const LANGS = ['tr', 'en', 'ar'];
  const LANG_META = Object.freeze({
    tr: Object.freeze({ label: 'TR', name: 'Türkçe', dir: 'ltr', speech: 'tr-TR', locale: 'tr-TR' }),
    en: Object.freeze({ label: 'EN', name: 'English', dir: 'ltr', speech: 'en-US', locale: 'en-US' }),
    ar: Object.freeze({ label: 'AR', name: 'العربية', dir: 'rtl', speech: 'ar-SA', locale: 'ar-SA' })
  });

  // Language tables live in core.js so the browser, server, and doctor-facing text share one source.
  const CLINIC_NAMES = Core.CLINIC_NAMES;
  const OPTION_LABELS = Core.OPTION_LABELS;
  const ADAPTIVE_LABELS = Core.ADAPTIVE_LABELS;
  const PHRASES = Core.PHRASES;

  const UI = {
    tr: {
      progress: 'Adım {n} / {total}',
      historyPlaceholder: 'örn., Hipertansiyon, Ramipril 5 mg',
      allergyPlaceholder: 'örn., Penisilin, fıstık',
      notePlaceholder: 'örn., Sıkışma merdiven çıkarken başladı ve oturunca da devam ediyor.',
      hints: { history: 'İsteğe bağlı · kelimesi kelimesine kaydedilir', allergy: 'İsteğe bağlı · alerjiler ayrıca vurgulanır', note: 'İsteğe bağlı · yazdığınız gibi okunur' },
      quickFill: 'Hızlı doldur',
      steps: [
        { eyebrow: 'Semptom kontrolü', title: 'Bugün sizi getiren nedir?', helper: 'Birden fazla seçebilirsiniz.' },
        { eyebrow: 'Zamanlama', title: 'Ne zaman başladı?', helper: 'Size en yakın olanı seçin.' },
        { eyebrow: 'Seyir', title: 'Hareketle nasıl değişiyor?', helper: 'Şikayetlerinize en uygun seçeneği seçin.' },
        { eyebrow: 'Uyarı semptomları', title: 'Şu an bu uyarı semptomlarından var mı?', helper: 'Birden fazla seçebilirsiniz. Bu bilgiler sağlık ekibinizin başvurunuzu önceliklendirmesine yardımcı olur.', defaultHelper: 'Birden fazla seçebilirsiniz. Bu bilgiler sağlık ekibinizin başvurunuzu önceliklendirmesine yardımcı olur.', warningHelper: 'Uyarı semptomu seçildi. Sağlık ekibiniz uyarıldı ve başvurunuz önceliklendirilecek.' },
        { eyebrow: 'Ek bilgiler', title: 'Birkaç kısa detay daha', helper: 'İsteğe bağlı. Yanıtlarınız hekimin değerlendirmesine yardımcı olur.', painLabel: 'Ağrı / rahatsızlık şiddeti (0–10)', painHelper: '0 = yok, 10 = dayanılmaz', adaptivePrefix: 'Size özel soru', vitalsLabel: 'Evde ölçtüğünüz değerler (isteğe bağlı)', vitalsHelper: 'Biliyorsanız girin; yoksa boş bırakın. Ölçümler hasta beyanıdır.', vitalLabels: { height: 'Boy (cm)', weight: 'Kilo (kg)', temp: 'Ateş (°C)', hr: 'Nabız (/dk)', spo2: 'Oksijen (%)', bp: 'Tansiyon (mmHg)', blood: 'Kan grubu (isteğe bağlı)' }, timelineTitle: 'Semptom zaman çizelgesi', timelineHelper: 'İsteğe bağlı. Başlangıç şekli ve seyri ayrı değerlendirin.', onsetLabel: 'Başlangıç şekli', courseLabel: 'Seyir' },
        { eyebrow: 'Tıbbi geçmiş', title: 'Kronik hastalıklar, ilaçlar ve alerjiler', helper: 'Biliyorsanız hastalık, ilaç ve alerjileri ekleyin. İsteğe bağlı.', historyLabel: 'Düzenli ilaçlar / kronik hastalıklar', allergyLabel: 'Bilinen alerjiler', allergyGate: { label: 'Alerji durumu', helper: 'Üç seçenekten birini seçin.', var: 'Var', yok: 'Yok', unsure: 'Emin değilim' }, allergyDetailLabel: 'Alerji ayrıntısı', reactionLabel: 'Alerji reaksiyon tipi', reactionHelper: 'İsteğe bağlı', severityLabel: 'Reaksiyon şiddeti', pregnancyTitle: 'Hamilelik / emzirme durumu (isteğe bağlı)', pregnancyHelper: 'İlaç veya tetkik öncesi hekimin bilmesi için işaretleyin.', recentTitle: 'Son 6 ayda yapılan tetkikler (isteğe bağlı)', recentHelper: 'Mükerrer istemleri azaltmak için işaretleyin.', recentWhenLabel: 'Yaklaşık zaman', accessibilityTitle: 'Erişilebilirlik ve refakatçi (isteğe bağlı)', accessibilityHelper: 'Görüşme düzeni için işaretleyin.' },
        { eyebrow: 'Kendi cümlelerinizle', title: 'Eklemek istediğiniz başka bir şey var mı?', helper: 'İsteğe bağlı. Hekiminize anlatacağınız gibi bağlam ekleyin.' }
      ],
      footer: { backAria: 'Önceki soru', continue: 'Devam', submit: 'Formu Gönder ve HBYS\'ye Aktar', loading: 'HBYS\'ye aktarılıyor…', newCheckin: 'Yeni ön anamnez başlat' },
      voice: { start: 'Sesle anlat', stop: 'Dinlemeyi durdur', listening: 'Dinleniyor… şimdi konuşun', unsupported: 'Bu tarayıcı sesle yazmayı desteklemiyor. Chrome veya Edge kullanın.', error: 'Sesle yazma başlatılamadı. Mikrofon iznini kontrol edin.', brave: 'Brave sesle yazmayı desteklemiyor. Bu adresi Chrome\'da açın.', done: 'Metne eklendi.' },
      bodyMap: { title: 'Ağrı bölgesi (isteğe bağlı)', helper: 'Vücut üzerinde ağrıyan bölgeye dokunun. Birden fazla seçebilirsiniz.', selected: 'Seçilen bölge:', none: 'Henüz işaretlenmedi.', clear: 'Temizle' },
      attachments: { title: 'Önceki tahlil / rapor fotoğrafı (isteğe bağlı)', hint: 'Kan tahlili veya EKG fotoğrafını ekleyin; hekiminiz görüşme öncesi görsün.', upload: 'Fotoğraf seç', demo: 'Örnek rapor ekle', empty: 'Henüz belge eklenmedi.', remove: 'Kaldır', errors: { type: 'Lütfen bir görsel dosyası seçin.', size: 'Görsel çok büyük (en fazla 10 MB).', limit: 'En fazla 2 belge ekleyebilirsiniz.', read: 'Görsel okunamadı. Başka bir dosya deneyin.' } },
      consent: {
        text: 'Ön anamnezimin sağlık ekibimle paylaşılmasına ve KVKK Aydınlatma Metni’ne onay veriyorum.',
        link: 'KVKK Aydınlatma Metni',
        dialogTitle: 'KVKK Aydınlatma Metni (Demo)',
        dialogBody: [
          'Bu demoda verdiğiniz yanıtlar yalnızca ön anamnez notu oluşturmak ve hekiminizle paylaşmak için kullanılır.',
          'Veriler tarayıcı belleğinde işlenir; harici bir veritabanına kaydedilmez. Sayfayı yenilediğinizde veya demoyu sıfırladığınızda silinir.',
          'Ön anamnez notu tanı değildir; hekiminiz tarafından incelenir ve onaylanır. Gerçek kullanımda KVKK aydınlatma ve açık rıza süreçleri kurumunuzun politikalarına göre yürütülmelidir.'
        ],
        close: 'Kapat',
        required: 'Göndermek için KVKK onay kutusunu işaretleyin.'
      },
      notice: { sender: 'Özel Sağlık Hastanesi', channel: 'WhatsApp', time: 'şimdi', text: 'Sayın M. K., yarınki {clinic} randevunuz öncesi 30 saniyelik ön anamnez formunuzu doldurabilirsiniz.', cta: 'Formu doldur', dismissAria: 'Bildirimi kapat' },
      success: { kicker: 'Ön anamnez alındı', title: 'Sağlık ekibinize iletildi', copyWarn: 'Ön anamnez notunuz {clinic} kuyruğuna ulaştı; sağlık ekibiniz uyarı semptomlarınız konusunda bilgilendirildi.', copyNormal: 'Ön anamnez notunuz artık {clinic} için HBYS kuyruğunda.', note: 'Sağlık ekibiniz bu notu muayenenizden önce inceleyecektir.', rows: { patient: 'Hasta', clinic: 'Klinik', time: 'Geliş saati', engine: 'Yapılandıran', warnings: 'Uyarı semptomları' }, age: '{n} yaş', reported: '{n} bildirildi', noneReported: 'Bildirilmedi', urgentWarn: 'Uyarı semptomu bildirdiniz. Sağlık ekibiniz bilgilendirildi; şikayetleriniz kötüleşirse veya acil yardım gerekiyorsa 112’yi arayın.', engineRule: 'Akıllı Kural Motoru', engineFallback: 'Akıllı Kural Motoru (yedek)', engineLlm: 'LLM · {provider}' }
    },
    en: {
      progress: 'Step {n} of {total}',
      historyPlaceholder: 'e.g., Hypertension, Ramipril 5 mg',
      allergyPlaceholder: 'e.g., Penicillin, peanuts',
      notePlaceholder: 'e.g., The tightness started while climbing stairs and continues while I sit.',
      hints: { history: 'Optional · stored verbatim', allergy: 'Optional · allergies are highlighted separately', note: 'Optional · read exactly as written' },
      quickFill: 'Quick fill',
      steps: [
        { eyebrow: 'Symptom check', title: 'What brings you in today?', helper: 'Select all that apply.' },
        { eyebrow: 'Timing', title: 'When did it start?', helper: 'Choose the closest match.' },
        { eyebrow: 'Pattern', title: 'How does it change with movement?', helper: 'Choose the option that fits your symptoms best.' },
        { eyebrow: 'Warning symptoms', title: 'Are you having any of these warning symptoms right now?', helper: 'Select all that apply. These help your care team prioritize your visit.', defaultHelper: 'Select all that apply. These help your care team prioritize your visit.', warningHelper: 'Warning symptom selected. Your care team is alerted and your visit will be prioritized.' },
        { eyebrow: 'Extra details', title: 'A few quick details', helper: 'Optional. Your answers help your physician review your visit.', painLabel: 'Pain / discomfort severity (0–10)', painHelper: '0 = none, 10 = worst imaginable', adaptivePrefix: 'Question for you', vitalsLabel: 'Readings you measured at home (optional)', vitalsHelper: 'Enter if known, otherwise leave blank. Readings are patient-reported.', vitalLabels: { height: 'Height (cm)', weight: 'Weight (kg)', temp: 'Temperature (°C)', hr: 'Pulse (/min)', spo2: 'Oxygen (%)', bp: 'Blood pressure (mmHg)', blood: 'Blood type (optional)' }, timelineTitle: 'Symptom timeline', timelineHelper: 'Optional. Describe how it started and how it has behaved.', onsetLabel: 'How it started', courseLabel: 'Course' },
        { eyebrow: 'Medical history', title: 'Chronic conditions, medications and allergies', helper: 'Add conditions, medications and allergies if you know them. Optional.', historyLabel: 'Regular medications / chronic conditions', allergyLabel: 'Known allergies', allergyGate: { label: 'Allergy status', helper: 'Choose one of the three options.', var: 'Yes', yok: 'No', unsure: 'Not sure' }, allergyDetailLabel: 'Allergy details', reactionLabel: 'Allergy reaction type', reactionHelper: 'Optional', severityLabel: 'Reaction severity', pregnancyTitle: 'Pregnancy / breastfeeding (optional)', pregnancyHelper: 'Mark if relevant so your physician knows before medication or tests.', recentTitle: 'Tests in the last 6 months (optional)', recentHelper: 'Select to help reduce duplicate orders.', recentWhenLabel: 'Approximate timing', accessibilityTitle: 'Accessibility and companion (optional)', accessibilityHelper: 'Select to help arrange your visit.' },
        { eyebrow: 'In your own words', title: 'Is there anything else your doctor should know?', helper: 'Optional. Add context exactly as you would tell your doctor.' }
      ],
      footer: { backAria: 'Previous question', continue: 'Continue', submit: 'Submit Form & Transfer to HBYS', loading: 'Transferring to HBYS…', newCheckin: 'Start a new check-in' },
      voice: { start: 'Speak instead', stop: 'Stop listening', listening: 'Listening… speak now', unsupported: 'Voice-to-text is not supported in this browser. Use Chrome or Edge.', error: 'Could not start voice input. Check microphone permission.', brave: 'Brave does not support voice-to-text. Open this page in Chrome.', done: 'Added to text.' },
      bodyMap: { title: 'Pain location (optional)', helper: 'Tap the painful area on the body. You can select more than one.', selected: 'Selected:', none: 'Not marked yet.', clear: 'Clear' },
      attachments: { title: 'Previous lab / report photo (optional)', hint: 'Add a lab result or ECG photo so your doctor can see it before the visit.', upload: 'Choose photo', demo: 'Add sample report', empty: 'No document added yet.', remove: 'Remove', errors: { type: 'Please choose an image file.', size: 'Image is too large (maximum 10 MB).', limit: 'You can add up to 2 documents.', read: 'Could not read the image. Try another file.' } },
      consent: {
        text: 'I consent to sharing my pre-anamnesis with my care team and acknowledge the KVKK Privacy Notice.',
        link: 'KVKK Privacy Notice',
        dialogTitle: 'KVKK Privacy Notice (Demo)',
        dialogBody: [
          'Your answers in this demo are used only to prepare a pre-anamnesis note for your physician.',
          'Data is processed in browser memory; it is not saved to an external database and disappears when you refresh or reset the demo.',
          'The pre-anamnesis note is not a diagnosis; your physician reviews and approves it. In real use, KVKK/GDPR processes must follow your institution’s policies.'
        ],
        close: 'Close',
        required: 'Please tick the KVKK consent box to submit.'
      },
      notice: { sender: 'Private Health Hospital', channel: 'WhatsApp', time: 'now', text: 'Dear M. K., you can complete your 30-second pre-anamnesis form before your {clinic} appointment tomorrow.', cta: 'Fill the form', dismissAria: 'Dismiss notification' },
      success: { kicker: 'Pre-anamnesis received', title: 'Sent to your care team', copyWarn: 'Your pre-anamnesis note has reached the {clinic} queue and your care team has been alerted to your warning symptoms.', copyNormal: 'Your pre-anamnesis note is now in the HBYS queue for {clinic}.', note: 'Your care team will review this note before your visit.', rows: { patient: 'Patient', clinic: 'Clinic', time: 'Arrival time', engine: 'Structured by', warnings: 'Warning symptoms' }, age: '{n} yrs', reported: '{n} reported', noneReported: 'None reported', urgentWarn: 'You reported a warning symptom. Your care team has been alerted; if your symptoms worsen or you need emergency help, call 112.', engineRule: 'Smart Rule Engine', engineFallback: 'Smart Rule Engine (fallback)', engineLlm: 'LLM · {provider}' }
    },
    ar: {
      progress: 'الخطوة {n} من {total}',
      historyPlaceholder: 'مثال: ارتفاع ضغط الدم، راميبريل 5 ملغ',
      allergyPlaceholder: 'مثال: البنسلين، الفول السوداني',
      notePlaceholder: 'مثال: بدأ الضيق أثناء صعود الدرج ويستمر أثناء الجلوس.',
      hints: { history: 'اختياري · يُحفظ كما هو', allergy: 'اختياري · تُبرز الحساسية بشكل منفصل', note: 'اختياري · يُقرأ كما كتبته' },
      quickFill: 'تعبئة سريعة',
      steps: [
        { eyebrow: 'فحص الأعراض', title: 'ما الذي أتى بك اليوم؟', helper: 'يمكنك اختيار أكثر من إجابة.' },
        { eyebrow: 'التوقيت', title: 'متى بدأ ذلك؟', helper: 'اختر الأقرب لحالتك.' },
        { eyebrow: 'النمط', title: 'كيف يتغير مع الحركة؟', helper: 'اختر الوصف الأنسب لأعراضك.' },
        { eyebrow: 'أعراض التحذير', title: 'هل تعاني الآن من أي من أعراض التحذير هذه؟', helper: 'يمكنك اختيار أكثر من إجابة. تساعد هذه المعلومات فريقك الطبي على ترتيب أولوية زيارتك.', defaultHelper: 'يمكنك اختيار أكثر من إجابة. تساعد هذه المعلومات فريقك الطبي على ترتيب أولوية زيارتك.', warningHelper: 'تم اختيار عرض تحذيري. تم تنبيه فريقك الطبي وستُعطى زيارتك أولوية.' },
        { eyebrow: 'تفاصيل إضافية', title: 'بعض التفاصيل السريعة', helper: 'اختياري. تساعد إجاباتك طبيبك على مراجعة زيارتك.', painLabel: 'شدة الألم / الانزعاج (0–10)', painHelper: '0 = لا يوجد، 10 = لا يُحتمل', adaptivePrefix: 'سؤال مخصص لك', vitalsLabel: 'القياسات التي أجريتها في المنزل (اختياري)', vitalsHelper: 'أدخلها إن كانت متوفرة، وإلا اتركها فارغة. القياسات من إفادة المريض.', vitalLabels: { height: 'الطول (سم)', weight: 'الوزن (كغ)', temp: 'الحرارة (°م)', hr: 'النبض (/دقيقة)', spo2: 'الأكسجين (%)', bp: 'ضغط الدم (mmHg)', blood: 'فصيلة الدم (اختياري)' }, timelineTitle: 'الجدول الزمني للأعراض', timelineHelper: 'اختياري. اذكر كيف بدأت الأعراض وكيف تتطور.', onsetLabel: 'طريقة البداية', courseLabel: 'المسار' },
        { eyebrow: 'التاريخ الطبي', title: 'الأمراض المزمنة والأدوية والحساسية', helper: 'أضف الأمراض والأدوية والحساسية إن كنت تعرفها. اختياري.', historyLabel: 'الأدوية المنتظمة / الأمراض المزمنة', allergyLabel: 'الحساسية المعروفة', allergyGate: { label: 'حالة الحساسية', helper: 'اختر واحدًا من الخيارات الثلاثة.', var: 'نعم', yok: 'لا', unsure: 'غير متأكد' }, allergyDetailLabel: 'تفاصيل الحساسية', reactionLabel: 'نوع تفاعل الحساسية', reactionHelper: 'اختياري', severityLabel: 'شدة التفاعل', pregnancyTitle: 'الحمل / الرضاعة (اختياري)', pregnancyHelper: 'اختر إن كان ذلك مناسبًا ليعرف طبيبك قبل الدواء أو الفحص.', recentTitle: 'الفحوصات خلال آخر 6 أشهر (اختياري)', recentHelper: 'اختر كل ما ينطبق لتقليل تكرار الطلبات.', recentWhenLabel: 'التوقيت التقريبي', accessibilityTitle: 'إمكانية الوصول والمرافق (اختياري)', accessibilityHelper: 'اختر كل ما ينطبق لتنظيم زيارتك.' },
        { eyebrow: 'بكلماتك', title: 'هل هناك أي شيء آخر يجب أن يعرفه طبيبك؟', helper: 'اختياري. أضف السياق كما ستشرحه لطبيبك.' }
      ],
      footer: { backAria: 'السؤال السابق', continue: 'متابعة', submit: 'إرسال النموذج ونقله إلى HBYS', loading: 'جارٍ النقل إلى HBYS…', newCheckin: 'بدء استبيان جديد' },
      voice: { start: 'التحدث صوتيًا', stop: 'إيقاف الاستماع', listening: 'جارٍ الاستماع… تحدث الآن', unsupported: 'التسجيل الصوتي غير مدعوم في هذا المتصفح. استخدم Chrome أو Edge.', error: 'تعذر بدء الإدخال الصوتي. تحقق من إذن الميكروفون.', brave: 'متصفح Brave لا يدعم الإدخال الصوتي. افتح هذه الصفحة في Chrome.', done: 'تمت الإضافة إلى النص.' },
      bodyMap: { title: 'موضع الألم (اختياري)', helper: 'اضغط على موضع الألم على الجسم. يمكنك اختيار أكثر من موضع.', selected: 'الموضع المحدد:', none: 'لم يتم التحديد بعد.', clear: 'مسح' },
      attachments: { title: 'صورة تحليل أو تقرير سابق (اختياري)', hint: 'أضف صورة تحليل دم أو تخطيط قلب ليراها طبيبك قبل الزيارة.', upload: 'اختيار صورة', demo: 'إضافة تقرير تجريبي', empty: 'لم تتم إضافة مستند بعد.', remove: 'إزالة', errors: { type: 'يرجى اختيار ملف صورة.', size: 'الصورة كبيرة جدًا (الحد الأقصى 10 ميغابايت).', limit: 'يمكنك إضافة مستندين كحد أقصى.', read: 'تعذر قراءة الصورة. جرّب ملفًا آخر.' } },
      consent: {
        text: 'أوافق على مشاركة استبياني الطبي المسبق مع فريقي الطبي وأقرّ بإشعار الخصوصية KVKK.',
        link: 'إشعار الخصوصية KVKK',
        dialogTitle: 'إشعار الخصوصية KVKK (نسخة تجريبية)',
        dialogBody: [
          'تُستخدم إجاباتك في هذا العرض التجريبي فقط لإعداد ملاحظة تاريخ طبي مسبق لطبيبك.',
          'تُعالج البيانات في ذاكرة المتصفح فقط؛ لا تُحفظ في قاعدة بيانات خارجية وتُحذف عند تحديث الصفحة أو إعادة ضبط العرض.',
          'ملاحظة التاريخ الطبي المسبق ليست تشخيصًا؛ يراجعها طبيبك ويعتمدها. في الاستخدام الفعلي يجب اتباع سياسات مؤسستك بشأن KVKK.'
        ],
        close: 'إغلاق',
        required: 'يرجى تحديد مربع الموافقة على KVKK للإرسال.'
      },
      notice: { sender: 'مستشفى خاص', channel: 'WhatsApp', time: 'الآن', text: 'عزيزي/عزيزتي M. K.، يمكنك تعبئة استبيان التاريخ الطبي المسبق (30 ثانية) قبل موعدك غدًا في {clinic}.', cta: 'تعبئة النموذج', dismissAria: 'إغلاق الإشعار' },
      success: { kicker: 'تم استلام التاريخ الطبي المسبق', title: 'تم الإرسال إلى فريقك الطبي', copyWarn: 'وصلت ملاحظة التاريخ الطبي المسبق إلى قائمة {clinic}، وتم تنبيه فريقك الطبي إلى أعراض التحذير.', copyNormal: 'ملاحظة التاريخ الطبي المسبق أصبحت الآن في قائمة HBYS لعيادة {clinic}.', note: 'سيراجع فريقك الطبي هذه الملاحظة قبل موعدك.', rows: { patient: 'المريض', clinic: 'العيادة', time: 'وقت الوصول', engine: 'تمت المعالجة بواسطة', warnings: 'أعراض التحذير' }, age: '{n} سنة', reported: '{n} تم الإبلاغ عنها', noneReported: 'لم يتم الإبلاغ', urgentWarn: 'لقد أبلغت عن عرض تحذيري. تم تنبيه فريقك الطبي؛ إذا ساءت أعراضك أو احتجت إلى مساعدة طارئة فاتصل بالرقم 112.', engineRule: 'محرك القواعد الذكي', engineFallback: 'محرك القواعد الذكي (احتياطي)', engineLlm: 'LLM · {provider}' }
    }
  };

  /* ---------- Doctor workspace (HBYS) UI strings, keyed by the Turkish source text ---------- */
  const DOC_UI = {
    en: {
      // Shell / control bar / stage
      "Klinik Ön Anamnez": "Clinical Pre-Anamnesis",
      "Branş seçimi": "Specialty selection",
      "Branş": "Specialty",
      "Branş seçimi (dinamik form motoru)": "Specialty selection (dynamic form engine)",
      "Kardiyoloji": "Cardiology",
      "Ortopedi": "Orthopedics",
      "KBB": "ENT",
      "Dahiliye": "Internal Medicine",
      "Seçili branşa ait tam bir hasta vakasını yükler ve HBYS'ye aktarır. Diğer vaka için tekrar tıklayın.": "Loads a complete patient case for the selected specialty and transfers it to the HBYS. Click again for the next case.",
      "Jüri Demo Vakasını Doldur": "Load Jury Demo Case",
      "Yönetici / Hastane KPI Paneli (ROI)": "Admin / Hospital KPI Panel (ROI)",
      "Yönetici Hastane KPI Paneli": "Admin Hospital KPI Panel",
      "Karanlık moda geç": "Switch to dark mode",
      "Aydınlık moda geç": "Switch to light mode",
      "Karanlık mod açıldı.": "Dark mode enabled.",
      "Aydınlık mod açıldı.": "Light mode enabled.",
      "Baştan başla": "Start over",
      "Hasta formu dili": "Patient form language",
      "Mobil hasta ön görüşmesi": "Mobile patient pre-interview",
      "Hasta ön görüşmesi · ~30 sn": "Patient pre-interview · ~30 sec",
      "Muayeneniz burada başlıyor.": "Your visit starts here.",
      "Ön görüşme ilerlemesi": "Pre-interview progress",
      "Gizlilik odaklı": "Privacy-focused",
      "Uygulama indirmeye gerek yok": "No app download needed",
      "Hekiminiz tarafından incelenir": "Reviewed by your physician",
      "Ön görüşme güvenceleri": "Pre-interview assurances",
      "Branş değiştirildi: {label} · Form ve HBYS şablonu güncellendi.": "Specialty changed: {label} · Form and HBYS template updated.",

      // HBYS bar
      "Doktor HBYS poliklinik ekranı": "Doctor HBYS outpatient workspace",
      "Poliklinik Çalışma Alanı": "Outpatient Workspace",
      "Poliklinik sırası ve bekleme odası": "Outpatient queue and waiting room",
      "Sıradaki Hastalar": "Waiting Patients",
      "Geçerli klinik": "Current clinic",
      "Poliklinik": "Outpatient Clinic",
      "Yeni hasta sesli bildirimi açık": "New patient sound notification on",
      "Yeni hasta sesli bildirimi: Açık": "New patient sound notification: On",
      "Yeni hasta sesli bildirimi: Kapalı": "New patient sound notification: Off",
      "Yeni hasta sesli bildirimi açıldı.": "New patient sound notification turned on.",
      "Yeni hasta sesli bildirimi kapatıldı.": "New patient sound notification turned off.",
      "Yeni hasta sesli bildirimi: {state}": "New patient sound notification: {state}",
      "Yeni hasta sesli bildirimi {state}": "New patient sound notification {state}",
      "Açık": "on",
      "Kapalı": "off",
      "Yeni hasta ön anamnezi geldi": "New patient pre-anamnesis received",
      "Yeni hasta ön anamnezi geldi · M. K. ({spec})": "New patient pre-anamnesis received · M. K. ({spec})",

      // Patient card
      "Hasta ve başvuru": "Patient and visit",
      "Hasta: M. K.": "Patient: M. K.",
      "48 yaş": "48 yrs",
      "Ön anamnez bekleniyor": "Awaiting pre-anamnesis",
      "Triyaj gerekçesini görmek için tıklayın": "Click to view triage rationale",
      "Klinik: {clinic}": "Clinic: {clinic}",
      "Başvuru: OP-20481": "Visit: OP-20481",
      "Randevu 14:30": "Appointment 14:30",
      "Yapılandırılmış ön anamnez ile başvuru başına tahmini dokümantasyon süresi tasarrufu.": "Estimated documentation time saved per visit with structured pre-anamnesis.",
      "Tahmini Hekim Zamanı Tasarrufu:": "Estimated Physician Time Saved:",
      "~3,5 dk / başvuru": "~3.5 min / visit",

      // Alerts, flags, vitals
      "Klinik Uyarı / Uyarı Semptomu Bildirimi": "Clinical Alert / Warning Symptom Report",
      "Hasta bildirimi: {list}. Muayene öncesi gözden geçirin.": "Patient-reported: {list}. Review before examination.",
      "Kırmızı bayrak": "Red flag",
      "Uyarı semptomu bildirilmedi.": "No warning symptoms reported.",
      "Hasta kırmızı bayrak kontrolünde “Hiçbiri” seçeneğini işaretledi.": "The patient selected “None” in the red-flag check.",
      "Hasta belgesi": "Patient document",
      "{name} — önizlemek için tıklayın": "{name} — click to preview",
      "{name} · önizle": "{name} · preview",
      "Hasta yükledi · büyütmek için tıklayın": "Uploaded by patient · click to enlarge",
      "{name} — büyütmek için tıklayın": "{name} — click to enlarge",
      "Hasta beyanı ek bilgiler": "Patient-reported additional information",
      "Eksik veri uyarısı (onayı engellemez)": "Missing data warning (does not block approval)",
      "{done}/{total} tamamlandı": "{done}/{total} completed",
      "Öncelik gerekçesi: {reasons}": "Priority rationale: {reasons}",
      "Öncelik gerekçesi": "Priority rationale",
      "Hazır · {n} uyarı": "Ready · {n} warnings",
      "İncelemeye hazır": "Ready for review",
      "Ağrı {v}/10": "Pain {v}/10",
      "TA {sbp}/{dbp}": "BP {sbp}/{dbp}",
      "Nabız {v}": "Pulse {v}",
      "Ateş {v}°C": "Temperature {v}°C",
      "Boy {v} cm": "Height {v} cm",
      "Kilo {v} kg": "Weight {v} kg",
      "Kan grubu {v}": "Blood type {v}",
      "Ek yanıt: {v}": "Additional answer: {v}",
      "Erişim: {v}": "Access: {v}",
      "Boy": "Height",
      "Kilo": "Weight",
      "Kan grubu": "Blood type",
      "TA": "BP",
      "Nabız": "Pulse",
      "Ateş": "Temperature",
      "Ağrı": "Pain",
      "{v} cm": "{v} cm",
      "{v} kg": "{v} kg",
      "{v} mmHg": "{v} mmHg",
      "{v}/dk": "{v}/min",
      "%{v}": "%{v}",
      "{v} °C": "{v} °C",
      "{v}/10": "{v}/10",

      "Bilinen alerji yok": "No known allergies",
      "Emin değilim (alerji durumu doğrulanmadı)": "Not sure (allergy status unconfirmed)",
      "Var (ayrıntı belirtilmedi)": "Yes (details not specified)",
      "açık": "on",
      "kapalı": "off",
      // Note card
      "HBYS — {spec} Ana Şikayet ve Ön Anamnez": "HBYS — {spec} Chief Complaint and Pre-Anamnesis",
      "HBYS — Ana Şikayet ve Ön Anamnez": "HBYS — Chief Complaint and Pre-Anamnesis",
      "Yapılandırılmış ön anamnez notu · hekim onayından önce düzenlenebilir": "Structured pre-anamnesis note · editable before physician approval",
      "Notu panoya kopyala": "Copy note to clipboard",
      "HBYS için onaylandı ve kilitlendi": "Approved for HBYS and locked",
      "İmzalandı": "Signed",
      "Hasta bildirimi ölçümler ve kan grubu": "Patient-reported measurements and blood type",
      "Soldaki mobil formu tamamlayın veya yapılandırılmış ön anamnezin buraya gelmesini izlemek için jüri demosunu yükleyin.": "Complete the mobile form on the left, or load the jury demo to watch the structured pre-anamnesis arrive here.",
      "Hasta yanıtları yapılandırılıyor…": "Structuring patient responses…",
      "Mobil form yanıtları klinik ön nota dönüştürülüyor.": "Mobile form responses are being converted into a clinical pre-note.",
      "HBYS Ana Şikayet ve Ön Anamnez": "HBYS Chief Complaint and Pre-Anamnesis",
      "Henüz ön anamnez alınmadı.": "No pre-anamnesis received yet.",
      "Kural ↔ LLM": "Rule ↔ LLM",
      "Fark": "Diff",
      "İlk not ile düzenlenmiş not arasındaki farkı gör": "View the difference between the first and the edited note",
      "İlk yapılandırılmış not ile hekimin düzenlediği son not arasındaki farkı görün": "View the line difference between the first structured note and the physician's latest edited note",
      "Not geldiğinde değişiklik farkı açılır": "The change diff becomes available when a note arrives",
      "Kural motoru ile LLM taslağını karşılaştır": "Compare the rule engine with the LLM draft",
      "LLM yanıtı alındığında kural motoru çıktısıyla doğrulanmış LLM taslağını yan yana görün": "When an LLM response is received, view the rule engine output beside the validated LLM draft",
      "Kural motoru çıktısıyla doğrulanmış LLM taslağını yan yana görün": "View the rule engine output beside the validated LLM draft",
      "LLM yanıtı alınamadığı için karşılaştırma yok: {reason}": "No comparison because no LLM response was received: {reason}",
      "LLM modunda çalıştığında kural ve LLM çıktısını karşılaştırın": "In LLM mode, compare the rule and LLM outputs",
      "HBYS'ye Tek Tıkla Onayla": "Approve to HBYS in One Click",
      "HBYS'ye Onaylandı": "Approved for HBYS",
      "Hastanın Özgün Yanıtlarını Gör": "View Patient's Original Answers",
      "SOAP Formatına Çevir": "Convert to SOAP Format",
      "Dört Bölümlü Nota Dön": "Back to Four-Section Note",
      "Notu S / O / A / P (SOAP) biçimine dönüştür": "Convert the note to S / O / A / P (SOAP) format",
      "PDF / Yazdır": "PDF / Print",
      "Not geldiğinde PDF / yazdırma açılır": "PDF / print opens when a note arrives",
      "Onaylı raporu yazdır veya PDF olarak kaydet": "Print or save the approved report as PDF",
      "Taslak raporu yazdır / PDF olarak kaydet — onaydan sonra imzalı nihai rapor": "Print / save the draft report as PDF — the final signed report is available after approval",
      "Yalnızca demo oturumu · hiçbir şey kaydedilmez": "Demo session only · nothing is saved",

      // Engine badge / status / workflow
      "Akıllı Kural Motoru": "Smart Rule Engine",
      "Yedek · Kural Motoru": "Fallback · Rule Engine",
      "Kural yedeği devrede": "Rule engine fallback active",
      "Akıllı Kural Motoru (yedek)": "Smart Rule Engine (fallback)",
      "Deterministik kural tabanlı yapılandırma · {ms} ms": "Deterministic rule-based structuring · {ms} ms",
      "{model} · biçim, klinik dil ve birebir sadakat kontrollerinden geçti · {ms} ms": "{model} · passed format, clinical language and verbatim fidelity checks · {ms} ms",
      "Bu demo oturumunda henüz ön anamnez alınmadı.": "No pre-anamnesis has been received in this demo session yet.",
      "Ön anamnez hazırlanıyor.": "Preparing pre-anamnesis.",
      "Yapılandırılıyor…": "Structuring…",
      "Ön anamnez alınıyor…": "Receiving pre-anamnesis…",
      "Mobil formdan ön anamnez alınıyor…": "Receiving pre-anamnesis from the mobile form…",
      "Yanıtlar güvenli biçimde yapılandırılıyor; biçim, klinik dil ve aslına uygunluk kontrolleri uygulanıyor. Yedekleme otomatik.": "Responses are being structured securely; format, clinical language and fidelity checks are applied. Fallback is automatic.",
      "LLM kullanılamadı: {reason} Akıllı Kural Motoru otomatik olarak devreye alındı.": "LLM unavailable: {reason} The Smart Rule Engine was activated automatically.",
      "Başlatılmadı": "Not started",
      "Yanıtlar bekleniyor": "Awaiting responses",
      "Bekliyor": "Pending",
      "Gönderildi": "Sent",
      "Gönderildi {time}": "Sent {time}",
      "İmzalandı {time}": "Signed {time}",
      "Hasta formu": "Patient form",
      "Yapılandırılmış özet": "Structured summary",
      "Hekim onayı": "Physician approval",
      "Hasta beyanıdır, tanı değildir": "Patient-reported, not a diagnosis",
      "Ön görüşme iş akışı durumu": "Pre-interview workflow status",
      "Alındı {time} · {id} · Form dili: {lang}": "Received {time} · {id} · Form language: {lang}",
      "{words} kelime · {mode}": "{words} words · {mode}",
      "4 bölüm": "4 sections",
      "{clinician} tarafından {time} itibarıyla onaylandı.": "Approved by {clinician} at {time}.",
      "Onaylandı ve kilitlendi": "Approved and locked",
      "{clinician} tarafından {time} itibarıyla imzalandı. Not salt okunur; PDF / Yazdır ile rapor alabilirsiniz.": "Signed by {clinician} at {time}. The note is read-only; use PDF / Print to get the report.",

      // Insight cards
      "Kırmızı Bayrak Protokol Kontrol Listesi": "Red Flag Protocol Checklist",
      "Kırmızı triyajda uygulanacak adımları işaretleyerek teyit edin; nihai karar hekimdedir.": "Confirm the steps to apply in red triage by ticking them; the final decision belongs to the physician.",
      "Hekime Sorulması Önerilen Ek Sorular": "Suggested Follow-Up Questions for the Physician",
      "Hasta yanıtlarına göre, tanı içermeyen hedefli sorular.": "Targeted, diagnosis-free questions based on the patient's answers.",
      "Hasta Belgeleri": "Patient Documents",
      "Hasta tarafından yüklenen tahlil / rapor önizlemeleri.": "Previews of lab / report documents uploaded by the patient.",

      // Toasts / actions
      "Not içeriği düzenlendi": "Note content edited",
      "S / O / A / P görünümü": "S / O / A / P view",
      "Dört bölümlü görünüm": "Four-section view",
      "SOAP görünümü": "SOAP view",
      "Dört bölümlü not": "Four-section note",
      "Not panoya kopyalandı.": "Note copied to clipboard.",
      "Kopyalama başarısız oldu. Notu elle seçip kopyalayın.": "Copy failed. Select the note manually and copy.",
      "HBYS'ye onaylamadan önce not içeriği ekleyin.": "Add note content before approving to HBYS.",

      // Triage dialog
      "Karar destek kuralı": "Decision-support rule",
      "Triyaj Nasıl Hesaplandı?": "How Is Triage Calculated?",
      "Hasta beyanına dayalı önceliklendirme kuralı; tanı değildir.": "Prioritization rule based on patient statements; not a diagnosis.",
      "Triyaj açıklamasını kapat": "Close triage explanation",
      "Kırmızı:": "Red:",
      "Sarı:": "Yellow:",
      "Yeşil:": "Green:",
      "En az bir uyarı semptomu seçildiyse: 85 puan + ek her uyarı semptomu için 5 puan + “Dinlenirken de devam ediyor” ise 10 puan (en fazla 100).": "If at least one warning symptom is selected: 85 points + 5 points for each additional warning symptom + 10 points if “Continues even at rest” (maximum 100).",
      "Uyarı semptomu yok; “Dinlenirken de devam ediyor” seçildiyse veya en az 3 ana şikayet varsa: 55 puan + istirahatte sürüyorsa 15 + ilk şikayet dışındaki her şikayet için 5 (en fazla 80).": "No warning symptoms; if “Continues even at rest” is selected or there are at least 3 chief complaints: 55 points + 15 if it continues at rest + 5 for each complaint beyond the first (maximum 80).",
      "Diğer durumlar: 20 puan + “Bugün başladı” için 10, “2–3 gün önce” için 5 + ek şikayet başına 5 (en fazla 45).": "Other cases: 20 points + 10 for “Started today”, 5 for “2–3 days ago” + 5 per additional complaint (maximum 45).",
      "Bu kural hasta beyanına dayalı bir önceliklendirme aracıdır; tanı koymaz ve hekim değerlendirmesinin yerine geçmez. Hasta tarafından bildirilen ölçümler (tansiyon, nabız, ateş, oksijen) ayrı bir ölçüm satırında ve uyarı olarak gösterilir; triyaj puanını tek başına değiştirmez.": "This rule is a prioritization tool based on patient statements; it does not diagnose and does not replace physician assessment. Patient-reported readings (blood pressure, pulse, temperature, oxygen) are shown in a separate measurement line and as warnings; they do not change the triage score on their own.",

      // Diff dialog
      "Not değişiklik farkı": "Note change diff",
      "İlk Not ↔ Güncel Not": "Initial Note ↔ Current Note",
      "İlk yapılandırılmış ön anamnez ile hekimin düzenlediği son not arasındaki satır farkı.": "Line-by-line difference between the first structured pre-anamnesis and the physician's latest edited note.",
      "Fark penceresini kapat": "Close diff window",
      "Satır bazlı not farkı": "Line-by-line note diff",
      "+{n} satır eklendi": "+{n} lines added",
      "−{n} satır çıkarıldı": "−{n} lines removed",
      "Not ilk yapılandırılmış hâliyle aynı.": "The note is identical to its initial structured state.",
      "Değişiklikler aşağıda işaretlendi.": "Changes are marked below.",

      // Compare dialog
      "Doğrulama karşılaştırması": "Validation comparison",
      "Akıllı Kural Motoru ↔ LLM Taslağı": "Smart Rule Engine ↔ LLM Draft",
      "Aynı hasta yanıtları için deterministik kural çıktısı ile doğrulama katmanlarından geçmiş LLM taslağı yan yana.": "For the same patient answers, the deterministic rule output and the LLM draft that passed the validation layers, side by side.",
      "Karşılaştırma penceresini kapat": "Close comparison window",
      "Deterministik": "Deterministic",
      "Doğrulandı": "Validated",
      "Şablon + kural tabanlı, LLM olmadan üretilen referans çıktı.": "Reference output generated from templates + rules without an LLM.",
      "{model} · biçim, klinik dil güvenlik filtresi ve birebir sadakat kontrollerinden geçti.": "{model} · passed format, clinical language safety filter and verbatim fidelity checks.",
      "İki çıktı birebir aynı.": "The two outputs are identical.",
      "LLM · {provider}": "LLM · {provider}",

      // Raw drawer
      "Kaynak veri": "Source data",
      "Hastanın Özgün Yanıtları": "Patient's Original Answers",
      "Yapay zekâ ile yapılandırılmadan önce mobil formdaki ifadelerin aynısı.": "Exactly what was entered on the mobile form, before AI structuring.",
      "Özgün yanıtları kapat": "Close original answers",
      "Düzenlenmemiş kaynak veri": "Unedited source data",
      "FHIR R4 Bundle (JSON) olarak indir": "Download as FHIR R4 Bundle (JSON)",
      "FHIR R4 indir": "Download FHIR R4",
      "Kapat": "Close",
      "Ana şikayet": "Chief complaint",
      "Ağrı bölgesi": "Pain region",
      "Başlangıç / süre": "Onset / duration",
      "Başlangıç şekli: {v}": "Onset pattern: {v}",
      "Seyir: {v}": "Course: {v}",
      "Semptom zaman çizelgesi": "Symptom timeline",
      "Uyarı semptomları": "Warning symptoms",
      "Ağrı şiddeti": "Pain severity",
      "Adaptif ek soru yanıtı": "Adaptive follow-up answer",
      "Hasta bildirimi ölçümler": "Patient-reported measurements",
      "Kronik hastalıklar ve düzenli ilaçlar": "Chronic conditions and regular medications",
      "Hasta tarafından belirtilmedi.": "Not reported by the patient.",
      "Alerji durumu": "Allergy status",
      "Var": "Yes",
      "Yok": "No",
      "Emin değilim (doğrulanmadı)": "Not sure (unconfirmed)",
      "Bilinen alerjiler": "Known allergies",
      "Reaksiyon: {v}": "Reaction: {v}",
      "Şiddet: {v}": "Severity: {v}",
      "Alerji reaksiyonu ve şiddeti": "Allergy reaction and severity",
      "Hamilelik / emzirme durumu": "Pregnancy / breastfeeding status",
      "Son 6 ay tetkik / görüntüleme": "Tests / imaging in the last 6 months",
      "Erişilebilirlik / refakatçi": "Accessibility / companion",
      "Hastanın ek notu": "Patient's additional note",
      "Önceki ziyaret karşılaştırması": "Previous visit comparison",
      "Yüklenen belgeler": "Uploaded documents",
      "Düzenli ilaçlar / kronik hastalıklar: {v}": "Regular medications / chronic conditions: {v}",
      "Alerjiler: {v}": "Allergies: {v}",
      "Ek not: {v}": "Additional note: {v}",
      "Hastanın özgün dili ({lang})": "Patient's original language ({lang})",
      "Alındı": "Received",
      "Kayıt No": "Record No",
      "Form dili": "Form language",
      "Yapılandırma": "Structuring",
      "KVKK onayı": "KVKK consent",
      "Güncel durum": "Current status",
      "Kayıt yok": "No record",
      "Onaylandı ve kilitlendi {time}": "Approved and locked {time}",
      "SOAP görünümü · onay bekliyor": "SOAP view · awaiting approval",
      "Taslak · hekim onayı bekliyor": "Draft · awaiting physician approval",
      "İşlem Geçmişi (Denetim İzi)": "Activity History (Audit Trail)",
      "Ham gönderim verisi (JSON)": "Raw submission data (JSON)",
      "Özgün yanıtlar çekmecesi": "Original answers drawer",
      "KVKK aydınlatma onayı alındı": "KVKK privacy notice consent received",
      "Ön anamnez alındı": "Pre-anamnesis received",
      "Not yapılandırıldı": "Note structured",
      "SOAP biçimine çevrildi": "Converted to SOAP format",
      "Dört bölümlü nota dönüldü": "Returned to four-section note",
      "Not hekim tarafından düzenlendi": "Note edited by the physician",
      "PDF / yazdırma raporu oluşturuldu": "PDF / print report generated",
      "FHIR R4 paketi indirildi": "FHIR R4 bundle downloaded",
      "Not panoya kopyalandı": "Note copied to clipboard",
      "Triyaj gerekçesi görüntülendi": "Triage rationale viewed",
      "Özgün yanıtlar görüntülendi": "Original answers viewed",
      "Not değişiklik farkı görüntülendi": "Note change diff viewed",
      "Kural ve LLM çıktısı karşılaştırıldı": "Rule and LLM outputs compared",
      "Kırmızı bayrak protokol adımı güncellendi": "Red flag protocol step updated",
      "Tamamlandı": "Completed",
      "Geri alındı": "Reverted",
      "FHIR R4 şema: {v}": "FHIR R4 schema: {v}",
      "Zorunlu kaynak ve alan kontrollerinin tamamı geçti: {list}": "All required resource and field checks passed: {list}",
      "Eksik kontroller: {list}": "Missing checks: {list}",
      "FHIR R4 Bundle (JSON) · şema doğrulaması {v}": "FHIR R4 Bundle (JSON) · schema validation {v}",
      "FHIR R4 paketi indirildi · şema doğrulaması {v} geçti.": "FHIR R4 bundle downloaded · schema validation {v} passed.",
      "FHIR R4 paketi indirildi ancak şema doğrulaması eksik: {list}": "FHIR R4 bundle downloaded but schema validation is incomplete: {list}",

      // Queue drawer
      "Poliklinik kuyruğu": "Outpatient queue",
      "Bekleme odası ve ön anamnez durumu.": "Waiting room and pre-anamnesis status.",
      "Hasta kuyruğunu kapat": "Close patient queue",
      "Demo poliklinik kuyruğu · 4 hasta": "Demo outpatient queue · 4 patients",
      "Form gönderildi · {time}": "Form sent · {time}",
      "Bekleniyor": "Waiting",
      "{ready} / {total} hazır · {red} kırmızı öncelikli · Sıra: Kırmızı → Sarı → Yeşil": "{ready} / {total} ready · {red} red priority · Order: Red → Yellow → Green",
      "Öncelikli canlı sıra": "Live priority order",
      "{name} · {age} yaş{g}": "{name} · {age} yrs{g}",
      " · Güncel hasta": " · Current patient",
      "{clinic} · Randevu {time}": "{clinic} · Appointment {time}",
      "{label} öncelik": "{label} priority",
      "Tahmini bekleme: {v}": "Estimated wait: {v}",
      "0 dk (hemen)": "0 min (now)",
      "{n} dk": "{n} min",
      "Kırmızı": "Red",
      "Sarı": "Yellow",
      "Yeşil": "Green",

      // ROI dialog
      "Yönetici görünümü": "Admin view",
      "Hastane KPI / ROI Paneli": "Hospital KPI / ROI Panel",
      "Ön anamnezin hekim zamanına ve poliklinik kapasitesine tahmini katkısı.": "Estimated contribution of pre-anamnesis to physician time and outpatient capacity.",
      "ROI panelini kapat": "Close ROI panel",
      "Günlük poliklinik muayenesi": "Daily outpatient visits",
      "Ön anamnez kullanım oranı (%)": "Pre-anamnesis adoption rate (%)",
      "Aylık iş günü": "Working days per month",
      "Ortalama muayene süresi (dk)": "Average examination time (min)",
      "Varsayım: yapılandırılmış ön anamnez başına": "Assumption: per structured pre-anamnesis",
      "~3,5 dk": "~3.5 min",
      "hekim zamanı tasarrufu.": "physician time saved.",
      "Aylık hekim zamanı tasarrufu": "Monthly physician time saved",
      "Aylık ek muayene kapasitesi": "Additional monthly examination capacity",
      "serbest kalan süreyle": "with the freed-up time",
      "Günlük zaman tasarrufu": "Daily time saved",
      "tüm hekimler toplamı": "total across all physicians",
      "Yıllık zaman tasarrufu": "Annual time saved",
      "12 ay projeksiyonu": "12-month projection",
      "Aylık kazanım": "Monthly gain",
      "Bu hesaplama demo varsayımlarına dayalı tahmini bir değer önerisidir; gerçek tasarruf klinik iş akışına göre ölçülmelidir.": "This calculation is an estimate based on demo assumptions; real savings should be measured against the clinical workflow.",
      "Varsayılanlara dön": "Reset to defaults",
      "Bu oturum:": "This session:",
      "Henüz ön anamnez yok": "No pre-anamnesis yet",
      "{n} ön anamnez": "{n} pre-anamnesis",
      "Diller: {list}": "Languages: {list}",
      "Motor: {list}": "Engine: {list}",
      "Kural {n}": "Rule {n}",
      "Yedek {n}": "Fallback {n}",
      "{v} saat": "{v} h",
      "{v} dk/ay · {h} saat/gün": "{v} min/mo · {h} h/day",
      "{v} muayene": "{v} examinations",
      "{v} saat/gün": "{v} h/day",
      "{v} saat/ay": "{v} h/mo",
      "Hesap: {visits} muayene/gün × %{adoption} kullanım × 3,5 dk × {days} iş günü = {monthlyMin} dk/ay ({monthlyHours} saat). Ek kapasite: {monthlyMin} dk ÷ {examMin} dk = {extra} ek muayene/ay.": "Calculation: {visits} visits/day × {adoption}% adoption × 3.5 min × {days} working days = {monthlyMin} min/mo ({monthlyHours} h). Extra capacity: {monthlyMin} min ÷ {examMin} min = {extra} extra examinations/mo.",

      // Image dialog
      "Belge önizleme": "Document preview",
      "Belge önizlemesini kapat": "Close document preview",

      // Print / PDF
      "Özel Sağlık Hastanesi": "Private Health Hospital",
      "HBYS · Poliklinik Ön Anamnez Raporu": "HBYS · Outpatient Pre-Anamnesis Report",
      "Rapor No: {id}": "Report No: {id}",
      "Oluşturma: {date}": "Generated: {date}",
      "TASLAK — Bu rapor hekim onayından önce oluşturulmuştur; imzalı klinik kayıt değildir. Hekim onayından sonra “PDF / Yazdır” ile nihai raporu alabilirsiniz.": "DRAFT — This report was generated before physician approval; it is not a signed clinical record. After physician approval, use “PDF / Print” for the final report.",
      "Ön Anamnez ve Muayene Özeti — {spec}": "Pre-Anamnesis and Examination Summary — {spec}",
      "Hasta": "Patient",
      "M. K. · 48 yaş": "M. K. · 48 yrs",
      "Klinik": "Clinic",
      "Branş": "Specialty",
      "Geliş": "Arrival",
      "Ön triyaj": "Pre-triage",
      "Hekim": "Physician",
      "Durum": "Status",
      "Taslak — hekim onayı bekliyor": "Draft — awaiting physician approval",
      "Ağrı şiddeti: {v}/10": "Pain severity: {v}/10",
      "Hasta beyanı ölçüm: {v}": "Patient-reported reading: {v}",
      "Ek hasta yanıtı: {q} → {a}": "Additional patient answer: {q} → {a}",
      "Eksik veri uyarısı: {v}": "Missing data warning: {v}",
      "KVKK onayı: {v}": "KVKK consent: {v}",
      "SOAP Notu (Taslak) — S / O / A / P": "SOAP Note (Draft) — S / O / A / P",
      "Klinik Ön Anamnez Notu (Taslak)": "Clinical Pre-Anamnesis Note (Draft)",
      "Onaylı SOAP Notu (S / O / A / P)": "Approved SOAP Note (S / O / A / P)",
      "Onaylı Klinik Ön Anamnez Notu": "Approved Clinical Pre-Anamnesis Note",
      "Hasta Tarafından Yüklenen Belgeler": "Documents Uploaded by the Patient",
      "{name} · Hasta yükledi, hekim incelemesi bekliyor": "{name} · Uploaded by the patient, awaiting physician review",
      "Sorumlu hekim": "Responsible physician",
      "Onay zamanı": "Approval time",
      "Onay bekliyor": "Awaiting approval",
      "Bu belge taslaktır; hekim onayı olmadan klinik kayıt olarak kullanılamaz. Hasta beyanı ve ön anamnez özetidir; tanı ve tedavi kararı yerine geçmez. Demo oturumunda üretilmiştir.": "This document is a draft; it cannot be used as a clinical record without physician approval. It is a summary of patient statements and pre-anamnesis; it does not replace diagnosis and treatment decisions. Generated in a demo session.",
      "Bu belge hasta beyanı ve hekim onaylı ön anamnez özetidir; tanı ve tedavi kararı yerine geçmez. Demo oturumunda üretilmiştir.": "This document is a summary of patient statements and physician-approved pre-anamnesis; it does not replace diagnosis and treatment decisions. Generated in a demo session.",
      "{id} · Ön Anamnez Raporu": "{id} · Pre-Anamnesis Report",
      "Yazdırma penceresi açıldı; hedef olarak “PDF olarak kaydet”i seçin.": "Print dialog opened; choose “Save as PDF” as the destination.",
      "Taslak rapor hazır: yazdırma penceresinde “PDF olarak kaydet”i seçin. Onaydan sonra rapor imzalı olur.": "Draft report ready: choose “Save as PDF” in the print dialog. The report becomes signed after approval.",
      "Tarayıcı yazdırmayı engelledi. Ctrl+P ile yazdırmayı deneyin.": "The browser blocked printing. Try printing with Ctrl+P.",
      "PDF penceresi açılamadı. Ctrl+P ile yazdırmayı deneyin.": "The PDF window could not be opened. Try printing with Ctrl+P.",
      "Onaylı": "Approved",
      "Taslak": "Draft",
      "Özetleme servisi beklenmeyen bir yanıt döndürdü.": "The summarization service returned an unexpected response.",
      "Özetleme servisi HTTP {n} döndürdü.": "The summarization service returned HTTP {n}.",
      "Özetleme servisine ulaşılamadı.": "The summarization service could not be reached."
    },
    ar: {
      // Shell / control bar / stage
      "Klinik Ön Anamnez": "ما قبل التاريخ المرضي السريري",
      "Branş seçimi": "اختيار التخصص",
      "Branş": "التخصص",
      "Branş seçimi (dinamik form motoru)": "اختيار التخصص (محرك النماذج الديناميكي)",
      "Kardiyoloji": "طب القلب",
      "Ortopedi": "جراحة العظام",
      "KBB": "الأنف والأذن والحنجرة",
      "Dahiliye": "الباطنية",
      "Seçili branşa ait tam bir hasta vakasını yükler ve HBYS'ye aktarır. Diğer vaka için tekrar tıklayın.": "يحمّل حالة مريض كاملة للتخصص المحدد وينقلها إلى نظام HBYS. انقر مجددًا للحالة التالية.",
      "Jüri Demo Vakasını Doldur": "تحميل حالة العرض التجريبي",
      "Yönetici / Hastane KPI Paneli (ROI)": "لوحة مؤشرات المستشفى (ROI)",
      "Yönetici Hastane KPI Paneli": "لوحة مؤشرات المستشفى للإدارة",
      "Karanlık moda geç": "التبديل إلى الوضع الداكن",
      "Aydınlık moda geç": "التبديل إلى الوضع الفاتح",
      "Karanlık mod açıldı.": "تم تشغيل الوضع الداكن.",
      "Aydınlık mod açıldı.": "تم تشغيل الوضع الفاتح.",
      "Baştan başla": "البدء من جديد",
      "Hasta formu dili": "لغة نموذج المريض",
      "Mobil hasta ön görüşmesi": "المقابلة المسبقة للمريض عبر الهاتف",
      "Hasta ön görüşmesi · ~30 sn": "مقابلة المريض المسبقة · ~30 ثانية",
      "Muayeneniz burada başlıyor.": "زيارتك تبدأ من هنا.",
      "Ön görüşme ilerlemesi": "تقدم المقابلة المسبقة",
      "Gizlilik odaklı": "تركيز على الخصوصية",
      "Uygulama indirmeye gerek yok": "لا حاجة لتنزيل تطبيق",
      "Hekiminiz tarafından incelenir": "يراجعه طبيبك",
      "Ön görüşme güvenceleri": "ضمانات المقابلة المسبقة",
      "Branş değiştirildi: {label} · Form ve HBYS şablonu güncellendi.": "تم تغيير التخصص: {label} · تم تحديث النموذج وقالب HBYS.",

      // HBYS bar
      "Doktor HBYS poliklinik ekranı": "شاشة HBYS للطبيب في العيادة",
      "Poliklinik Çalışma Alanı": "مساحة عمل العيادة",
      "Poliklinik sırası ve bekleme odası": "قائمة العيادة وغرفة الانتظار",
      "Sıradaki Hastalar": "المرضى في الانتظار",
      "Geçerli klinik": "العيادة الحالية",
      "Poliklinik": "العيادة الخارجية",
      "Yeni hasta sesli bildirimi açık": "الإشعار الصوتي لمريض جديد قيد التشغيل",
      "Yeni hasta sesli bildirimi: Açık": "الإشعار الصوتي لمريض جديد: قيد التشغيل",
      "Yeni hasta sesli bildirimi: Kapalı": "الإشعار الصوتي لمريض جديد: متوقف",
      "Yeni hasta sesli bildirimi açıldı.": "تم تشغيل الإشعار الصوتي لمريض جديد.",
      "Yeni hasta sesli bildirimi kapatıldı.": "تم إيقاف الإشعار الصوتي لمريض جديد.",
      "Yeni hasta sesli bildirimi: {state}": "الإشعار الصوتي لمريض جديد: {state}",
      "Yeni hasta sesli bildirimi {state}": "الإشعار الصوتي لمريض جديد {state}",
      "Açık": "قيد التشغيل",
      "Kapalı": "متوقف",
      "Yeni hasta ön anamnezi geldi": "وصل تاريخ مسبق جديد للمريض",
      "Yeni hasta ön anamnezi geldi · M. K. ({spec})": "وصل تاريخ مسبق جديد للمريض · M. K. ({spec})",

      // Patient card
      "Hasta ve başvuru": "المريض والزيارة",
      "Hasta: M. K.": "المريض: M. K.",
      "48 yaş": "48 سنة",
      "Ön anamnez bekleniyor": "بانتظار التاريخ المرضي المسبق",
      "Triyaj gerekçesini görmek için tıklayın": "انقر لعرض أسباب الفرز",
      "Klinik: {clinic}": "العيادة: {clinic}",
      "Başvuru: OP-20481": "الزيارة: OP-20481",
      "Randevu 14:30": "الموعد 14:30",
      "Yapılandırılmış ön anamnez ile başvuru başına tahmini dokümantasyon süresi tasarrufu.": "التوفير التقديري في وقت التوثيق لكل زيارة بفضل التاريخ المرضي المسبق المنظم.",
      "Tahmini Hekim Zamanı Tasarrufu:": "التوفير التقديري في وقت الطبيب:",
      "~3,5 dk / başvuru": "~3.5 دقيقة / زيارة",

      // Alerts, flags, vitals
      "Klinik Uyarı / Uyarı Semptomu Bildirimi": "تنبيه سريري / إبلاغ عن عرض تحذيري",
      "Hasta bildirimi: {list}. Muayene öncesi gözden geçirin.": "إفادة المريض: {list}. راجعها قبل الفحص.",
      "Kırmızı bayrak": "علامة حمراء",
      "Uyarı semptomu bildirilmedi.": "لم تُذكر أعراض تحذيرية.",
      "Hasta kırmızı bayrak kontrolünde “Hiçbiri” seçeneğini işaretledi.": "اختار المريض \"لا شيء\" في فحص العلامات الحمراء.",
      "Hasta belgesi": "مستند المريض",
      "{name} — önizlemek için tıklayın": "{name} — انقر للمعاينة",
      "{name} · önizle": "{name} · معاينة",
      "Hasta yükledi · büyütmek için tıklayın": "رفعه المريض · انقر للتكبير",
      "{name} — büyütmek için tıklayın": "{name} — انقر للتكبير",
      "Hasta beyanı ek bilgiler": "معلومات إضافية من إفادة المريض",
      "Eksik veri uyarısı (onayı engellemez)": "تنبيه بيانات ناقصة (لا يمنع الموافقة)",
      "{done}/{total} tamamlandı": "{done}/{total} مكتمل",
      "Öncelik gerekçesi: {reasons}": "سبب الأولوية: {reasons}",
      "Öncelik gerekçesi": "سبب الأولوية",
      "Hazır · {n} uyarı": "جاهز · {n} تنبيه",
      "İncelemeye hazır": "جاهز للمراجعة",
      "Ağrı {v}/10": "الألم {v}/10",
      "TA {sbp}/{dbp}": "ضغط الدم {sbp}/{dbp}",
      "Nabız {v}": "النبض {v}",
      "Ateş {v}°C": "الحرارة {v}°م",
      "Boy {v} cm": "الطول {v} سم",
      "Kilo {v} kg": "الوزن {v} كغ",
      "Kan grubu {v}": "فصيلة الدم {v}",
      "Ek yanıt: {v}": "إجابة إضافية: {v}",
      "Erişim: {v}": "إمكانية الوصول: {v}",
      "Boy": "الطول",
      "Kilo": "الوزن",
      "Kan grubu": "فصيلة الدم",
      "TA": "ضغط الدم",
      "Nabız": "النبض",
      "Ateş": "الحرارة",
      "Ağrı": "الألم",
      "{v} cm": "{v} سم",
      "{v} kg": "{v} كغ",
      "{v} mmHg": "{v} mmHg",
      "{v}/dk": "{v}/دقيقة",
      "%{v}": "%{v}",
      "{v} °C": "{v} °م",
      "{v}/10": "{v}/10",

      "Bilinen alerji yok": "لا توجد حساسية معروفة",
      "Emin değilim (alerji durumu doğrulanmadı)": "غير متأكد (لم يتم تأكيد حالة الحساسية)",
      "Var (ayrıntı belirtilmedi)": "نعم (لم تُذكر التفاصيل)",
      "açık": "قيد التشغيل",
      "kapalı": "متوقف",
      // Note card
      "HBYS — {spec} Ana Şikayet ve Ön Anamnez": "HBYS — {spec} الشكوى الرئيسية والتاريخ المرضي المسبق",
      "HBYS — Ana Şikayet ve Ön Anamnez": "HBYS — الشكوى الرئيسية والتاريخ المرضي المسبق",
      "Yapılandırılmış ön anamnez notu · hekim onayından önce düzenlenebilir": "ملاحظة تاريخ مرضي مسبق منظّمة · قابلة للتعديل قبل موافقة الطبيب",
      "Notu panoya kopyala": "نسخ الملاحظة إلى الحافظة",
      "HBYS için onaylandı ve kilitlendi": "تمت الموافقة لـ HBYS والقفل",
      "İmzalandı": "موقّع",
      "Hasta bildirimi ölçümler ve kan grubu": "قياسات المريض المبلّغ عنها وفصيلة الدم",
      "Soldaki mobil formu tamamlayın veya yapılandırılmış ön anamnezin buraya gelmesini izlemek için jüri demosunu yükleyin.": "أكمل نموذج الهاتف على اليسار، أو حمّل حالة العرض التجريبي لمشاهدة وصول التاريخ المرضي المسبق المنظم إلى هنا.",
      "Hasta yanıtları yapılandırılıyor…": "جارٍ تنظيم إجابات المريض…",
      "Mobil form yanıtları klinik ön nota dönüştürülüyor.": "تُحوَّل إجابات نموذج الهاتف إلى ملاحظة سريرية أولية.",
      "HBYS Ana Şikayet ve Ön Anamnez": "HBYS الشكوى الرئيسية والتاريخ المرضي المسبق",
      "Henüz ön anamnez alınmadı.": "لم يتم استلام تاريخ مسبق بعد.",
      "Kural ↔ LLM": "القواعد ↔ LLM",
      "Fark": "الفروق",
      "İlk not ile düzenlenmiş not arasındaki farkı gör": "اعرض الفرق بين الملاحظة الأولى والملاحظة المعدّلة",
      "İlk yapılandırılmış not ile hekimin düzenlediği son not arasındaki farkı görün": "اعرض الفرق بين الملاحظة المنظمة الأولى وآخر ملاحظة عدّلها الطبيب",
      "Not geldiğinde değişiklik farkı açılır": "يتاح فرق التغييرات عند وصول الملاحظة",
      "Kural motoru ile LLM taslağını karşılaştır": "قارن محرك القواعد بمسودة LLM",
      "LLM yanıtı alındığında kural motoru çıktısıyla doğrulanmış LLM taslağını yan yana görün": "عند استلام رد LLM، اعرض ناتج محرك القواعد بجانب مسودة LLM المتحقق منها",
      "Kural motoru çıktısıyla doğrulanmış LLM taslağını yan yana görün": "اعرض ناتج محرك القواعد بجانب مسودة LLM المتحقق منها",
      "LLM yanıtı alınamadığı için karşılaştırma yok: {reason}": "لا توجد مقارنة لعدم استلام رد LLM: {reason}",
      "LLM modunda çalıştığında kural ve LLM çıktısını karşılaştırın": "في وضع LLM، قارن بين ناتج القواعد وناتج LLM",
      "HBYS'ye Tek Tıkla Onayla": "الموافقة على HBYS بنقرة واحدة",
      "HBYS'ye Onaylandı": "تمت الموافقة على HBYS",
      "Hastanın Özgün Yanıtlarını Gör": "عرض إجابات المريض الأصلية",
      "SOAP Formatına Çevir": "التحويل إلى صيغة SOAP",
      "Dört Bölümlü Nota Dön": "العودة إلى الملاحظة الرباعية",
      "Notu S / O / A / P (SOAP) biçimine dönüştür": "تحويل الملاحظة إلى صيغة S / O / A / P (SOAP)",
      "PDF / Yazdır": "PDF / طباعة",
      "Not geldiğinde PDF / yazdırma açılır": "يُفتح PDF / الطباعة عند وصول ملاحظة",
      "Onaylı raporu yazdır veya PDF olarak kaydet": "اطبع التقرير المعتمد أو احفظه بصيغة PDF",
      "Taslak raporu yazdır / PDF olarak kaydet — onaydan sonra imzalı nihai rapor": "اطبع / احفظ التقرير المسودة بصيغة PDF — يتوفر التقرير النهائي الموقّع بعد الموافقة",
      "Yalnızca demo oturumu · hiçbir şey kaydedilmez": "جلسة عرض تجريبي فقط · لا يُحفظ أي شيء",

      // Engine badge / status / workflow
      "Akıllı Kural Motoru": "محرك القواعد الذكي",
      "Yedek · Kural Motoru": "احتياطي · محرك القواعد",
      "Kural yedeği devrede": "محرك القواعد الاحتياطي مفعّل",
      "Akıllı Kural Motoru (yedek)": "محرك القواعد الذكي (احتياطي)",
      "Deterministik kural tabanlı yapılandırma · {ms} ms": "تنظيم حتمي قائم على القواعد · {ms} ms",
      "{model} · biçim, klinik dil ve birebir sadakat kontrollerinden geçti · {ms} ms": "{model} · اجتاز فحوصات الصيغة واللغة السريرية والمطابقة الحرفية · {ms} ms",
      "Bu demo oturumunda henüz ön anamnez alınmadı.": "لم يتم استلام تاريخ مسبق في جلسة العرض هذه بعد.",
      "Ön anamnez hazırlanıyor.": "جارٍ تحضير التاريخ المرضي المسبق.",
      "Yapılandırılıyor…": "جارٍ التنظيم…",
      "Ön anamnez alınıyor…": "جارٍ استلام التاريخ المرضي المسبق…",
      "Mobil formdan ön anamnez alınıyor…": "جارٍ استلام التاريخ المرضي المسبق من نموذج الهاتف…",
      "Yanıtlar güvenli biçimde yapılandırılıyor; biçim, klinik dil ve aslına uygunluk kontrolleri uygulanıyor. Yedekleme otomatik.": "تُنظَّم الإجابات بشكل آمن؛ تُطبَّق فحوصات الصيغة واللغة السريرية والمطابقة. الاحتياط تلقائي.",
      "LLM kullanılamadı: {reason} Akıllı Kural Motoru otomatik olarak devreye alındı.": "تعذر استخدام LLM: {reason} تم تفعيل محرك القواعد الذكي تلقائيًا.",
      "Başlatılmadı": "لم يبدأ",
      "Yanıtlar bekleniyor": "بانتظار الإجابات",
      "Bekliyor": "قيد الانتظار",
      "Gönderildi": "تم الإرسال",
      "Gönderildi {time}": "أُرسل {time}",
      "İmzalandı {time}": "وُقّع {time}",
      "Hasta formu": "نموذج المريض",
      "Yapılandırılmış özet": "ملخص منظم",
      "Hekim onayı": "موافقة الطبيب",
      "Hasta beyanıdır, tanı değildir": "إفادة المريض وليست تشخيصًا",
      "Ön görüşme iş akışı durumu": "حالة سير المقابلة المسبقة",
      "Alındı {time} · {id} · Form dili: {lang}": "استُلم {time} · {id} · لغة النموذج: {lang}",
      "{words} kelime · {mode}": "{words} كلمة · {mode}",
      "4 bölüm": "4 أقسام",
      "{clinician} tarafından {time} itibarıyla onaylandı.": "تمت الموافقة بواسطة {clinician} في {time}.",
      "Onaylandı ve kilitlendi": "تمت الموافقة والقفل",
      "{clinician} tarafından {time} itibarıyla imzalandı. Not salt okunur; PDF / Yazdır ile rapor alabilirsiniz.": "وُقّع بواسطة {clinician} في {time}. الملاحظة للقراءة فقط؛ استخدم PDF / الطباعة للحصول على التقرير.",

      // Insight cards
      "Kırmızı Bayrak Protokol Kontrol Listesi": "قائمة تحقق بروتوكول العلامات الحمراء",
      "Kırmızı triyajda uygulanacak adımları işaretleyerek teyit edin; nihai karar hekimdedir.": "أكّد الخطوات الواجب تطبيقها في الفرز الأحمر بتأشيرها؛ القرار النهائي للطبيب.",
      "Hekime Sorulması Önerilen Ek Sorular": "أسئلة متابعة مقترحة للطبيب",
      "Hasta yanıtlarına göre, tanı içermeyen hedefli sorular.": "أسئلة موجهة دون تشخيص بناءً على إجابات المريض.",
      "Hasta Belgeleri": "مستندات المريض",
      "Hasta tarafından yüklenen tahlil / rapor önizlemeleri.": "معاينات التحاليل / التقارير التي رفعها المريض.",

      // Toasts / actions
      "Not içeriği düzenlendi": "تم تعديل محتوى الملاحظة",
      "S / O / A / P görünümü": "عرض S / O / A / P",
      "Dört bölümlü görünüm": "العرض الرباعي",
      "SOAP görünümü": "عرض SOAP",
      "Dört bölümlü not": "الملاحظة الرباعية",
      "Not panoya kopyalandı.": "تم نسخ الملاحظة إلى الحافظة.",
      "Kopyalama başarısız oldu. Notu elle seçip kopyalayın.": "فشل النسخ. حدد الملاحظة يدويًا وانسخها.",
      "HBYS'ye onaylamadan önce not içeriği ekleyin.": "أضف محتوى الملاحظة قبل الموافقة على HBYS.",

      // Triage dialog
      "Karar destek kuralı": "قاعدة دعم القرار",
      "Triyaj Nasıl Hesaplandı?": "كيف يُحسب الفرز؟",
      "Hasta beyanına dayalı önceliklendirme kuralı; tanı değildir.": "قاعدة أولويات مبنية على إفادة المريض؛ وليست تشخيصًا.",
      "Triyaj açıklamasını kapat": "إغلاق شرح الفرز",
      "Kırmızı:": "أحمر:",
      "Sarı:": "أصفر:",
      "Yeşil:": "أخضر:",
      "En az bir uyarı semptomu seçildiyse: 85 puan + ek her uyarı semptomu için 5 puan + “Dinlenirken de devam ediyor” ise 10 puan (en fazla 100).": "إذا تم اختيار عرض تحذيري واحد على الأقل: 85 نقطة + 5 نقاط لكل عرض تحذيري إضافي + 10 نقاط إذا كان \"يستمر حتى أثناء الراحة\" (الحد الأقصى 100).",
      "Uyarı semptomu yok; “Dinlenirken de devam ediyor” seçildiyse veya en az 3 ana şikayet varsa: 55 puan + istirahatte sürüyorsa 15 + ilk şikayet dışındaki her şikayet için 5 (en fazla 80).": "لا توجد أعراض تحذيرية؛ إذا اختير \"يستمر حتى أثناء الراحة\" أو وُجدت 3 شكاوى رئيسية على الأقل: 55 نقطة + 15 إذا استمر أثناء الراحة + 5 لكل شكوى بعد الأولى (الحد الأقصى 80).",
      "Diğer durumlar: 20 puan + “Bugün başladı” için 10, “2–3 gün önce” için 5 + ek şikayet başına 5 (en fazla 45).": "الحالات الأخرى: 20 نقطة + 10 لـ \"بدأ اليوم\"، و5 لـ \"قبل 2–3 أيام\" + 5 لكل شكوى إضافية (الحد الأقصى 45).",
      "Bu kural hasta beyanına dayalı bir önceliklendirme aracıdır; tanı koymaz ve hekim değerlendirmesinin yerine geçmez. Hasta tarafından bildirilen ölçümler (tansiyon, nabız, ateş, oksijen) ayrı bir ölçüm satırında ve uyarı olarak gösterilir; triyaj puanını tek başına değiştirmez.": "هذه القاعدة أداة لترتيب الأولويات مبنية على إفادة المريض؛ لا تشخّص ولا تحل محل تقييم الطبيب. تُعرض القياسات المبلّغ عنها من المريض (ضغط الدم، النبض، الحرارة، الأكسجين) في سطر قياس منفصل وكتنبيهات؛ ولا تغيّر درجة الفرز بمفردها.",

      // Diff dialog
      "Not değişiklik farkı": "فروق تغييرات الملاحظة",
      "İlk Not ↔ Güncel Not": "الملاحظة الأولى ↔ الملاحظة الحالية",
      "İlk yapılandırılmış ön anamnez ile hekimin düzenlediği son not arasındaki satır farkı.": "الفرق سطرًا بسطر بين أول تاريخ مسبق منظم وآخر ملاحظة عدّلها الطبيب.",
      "Fark penceresini kapat": "إغلاق نافذة الفروق",
      "Satır bazlı not farkı": "فروق الملاحظة سطرًا بسطر",
      "+{n} satır eklendi": "+{n} سطر مضاف",
      "−{n} satır çıkarıldı": "−{n} سطر محذوف",
      "Not ilk yapılandırılmış hâliyle aynı.": "الملاحظة مطابقة لحالتها المنظمة الأولى.",
      "Değişiklikler aşağıda işaretlendi.": "التغييرات محددة أدناه.",

      // Compare dialog
      "Doğrulama karşılaştırması": "مقارنة التحقق",
      "Akıllı Kural Motoru ↔ LLM Taslağı": "محرك القواعد الذكي ↔ مسودة LLM",
      "Aynı hasta yanıtları için deterministik kural çıktısı ile doğrulama katmanlarından geçmiş LLM taslağı yan yana.": "لإجابات المريض نفسها، ناتج القواعد الحتمي ومسودة LLM التي اجتازت طبقات التحقق جنبًا إلى جنب.",
      "Karşılaştırma penceresini kapat": "إغلاق نافذة المقارنة",
      "Deterministik": "حتمي",
      "Doğrulandı": "تم التحقق",
      "Şablon + kural tabanlı, LLM olmadan üretilen referans çıktı.": "ناتج مرجعي مولّد من القوالب + القواعد دون LLM.",
      "{model} · biçim, klinik dil güvenlik filtresi ve birebir sadakat kontrollerinden geçti.": "{model} · اجتاز فحوصات الصيغة وفلتر أمان اللغة السريرية والمطابقة الحرفية.",
      "İki çıktı birebir aynı.": "الناتجان متطابقان تمامًا.",
      "LLM · {provider}": "LLM · {provider}",

      // Raw drawer
      "Kaynak veri": "البيانات المصدرية",
      "Hastanın Özgün Yanıtları": "إجابات المريض الأصلية",
      "Yapay zekâ ile yapılandırılmadan önce mobil formdaki ifadelerin aynısı.": "نص ما أُدخل في نموذج الهاتف قبل تنظيمه بالذكاء الاصطناعي.",
      "Özgün yanıtları kapat": "إغلاق الإجابات الأصلية",
      "Düzenlenmemiş kaynak veri": "بيانات مصدرية غير معدّلة",
      "FHIR R4 Bundle (JSON) olarak indir": "تنزيل كحزمة FHIR R4 (JSON)",
      "FHIR R4 indir": "تنزيل FHIR R4",
      "Kapat": "إغلاق",
      "Ana şikayet": "الشكوى الرئيسية",
      "Ağrı bölgesi": "منطقة الألم",
      "Başlangıç / süre": "البداية / المدة",
      "Başlangıç şekli: {v}": "نمط البداية: {v}",
      "Seyir: {v}": "المسار: {v}",
      "Semptom zaman çizelgesi": "الجدول الزمني للأعراض",
      "Uyarı semptomları": "أعراض التحذير",
      "Ağrı şiddeti": "شدة الألم",
      "Adaptif ek soru yanıtı": "إجابة السؤال التكيفي",
      "Hasta bildirimi ölçümler": "قياسات المريض المبلّغ عنها",
      "Kronik hastalıklar ve düzenli ilaçlar": "الأمراض المزمنة والأدوية المنتظمة",
      "Hasta tarafından belirtilmedi.": "لم يذكرها المريض.",
      "Alerji durumu": "حالة الحساسية",
      "Var": "نعم",
      "Yok": "لا",
      "Emin değilim (doğrulanmadı)": "غير متأكد (غير مؤكد)",
      "Bilinen alerjiler": "الحساسية المعروفة",
      "Reaksiyon: {v}": "التفاعل: {v}",
      "Şiddet: {v}": "الشدة: {v}",
      "Alerji reaksiyonu ve şiddeti": "تفاعل الحساسية وشدته",
      "Hamilelik / emzirme durumu": "حالة الحمل / الرضاعة",
      "Son 6 ay tetkik / görüntüleme": "الفحوصات / التصوير خلال آخر 6 أشهر",
      "Erişilebilirlik / refakatçi": "إمكانية الوصول / المرافق",
      "Hastanın ek notu": "ملاحظة المريض الإضافية",
      "Önceki ziyaret karşılaştırması": "مقارنة الزيارة السابقة",
      "Yüklenen belgeler": "المستندات المرفوعة",
      "Düzenli ilaçlar / kronik hastalıklar: {v}": "الأدوية المنتظمة / الأمراض المزمنة: {v}",
      "Alerjiler: {v}": "الحساسية: {v}",
      "Ek not: {v}": "ملاحظة إضافية: {v}",
      "Hastanın özgün dili ({lang})": "لغة المريض الأصلية ({lang})",
      "Alındı": "وقت الاستلام",
      "Kayıt No": "رقم السجل",
      "Form dili": "لغة النموذج",
      "Yapılandırma": "التنظيم",
      "KVKK onayı": "موافقة KVKK",
      "Güncel durum": "الحالة الحالية",
      "Kayıt yok": "لا يوجد سجل",
      "Onaylandı ve kilitlendi {time}": "تمت الموافقة والقفل {time}",
      "SOAP görünümü · onay bekliyor": "عرض SOAP · بانتظار الموافقة",
      "Taslak · hekim onayı bekliyor": "مسودة · بانتظار موافقة الطبيب",
      "İşlem Geçmişi (Denetim İzi)": "سجل العمليات (مسار التدقيق)",
      "Ham gönderim verisi (JSON)": "بيانات الإرسال الخام (JSON)",
      "Özgün yanıtlar çekmecesi": "درج الإجابات الأصلية",
      "KVKK aydınlatma onayı alındı": "تم استلام موافقة إشعار الخصوصية KVKK",
      "Ön anamnez alındı": "تم استلام التاريخ المرضي المسبق",
      "Not yapılandırıldı": "تم تنظيم الملاحظة",
      "SOAP biçimine çevrildi": "تم التحويل إلى صيغة SOAP",
      "Dört bölümlü nota dönüldü": "تمت العودة إلى الملاحظة الرباعية",
      "Not hekim tarafından düzenlendi": "عدّل الطبيب الملاحظة",
      "PDF / yazdırma raporu oluşturuldu": "تم إنشاء تقرير PDF / الطباعة",
      "FHIR R4 paketi indirildi": "تم تنزيل حزمة FHIR R4",
      "Not panoya kopyalandı": "تم نسخ الملاحظة إلى الحافظة",
      "Triyaj gerekçesi görüntülendi": "تم عرض سبب الفرز",
      "Özgün yanıtlar görüntülendi": "تم عرض الإجابات الأصلية",
      "Not değişiklik farkı görüntülendi": "تم عرض فروق تغييرات الملاحظة",
      "Kural ve LLM çıktısı karşılaştırıldı": "تمت مقارنة ناتج القواعد وLLM",
      "Kırmızı bayrak protokol adımı güncellendi": "تم تحديث خطوة بروتوكول العلامات الحمراء",
      "Tamamlandı": "مكتمل",
      "Geri alındı": "تم التراجع",
      "FHIR R4 şema: {v}": "مخطط FHIR R4: {v}",
      "Zorunlu kaynak ve alan kontrollerinin tamamı geçti: {list}": "اجتازت جميع فحوصات الموارد والحقول المطلوبة: {list}",
      "Eksik kontroller: {list}": "فحوصات ناقصة: {list}",
      "FHIR R4 Bundle (JSON) · şema doğrulaması {v}": "حزمة FHIR R4 (JSON) · تحقق المخطط {v}",
      "FHIR R4 paketi indirildi · şema doğrulaması {v} geçti.": "تم تنزيل حزمة FHIR R4 · اجتاز تحقق المخطط {v}.",
      "FHIR R4 paketi indirildi ancak şema doğrulaması eksik: {list}": "تم تنزيل حزمة FHIR R4 لكن تحقق المخطط غير مكتمل: {list}",

      // Queue drawer
      "Poliklinik kuyruğu": "قائمة العيادة",
      "Bekleme odası ve ön anamnez durumu.": "غرفة الانتظار وحالة التاريخ المرضي المسبق.",
      "Hasta kuyruğunu kapat": "إغلاق قائمة المرضى",
      "Demo poliklinik kuyruğu · 4 hasta": "قائمة عيادة تجريبية · 4 مرضى",
      "Form gönderildi · {time}": "تم إرسال النموذج · {time}",
      "Bekleniyor": "بانتظار",
      "{ready} / {total} hazır · {red} kırmızı öncelikli · Sıra: Kırmızı → Sarı → Yeşil": "{ready} / {total} جاهز · {red} أولوية حمراء · الترتيب: أحمر → أصفر → أخضر",
      "Öncelikli canlı sıra": "ترتيب الأولويات المباشر",
      "{name} · {age} yaş{g}": "{name} · {age} سنة{g}",
      " · Güncel hasta": " · المريض الحالي",
      "{clinic} · Randevu {time}": "{clinic} · الموعد {time}",
      "{label} öncelik": "أولوية {label}",
      "Tahmini bekleme: {v}": "الانتظار المتوقع: {v}",
      "0 dk (hemen)": "0 دقيقة (فورًا)",
      "{n} dk": "{n} دقيقة",
      "Kırmızı": "أحمر",
      "Sarı": "أصفر",
      "Yeşil": "أخضر",

      // ROI dialog
      "Yönetici görünümü": "عرض الإدارة",
      "Hastane KPI / ROI Paneli": "لوحة KPI / ROI للمستشفى",
      "Ön anamnezin hekim zamanına ve poliklinik kapasitesine tahmini katkısı.": "المساهمة التقديرية للتاريخ المرضي المسبق في وقت الطبيب وطاقة العيادة.",
      "ROI panelini kapat": "إغلاق لوحة ROI",
      "Günlük poliklinik muayenesi": "الفحوصات اليومية في العيادة",
      "Ön anamnez kullanım oranı (%)": "معدل استخدام التاريخ المرضي المسبق (%)",
      "Aylık iş günü": "أيام العمل الشهرية",
      "Ortalama muayene süresi (dk)": "متوسط مدة الفحص (دقيقة)",
      "Varsayım: yapılandırılmış ön anamnez başına": "الافتراض: لكل تاريخ مرضي مسبق منظم",
      "~3,5 dk": "~3.5 دقيقة",
      "hekim zamanı tasarrufu.": "توفير في وقت الطبيب.",
      "Aylık hekim zamanı tasarrufu": "توفير وقت الطبيب الشهري",
      "Aylık ek muayene kapasitesi": "طاقة فحوصات شهرية إضافية",
      "serbest kalan süreyle": "بالوقت المتاح",
      "Günlük zaman tasarrufu": "التوفير اليومي في الوقت",
      "tüm hekimler toplamı": "إجمالي جميع الأطباء",
      "Yıllık zaman tasarrufu": "التوفير السنوي في الوقت",
      "12 ay projeksiyonu": "توقع 12 شهرًا",
      "Aylık kazanım": "المكسب الشهري",
      "Bu hesaplama demo varsayımlarına dayalı tahmini bir değer önerisidir; gerçek tasarruf klinik iş akışına göre ölçülmelidir.": "هذا الحساب تقدير مبني على افتراضات تجريبية؛ يجب قياس التوفير الفعلي وفق سير العمل السريري.",
      "Varsayılanlara dön": "العودة إلى الإعدادات الافتراضية",
      "Bu oturum:": "هذه الجلسة:",
      "Henüz ön anamnez yok": "لا يوجد تاريخ مسبق بعد",
      "{n} ön anamnez": "{n} تاريخ مسبق",
      "Diller: {list}": "اللغات: {list}",
      "Motor: {list}": "المحرك: {list}",
      "Kural {n}": "قواعد {n}",
      "Yedek {n}": "احتياطي {n}",
      "{v} saat": "{v} ساعة",
      "{v} dk/ay · {h} saat/gün": "{v} دقيقة/شهر · {h} ساعة/يوم",
      "{v} muayene": "{v} فحص",
      "{v} saat/gün": "{v} ساعة/يوم",
      "{v} saat/ay": "{v} ساعة/شهر",
      "Hesap: {visits} muayene/gün × %{adoption} kullanım × 3,5 dk × {days} iş günü = {monthlyMin} dk/ay ({monthlyHours} saat). Ek kapasite: {monthlyMin} dk ÷ {examMin} dk = {extra} ek muayene/ay.": "الحساب: {visits} فحص/يوم × %{adoption} استخدام × 3.5 دقيقة × {days} يوم عمل = {monthlyMin} دقيقة/شهر ({monthlyHours} ساعة). طاقة إضافية: {monthlyMin} دقيقة ÷ {examMin} دقيقة = {extra} فحص إضافي/شهر.",

      // Image dialog
      "Belge önizleme": "معاينة المستند",
      "Belge önizlemesini kapat": "إغلاق معاينة المستند",

      // Print / PDF
      "Özel Sağlık Hastanesi": "المستشفى الصحي الخاص",
      "HBYS · Poliklinik Ön Anamnez Raporu": "HBYS · تقرير التاريخ المرضي المسبق للعيادة",
      "Rapor No: {id}": "رقم التقرير: {id}",
      "Oluşturma: {date}": "تاريخ الإنشاء: {date}",
      "TASLAK — Bu rapor hekim onayından önce oluşturulmuştur; imzalı klinik kayıt değildir. Hekim onayından sonra “PDF / Yazdır” ile nihai raporu alabilirsiniz.": "مسودة — أُنشئ هذا التقرير قبل موافقة الطبيب؛ وليس سجلًا سريريًا موقّعًا. بعد موافقة الطبيب، استخدم \"PDF / الطباعة\" للحصول على التقرير النهائي.",
      "Ön Anamnez ve Muayene Özeti — {spec}": "ملخص التاريخ المرضي المسبق والفحص — {spec}",
      "Hasta": "المريض",
      "M. K. · 48 yaş": "M. K. · 48 سنة",
      "Klinik": "العيادة",
      "Branş": "التخصص",
      "Geliş": "الوصول",
      "Ön triyaj": "الفرز المسبق",
      "Hekim": "الطبيب",
      "Durum": "الحالة",
      "Taslak — hekim onayı bekliyor": "مسودة — بانتظار موافقة الطبيب",
      "Ağrı şiddeti: {v}/10": "شدة الألم: {v}/10",
      "Hasta beyanı ölçüm: {v}": "قياس من إفادة المريض: {v}",
      "Ek hasta yanıtı: {q} → {a}": "إجابة إضافية من المريض: {q} → {a}",
      "Eksik veri uyarısı: {v}": "تنبيه بيانات ناقصة: {v}",
      "KVKK onayı: {v}": "موافقة KVKK: {v}",
      "SOAP Notu (Taslak) — S / O / A / P": "ملاحظة SOAP (مسودة) — S / O / A / P",
      "Klinik Ön Anamnez Notu (Taslak)": "ملاحظة التاريخ المرضي المسبق السريرية (مسودة)",
      "Onaylı SOAP Notu (S / O / A / P)": "ملاحظة SOAP المعتمدة (S / O / A / P)",
      "Onaylı Klinik Ön Anamnez Notu": "ملاحظة التاريخ المرضي المسبق السريرية المعتمدة",
      "Hasta Tarafından Yüklenen Belgeler": "المستندات التي رفعها المريض",
      "{name} · Hasta yükledi, hekim incelemesi bekliyor": "{name} · رفعه المريض، بانتظار مراجعة الطبيب",
      "Sorumlu hekim": "الطبيب المسؤول",
      "Onay zamanı": "وقت الموافقة",
      "Onay bekliyor": "بانتظار الموافقة",
      "Bu belge taslaktır; hekim onayı olmadan klinik kayıt olarak kullanılamaz. Hasta beyanı ve ön anamnez özetidir; tanı ve tedavi kararı yerine geçmez. Demo oturumunda üretilmiştir.": "هذا المستند مسودة؛ لا يمكن استخدامه سجلًا سريريًا دون موافقة الطبيب. وهو ملخص لإفادات المريض والتاريخ المرضي المسبق؛ لا يحل محل قرارات التشخيص والعلاج. أُنشئ في جلسة عرض تجريبي.",
      "Bu belge hasta beyanı ve hekim onaylı ön anamnez özetidir; tanı ve tedavi kararı yerine geçmez. Demo oturumunda üretilmiştir.": "هذا المستند ملخص لإفادات المريض والتاريخ المرضي المسبق المعتمد من الطبيب؛ لا يحل محل قرارات التشخيص والعلاج. أُنشئ في جلسة عرض تجريبي.",
      "{id} · Ön Anamnez Raporu": "{id} · تقرير التاريخ المرضي المسبق",
      "Yazdırma penceresi açıldı; hedef olarak “PDF olarak kaydet”i seçin.": "فُتحت نافذة الطباعة؛ اختر \"حفظ بصيغة PDF\" كوجهة.",
      "Taslak rapor hazır: yazdırma penceresinde “PDF olarak kaydet”i seçin. Onaydan sonra rapor imzalı olur.": "تقرير المسودة جاهز: اختر \"حفظ بصيغة PDF\" في نافذة الطباعة. يصبح التقرير موقّعًا بعد الموافقة.",
      "Tarayıcı yazdırmayı engelledi. Ctrl+P ile yazdırmayı deneyin.": "حجب المتصفح الطباعة. جرّب الطباعة باستخدام Ctrl+P.",
      "PDF penceresi açılamadı. Ctrl+P ile yazdırmayı deneyin.": "تعذر فتح نافذة PDF. جرّب الطباعة باستخدام Ctrl+P.",
      "Onaylı": "معتمد",
      "Taslak": "مسودة",
      "Özetleme servisi beklenmeyen bir yanıt döndürdü.": "أرجعَت خدمة التلخيص ردًا غير متوقع.",
      "Özetleme servisi HTTP {n} döndürdü.": "أرجعَت خدمة التلخيص رمز HTTP {n}.",
      "Özetleme servisine ulaşılamadı.": "تعذر الوصول إلى خدمة التلخيص."
    }
  };

  function docUi(lang, source, vars) {
    const l = normalizeLang(lang);
    if (l === 'tr' || !source) return format(source, vars);
    const table = DOC_UI[l] || {};
    const hit = table[source];
    return format(hit !== undefined ? hit : source, vars);
  }

  const PHRASE_INDEX = {};
  LANGS.forEach(function (lang) {
    PHRASE_INDEX[lang] = {};
    PHRASES.forEach(function (entry) {
      PHRASE_INDEX[lang][normalizeKey(entry[lang], lang)] = entry.tr;
      PHRASE_INDEX[lang][entry[lang]] = entry.tr;
    });
  });

  function normalizeKey(text, lang) {
    return String(text == null ? '' : text).normalize('NFKC').replace(/\s+/g, ' ').trim().toLocaleLowerCase(LANG_META[lang].locale);
  }

  function normalizeLang(lang) {
    return LANGS.indexOf(lang) >= 0 ? lang : 'tr';
  }

  function getUI(lang) {
    return UI[normalizeLang(lang)];
  }

  function format(template, vars) {
    return String(template).replace(/\{(\w+)\}/g, function (m, key) {
      return vars && vars[key] !== undefined ? String(vars[key]) : m;
    });
  }

  function optionLabel(lang, canonical) {
    const l = normalizeLang(lang);
    if (l === 'tr') return canonical;
    return (OPTION_LABELS[l] && OPTION_LABELS[l][canonical]) || canonical;
  }

  function adaptiveQuestionText(lang, questionId) {
    const l = normalizeLang(lang);
    const q = Core.ADAPTIVE_QUESTIONS[questionId];
    if (!q) return '';
    if (l === 'tr') return q.question;
    return (ADAPTIVE_LABELS[l] && ADAPTIVE_LABELS[l][questionId]) || q.question;
  }

  function localizeText(trText, lang) {
    const l = normalizeLang(lang);
    if (l === 'tr' || !trText) return trText;
    const hit = PHRASES.filter(function (p) { return p.tr === trText; })[0];
    return hit ? hit[l] : trText;
  }

  function toTurkish(text, lang) {
    const l = normalizeLang(lang);
    const raw = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (l === 'tr' || !raw) return raw;
    const idx = PHRASE_INDEX[l];
    return idx[normalizeKey(raw, l)] || idx[raw] || raw;
  }

  function prepareAnswersForDoctor(answers, lang) {
    const src = answers || {};
    const copy = JSON.parse(JSON.stringify(src));
    copy.medicalHistory = toTurkish(copy.medicalHistory, lang);
    copy.allergies = toTurkish(copy.allergies, lang);
    copy.note = toTurkish(copy.note, lang);
    return copy;
  }

  function localizeScenarioAnswers(answers, lang) {
    const copy = JSON.parse(JSON.stringify(answers));
    copy.medicalHistory = localizeText(copy.medicalHistory || '', lang);
    copy.allergies = localizeText(copy.allergies || '', lang);
    copy.note = localizeText(copy.note || '', lang);
    return copy;
  }

  function clinicName(specialtyId, lang) {
    const l = normalizeLang(lang);
    const spec = Core.getSpecialty(specialtyId);
    return (CLINIC_NAMES[spec.id] && CLINIC_NAMES[spec.id][l]) || spec.clinic;
  }

  function getSteps(specialtyId, lang) {
    const l = normalizeLang(lang);
    const spec = Core.getSpecialty(specialtyId);
    const ui = UI[l];
    const s = ui.steps;
    const map = function (list) {
      return list.map(function (value) { return { value: value, label: optionLabel(l, value) }; });
    };
    return [
      { key: 'chiefComplaints', kind: 'multi', eyebrow: s[0].eyebrow, title: s[0].title, helper: s[0].helper, options: map(spec.options.chiefComplaints) },
      { key: 'duration', kind: 'single', eyebrow: s[1].eyebrow, title: s[1].title, helper: s[1].helper, options: map(spec.options.durations) },
      { key: 'severity', kind: 'single', eyebrow: s[2].eyebrow, title: s[2].title, helper: s[2].helper, options: map(spec.options.severities) },
      { key: 'redFlags', kind: 'multi', alert: true, eyebrow: s[3].eyebrow, title: s[3].title, helper: s[3].helper, defaultHelper: s[3].defaultHelper, warningHelper: s[3].warningHelper, options: map(spec.options.redFlags) },
      {
        key: 'extra', kind: 'extra', eyebrow: s[4].eyebrow, title: s[4].title, helper: s[4].helper,
        painLabel: s[4].painLabel, painHelper: s[4].painHelper, adaptivePrefix: s[4].adaptivePrefix,
        vitalsLabel: s[4].vitalsLabel, vitalsHelper: s[4].vitalsHelper, vitalLabels: s[4].vitalLabels,
        timelineTitle: s[4].timelineTitle, timelineHelper: s[4].timelineHelper, onsetLabel: s[4].onsetLabel, courseLabel: s[4].courseLabel,
        onsetOptions: map(Core.ONSET_MODES), courseOptions: map(Core.COURSE_OPTIONS)
      },
      {
        key: 'medicalHistory', kind: 'text', eyebrow: s[5].eyebrow, title: s[5].title, helper: s[5].helper,
        historyLabel: s[5].historyLabel, allergyLabel: s[5].allergyLabel,
        allergyGate: s[5].allergyGate, allergyDetailLabel: s[5].allergyDetailLabel,
        allergyGateOptions: [
          { value: 'var', label: s[5].allergyGate.var },
          { value: 'yok', label: s[5].allergyGate.yok },
          { value: 'emin_degilim', label: s[5].allergyGate.unsure }
        ],
        reactionLabel: s[5].reactionLabel, reactionHelper: s[5].reactionHelper, severityLabel: s[5].severityLabel,
        reactionOptions: map(Core.ALLERGY_REACTIONS), severityOptions: map(Core.ALLERGY_SEVERITIES),
        pregnancyTitle: s[5].pregnancyTitle, pregnancyHelper: s[5].pregnancyHelper, pregnancyOptions: map(Core.PREGNANCY_OPTIONS),
        recentTitle: s[5].recentTitle, recentHelper: s[5].recentHelper, recentWhenLabel: s[5].recentWhenLabel,
        recentTestOptions: map(Core.RECENT_TEST_OPTIONS), recentWhenOptions: map(Core.RECENT_TEST_WHEN),
        accessibilityTitle: s[5].accessibilityTitle, accessibilityHelper: s[5].accessibilityHelper,
        accessibilityOptions: map(Core.ACCESSIBILITY_OPTIONS),
        placeholder: l === 'tr' ? spec.historyPlaceholder : ui.historyPlaceholder,
        allergyPlaceholder: l === 'tr' ? spec.allergyPlaceholder : ui.allergyPlaceholder,
        max: Core.LIMITS.medicalHistory,
        suggestions: spec.historySuggestions.map(function (v) { return localizeText(v, l); }),
        allergySuggestions: ['Penisilin alerjisi', 'Bilinen alerji yok'].map(function (v) { return localizeText(v, l); })
      },
      {
        key: 'note', kind: 'textarea', eyebrow: s[6].eyebrow, title: s[6].title, helper: s[6].helper,
        placeholder: l === 'tr' ? spec.notePlaceholder : ui.notePlaceholder,
        max: Core.LIMITS.note
      }
    ];
  }

  return Object.freeze({
    LANGS: LANGS,
    LANG_META: LANG_META,
    OPTION_LABELS: OPTION_LABELS,
    PHRASES: PHRASES,
    normalizeLang: normalizeLang,
    getUI: getUI,
    format: format,
    docUi: docUi,
    DOC_UI: DOC_UI,
    optionLabel: optionLabel,
    adaptiveQuestionText: adaptiveQuestionText,
    localizeText: localizeText,
    toTurkish: toTurkish,
    prepareAnswersForDoctor: prepareAnswersForDoctor,
    localizeScenarioAnswers: localizeScenarioAnswers,
    clinicName: clinicName,
    getSteps: getSteps
  });
});
