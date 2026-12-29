(function () {
  'use strict';

  const Core = window.PreTriageCore;
  const I18n = window.PreTriageI18n;
  if (!Core || !I18n) {
    document.body.textContent = 'PreTriage çekirdek modülleri yüklenemedi. Lütfen sunucuyu yeniden başlatın.';
    return;
  }

  const NONE = Core.NONE_RED_FLAG;
  const MAX_ATTACHMENTS = 2;
  const MAX_FILE_BYTES = 10 * 1024 * 1024;
  const MAX_IMAGE_DIM = 1200;
  const ALLOWED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
  const ROI_DEFAULTS = Object.freeze({ visits: 400, adoption: 70, days: 22, examMin: 15, savedMin: 3.5 });

  // shortcut: one mock patient/clinic for the demo; replace with the appointment context from HBYS at integration time.
  const PATIENT = Object.freeze({ initials: 'M. K.', age: 48, visitId: 'OP-20481', clinician: 'Dr. E. Kaya' });

  // Demo cases keep canonical Turkish structured values; free text is localized through i18n.PHRASES.
  const SCENARIOS = {
    cardiology: [
      {
        id: 'acute-chest-tightness',
        title: 'Uyarı semptomlu akut göğüs sıkışması',
        answers: {
          chiefComplaints: ['Nefes darlığı', 'Göğüs sıkışması'],
          duration: 'Bugün başladı',
          severity: 'Dinlenirken de devam ediyor',
          redFlags: ['Sol kola/çeneye yayılan ağrı', 'Soğuk terleme'],
          painRegions: ['Göğüs / göğüs kemiği', 'Sol kol'],
          painScore: 7,
          adaptive: { questionId: 'cardio-resp', answer: 'Değişmiyor' },
          vitals: { height: 176, weight: 84, bloodType: 'A Rh(+)', temp: 36.8, hr: 106, sbp: 156, dbp: 94, spo2: 94 },
          medicalHistory: 'Hipertansiyon, Ramipril 5 mg',
          allergies: 'Penisilin alerjisi',
          allergyStatus: 'var',
          allergyReaction: 'Ürtiker / Döküntü',
          allergySeverity: 'Orta',
          pregnancy: 'Geçerli değil',
          recentTests: ['EKG', 'Kan tahlili'],
          recentTestsWhen: 'Son 1 ay içinde',
          onsetMode: 'Aniden başladı',
          course: 'Kesintisiz (sürekli)',
          accessibilityNeeds: ['Refakatçi ihtiyacı'],
          note: 'Göğüs sıkışmam yaklaşık iki saat önce market poşetlerini merdiven çıkarırken başladı. Şu an oturuyorum ama hâlâ devam ediyor; içim ürperiyor ve terliyorum.'
        },
        attachments: ['demo-ekg']
      },
      {
        id: 'exertional-palpitations',
        title: 'Uyarı semptomu olmayan eforla çarpıntı',
        answers: {
          chiefComplaints: ['Çarpıntı', 'Yorgunluk'],
          duration: '1 haftadan uzun süredir',
          severity: 'Yalnızca eforla ortaya çıkıyor',
          redFlags: ['Hiçbiri'],
          painRegions: [],
          painScore: 3,
          adaptive: { questionId: 'cardio-palp', answer: 'Aniden başlıyor' },
          vitals: { height: 168, weight: 79, bloodType: '0 Rh(+)', temp: 36.6, hr: 88, sbp: 128, dbp: 82, spo2: 98 },
          medicalHistory: 'Tip 2 diyabet, Metformin 500 mg',
          allergies: 'Bilinen alerji yok',
          allergyStatus: 'yok',
          pregnancy: 'Geçerli değil',
          recentTests: ['Hiçbiri'],
          onsetMode: 'Yavaş yavaş arttı',
          course: 'Dalgalı (gelip gidiyor)',
          accessibilityNeeds: [],
          note: 'Çarpıntım iş yerinde merdiven çıkarken başlıyor ve birkaç dakika dinlenince geçiyor. Kalbimin kontrol edilmesini istiyorum.'
        },
        attachments: []
      }
    ],
    orthopedics: [
      {
        id: 'acute-knee-injury',
        title: 'Uyarı semptomlu akut diz yaralanması',
        answers: {
          chiefComplaints: ['Diz ağrısı'],
          duration: 'Bugün başladı',
          severity: 'Hareketle/kalkarken kötüleşiyor',
          redFlags: ['Ayakta duramama / yük verememe'],
          painRegions: ['Diz'],
          painScore: 8,
          adaptive: { questionId: 'ortho-knee', answer: 'Hayır' },
          vitals: { height: 172, weight: 88, bloodType: 'B Rh(+)', temp: 36.9, hr: 96, sbp: 142, dbp: 88, spo2: 97 },
          medicalHistory: 'Osteoporoz, D vitamini 1000 IU',
          allergies: 'Bilinen alerji yok',
          allergyStatus: 'yok',
          pregnancy: 'Geçerli değil',
          recentTests: ['Röntgen / görüntüleme'],
          recentTestsWhen: '1–3 ay önce',
          onsetMode: 'Aniden başladı',
          course: 'Kesintisiz (sürekli)',
          accessibilityNeeds: [],
          note: 'Bu sabah merdiven inerken dizim burkuldu ve üzerine basamıyorum. Dizim şişti ve bükemediğim için yürüyemiyorum.'
        },
        attachments: []
      }
    ],
    ent: [
      {
        id: 'sore-throat-penicillin-allergy',
        title: 'Penisilin alerjili boğaz ağrısı',
        answers: {
          chiefComplaints: ['Boğaz ağrısı', 'Ses kısıklığı'],
          duration: '2–3 gün önce',
          severity: 'Yutkunma/çiğneme ile kötüleşiyor',
          redFlags: ['Hiçbiri'],
          painRegions: [],
          painScore: 4,
          adaptive: { questionId: 'ent-throat', answer: 'Hiçbiri' },
          vitals: { height: 165, weight: 62, bloodType: 'A Rh(-)', temp: 37.2, hr: 92, sbp: 120, dbp: 78, spo2: 98 },
          medicalHistory: 'Tip 2 diyabet, Metformin 500 mg',
          allergies: 'Penisilin alerjisi',
          allergyStatus: 'var',
          allergyReaction: 'Ürtiker / Döküntü',
          allergySeverity: 'Şiddetli',
          recentTests: ['Hiçbiri'],
          onsetMode: 'Yavaş yavaş arttı',
          course: 'Kesintisiz (sürekli)',
          accessibilityNeeds: ['İşitme desteği'],
          note: 'İki-üç gündür boğazım ağrıyor, yutkunurken zorlanıyorum ve sesim kısıldı. Ateşim yok.'
        },
        attachments: []
      }
    ],
    internal: [
      {
        id: 'abdominal-pain-anticoagulant',
        title: 'Kan sulandırıcı kullanan hastada karın ağrısı',
        answers: {
          chiefComplaints: ['Karın ağrısı', 'Bulantı / kusma'],
          duration: 'Bugün başladı',
          severity: 'Dinlenirken de devam ediyor',
          redFlags: ['Hiçbiri'],
          painRegions: ['Karın / mide'],
          painScore: 6,
          adaptive: { questionId: 'int-fluid', answer: 'Hayır, yeterli' },
          vitals: { height: 178, weight: 92, bloodType: 'AB Rh(+)', temp: 36.7, hr: 90, sbp: 118, dbp: 76, spo2: 97 },
          medicalHistory: 'Kan sulandırıcı kullanıyorum (Varfarin 5 mg), Hipertansiyon, Ramipril 5 mg',
          allergies: '',
          allergyStatus: 'emin_degilim',
          pregnancy: 'Geçerli değil',
          recentTests: ['Kan tahlili'],
          recentTestsWhen: '3–6 ay önce',
          onsetMode: 'Yavaş yavaş arttı',
          course: 'Kesintisiz (sürekli)',
          accessibilityNeeds: [],
          note: 'Bugün sabah başlayan karın ağrım var ve iki kez kustum. Sıvı alabiliyorum, ateşim yok.'
        },
        attachments: []
      }
    ]
  };

  const QUEUE_PATIENTS = [
    { name: 'M. K.', age: 48, time: '14:30', current: true },
    { name: 'A. D.', age: 61, time: '14:15', ready: true, noteTime: '13:40', priority: 'yellow' },
    { name: 'S. Y.', age: 39, time: '14:45', priority: 'green' },
    { name: 'E. T.', age: 54, time: '15:00', priority: 'yellow' }
  ];
  const TRIAGE_RANK = { red: 0, yellow: 1, green: 2 };
  const TRIAGE_LABELS = { red: 'Kırmızı', yellow: 'Sarı', green: 'Yeşil' };
  const QUEUE_WAIT_MIN = 12;

  // shortcut: all intake/approval state lives in this tab's memory; add persistence and audit logging for real use.
  let el = {};
  let state = {};
  let audioCtx = null;
  let demoEkgCache = null;

  function emptyAnswers() {
    return {
      chiefComplaints: [], duration: '', severity: '', redFlags: [], painRegions: [], painScore: null,
      adaptive: { questionId: '', answer: '' }, vitals: { height: '', weight: '', temp: '', hr: '', sbp: '', dbp: '', spo2: '', bloodType: '' },
      medicalHistory: '', allergies: '', allergyStatus: '', allergyReaction: '', allergySeverity: '',
      pregnancy: '', recentTests: [], recentTestsWhen: '', onsetMode: '', course: '', accessibilityNeeds: [], note: ''
    };
  }

  function clone(value) { return JSON.parse(JSON.stringify(value)); }
  function $(sel, root) { return (root || document).querySelector(sel); }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function formatTime(date) {
    const d = date instanceof Date ? date : new Date(date);
    return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  }

  function docLocale(lang) {
    const l = I18n.normalizeLang(lang || state.lang);
    return l === 'tr' ? 'tr-TR' : l === 'en' ? 'en-GB' : 'ar-u-ca-gregory-nu-latn';
  }

  function formatDate(date) {
    const d = date instanceof Date ? date : new Date(date);
    return d.toLocaleDateString(docLocale(), { day: '2-digit', month: 'long', year: 'numeric' });
  }

  function docNumber(value, digits) {
    const l = I18n.normalizeLang(state.lang);
    return new Intl.NumberFormat(l === 'tr' ? 'tr-TR' : 'en-US', { maximumFractionDigits: digits === undefined ? 1 : digits }).format(value);
  }

  function numText(value) {
    return state.lang === 'tr' ? String(value).replace('.', ',') : String(value);
  }

  function opt(value) { return Core.optionLabel(state.lang, value); }
  function specL10n(id) { return Core.localizedSpecialty(id || state.specialty, state.lang); }

  function makeIntakeId() { return 'INT-' + String(Math.floor(1000 + Math.random() * 9000)); }

  function makeEl(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function iconSvg(id, className) {
    const span = makeEl('span', className || 'icon');
    span.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#' + id + '"/></svg>';
    return span.firstChild;
  }

  function T(source, vars) { return I18n.docUi(state.lang, source, vars); }
  function ui() { return I18n.getUI(state.lang); }
  function currentSpec() { return Core.getSpecialty(state.specialty); }
  function currentSteps() { return I18n.getSteps(state.specialty, state.lang); }
  /* ================= Top bar, language, specialty ================= */

  function showToast(message, kind, duration) {
    if (state.toastTimer) clearTimeout(state.toastTimer);
    el.toast.textContent = message;
    el.toast.dataset.kind = kind || 'info';
    el.toast.classList.add('is-visible');
    state.toastTimer = setTimeout(function () { el.toast.classList.remove('is-visible'); }, duration || (kind === 'warn' ? 5200 : 3400));
  }

  function applySpecialtyChrome() {
    const loc = specL10n();
    el.phoneClinicChip.textContent = loc.clinic;
    el.emrCrumbClinic.textContent = loc.clinic;
    el.emrUserDept.textContent = loc.label + ' · ' + T('Poliklinik');
    el.patientClinicMeta.textContent = T('Klinik: {clinic}', { clinic: loc.clinic });
    if (!state.record) el.noteTitle.textContent = T('HBYS — {spec} Ana Şikayet ve Ön Anamnez', { spec: loc.label });
    renderQueue();
  }

  function updateLangSwitch() {
    el.langSwitch.querySelectorAll('button[data-lang]').forEach(function (btn) {
      btn.setAttribute('aria-pressed', btn.dataset.lang === state.lang ? 'true' : 'false');
    });
  }

  function applyPhoneDir() {
    const meta = I18n.LANG_META[state.lang];
    el.phoneScreen.setAttribute('dir', meta.dir);
    el.phoneScreen.setAttribute('lang', state.lang);
  }

  function setLanguage(lang) {
    const next = I18n.normalizeLang(lang);
    if (next === state.lang) return;
    stopVoice(false);
    state.lang = next;
    updateLangSwitch();
    applyPhoneDir();
    applyDocLanguage();
    renderPhone();
  }

  function onSpecialtyChange() {
    const next = Core.normalizeSpecialtyId(el.specialtySelect.value);
    if (next === state.specialty) return;
    state.specialty = next;
    resetAll();
    showToast(T('Branş değiştirildi: {label} · Form ve HBYS şablonu güncellendi.', { label: specL10n().label }), 'info', 2800);
  }

  function updateScenarioCounter() {
    const list = SCENARIOS[state.specialty] || [];
    const next = ((state.scenarioIndex[state.specialty] || 0) % list.length) + 1;
    el.scenarioCount.textContent = next + '/' + list.length;
  }

  /* ================= Theme (light / dark) ================= */

  const THEME_KEY = 'pretriage-theme';

  function readStoredTheme() {
    try {
      const value = localStorage.getItem(THEME_KEY);
      return value === 'dark' || value === 'light' ? value : null;
    } catch (err) { return null; }
  }

  function applyTheme(theme) {
    const dark = theme === 'dark';
    state.theme = dark ? 'dark' : 'light';
    document.documentElement.dataset.theme = state.theme;
    if (!el.themeBtn) return;
    el.themeBtn.setAttribute('aria-pressed', dark ? 'true' : 'false');
    el.themeBtnIcon.setAttribute('href', dark ? '#i-sun' : '#i-moon');
    const label = T(dark ? 'Aydınlık moda geç' : 'Karanlık moda geç');
    el.themeBtn.setAttribute('aria-label', label);
    el.themeBtn.title = label;
  }

  function toggleTheme() {
    const next = state.theme === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem(THEME_KEY, next); } catch (err) { /* storage is optional */ }
    showToast(T(next === 'dark' ? 'Karanlık mod açıldı.' : 'Aydınlık mod açıldı.'), 'info', 2000);
  }

  /* ================= Doctor workspace language (TR / EN / AR) ================= */

  const DOC_STATIC_SELECTORS = ['.control-bar', '.stage-head', '.stage-foot', '.emr-panel', '#rawDrawer', '#queueDrawer', '#roiDialog', '#triageDialog', '#diffDialog', '#compareAiDialog', '#imageDialog'];
  let docStatic = null;

  // Static markup in index.html is authored in Turkish; remember those text nodes/attributes once
  // so switching language can retranslate them without touching JS-rendered nodes.
  function collectDocStatic() {
    const texts = []; const attrs = [];
    DOC_STATIC_SELECTORS.forEach(function (sel) {
      const root = document.querySelector(sel);
      if (!root) return;
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
      let node;
      while ((node = walker.nextNode())) {
        const raw = node.nodeValue;
        const key = raw.replace(/\s+/g, ' ').trim();
        if (!key || !/[A-Za-zÇĞİÖŞÜçğıöşü]/.test(key)) continue;
        texts.push({ node: node, key: key, lead: raw.match(/^\s*/)[0], tail: raw.match(/\s*$/)[0] });
      }
      const els = [root].concat(Array.prototype.slice.call(root.querySelectorAll('*')));
      els.forEach(function (node) {
        ['title', 'aria-label', 'placeholder', 'alt'].forEach(function (attr) {
          if (node.hasAttribute && node.hasAttribute(attr)) attrs.push({ el: node, attr: attr, key: node.getAttribute(attr) });
        });
      });
    });
    docStatic = { texts: texts, attrs: attrs };
  }

  function syncDocStatic() {
    if (!docStatic) return;
    docStatic.texts.forEach(function (item) {
      if (!item.node.isConnected) return;
      item.node.nodeValue = item.lead + I18n.docUi(state.lang, item.key) + item.tail;
    });
    docStatic.attrs.forEach(function (item) {
      if (!item.el.isConnected) return;
      item.el.setAttribute(item.attr, I18n.docUi(state.lang, item.key));
    });
  }

  function docSurfaces() {
    const list = [document.querySelector('.emr-panel')];
    ['rawDrawer', 'queueDrawer', 'roiDialog', 'triageDialog', 'diffDialog', 'compareAiDialog', 'imageDialog'].forEach(function (id) { if (el[id]) list.push(el[id]); });
    return list.filter(Boolean);
  }

  function applyDocDir() {
    const meta = I18n.LANG_META[state.lang];
    docSurfaces().forEach(function (node) {
      node.setAttribute('dir', meta.dir);
      node.setAttribute('lang', state.lang);
    });
    if (el.printReport) {
      el.printReport.setAttribute('dir', meta.dir);
      el.printReport.setAttribute('lang', state.lang);
    }
  }

  // Rebuilds language-dependent derived content for a record. An edited or approved note keeps its
  // text; only chrome and helper lists switch language in that case.
  function rebuildRecordContent(r, lang) {
    const l = I18n.normalizeLang(lang);
    const answers = r.answers;
    const useLlm = r.mode === 'llm' && l === 'tr' && typeof r.llmSummary === 'string';
    let fields; let summary;
    if (useLlm) {
      fields = r.llmFields || r.fields;
      summary = r.llmSummary;
    } else {
      fields = Core.ruleBasedFields(answers, r.specialty, l);
      summary = Core.renderSummary(fields, r.specialty, l);
    }
    r.fields = fields;
    r.baseSummary = summary;
    r.originalSummary = summary;
    r.summary = summary;
    r.viewMode = 'summary';
    r.ruleSummary = Core.ruleBasedSummary(answers, r.specialty, l);
    r.triage = Core.computeTriage(answers, r.specialty, l);
    r.clinicalFlags = Core.analyzeClinicalFlags(answers, r.specialty, l).flags;
    r.dataWarnings = Core.getMissingData(answers, r.specialty, l);
    r.compareText = Core.compareWithPrevious(answers, r.specialty, l);
    r.followUpQuestions = useLlm && Array.isArray(r.llmFollowUps) && r.llmFollowUps.length
      ? r.llmFollowUps : Core.generateFollowUpQuestions(answers, r.specialty, l);
    r.contentLang = l;
  }

  function rerenderRecordForLang() {
    const r = state.record;
    if (!r || !r.contentLang || r.contentLang === state.lang) return;
    const edited = Boolean(r.edited) || (Array.isArray(r.auditTrail) && r.auditTrail.some(function (ev) { return ev.action === 'note_edited'; }));
    const locked = state.approved || edited;
    if (locked) {
      r.triage = Core.computeTriage(r.answers, r.specialty, state.lang);
      r.clinicalFlags = Core.analyzeClinicalFlags(r.answers, r.specialty, state.lang).flags;
      r.dataWarnings = Core.getMissingData(r.answers, r.specialty, state.lang);
      r.compareText = Core.compareWithPrevious(r.answers, r.specialty, state.lang);
      r.followUpQuestions = Core.generateFollowUpQuestions(r.answers, r.specialty, state.lang);
      r.ruleSummary = Core.ruleBasedSummary(r.answers, r.specialty, state.lang);
      r.contentLang = state.lang;
      return;
    }
    const wasSoap = r.viewMode === 'soap';
    rebuildRecordContent(r, state.lang);
    if (wasSoap) {
      r.viewMode = 'soap';
      r.summary = Core.toSoapNote({ summary: r.baseSummary, answers: r.answers, specialty: r.specialty, triage: r.triage, attachments: r.attachments, lang: state.lang });
    }
  }

  function applyDocLanguage() {
    syncDocStatic();
    applyDocDir();
    applyTheme(state.theme);
    updateSoundToggle();
    applySpecialtyChrome();
    if (state.record) {
      rerenderRecordForLang();
      renderEmrRecord();
    } else if (!state.loading) {
      renderEmrEmpty();
    }
  }

  /* ================= Phone form ================= */

  function isStepValid(index) {
    const step = currentSteps()[index];
    const value = state.answers[step.key];
    if (step.kind === 'single') return typeof value === 'string' && value.length > 0;
    if (step.kind === 'multi') return Array.isArray(value) && value.length > 0;
    if (index === currentSteps().length - 1) return Boolean(state.consent);
    return true;
  }

  function apptNoticeMarkup() {
    const L = ui();
    const clinic = I18n.clinicName(state.specialty, state.lang);
    return '<div class="appt-notice" role="status">' +
      '<span class="appt-notice-icon" aria-hidden="true"><svg class="icon"><use href="#i-chat"/></svg></span>' +
      '<div class="appt-notice-body">' +
        '<div class="appt-notice-meta"><span>' + escapeHtml(L.notice.sender) + '</span><span>' + escapeHtml(L.notice.channel + ' · ' + L.notice.time) + '</span></div>' +
        '<p class="appt-notice-text">' + escapeHtml(I18n.format(L.notice.text, { clinic: clinic })) + '</p>' +
        '<button type="button" class="appt-notice-cta" data-action="dismiss-notice">' + escapeHtml(L.notice.cta) + '</button>' +
      '</div></div>';
  }

  const BODY_ZONES = [
    ['Çene / boyun', '<ellipse cx="100" cy="47" rx="15" ry="10"'],
    ['Sol omuz', '<ellipse cx="127" cy="68" rx="15" ry="12"'],
    ['Sağ omuz', '<ellipse cx="73" cy="68" rx="15" ry="12"'],
    ['Göğüs / göğüs kemiği', '<path d="M77 72 Q100 64 123 72 L121 108 Q100 114 79 108 Z"'],
    ['Sol kol', '<path d="M134 74 Q148 80 150 94 L155 148 Q157 160 148 162 Q140 162 139 150 L134 102 Z"'],
    ['Sağ kol', '<path d="M66 74 Q52 80 50 94 L45 148 Q43 160 52 162 Q60 162 61 150 L66 102 Z"'],
    ['Karın / mide', '<path d="M80 111 Q100 116 120 111 L119 140 Q100 145 81 140 Z"'],
    ['Bel / sırt', '<path d="M79 143 Q100 148 121 143 L125 160 Q100 166 75 160 Z"'],
    ['Kalça', '<path d="M75 163 Q100 168 125 163 L127 181 Q100 188 73 181 Z"'],
    ['Diz', '<ellipse cx="100" cy="205" rx="23" ry="13"'],
    ['Ayak bileği / ayak', '<rect x="68" y="226" width="64" height="20" rx="8"']
  ];

  function buildBodyMapSvg() {
    const selected = state.answers.painRegions || [];
    const zones = BODY_ZONES.map(function (entry) {
      const region = entry[0];
      let shape = entry[1];
      if (shape.indexOf('<path ') === 0) shape += '/>';
      else if (shape.indexOf('<rect ') === 0) shape += '/>';
      else shape += '/>';
      const on = selected.indexOf(region) >= 0;
      return shape.replace('<path ', '<path class="body-zone" data-region="' + escapeHtml(region) + '" role="button" tabindex="0" aria-label="' + escapeHtml(I18n.optionLabel(state.lang, region)) + '" aria-pressed="' + (on ? 'true' : 'false') + '" ')
        .replace('<ellipse ', '<ellipse class="body-zone" data-region="' + escapeHtml(region) + '" role="button" tabindex="0" aria-label="' + escapeHtml(I18n.optionLabel(state.lang, region)) + '" aria-pressed="' + (on ? 'true' : 'false') + '" ')
        .replace('<rect ', '<rect class="body-zone" data-region="' + escapeHtml(region) + '" role="button" tabindex="0" aria-label="' + escapeHtml(I18n.optionLabel(state.lang, region)) + '" aria-pressed="' + (on ? 'true' : 'false') + '" ');
    }).join('');
    return '<svg viewBox="0 0 200 250" aria-hidden="true" focusable="false">' +
      '<g class="body-base">' +
        '<circle cx="100" cy="24" r="18"/>' +
        '<rect x="91" y="38" width="18" height="22" rx="7"/>' +
        '<path d="M68 58 Q100 50 132 58 Q140 88 134 140 L128 166 H72 L66 140 Q60 88 68 58Z"/>' +
        '<path d="M66 60 Q52 66 50 84 L45 148 Q43 162 52 164 Q60 164 62 152 L70 100Z"/>' +
        '<path d="M134 60 Q148 66 150 84 L155 148 Q157 162 148 164 Q140 164 138 152 L130 100Z"/>' +
        '<path d="M74 164 H98 L97 204 Q97 212 94 214 L93 234 Q93 242 86 242 H78 Q72 242 72 234 L72 180Z"/>' +
        '<path d="M102 164 H126 L128 180 L128 234 Q128 242 122 242 H114 Q107 242 107 234 L106 214 Q103 212 103 204Z"/>' +
      '</g>' +
      '<g class="body-zones">' + zones + '</g>' +
    '</svg>';
  }

  function bodyMapMarkup(step) {
    const L = ui();
    const show = Core.shouldShowBodyMap(state.specialty, state.answers);
    return '<div class="bodymap" id="bodyMap"' + (show ? '' : ' hidden') + '>' +
      '<div class="bodymap-head"><span class="bodymap-title">' + escapeHtml(L.bodyMap.title) + '</span>' +
        '<button type="button" class="bodymap-clear" data-action="clear-bodymap" hidden>' + escapeHtml(L.bodyMap.clear) + '</button></div>' +
      '<div class="bodymap-grid"><div class="bodymap-figure">' + buildBodyMapSvg() + '</div>' +
      '<div class="bodymap-side"><p class="bodymap-helper">' + escapeHtml(L.bodyMap.helper) + '</p><div class="bodymap-selected is-empty" id="bodyMapSelected"></div></div></div>' +
    '</div>';
  }

  function attachmentListMarkup() {
    return '<div class="attach-list" id="attachmentList"></div>';
  }

  function vitalValue(value) {
    if (value === null || value === undefined) return '';
    return String(value).replace('.', ',');
  }

  function vitalInputMarkup(key, label, value, placeholder) {
    return '<div class="vital-field"><label for="vital-' + key + '">' + escapeHtml(label) + '</label>' +
      '<input id="vital-' + key + '" data-vital="' + key + '" type="text" inputmode="decimal" autocomplete="off" placeholder="' + placeholder + '" value="' + escapeHtml(vitalValue(value)) + '" aria-label="' + escapeHtml(label) + '"></div>';
  }

  function syncAdaptiveQuestion() {
    const q = Core.getAdaptiveQuestion(state.answers, state.specialty);
    if (!state.answers.adaptive || typeof state.answers.adaptive !== 'object') state.answers.adaptive = { questionId: q.id, answer: '' };
    if (state.answers.adaptive.questionId !== q.id || q.options.indexOf(state.answers.adaptive.answer) < 0) {
      state.answers.adaptive = { questionId: q.id, answer: '' };
    }
    return q;
  }

  function compactChips(attrName, options, isOn) {
    return options.map(function (opt) {
      return '<button type="button" class="chip compact-chip" data-' + attrName + '="' + escapeHtml(opt.value) + '" aria-pressed="' + (isOn(opt.value) ? 'true' : 'false') + '">' +
        '<span class="chip-mark" aria-hidden="true"><svg class="icon"><use href="#i-check"/></svg></span><span>' + escapeHtml(opt.label) + '</span></button>';
    }).join('');
  }

  function extraStepMarkup(step) {
    const q = syncAdaptiveQuestion();
    const pain = state.answers.painScore;
    const v = state.answers.vitals || {};
    const vl = step.vitalLabels;
    let painChips = '';
    for (let i = 0; i <= 10; i++) {
      painChips += '<button type="button" class="pain-chip" data-pain-value="' + i + '" aria-pressed="' + (pain === i ? 'true' : 'false') + '" aria-label="' + escapeHtml(step.painLabel + ' ' + i) + '">' + i + '</button>';
    }
    const adaptiveChips = q.options.map(function (opt) {
      const on = state.answers.adaptive.answer === opt;
      const localized = I18n.optionLabel(state.lang, opt);
      return '<button type="button" class="chip extra-chip" data-adaptive-value="' + escapeHtml(opt) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
        '<span class="chip-mark" aria-hidden="true"><svg class="icon"><use href="#i-check"/></svg></span><span>' + escapeHtml(localized) + '</span></button>';
    }).join('');
    return '<div class="extra-block">' +
        '<p class="extra-title"><svg class="icon" aria-hidden="true"><use href="#i-sliders"/></svg>' + escapeHtml(step.painLabel) + '</p>' +
        '<p class="extra-helper">' + escapeHtml(step.painHelper) + '</p>' +
        '<div class="pain-grid" role="group" aria-label="' + escapeHtml(step.painLabel) + '">' + painChips + '</div>' +
      '</div>' +
      '<div class="adaptive-box">' +
        '<p class="extra-title"><svg class="icon" aria-hidden="true"><use href="#i-sparkles"/></svg>' + escapeHtml(step.adaptivePrefix) + '</p>' +
        '<p class="extra-helper" id="adaptiveQuestionText">' + escapeHtml(I18n.adaptiveQuestionText(state.lang, q.id)) + '</p>' +
        '<div class="chip-group" role="group" aria-labelledby="adaptiveQuestionText">' + adaptiveChips + '</div>' +
      '</div>' +
      '<div class="timeline-block">' +
        '<p class="extra-title"><svg class="icon" aria-hidden="true"><use href="#i-clock"/></svg>' + escapeHtml(step.timelineTitle) + '</p>' +
        '<p class="extra-helper">' + escapeHtml(step.timelineHelper) + '</p>' +
        '<p class="extra-label">' + escapeHtml(step.onsetLabel) + '</p>' +
        '<div class="chip-group compact" role="group" aria-label="' + escapeHtml(step.onsetLabel) + '">' +
          compactChips('onset-mode', step.onsetOptions, function (val) { return state.answers.onsetMode === val; }) +
        '</div>' +
        '<p class="extra-label">' + escapeHtml(step.courseLabel) + '</p>' +
        '<div class="chip-group compact" role="group" aria-label="' + escapeHtml(step.courseLabel) + '">' +
          compactChips('course', step.courseOptions, function (val) { return state.answers.course === val; }) +
        '</div>' +
      '</div>' +
      '<div class="extra-block">' +
        '<p class="extra-title"><svg class="icon" aria-hidden="true"><use href="#i-shield"/></svg>' + escapeHtml(step.vitalsLabel) + '</p>' +
        '<p class="extra-helper">' + escapeHtml(step.vitalsHelper) + '</p>' +
        '<div class="vitals-grid">' +
          vitalInputMarkup('height', vl.height, v.height, '170') +
          vitalInputMarkup('weight', vl.weight, v.weight, '70') +
          vitalInputMarkup('temp', vl.temp, v.temp, '36,8') +
          vitalInputMarkup('hr', vl.hr, v.hr, '80') +
          vitalInputMarkup('spo2', vl.spo2, v.spo2, '98') +
          '<div class="vital-field is-wide"><label for="vital-sbp">' + escapeHtml(vl.bp) + '</label>' +
            '<div class="vital-bp"><input id="vital-sbp" data-vital="sbp" type="text" inputmode="decimal" autocomplete="off" placeholder="120" value="' + escapeHtml(vitalValue(v.sbp)) + '" aria-label="' + escapeHtml(vl.bp + ' — büyük') + '"><span>/</span>' +
            '<input id="vital-dbp" data-vital="dbp" type="text" inputmode="decimal" autocomplete="off" placeholder="80" value="' + escapeHtml(vitalValue(v.dbp)) + '" aria-label="' + escapeHtml(vl.bp + ' — küçük') + '"></div></div>' +
        '</div>' +
        '<div class="blood-block">' +
          '<p class="extra-label">' + escapeHtml(vl.blood) + '</p>' +
          '<div class="chip-group compact" role="group" aria-label="' + escapeHtml(vl.blood) + '">' +
            Core.BLOOD_TYPES.map(function (val) {
              return '<button type="button" class="chip compact-chip" data-blood-type="' + escapeHtml(val) + '" aria-pressed="' + (v.bloodType === val ? 'true' : 'false') + '">' +
                '<span class="chip-mark" aria-hidden="true"><svg class="icon"><use href="#i-check"/></svg></span><span>' + escapeHtml(val) + '</span></button>';
            }).join('') +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function stepMarkup(step) {
    const L = ui();
    let prefix = '';
    let body = '';

    if (step.kind === 'multi' || step.kind === 'single') {
      const selected = state.answers[step.key];
      const isOn = function (opt) { return step.kind === 'multi' ? selected.indexOf(opt.value) >= 0 : selected === opt.value; };
      const chips = step.options.map(function (opt) {
        const cls = 'chip' + (step.key === 'redFlags' && opt.value === NONE ? ' chip-none' : '');
        return '<button type="button" class="' + cls + '" data-value="' + escapeHtml(opt.value) + '" aria-pressed="' + (isOn(opt) ? 'true' : 'false') + '">' +
          '<span class="chip-mark" aria-hidden="true"><svg class="icon"><use href="#i-check"/></svg></span>' +
          '<span>' + escapeHtml(opt.label) + '</span></button>';
      }).join('');
      body = '<div class="chip-group' + (step.alert ? ' is-alert' : '') + '" role="group" aria-labelledby="stepTitle">' + chips + '</div>';
      if (step.key === 'chiefComplaints') {
        if (state.step === 0 && !state.noticeDismissed) prefix = apptNoticeMarkup();
        body += bodyMapMarkup(step);
      }
    } else if (step.kind === 'extra') {
      body = extraStepMarkup(step);
    } else if (step.kind === 'text') {
      const a = state.answers;
      const historyChips = (step.suggestions || []).map(function (s) {
        return '<button type="button" class="suggest-chip" data-target="stepInput" data-value="' + escapeHtml(s) + '">' + escapeHtml(s) + '</button>';
      }).join('');
      const allergyChips = (step.allergySuggestions || []).map(function (s) {
        return '<button type="button" class="suggest-chip" data-target="allergyInput" data-value="' + escapeHtml(s) + '">' + escapeHtml(s) + '</button>';
      }).join('');
      const gateChips = step.allergyGateOptions.map(function (opt) {
        return '<button type="button" class="chip compact-chip" data-allergy-status="' + opt.value + '" aria-pressed="' + (a.allergyStatus === opt.value ? 'true' : 'false') + '">' +
          '<span class="chip-mark" aria-hidden="true"><svg class="icon"><use href="#i-check"/></svg></span><span>' + escapeHtml(opt.label) + '</span></button>';
      }).join('');
      const reactionChips = compactChips('allergy-reaction', step.reactionOptions, function (val) { return a.allergyReaction === val; });
      const severityChips = compactChips('allergy-severity', step.severityOptions, function (val) { return a.allergySeverity === val; });
      let extraBlocks = '';
      if (Core.shouldAskPregnancy(state.specialty, PATIENT.age)) {
        extraBlocks += '<div class="field-subblock">' +
          '<p class="extra-title"><svg class="icon" aria-hidden="true"><use href="#i-shield"/></svg>' + escapeHtml(step.pregnancyTitle) + '</p>' +
          '<p class="extra-helper">' + escapeHtml(step.pregnancyHelper) + '</p>' +
          '<div class="chip-group compact" role="group" aria-label="' + escapeHtml(step.pregnancyTitle) + '">' +
            compactChips('pregnancy-value', step.pregnancyOptions, function (val) { return a.pregnancy === val; }) +
          '</div></div>';
      }
      const hasRecent = (a.recentTests || []).some(function (v) { return v !== NONE; });
      extraBlocks += '<div class="field-subblock">' +
        '<p class="extra-title"><svg class="icon" aria-hidden="true"><use href="#i-file"/></svg>' + escapeHtml(step.recentTitle) + '</p>' +
        '<p class="extra-helper">' + escapeHtml(step.recentHelper) + '</p>' +
        '<div class="chip-group compact" role="group" aria-label="' + escapeHtml(step.recentTitle) + '">' +
          step.recentTestOptions.map(function (opt) {
            const on = a.recentTests.indexOf(opt.value) >= 0;
            return '<button type="button" class="chip compact-chip' + (opt.value === NONE ? ' chip-none' : '') + '" data-recent-test="' + escapeHtml(opt.value) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
              '<span class="chip-mark" aria-hidden="true"><svg class="icon"><use href="#i-check"/></svg></span><span>' + escapeHtml(opt.label) + '</span></button>';
          }).join('') +
        '</div>' +
        '<div id="recentWhen"' + (hasRecent ? '' : ' hidden') + '>' +
          '<p class="extra-label">' + escapeHtml(step.recentWhenLabel) + '</p>' +
          '<div class="chip-group compact" role="group" aria-label="' + escapeHtml(step.recentWhenLabel) + '">' +
            compactChips('recent-when', step.recentWhenOptions, function (val) { return a.recentTestsWhen === val; }) +
          '</div>' +
        '</div>' +
      '</div>';
      if (Core.shouldAskAccessibility(state.specialty)) {
        extraBlocks += '<div class="field-subblock">' +
          '<p class="extra-title"><svg class="icon" aria-hidden="true"><use href="#i-users"/></svg>' + escapeHtml(step.accessibilityTitle) + '</p>' +
          '<p class="extra-helper">' + escapeHtml(step.accessibilityHelper) + '</p>' +
          '<div class="chip-group compact" role="group" aria-label="' + escapeHtml(step.accessibilityTitle) + '">' +
            compactChips('accessibility', step.accessibilityOptions, function (val) { return a.accessibilityNeeds.indexOf(val) >= 0; }) +
          '</div></div>';
      }
      const allergyDetailHidden = a.allergyStatus === 'var' ? '' : ' hidden';
      body =
        '<div class="field-block">' +
          '<label class="field-label" for="stepInput">' + escapeHtml(step.historyLabel) + '</label>' +
          '<input id="stepInput" class="text-input" type="text" dir="auto" maxlength="' + step.max + '" placeholder="' + escapeHtml(step.placeholder) + '" autocomplete="off" autocapitalize="sentences" aria-describedby="charCount">' +
          '<div class="field-hint"><span>' + escapeHtml(L.hints.history) + '</span><span id="charCount">0 / ' + step.max + '</span></div>' +
          '<div class="field-suggest" role="group" aria-label="' + escapeHtml(L.quickFill) + '"><span class="field-suggest-label">' + escapeHtml(L.quickFill) + '</span>' + historyChips + '</div>' +
        '</div>' +
        '<div class="field-block">' +
          '<p class="field-label" id="allergyGateLabel">' + escapeHtml(step.allergyGate.label) + '</p>' +
          '<p class="extra-helper">' + escapeHtml(step.allergyGate.helper) + '</p>' +
          '<div class="chip-group compact" role="group" aria-labelledby="allergyGateLabel">' + gateChips + '</div>' +
          '<div class="allergy-detail" id="allergyDetail"' + allergyDetailHidden + '>' +
            '<div class="field-block">' +
              '<label class="field-label" for="allergyInput">' + escapeHtml(step.allergyDetailLabel) + '</label>' +
              '<input id="allergyInput" class="text-input" type="text" dir="auto" maxlength="' + step.max + '" placeholder="' + escapeHtml(step.allergyPlaceholder) + '" autocomplete="off" autocapitalize="sentences" aria-describedby="allergyCount">' +
              '<div class="field-hint"><span>' + escapeHtml(L.hints.allergy) + '</span><span id="allergyCount">0 / ' + step.max + '</span></div>' +
              '<div class="field-suggest" role="group" aria-label="' + escapeHtml(L.quickFill) + '"><span class="field-suggest-label">' + escapeHtml(L.quickFill) + '</span>' + allergyChips + '</div>' +
            '</div>' +
            '<div class="field-block">' +
              '<p class="field-label">' + escapeHtml(step.reactionLabel) + ' <span class="extra-helper">(' + escapeHtml(step.reactionHelper) + ')</span></p>' +
              '<div class="chip-group compact" role="group" aria-label="' + escapeHtml(step.reactionLabel) + '">' + reactionChips + '</div>' +
              '<p class="extra-label">' + escapeHtml(step.severityLabel) + '</p>' +
              '<div class="chip-group compact" role="group" aria-label="' + escapeHtml(step.severityLabel) + '">' + severityChips + '</div>' +
            '</div>' +
          '</div>' +
        '</div>' +
        extraBlocks;
    } else if (step.kind === 'textarea') {
      body =
        '<textarea id="stepNote" class="text-area" maxlength="' + step.max + '" dir="auto" placeholder="' + escapeHtml(step.placeholder) + '" aria-describedby="charCount"></textarea>' +
        '<div class="field-hint"><span>' + escapeHtml(L.hints.note) + '</span><span id="charCount">0 / ' + step.max + '</span></div>' +
        '<div class="voice-row">' +
          '<button type="button" class="voice-btn" data-voice-target="stepNote" aria-pressed="false"><svg class="icon" aria-hidden="true"><use href="#i-mic"/></svg><span class="voice-label">' + escapeHtml(L.voice.start) + '</span></button>' +
          '<span class="voice-status" id="voiceStatus" role="status"></span>' +
        '</div>' +
        '<div class="attach-block">' +
          '<p class="attach-title"><svg class="icon" aria-hidden="true"><use href="#i-image"/></svg>' + escapeHtml(L.attachments.title) + '</p>' +
          '<p class="attach-hint">' + escapeHtml(L.attachments.hint) + '</p>' +
          '<div class="attach-actions">' +
            '<button type="button" class="attach-btn is-primary" data-action="pick-report"><svg class="icon" aria-hidden="true"><use href="#i-upload"/></svg>' + escapeHtml(L.attachments.upload) + '</button>' +
            '<button type="button" class="attach-btn" data-action="demo-report"><svg class="icon" aria-hidden="true"><use href="#i-image"/></svg>' + escapeHtml(L.attachments.demo) + '</button>' +
          '</div>' +
          '<p class="attach-msg" id="attachMessage" role="status" hidden></p>' +
          attachmentListMarkup() +
        '</div>';
    }

    return prefix +
      '<section class="step-panel" aria-labelledby="stepTitle">' +
        '<span class="step-eyebrow">' + escapeHtml(step.eyebrow) + '</span>' +
        '<h2 class="step-title" id="stepTitle" tabindex="-1">' + escapeHtml(step.title) + '</h2>' +
        '<p class="step-helper" id="stepHelper">' + escapeHtml(step.helper) + '</p>' +
        body +
      '</section>';
  }

  function updateCharCounts() {
    const step = currentSteps()[state.step];
    if (!step) return;
    const pairs = step.kind === 'text'
      ? [['stepInput', 'charCount'], ['allergyInput', 'allergyCount']]
      : step.kind === 'textarea' ? [['stepNote', 'charCount']] : [];
    pairs.forEach(function (pair) {
      const field = $('#' + pair[0], el.phoneBody);
      const counter = $('#' + pair[1], el.phoneBody);
      if (!field || !counter) return;
      const len = field.value.length;
      counter.textContent = len + ' / ' + step.max;
      counter.classList.toggle('is-near-limit', len >= step.max * 0.9);
    });
  }

  function pressOnly(nodes, attr, activeValue) {
    nodes.forEach(function (node) { node.setAttribute('aria-pressed', node.getAttribute(attr) === activeValue ? 'true' : 'false'); });
  }

  function syncAllergyDetailUI() {
    const detail = $('#allergyDetail', el.phoneBody);
    if (!detail) return;
    const isVar = state.answers.allergyStatus === 'var';
    detail.hidden = !isVar;
    const input = $('#allergyInput', el.phoneBody);
    if (input && !isVar) input.value = '';
    pressOnly(detail.querySelectorAll('[data-allergy-reaction]'), 'data-allergy-reaction', state.answers.allergyReaction || '');
    pressOnly(detail.querySelectorAll('[data-allergy-severity]'), 'data-allergy-severity', state.answers.allergySeverity || '');
  }

  function updateChipHelper() {
    const step = currentSteps()[state.step];
    if (!step || step.key !== 'redFlags') return;
    const helper = $('#stepHelper', el.phoneBody);
    if (!helper) return;
    const hasWarning = Core.getWarningSymptoms(state.answers, state.specialty).length > 0;
    helper.classList.toggle('is-warning', hasWarning);
    helper.textContent = hasWarning ? step.warningHelper : step.defaultHelper;
  }

  function renderBodyMapSelection() {
    const bm = $('#bodyMap', el.phoneBody);
    if (!bm) return;
    const L = ui();
    const selected = state.answers.painRegions || [];
    bm.querySelectorAll('.body-zone').forEach(function (zone) {
      zone.setAttribute('aria-pressed', selected.indexOf(zone.dataset.region) >= 0 ? 'true' : 'false');
    });
    const clearBtn = $('.bodymap-clear', bm);
    if (clearBtn) clearBtn.hidden = selected.length === 0;
    const box = $('#bodyMapSelected', el.phoneBody);
    if (!box) return;
    box.replaceChildren();
    if (!selected.length) {
      box.classList.add('is-empty');
      box.textContent = L.bodyMap.none;
      return;
    }
    box.classList.remove('is-empty');
    box.appendChild(document.createTextNode(L.bodyMap.selected + ' '));
    selected.forEach(function (region) {
      box.appendChild(makeEl('span', '', I18n.optionLabel(state.lang, region)));
    });
  }

  function togglePainRegion(region) {
    if (state.loading || !Core.BODY_REGIONS.includes(region)) return;
    const list = (state.answers.painRegions || []).slice();
    const at = list.indexOf(region);
    if (at >= 0) list.splice(at, 1); else list.push(region);
    state.answers.painRegions = Core.BODY_REGIONS.filter(function (r) { return list.indexOf(r) >= 0; });
    renderBodyMapSelection();
  }

  function afterChiefChange() {
    const show = Core.shouldShowBodyMap(state.specialty, state.answers);
    if (!show) state.answers.painRegions = [];
    const bm = $('#bodyMap', el.phoneBody);
    if (bm) bm.hidden = !show;
    renderBodyMapSelection();
  }

  function updateVoiceButtons() {
    const L = ui();
    el.phoneBody.querySelectorAll('.voice-btn').forEach(function (btn) {
      const active = state.voice.active && state.voice.targetId === btn.dataset.voiceTarget;
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      const label = $('.voice-label', btn);
      if (label) label.textContent = active ? L.voice.stop : L.voice.start;
      const use = $('use', btn);
      if (use) use.setAttribute('href', active ? '#i-stop' : '#i-mic');
    });
  }

  function setVoiceStatus(text, isWarning) {
    const node = $('#voiceStatus', el.phoneBody);
    if (!node) return;
    node.textContent = text || '';
    node.classList.toggle('is-warning', Boolean(isWarning));
  }

  function renderPhone(options) {
    options = options || {};
    if (state.view === 'success' && state.record) { renderSuccessView(options); return; }
    const step = currentSteps()[state.step];
    const total = currentSteps().length;
    const L = ui();
    const pct = Math.round(((state.step + 1) / total) * 100);

    el.phoneProgress.hidden = false;
    el.progressLabel.textContent = I18n.format(L.progress, { n: state.step + 1, total: total });
    el.progressPct.textContent = pct + '%';
    el.progressTrack.setAttribute('aria-valuenow', String(pct));
    el.progressFill.style.width = pct + '%';

    el.phoneBody.innerHTML = stepMarkup(step);
    el.phoneBody.scrollTop = 0;
    el.phoneBody.inert = Boolean(state.loading);
    el.phoneBody.setAttribute('aria-busy', state.loading ? 'true' : 'false');

    if (step.kind === 'text') {
      const input = $('#stepInput', el.phoneBody);
      const allergy = $('#allergyInput', el.phoneBody);
      input.value = state.answers.medicalHistory || '';
      allergy.value = state.answers.allergyStatus === 'var' ? (state.answers.allergies || '') : '';
      syncAllergyDetailUI();
      updateCharCounts();
    } else if (step.kind === 'textarea') {
      const note = $('#stepNote', el.phoneBody);
      note.value = state.answers.note || '';
      updateCharCounts();
      renderAttachmentPreviews();
      updateVoiceButtons();
    } else if (step.key === 'chiefComplaints') {
      renderBodyMapSelection();
    }

    updateChipHelper();
    updatePhoneFooter();

    if (options.focusTitle) {
      const title = $('#stepTitle', el.phoneBody);
      if (title) title.focus({ preventScroll: true });
    }
  }

  function updatePhoneFooter() {
    const L = ui();
    if (state.view === 'success' && state.record) {
      el.phoneFooter.innerHTML = '<button type="button" class="btn-phone is-ghost" data-action="new">' +
        '<svg class="icon" aria-hidden="true"><use href="#i-reset"/></svg><span>' + escapeHtml(L.footer.newCheckin) + '</span></button>';
      return;
    }
    const total = currentSteps().length;
    const isFirst = state.step === 0;
    const isLast = state.step === total - 1;
    const valid = isStepValid(state.step);
    const back = isFirst ? '' :
      '<button type="button" class="btn-back" data-action="back" aria-label="' + escapeHtml(L.footer.backAria) + '"' + (state.loading ? ' disabled' : '') + '>' +
      '<svg class="icon" aria-hidden="true"><use href="#i-chevron-left"/></svg></button>';
    const consentRow = isLast
      ? '<div class="consent-row">' +
          '<input type="checkbox" id="consentCheck"' + (state.consent ? ' checked' : '') + (state.loading ? ' disabled' : '') + '>' +
          '<div class="consent-text"><label for="consentCheck">' + escapeHtml(L.consent.text) + '</label> ' +
            '<button type="button" class="consent-link" data-action="open-consent">' + escapeHtml(L.consent.link) + '</button></div>' +
        '</div>'
      : '';
    let primary;
    if (state.loading) {
      primary = '<button type="button" class="btn-phone is-submit" disabled aria-busy="true"><span class="btn-spinner" aria-hidden="true"></span><span>' + escapeHtml(L.footer.loading) + '</span></button>';
    } else if (isLast) {
      primary = '<button type="button" class="btn-phone is-submit" data-action="next"' + (valid ? '' : ' disabled') + '>' +
        '<span>' + escapeHtml(L.footer.submit) + '</span></button>';
    } else {
      primary = '<button type="button" class="btn-phone" data-action="next"' + (valid ? '' : ' disabled') + '>' +
        '<span>' + escapeHtml(L.footer.continue) + '</span><svg class="icon" aria-hidden="true"><use href="#i-arrow-right"/></svg></button>';
    }
    el.phoneFooter.innerHTML = '<div class="phone-footer-stack">' + consentRow + '<div class="phone-footer-row">' + back + primary + '</div></div>';
  }

  function renderSuccessView(options) {
    options = options || {};
    const r = state.record;
    const warnings = r.warningSymptoms || [];
    const L = ui();
    const clinic = I18n.clinicName(r.specialty, state.lang);
    el.phoneProgress.hidden = true;
    el.phoneBody.inert = false;
    el.phoneBody.setAttribute('aria-busy', 'false');
    el.phoneBody.scrollTop = 0;

    const copy = warnings.length ? I18n.format(L.success.copyWarn, { clinic: clinic }) : I18n.format(L.success.copyNormal, { clinic: clinic });
    el.phoneBody.innerHTML =
      '<div class="success-view" role="status">' +
        '<div class="success-ring" aria-hidden="true"><div class="success-ring-inner"><svg class="icon"><use href="#i-check"/></svg></div></div>' +
        '<p class="success-kicker">' + escapeHtml(L.success.kicker) + '</p>' +
        '<h2 class="success-title" id="successTitle" tabindex="-1">' + escapeHtml(L.success.title) + '</h2>' +
        '<p class="success-copy" id="successCopy"></p>' +
        (warnings.length ? '<div class="success-urgent" role="note"><svg class="icon" aria-hidden="true"><use href="#i-alert"/></svg><span>' + escapeHtml(L.success.urgentWarn) + '</span></div>' : '') +
        '<div class="receipt-card" id="receiptCard"></div>' +
        '<p class="success-note"><svg class="icon" aria-hidden="true"><use href="#i-shield"/></svg><span>' + escapeHtml(L.success.note) + '</span></p>' +
      '</div>';
    $('#successCopy', el.phoneBody).textContent = copy;

    const engineLabel = r.mode === 'llm'
      ? I18n.format(L.success.engineLlm, { provider: r.providerLabel })
      : (r.fallbackReason ? L.success.engineFallback : L.success.engineRule);
    const rows = [
      [L.success.rows.patient, PATIENT.initials + ' · ' + I18n.format(L.success.age, { n: PATIENT.age }), false],
      [L.success.rows.clinic, clinic, false],
      [L.success.rows.time, formatTime(r.receivedAt), false],
      [L.success.rows.engine, engineLabel, false],
      [L.success.rows.warnings, warnings.length ? I18n.format(L.success.reported, { n: warnings.length }) : L.success.noneReported, warnings.length > 0]
    ];
    const receipt = $('#receiptCard', el.phoneBody);
    rows.forEach(function (row) {
      const rowEl = makeEl('div', 'receipt-row');
      rowEl.appendChild(makeEl('span', '', row[0]));
      rowEl.appendChild(makeEl('strong', row[2] ? 'is-warning' : '', row[1]));
      receipt.appendChild(rowEl);
    });
    updatePhoneFooter();
    if (options.focusTitle) { const title = $('#successTitle', el.phoneBody); if (title) title.focus({ preventScroll: true }); }
  }

  function onChipClick(button) {
    if (state.loading) return;
    const step = currentSteps()[state.step];
    const value = button.dataset.value;
    const key = step.key;
    const spec = currentSpec();

    if (step.kind === 'single') {
      state.answers[key] = value;
    } else {
      let list = state.answers[key].slice();
      if (key === 'redFlags') {
        if (value === NONE) list = list.indexOf(NONE) >= 0 ? [] : [NONE];
        else {
          list = list.filter(function (v) { return v !== NONE; });
          if (list.indexOf(value) >= 0) list = list.filter(function (v) { return v !== value; });
          else list.push(value);
        }
        list = spec.options.redFlags.filter(function (v) { return list.indexOf(v) >= 0; });
      } else {
        if (list.indexOf(value) >= 0) list = list.filter(function (v) { return v !== value; });
        else list.push(value);
        list = spec.options[key].filter(function (v) { return list.indexOf(v) >= 0; });
      }
      state.answers[key] = list;
    }

    const selected = state.answers[key];
    el.phoneBody.querySelectorAll('.chip').forEach(function (chip) {
      const on = Array.isArray(selected) ? selected.indexOf(chip.dataset.value) >= 0 : selected === chip.dataset.value;
      chip.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    if (state.step === 0) {
      state.noticeDismissed = true;
      const notice = $('.appt-notice', el.phoneBody);
      if (notice) notice.remove();
    }
    if (key === 'chiefComplaints') afterChiefChange();
    updateChipHelper();
    updatePhoneFooter();
  }

  function fillSuggestion(button) {
    if (state.loading) return;
    const targetId = button.dataset.target || 'stepInput';
    const input = $('#' + targetId, el.phoneBody);
    const step = currentSteps()[state.step];
    if (!input || !step) return;
    input.value = button.dataset.value;
    if (targetId === 'allergyInput') state.answers.allergies = input.value;
    else state.answers.medicalHistory = input.value;
    updateCharCounts();
    input.focus();
    input.setSelectionRange(input.value.length, input.value.length);
  }

  function onPhoneBodyClick(event) {
    const voiceBtn = event.target.closest('.voice-btn');
    if (voiceBtn) { toggleVoice(voiceBtn.dataset.voiceTarget); return; }
    const actionEl = event.target.closest('[data-action]');
    if (actionEl) { onPhoneAction(actionEl.dataset.action, actionEl); return; }
    const painChip = event.target.closest('[data-pain-value]');
    if (painChip) {
      if (state.loading) return;
      const val = Number(painChip.dataset.painValue);
      state.answers.painScore = state.answers.painScore === val ? null : val;
      el.phoneBody.querySelectorAll('[data-pain-value]').forEach(function (b) {
        b.setAttribute('aria-pressed', state.answers.painScore === Number(b.dataset.painValue) ? 'true' : 'false');
      });
      return;
    }
    const adaptiveChip = event.target.closest('[data-adaptive-value]');
    if (adaptiveChip) {
      if (state.loading) return;
      const q = syncAdaptiveQuestion();
      const val = adaptiveChip.dataset.adaptiveValue;
      const next = state.answers.adaptive.answer === val ? '' : val;
      state.answers.adaptive = { questionId: q.id, answer: q.options.indexOf(next) >= 0 ? next : '' };
      el.phoneBody.querySelectorAll('[data-adaptive-value]').forEach(function (b) {
        b.setAttribute('aria-pressed', state.answers.adaptive.answer === b.dataset.adaptiveValue ? 'true' : 'false');
      });
      return;
    }
    const onsetChip = event.target.closest('[data-onset-mode]');
    if (onsetChip) {
      if (state.loading) return;
      const val = onsetChip.dataset.onsetMode;
      state.answers.onsetMode = state.answers.onsetMode === val ? '' : val;
      pressOnly(el.phoneBody.querySelectorAll('[data-onset-mode]'), 'data-onset-mode', state.answers.onsetMode);
      return;
    }
    const courseChip = event.target.closest('[data-course]');
    if (courseChip) {
      if (state.loading) return;
      const val = courseChip.dataset.course;
      state.answers.course = state.answers.course === val ? '' : val;
      pressOnly(el.phoneBody.querySelectorAll('[data-course]'), 'data-course', state.answers.course);
      return;
    }
    const gateChip = event.target.closest('[data-allergy-status]');
    if (gateChip) {
      if (state.loading) return;
      const prev = state.answers.allergyStatus;
      const val = gateChip.dataset.allergyStatus;
      state.answers.allergyStatus = val;
      if (val !== 'var' || prev !== 'var') {
        state.answers.allergies = '';
        state.answers.allergyReaction = '';
        state.answers.allergySeverity = '';
        const input = $('#allergyInput', el.phoneBody);
        if (input) input.value = '';
      }
      pressOnly(el.phoneBody.querySelectorAll('[data-allergy-status]'), 'data-allergy-status', state.answers.allergyStatus);
      syncAllergyDetailUI();
      updateCharCounts();
      return;
    }
    const reactionChip = event.target.closest('[data-allergy-reaction]');
    if (reactionChip) {
      if (state.loading) return;
      const val = reactionChip.dataset.allergyReaction;
      state.answers.allergyReaction = state.answers.allergyReaction === val ? '' : val;
      pressOnly(el.phoneBody.querySelectorAll('[data-allergy-reaction]'), 'data-allergy-reaction', state.answers.allergyReaction);
      return;
    }
    const severityChip = event.target.closest('[data-allergy-severity]');
    if (severityChip) {
      if (state.loading) return;
      const val = severityChip.dataset.allergySeverity;
      state.answers.allergySeverity = state.answers.allergySeverity === val ? '' : val;
      pressOnly(el.phoneBody.querySelectorAll('[data-allergy-severity]'), 'data-allergy-severity', state.answers.allergySeverity);
      return;
    }
    const pregnancyChip = event.target.closest('[data-pregnancy-value]');
    if (pregnancyChip) {
      if (state.loading) return;
      const val = pregnancyChip.dataset.pregnancyValue;
      state.answers.pregnancy = state.answers.pregnancy === val ? '' : val;
      pressOnly(el.phoneBody.querySelectorAll('[data-pregnancy-value]'), 'data-pregnancy-value', state.answers.pregnancy);
      return;
    }
    const recentChip = event.target.closest('[data-recent-test]');
    if (recentChip) {
      if (state.loading) return;
      const val = recentChip.dataset.recentTest;
      let list = (state.answers.recentTests || []).slice();
      if (val === NONE) list = list.indexOf(NONE) >= 0 ? [] : [NONE];
      else {
        list = list.filter(function (v) { return v !== NONE; });
        if (list.indexOf(val) >= 0) list = list.filter(function (v) { return v !== val; });
        else list.push(val);
        list = Core.RECENT_TEST_OPTIONS.filter(function (v) { return list.indexOf(v) >= 0; });
      }
      state.answers.recentTests = list;
      const hasConcrete = list.some(function (v) { return v !== NONE; });
      if (!hasConcrete) state.answers.recentTestsWhen = '';
      el.phoneBody.querySelectorAll('[data-recent-test]').forEach(function (b) {
        b.setAttribute('aria-pressed', list.indexOf(b.dataset.recentTest) >= 0 ? 'true' : 'false');
      });
      const whenBox = $('#recentWhen', el.phoneBody);
      if (whenBox) whenBox.hidden = !hasConcrete;
      if (!hasConcrete) pressOnly(el.phoneBody.querySelectorAll('[data-recent-when]'), 'data-recent-when', '');
      return;
    }
    const recentWhenChip = event.target.closest('[data-recent-when]');
    if (recentWhenChip) {
      if (state.loading) return;
      const val = recentWhenChip.dataset.recentWhen;
      state.answers.recentTestsWhen = state.answers.recentTestsWhen === val ? '' : val;
      pressOnly(el.phoneBody.querySelectorAll('[data-recent-when]'), 'data-recent-when', state.answers.recentTestsWhen);
      return;
    }
    const accessChip = event.target.closest('[data-accessibility]');
    if (accessChip) {
      if (state.loading) return;
      const val = accessChip.dataset.accessibility;
      let list = (state.answers.accessibilityNeeds || []).slice();
      if (list.indexOf(val) >= 0) list = list.filter(function (v) { return v !== val; });
      else list.push(val);
      state.answers.accessibilityNeeds = Core.ACCESSIBILITY_OPTIONS.filter(function (v) { return list.indexOf(v) >= 0; });
      pressOnly(el.phoneBody.querySelectorAll('[data-accessibility]'), 'data-accessibility', '');
      el.phoneBody.querySelectorAll('[data-accessibility]').forEach(function (b) {
        b.setAttribute('aria-pressed', state.answers.accessibilityNeeds.indexOf(b.dataset.accessibility) >= 0 ? 'true' : 'false');
      });
      return;
    }
    const bloodChip = event.target.closest('[data-blood-type]');
    if (bloodChip) {
      if (state.loading) return;
      const val = bloodChip.dataset.bloodType;
      if (!state.answers.vitals || typeof state.answers.vitals !== 'object') state.answers.vitals = {};
      state.answers.vitals.bloodType = state.answers.vitals.bloodType === val ? '' : val;
      el.phoneBody.querySelectorAll('[data-blood-type]').forEach(function (b) {
        b.setAttribute('aria-pressed', state.answers.vitals.bloodType === b.dataset.bloodType ? 'true' : 'false');
      });
      return;
    }
    const suggestion = event.target.closest('.suggest-chip');
    if (suggestion) { fillSuggestion(suggestion); return; }
    const zone = event.target.closest('.body-zone');
    if (zone) { togglePainRegion(zone.dataset.region); return; }
    const chip = event.target.closest('.chip');
    if (chip) { onChipClick(chip); }
  }

  function onPhoneAction(action, node) {
    if (action === 'dismiss-notice') {
      state.noticeDismissed = true;
      const notice = $('.appt-notice', el.phoneBody);
      if (notice) notice.remove();
      const title = $('#stepTitle', el.phoneBody);
      if (title) title.focus({ preventScroll: true });
    } else if (action === 'open-consent') {
      openConsentDialog();
    } else if (action === 'clear-bodymap') {
      state.answers.painRegions = [];
      renderBodyMapSelection();
    } else if (action === 'pick-report') {
      el.reportFileInput.value = '';
      el.reportFileInput.click();
    } else if (action === 'demo-report') {
      addDemoReport();
    } else if (action === 'remove-att') {
      removeAttachment(node.dataset.attId);
    } else if (action === 'preview-att') {
      previewAttachment(node.dataset.attId);
    }
  }

  function syncAnswerFromField(fieldId, value) {
    if (fieldId === 'stepNote') state.answers.note = value;
    else if (fieldId === 'allergyInput') state.answers.allergies = value;
    else if (fieldId === 'stepInput') state.answers.medicalHistory = value;
  }

  function onPhoneBodyInput(event) {
    const target = event.target;
    const step = currentSteps()[state.step];
    if (!step) return;
    if (target.id === 'stepInput') {
      state.answers.medicalHistory = target.value.slice(0, Core.LIMITS.medicalHistory);
      updateCharCounts();
    } else if (target.id === 'allergyInput') {
      state.answers.allergies = target.value.slice(0, Core.LIMITS.allergies);
      updateCharCounts();
    } else if (target.id === 'stepNote') {
      state.answers.note = target.value.slice(0, Core.LIMITS.note);
      updateCharCounts();
    } else if (target.id === 'consentCheck') {
      state.consent = target.checked;
      if (state.consent) {
        state.consentAt = state.consentAt || new Date().toISOString();
        state.consentVersion = Core.CONSENT_VERSION;
      } else {
        state.consentAt = null;
      }
      const submitBtn = el.phoneFooter.querySelector('.btn-phone.is-submit');
      if (submitBtn) submitBtn.disabled = !state.consent;
    } else if (target.dataset && target.dataset.vital) {
      if (!state.answers.vitals || typeof state.answers.vitals !== 'object') state.answers.vitals = { temp: '', hr: '', sbp: '', dbp: '', spo2: '' };
      state.answers.vitals[target.dataset.vital] = target.value;
    }
  }

  function onPhoneBodyKeydown(event) {
    const zone = event.target.closest ? event.target.closest('.body-zone') : null;
    if (zone && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      togglePainRegion(zone.dataset.region);
      return;
    }
    if (event.key !== 'Enter' || event.isComposing) return;
    const isField = event.target.id === 'stepInput' || event.target.id === 'allergyInput' || (event.target.dataset && event.target.dataset.vital);
    if (!isField) return;
    event.preventDefault();
    if (state.loading || state.step >= currentSteps().length - 1 || !isStepValid(state.step)) return;
    if (state.step === 0) state.noticeDismissed = true;
    state.step += 1;
    renderPhone({ focusTitle: true });
  }

  function onPhoneFooterClick(event) {
    const button = event.target.closest('button[data-action]');
    if (!button || button.disabled) return;
    const action = button.dataset.action;
    if (action === 'open-consent') { openConsentDialog(); return; }
    if (action === 'back') {
      if (state.loading || state.step === 0) return;
      stopVoice(true);
      state.step -= 1;
      renderPhone({ focusTitle: true });
    } else if (action === 'next') {
      if (state.loading || !isStepValid(state.step)) return;
      if (state.step < currentSteps().length - 1) {
        if (state.step === 0) state.noticeDismissed = true;
        stopVoice(true);
        state.step += 1;
        renderPhone({ focusTitle: true });
      } else {
        submitIntake();
      }
    } else if (action === 'new') {
      resetAll();
    }
  }

  /* ================= Voice-to-text ================= */

  function stopVoice(clearStatus) {
    const v = state.voice;
    if (v && v.recognizer) {
      try {
        v.recognizer.onresult = null; v.recognizer.onerror = null; v.recognizer.onend = null;
        v.recognizer.stop();
      } catch (err) { /* ignore */ }
    }
    state.voice = { recognizer: null, active: false, targetId: null, baseText: '', finalText: '' };
    if (clearStatus) { setVoiceStatus('', false); updateVoiceButtons(); }
  }

  function toggleVoice(targetId) {
    if (state.loading) return;
    if (state.voice.active && state.voice.targetId === targetId) {
      stopVoice(true);
      return;
    }
    stopVoice(false);
    const L = ui();
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) { setVoiceStatus(L.voice.unsupported, true); return; }
    const field = $('#' + targetId, el.phoneBody);
    if (!field) return;
    let rec;
    try { rec = new Recognition(); } catch (err) { setVoiceStatus(L.voice.error, true); return; }
    rec.lang = I18n.LANG_META[state.lang].speech;
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = 1;
    const base = field.value;
    state.voice = { recognizer: rec, active: true, targetId: targetId, baseText: base + (base && !/\s$/.test(base) ? ' ' : ''), finalText: '' };
    updateVoiceButtons();
    setVoiceStatus(L.voice.listening, false);
    rec.onresult = function (event) {
      let interim = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const res = event.results[i];
        const txt = res[0] ? res[0].transcript : '';
        if (res.isFinal) state.voice.finalText += txt;
        else interim += txt;
      }
      const current = $('#' + state.voice.targetId, el.phoneBody);
      if (!current) return;
      const max = state.voice.targetId === 'stepNote' ? Core.LIMITS.note : Core.LIMITS.medicalHistory;
      const value = (state.voice.baseText + state.voice.finalText + interim).slice(0, max);
      current.value = value;
      syncAnswerFromField(state.voice.targetId, value);
      updateCharCounts();
    };
    rec.onerror = function (event) {
      if (event && event.error === 'aborted') return;
      if (event && event.error === 'no-speech') return;
      state.voice.errored = true;
      const braveBlocked = event && event.error === 'network' && Boolean(navigator.brave);
      setVoiceStatus(braveBlocked ? L.voice.brave : L.voice.error, true);
    };
    rec.onend = function () {
      const hadText = Boolean(state.voice.finalText);
      const errored = Boolean(state.voice.errored);
      state.voice.active = false;
      state.voice.recognizer = null;
      updateVoiceButtons();
      if (hadText) setVoiceStatus(L.voice.done, false);
      else if (!errored) setVoiceStatus('', false);
    };
    try { rec.start(); }
    catch (err) {
      state.voice = { recognizer: null, active: false, targetId: null, baseText: '', finalText: '' };
      updateVoiceButtons();
      setVoiceStatus(L.voice.error, true);
    }
  }

  /* ================= Attachments ================= */

  function createDemoEkgAttachment() {
    if (!demoEkgCache) {
      const grid = [];
      for (let x = 30; x < 610; x += 20) grid.push('<line x1="' + x + '" y1="70" x2="' + x + '" y2="350"/>');
      for (let y = 70; y < 350; y += 20) grid.push('<line x1="30" y1="' + y + '" x2="610" y2="' + y + '"/>');
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="420" viewBox="0 0 640 420">' +
        '<rect width="640" height="420" fill="#fff"/>' +
        '<g stroke="#F3D9D9" stroke-width="1">' + grid.join('') + '</g>' +
        '<rect x="18" y="16" width="604" height="388" rx="12" fill="none" stroke="#D5E0E9" stroke-width="2"/>' +
        '<text x="34" y="48" font-family="Arial, sans-serif" font-size="18" font-weight="700" fill="#0D2539">ÖZEL SAĞLIK HASTANESİ · DEMO EKG</text>' +
        '<text x="606" y="48" text-anchor="end" font-family="Arial, sans-serif" font-size="12" fill="#566C80">12 derivasyon · örnek belge</text>' +
        '<polyline fill="none" stroke="#17324A" stroke-width="2.4" stroke-linejoin="round" points="30,150 70,150 78,140 86,150 112,150 118,112 126,190 134,96 142,150 166,150 174,142 182,150 222,150 232,136 242,150 270,150 278,118 286,180 294,104 302,150 330,150 340,142 350,150 392,150 402,134 412,150 444,150 452,120 460,176 468,108 476,150 506,150 516,142 526,150 566,150 576,136 586,150 610,150"/>' +
        '<polyline fill="none" stroke="#17324A" stroke-width="2.4" stroke-linejoin="round" points="30,258 86,258 96,246 106,258 150,258 158,222 166,294 174,208 182,258 230,258 240,240 250,258 300,258 308,226 316,288 324,216 332,258 380,258 390,244 400,258 450,258 458,228 466,286 474,214 482,258 534,258 544,242 554,258 610,258"/>' +
        '<text x="34" y="384" font-family="Arial, sans-serif" font-size="12" font-weight="700" fill="#A23823">DEMO BELGE — Klinik değerlendirme için kullanılamaz.</text>' +
        '</svg>';
      demoEkgCache = { name: 'Demo_EKG_12_derivasyon.svg', type: 'image/svg+xml', dataUrl: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), size: Math.round(svg.length * 0.9), demo: true };
    }
    return { id: 'demo-ekg-' + Date.now(), name: demoEkgCache.name, type: demoEkgCache.type, dataUrl: demoEkgCache.dataUrl, size: demoEkgCache.size, demo: true };
  }

  function showAttachMessage(text) {
    const node = $('#attachMessage', el.phoneBody);
    if (!node) return;
    node.textContent = text || '';
    node.hidden = !text;
  }

  function sizeLabel(bytes) {
    const kb = Math.max(1, Math.round((Number(bytes) || 0) / 1024));
    return kb >= 1024 ? (kb / 1024).toFixed(1).replace('.', ',') + ' MB' : kb + ' KB';
  }

  function renderAttachmentPreviews() {
    const container = $('#attachmentList', el.phoneBody);
    if (!container) return;
    const L = ui();
    container.replaceChildren();
    if (!state.attachments.length) {
      container.appendChild(makeEl('p', 'attach-empty', L.attachments.empty));
      return;
    }
    state.attachments.forEach(function (att) {
      const item = makeEl('div', 'attach-item');
      const thumbBtn = makeEl('button', 'attach-thumb-btn');
      thumbBtn.type = 'button';
      thumbBtn.dataset.action = 'preview-att';
      thumbBtn.dataset.attId = att.id;
      thumbBtn.setAttribute('aria-label', att.name + ' — ' + L.attachments.upload);
      const img = document.createElement('img');
      img.className = 'attach-thumb'; img.src = att.dataUrl; img.alt = att.name;
      thumbBtn.appendChild(img);
      const meta = makeEl('div', 'attach-meta');
      meta.appendChild(makeEl('strong', '', att.name));
      meta.appendChild(makeEl('span', '', sizeLabel(att.size)));
      const remove = makeEl('button', 'attach-remove');
      remove.type = 'button'; remove.dataset.action = 'remove-att'; remove.dataset.attId = att.id;
      remove.setAttribute('aria-label', L.attachments.remove + ': ' + att.name);
      remove.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-trash"/></svg>';
      item.appendChild(thumbBtn); item.appendChild(meta); item.appendChild(remove);
      container.appendChild(item);
    });
  }

  function addDemoReport() {
    if (state.loading) return;
    const L = ui();
    if (state.attachments.length >= MAX_ATTACHMENTS) { showAttachMessage(L.attachments.errors.limit); return; }
    state.attachments.push(createDemoEkgAttachment());
    showAttachMessage('');
    renderAttachmentPreviews();
  }

  function removeAttachment(id) {
    state.attachments = state.attachments.filter(function (a) { return a.id !== id; });
    showAttachMessage('');
    renderAttachmentPreviews();
  }

  function previewAttachment(id) {
    const att = state.attachments.filter(function (a) { return a.id === id; })[0];
    if (att) openImageDialog(att);
  }

  function readAndResizeImage(file, callback) {
    const reader = new FileReader();
    reader.onerror = function () { callback(null); };
    reader.onload = function () {
      const img = new Image();
      img.onerror = function () { callback(null); };
      img.onload = function () {
        try {
          const scale = Math.min(1, MAX_IMAGE_DIM / Math.max(img.width || 1, img.height || 1));
          const canvas = document.createElement('canvas');
          canvas.width = Math.max(1, Math.round((img.width || 1) * scale));
          canvas.height = Math.max(1, Math.round((img.height || 1) * scale));
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          callback({ dataUrl: dataUrl, size: Math.round(dataUrl.length * 0.75) });
        } catch (err) { callback(null); }
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  function onReportFileChange() {
    const file = el.reportFileInput.files && el.reportFileInput.files[0];
    el.reportFileInput.value = '';
    if (!file) return;
    const L = ui();
    if (ALLOWED_IMAGE_TYPES.indexOf(file.type) < 0) { showAttachMessage(L.attachments.errors.type); return; }
    if (file.size > MAX_FILE_BYTES) { showAttachMessage(L.attachments.errors.size); return; }
    if (state.attachments.length >= MAX_ATTACHMENTS) { showAttachMessage(L.attachments.errors.limit); return; }
    readAndResizeImage(file, function (processed) {
      if (!processed) { showAttachMessage(L.attachments.errors.read); return; }
      state.attachments.push({
        id: 'att-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
        name: (file.name || 'rapor.jpg').slice(0, 80), type: 'image/jpeg', dataUrl: processed.dataUrl, size: processed.size, demo: false
      });
      showAttachMessage('');
      renderAttachmentPreviews();
    });
  }

  /* ================= HBYS rendering ================= */

  function setEngineBadge(mode, text, title, iconId) {
    el.engineBadge.dataset.mode = mode;
    el.engineBadgeText.textContent = text;
    el.engineBadge.title = title || '';
    el.engineBadgeIcon.setAttribute('href', '#' + (iconId || 'i-cpu'));
  }

  function setIntakeStatus(stateName, text) {
    el.intakeStatus.dataset.state = stateName;
    el.intakeStatusText.textContent = text;
  }

  function setWorkflow(form, ai, sign) {
    el.wfStepForm.dataset.state = form[0]; el.wfForm.textContent = form[1];
    el.wfStepAi.dataset.state = ai[0]; el.wfAi.textContent = ai[1];
    el.wfStepSign.dataset.state = sign[0]; el.wfSign.textContent = sign[1];
  }

  function renderAlert(warnings, specialty) {
    el.alertSlot.replaceChildren();
    if (!warnings) return;
    if (warnings.length) {
      const alert = makeEl('div', 'clinical-alert');
      alert.setAttribute('role', 'alert');
      alert.innerHTML =
        '<span class="alert-icon" aria-hidden="true"><svg class="icon"><use href="#i-alert"/></svg></span>' +
        '<div class="alert-text">' +
          '<p class="alert-title"></p>' +
          '<p class="alert-detail"></p>' +
        '</div>' +
        '<span class="alert-tag"><i aria-hidden="true"></i><span></span></span>';
      $('.alert-title', alert).textContent = T('Klinik Uyarı / Uyarı Semptomu Bildirimi');
      const tmpl = T('Hasta bildirimi: {list}. Muayene öncesi gözden geçirin.');
      const mark = tmpl.indexOf('{list}');
      const detail = $('.alert-detail', alert);
      detail.appendChild(document.createTextNode(mark >= 0 ? tmpl.slice(0, mark) : tmpl));
      const strong = document.createElement('strong');
      strong.textContent = warnings.map(opt).join(' · ');
      detail.appendChild(strong);
      if (mark >= 0) detail.appendChild(document.createTextNode(tmpl.slice(mark + 6)));
      $('.alert-tag span', alert).textContent = T('Kırmızı bayrak');
      el.alertSlot.appendChild(alert);
    } else {
      const calm = makeEl('div', 'calm-notice');
      calm.setAttribute('role', 'status');
      calm.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-shield"/></svg><span><strong></strong> <span></span></span>';
      $('strong', calm).textContent = T('Uyarı semptomu bildirilmedi.');
      $('strong + span', calm).textContent = T('Hasta kırmızı bayrak kontrolünde “Hiçbiri” seçeneğini işaretledi.');
      el.alertSlot.appendChild(calm);
    }
  }

  function renderClinicalFlags(flags, attachments) {
    el.clinicalFlags.replaceChildren();
    const hasFlags = Boolean(flags && flags.length);
    const hasAttachments = Boolean(attachments && attachments.length);
    if (!hasFlags && !hasAttachments) { el.clinicalFlags.hidden = true; return; }
    el.clinicalFlags.hidden = false;
    (flags || []).forEach(function (flag) {
      const badge = makeEl('div', 'flag-badge');
      badge.dataset.level = flag.level || 'info';
      badge.appendChild(iconSvg(flag.level === 'warning' ? 'i-alert' : 'i-info'));
      const text = makeEl('div', '');
      text.appendChild(makeEl('strong', '', flag.title));
      text.appendChild(makeEl('span', '', flag.detail));
      badge.appendChild(text);
      badge.title = flag.title + ': ' + flag.detail;
      el.clinicalFlags.appendChild(badge);
    });
    (attachments || []).forEach(function (att, index) {
      const btn = makeEl('button', 'flag-attach');
      btn.type = 'button';
      btn.dataset.attIndex = String(index);
      btn.title = T('{name} — önizlemek için tıklayın', { name: att.name });
      const img = document.createElement('img');
      img.src = att.dataUrl; img.alt = '';
      btn.appendChild(img);
      const text = makeEl('span', '');
      text.appendChild(makeEl('strong', '', T('Hasta belgesi')));
      text.appendChild(makeEl('span', '', T('{name} · önizle', { name: att.name })));
      btn.appendChild(text);
      el.clinicalFlags.appendChild(btn);
    });
  }

  function updateTriageBadge(triage) {
    if (!triage) {
      el.triageBadge.hidden = true;
      el.triageBadge.dataset.level = 'none';
      el.triageBadge.textContent = '';
      el.intakeStatus.hidden = false;
      delete el.patientCard.dataset.triage;
      return;
    }
    el.triageBadge.hidden = false;
    el.intakeStatus.hidden = true;
    el.triageBadge.dataset.level = triage.level;
    el.triageBadge.textContent = triage.label + ' · ' + triage.title + ' · ' + triage.score + '/100';
    el.triageBadge.title = T('Öncelik gerekçesi: {reasons}', { reasons: (triage.reasons || []).join(', ') });
    el.patientCard.dataset.triage = triage.level;
  }

  function updateVitalsLine(r) {
    if (!r) { el.vitalsLine.hidden = true; el.vitalsLine.textContent = ''; el.vitalsLine.classList.remove('has-alert'); return; }
    const a = r.answers || {};
    const v = a.vitals || {};
    const parts = [];
    if (a.painScore !== null && a.painScore !== undefined) parts.push(T('Ağrı {v}/10', { v: a.painScore }));
    if (v.sbp !== null || v.dbp !== null) parts.push(T('TA {sbp}/{dbp}', { sbp: v.sbp !== null ? v.sbp : '?', dbp: v.dbp !== null ? v.dbp : '?' }));
    if (v.hr !== null) parts.push(T('Nabız {v}', { v: v.hr }));
    if (v.spo2 !== null) parts.push('SpO₂ %' + v.spo2);
    if (v.temp !== null) parts.push(T('Ateş {v}°C', { v: numText(v.temp) }));
    if (v.height !== null && v.height !== undefined) parts.push(T('Boy {v} cm', { v: numText(v.height) }));
    if (v.weight !== null && v.weight !== undefined) parts.push(T('Kilo {v} kg', { v: numText(v.weight) }));
    if (v.bloodType) parts.push(T('Kan grubu {v}', { v: v.bloodType }));
    if (a.adaptive && a.adaptive.answer) parts.push(T('Ek yanıt: {v}', { v: opt(a.adaptive.answer) }));
    if (a.accessibilityNeeds && a.accessibilityNeeds.length) parts.push(T('Erişim: {v}', { v: a.accessibilityNeeds.map(opt).join(', ') }));
    if (!parts.length) { el.vitalsLine.hidden = true; el.vitalsLine.textContent = ''; el.vitalsLine.classList.remove('has-alert'); return; }
    const vitalFlags = Core.analyzeVitals(v, state.lang);
    el.vitalsLine.hidden = false;
    el.vitalsLine.textContent = parts.join(' · ');
    el.vitalsLine.classList.toggle('has-alert', vitalFlags.length > 0);
    el.vitalsLine.title = vitalFlags.length ? vitalFlags.map(function (f) { return f.title + ': ' + f.detail; }).join(' ') : T('Hasta beyanı ek bilgiler');
  }

  function updateNoteVitals(r) {
    if (!el.noteVitals) return;
    el.noteVitals.replaceChildren();
    const a = r && r.answers ? r.answers : null;
    const v = a && a.vitals ? a.vitals : {};
    const has = function (x) { return x !== null && x !== undefined; };
    const items = [];
    if (has(v.height)) items.push([T('Boy'), T('{v} cm', { v: numText(v.height) })]);
    if (has(v.weight)) items.push([T('Kilo'), T('{v} kg', { v: numText(v.weight) })]);
    if (v.bloodType) items.push([T('Kan grubu'), v.bloodType, 'is-blood']);
    if (has(v.sbp) || has(v.dbp)) items.push([T('TA'), T('{v} mmHg', { v: (has(v.sbp) ? v.sbp : '?') + '/' + (has(v.dbp) ? v.dbp : '?') })]);
    if (has(v.hr)) items.push([T('Nabız'), T('{v}/dk', { v: v.hr })]);
    if (has(v.spo2)) items.push(['SpO₂', T('%{v}', { v: v.spo2 })]);
    if (has(v.temp)) items.push([T('Ateş'), T('{v} °C', { v: numText(v.temp) })]);
    if (a && has(a.painScore)) items.push([T('Ağrı'), T('{v}/10', { v: a.painScore })]);
    if (!items.length) { el.noteVitals.hidden = true; return; }
    items.forEach(function (it) {
      const chip = makeEl('li', 'note-vital-chip' + (it[2] ? ' ' + it[2] : ''));
      chip.appendChild(makeEl('span', 'note-vital-label', it[0]));
      chip.appendChild(makeEl('strong', 'note-vital-value', it[1]));
      el.noteVitals.appendChild(chip);
    });
    el.noteVitals.hidden = false;
  }

  function updateCompareLine(r) {
    if (!el.compareLine) return;
    if (!r) { el.compareLine.hidden = true; el.compareLine.textContent = ''; return; }
    el.compareLine.hidden = false;
    el.compareLine.textContent = r.compareText || Core.compareWithPrevious(r.answers, r.specialty, state.lang);
    el.compareLine.title = el.compareLine.textContent;
  }

  function renderMissingData(warnings) {
    if (!el.missingData) return;
    el.missingData.replaceChildren();
    if (!warnings || !warnings.length) { el.missingData.hidden = true; return; }
    el.missingData.hidden = false;
    el.missingData.appendChild(iconSvg('i-info'));
    const box = makeEl('div', '');
    box.appendChild(makeEl('strong', '', T('Eksik veri uyarısı (onayı engellemez)')));
    warnings.forEach(function (w) { box.appendChild(makeEl('span', '', w.title + ': ' + w.detail)); });
    el.missingData.appendChild(box);
  }

  function renderProtocol(r) {
    if (!el.protocolCard) return;
    if (!r || !r.triage || r.triage.level !== 'red') {
      el.protocolCard.hidden = true;
      el.protocolList.replaceChildren();
      return;
    }
    const steps = Core.protocolSteps(r.specialty, state.lang) || [];
    if (!Array.isArray(r.protocolChecks) || r.protocolChecks.length !== steps.length) {
      r.protocolChecks = steps.map(function () { return false; });
    }
    el.protocolCard.hidden = false;
    el.protocolList.replaceChildren();
    steps.forEach(function (text, index) {
      const label = makeEl('label', 'protocol-item' + (r.protocolChecks[index] ? ' is-done' : ''));
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.checked = Boolean(r.protocolChecks[index]);
      input.dataset.protocolIndex = String(index);
      label.appendChild(input);
      label.appendChild(makeEl('span', '', text));
      el.protocolList.appendChild(label);
    });
    const done = r.protocolChecks.filter(Boolean).length;
    el.protocolProgress.textContent = T('{done}/{total} tamamlandı', { done: done, total: steps.length });
    el.protocolProgress.classList.toggle('is-done', done === steps.length);
  }

  function updateProtocolChecks() {
    const r = state.record;
    if (!r || !r.protocolChecks) return;
    const steps = Core.protocolSteps(r.specialty, state.lang) || [];
    const done = r.protocolChecks.filter(Boolean).length;
    el.protocolProgress.textContent = T('{done}/{total} tamamlandı', { done: done, total: steps.length });
    el.protocolProgress.classList.toggle('is-done', done === steps.length);
    el.protocolList.querySelectorAll('.protocol-item').forEach(function (label, idx) {
      label.classList.toggle('is-done', Boolean(r.protocolChecks[idx]));
    });
  }

  function syncMetaTools() {
    const r = state.record;
    el.diffBtn.disabled = !r;
    el.diffBtn.title = r ? T('İlk yapılandırılmış not ile hekimin düzenlediği son not arasındaki farkı görün') : T('Not geldiğinde değişiklik farkı açılır');
    const llm = Boolean(r && r.mode === 'llm' && r.contentLang === 'tr');
    el.compareAiBtn.disabled = !llm;
    el.compareAiBtn.title = llm
      ? T('Kural motoru çıktısıyla doğrulanmış LLM taslağını yan yana görün')
      : (r && r.mode !== 'llm' && r.fallbackReason ? T('LLM yanıtı alınamadığı için karşılaştırma yok: {reason}', { reason: r.fallbackReason }) : T('LLM modunda çalıştığında kural ve LLM çıktısını karşılaştırın'));
  }

  const AUDIT_LABELS = {
    consent_accepted: 'KVKK aydınlatma onayı alındı',
    intake_received: 'Ön anamnez alındı',
    structured: 'Not yapılandırıldı',
    soap_on: 'SOAP biçimine çevrildi',
    soap_off: 'Dört bölümlü nota dönüldü',
    note_edited: 'Not hekim tarafından düzenlendi',
    approved: 'HBYS için onaylandı ve kilitlendi',
    pdf_exported: 'PDF / yazdırma raporu oluşturuldu',
    fhir_exported: 'FHIR R4 paketi indirildi',
    note_copied: 'Not panoya kopyalandı',
    triage_viewed: 'Triyaj gerekçesi görüntülendi',
    raw_viewed: 'Özgün yanıtlar görüntülendi',
    diff_viewed: 'Not değişiklik farkı görüntülendi',
    ai_compared: 'Kural ve LLM çıktısı karşılaştırıldı',
    protocol_step: 'Kırmızı bayrak protokol adımı güncellendi'
  };

  function logAudit(action, detail) {
    const r = state.record;
    if (!r) return;
    if (!Array.isArray(r.auditTrail)) r.auditTrail = [];
    r.auditTrail.push({ at: new Date().toISOString(), action: action, detail: detail || '' });
  }

  function renderFollowUp(questions) {
    el.followUpList.replaceChildren();
    if (!questions || !questions.length) { el.followUpCard.hidden = true; return; }
    el.followUpCard.hidden = false;
    questions.forEach(function (q) { el.followUpList.appendChild(makeEl('li', '', q)); });
  }

  function renderEmrAttachments(attachments) {
    el.attachmentsList.replaceChildren();
    if (!attachments || !attachments.length) { el.attachmentsCard.hidden = true; return; }
    el.attachmentsCard.hidden = false;
    attachments.forEach(function (att, index) {
      const tile = makeEl('button', 'attachment-tile');
      tile.type = 'button';
      tile.dataset.attIndex = String(index);
      tile.title = T('{name} — büyütmek için tıklayın', { name: att.name });
      const img = document.createElement('img');
      img.src = att.dataUrl; img.alt = att.name;
      tile.appendChild(img);
      tile.appendChild(makeEl('strong', '', att.name));
      tile.appendChild(makeEl('span', 'zoom-hint', T('Hasta yükledi · büyütmek için tıklayın')));
      el.attachmentsList.appendChild(tile);
    });
  }

  function updateInsightGrid() {
    const hasProtocol = el.protocolCard ? !el.protocolCard.hidden : false;
    const hasFollow = !el.followUpCard.hidden;
    const hasAttach = !el.attachmentsCard.hidden;
    el.insightGrid.hidden = !hasProtocol && !hasFollow && !hasAttach;
    el.insightGrid.classList.toggle('is-single', (hasFollow !== hasAttach) && !hasProtocol);
  }

  function updateWordMeta() {
    const r = state.record;
    if (!r) { el.noteMetaRight.textContent = ''; return; }
    const text = el.summaryEditor.value.trim();
    const words = text ? text.split(/\s+/).length : 0;
    el.noteMetaRight.textContent = T('{words} kelime · {mode}', { words: words, mode: r.viewMode === 'soap' ? 'SOAP (S / O / A / P)' : T('4 bölüm') });
  }

  function resetApproveButton() {
    el.approveBtn.disabled = true;
    el.approveBtn.classList.remove('is-approved');
    el.approveBtnIcon.setAttribute('href', '#i-check');
    el.approveBtnText.textContent = T('HBYS\'ye Tek Tıkla Onayla');
  }

  function resetActionButtons() {
    resetApproveButton();
    el.rawBtn.disabled = true;
    el.copyBtn.disabled = true;
    el.soapBtn.disabled = true;
    el.soapBtnText.textContent = T('SOAP Formatına Çevir');
    el.exportBtn.disabled = true;
    el.exportBtn.title = T('Not geldiğinde PDF / yazdırma açılır');
    if (el.diffBtn) el.diffBtn.disabled = true;
    if (el.compareAiBtn) el.compareAiBtn.disabled = true;
    if (el.fhirValidation) el.fhirValidation.hidden = true;
  }

  function syncExportButton() {
    const r = state.record;
    el.exportBtn.disabled = !r;
    el.exportBtn.title = !r
      ? T('Not geldiğinde PDF / yazdırma açılır')
      : (state.approved
        ? T('Onaylı raporu yazdır veya PDF olarak kaydet')
        : T('Taslak raporu yazdır / PDF olarak kaydet — onaydan sonra imzalı nihai rapor'));
    el.exportBtn.setAttribute('aria-label', el.exportBtn.title);
  }

  function renderEmrEmpty() {
    state.record = null;
    state.approved = false;
    state.approvedAt = null;
    const loc = specL10n();
    el.alertSlot.replaceChildren();
    renderClinicalFlags([], []);
    renderMissingData([]);
    renderProtocol(null);
    updateTriageBadge(null);
    updateVitalsLine(null);
    updateNoteVitals(null);
    updateCompareLine(null);
    el.noteCard.classList.remove('is-approved', 'just-arrived');
    el.approveNotice.hidden = true;
    el.fallbackNotice.hidden = true;
    el.editorWrap.dataset.state = 'empty';
    el.editorEmpty.hidden = false;
    el.editorLoading.hidden = true;
    el.summaryEditor.hidden = true;
    el.summaryEditor.readOnly = true;
    el.summaryEditor.value = '';
    el.noteMetaLeft.textContent = T('Henüz ön anamnez alınmadı.');
    el.noteMetaRight.textContent = '';
    el.noteTitle.textContent = T('HBYS — {spec} Ana Şikayet ve Ön Anamnez', { spec: loc.label });
    resetActionButtons();
    renderFollowUp([]);
    renderEmrAttachments([]);
    updateInsightGrid();
    setIntakeStatus('waiting', T('Ön anamnez bekleniyor'));
    setEngineBadge('empty', T('Ön anamnez bekleniyor'), T('Bu demo oturumunda henüz ön anamnez alınmadı.'), 'i-cpu');
    setWorkflow(['idle', T('Başlatılmadı')], ['idle', T('Yanıtlar bekleniyor')], ['idle', T('Bekliyor')]);
    renderQueue();
  }

  function renderEmrLoading(answers) {
    const spec = currentSpec();
    const loc = specL10n();
    const warnings = Core.getWarningSymptoms(answers, spec.id);
    state.record = null;
    state.approved = false;
    state.approvedAt = null;
    if (el.rawDrawer.open) el.rawDrawer.close();
    el.noteCard.classList.remove('is-approved', 'just-arrived');
    el.approveNotice.hidden = true;
    el.fallbackNotice.hidden = true;
    renderClinicalFlags([], []);
    renderMissingData([]);
    renderProtocol(null);
    updateTriageBadge(null);
    updateVitalsLine(null);
    updateNoteVitals(null);
    updateCompareLine(null);
    renderAlert(warnings, spec.id);
    el.noteTitle.textContent = T('HBYS — {spec} Ana Şikayet ve Ön Anamnez', { spec: loc.label });
    el.editorWrap.dataset.state = 'loading';
    el.editorEmpty.hidden = true;
    el.editorLoading.hidden = false;
    el.summaryEditor.hidden = true;
    el.summaryEditor.readOnly = true;
    el.summaryEditor.value = '';
    el.loadingSubtext.textContent = T('Yanıtlar güvenli biçimde yapılandırılıyor; biçim, klinik dil ve aslına uygunluk kontrolleri uygulanıyor. Yedekleme otomatik.');
    el.noteMetaLeft.textContent = T('Mobil formdan ön anamnez alınıyor…');
    el.noteMetaRight.textContent = '';
    resetActionButtons();
    renderFollowUp([]);
    renderEmrAttachments([]);
    updateInsightGrid();
    setIntakeStatus('loading', T('Ön anamnez alınıyor…'));
    setEngineBadge('loading', T('Yapılandırılıyor…'), T('Ön anamnez hazırlanıyor.'), 'i-cpu');
    setWorkflow(['done', T('Gönderildi')], ['active', T('Yapılandırılıyor…')], ['idle', T('Bekliyor')]);
    renderQueue();
  }

  function renderEmrRecord() {
    const r = state.record;
    if (!r) { renderEmrEmpty(); return; }
    const spec = Core.getSpecialty(r.specialty);
    const loc = specL10n(r.specialty);
    const warningCount = r.warningSymptoms.length;
    el.noteTitle.textContent = T('HBYS — {spec} Ana Şikayet ve Ön Anamnez', { spec: loc.label });
    renderAlert(r.warningSymptoms, spec.id);
    renderClinicalFlags(r.clinicalFlags, r.attachments);
    renderMissingData(r.dataWarnings || Core.getMissingData(r.answers, r.specialty, state.lang));
    renderProtocol(r);
    updateTriageBadge(r.triage);
    updateVitalsLine(r);
    updateNoteVitals(r);
    updateCompareLine(r);
    el.editorEmpty.hidden = true;
    el.editorLoading.hidden = true;
    el.editorWrap.dataset.state = 'ready';
    el.summaryEditor.hidden = false;
    el.summaryEditor.readOnly = false;
    el.summaryEditor.value = r.summary;
    el.noteCard.classList.remove('is-approved');
    el.approveNotice.hidden = true;

    const received = formatTime(r.receivedAt);
    el.noteMetaLeft.textContent = T('Alındı {time} · {id} · Form dili: {lang}', { time: received, id: r.id, lang: I18n.LANG_META[r.sourceLang].name });
    updateWordMeta();
    syncMetaTools();

    let badgeMode, badgeText, badgeTitle, badgeIcon, aiWorkflow;
    const usesLlm = r.mode === 'llm' && r.contentLang === 'tr';
    if (usesLlm) {
      badgeMode = 'llm'; badgeText = T('LLM · {provider}', { provider: r.providerLabel }); badgeIcon = 'i-sparkles';
      badgeTitle = T('{model} · biçim, klinik dil ve birebir sadakat kontrollerinden geçti · {ms} ms', { model: r.model || 'LLM', ms: r.elapsedMs });
      aiWorkflow = T('LLM · {provider}', { provider: r.providerLabel });
    } else if (r.mode !== 'llm' && r.fallbackReason) {
      badgeMode = 'fallback'; badgeText = T('Yedek · Kural Motoru'); badgeIcon = 'i-cpu';
      badgeTitle = r.fallbackReason;
      aiWorkflow = T('Kural yedeği devrede');
    } else {
      badgeMode = 'rule'; badgeText = T('Akıllı Kural Motoru'); badgeIcon = 'i-cpu';
      badgeTitle = T('Deterministik kural tabanlı yapılandırma · {ms} ms', { ms: r.elapsedMs });
      aiWorkflow = T('Akıllı Kural Motoru');
    }
    setEngineBadge(badgeMode, badgeText, badgeTitle, badgeIcon);

    if (r.mode !== 'llm' && r.fallbackReason) {
      el.fallbackNotice.hidden = false;
      el.fallbackNotice.innerHTML = '<svg class="icon" aria-hidden="true"><use href="#i-info"/></svg><span></span>';
      $('span', el.fallbackNotice).textContent = T('LLM kullanılamadı: {reason} Akıllı Kural Motoru otomatik olarak devreye alındı.', { reason: r.fallbackReason });
    } else {
      el.fallbackNotice.hidden = true;
      el.fallbackNotice.replaceChildren();
    }

    resetActionButtons();
    el.soapBtnText.textContent = r.viewMode === 'soap' ? T('Dört Bölümlü Nota Dön') : T('SOAP Formatına Çevir');
    setIntakeStatus('ready', warningCount > 0 ? T('Hazır · {n} uyarı', { n: warningCount }) : T('İncelemeye hazır'));
    setWorkflow(['done', T('Gönderildi {time}', { time: received })], ['done', aiWorkflow], ['active', T('İncelemeye hazır')]);
    el.approveBtn.disabled = false;
    el.rawBtn.disabled = false;
    el.copyBtn.disabled = false;
    el.soapBtn.disabled = false;
    syncExportButton();
    syncMetaTools();
    renderFollowUp(r.followUpQuestions);
    renderEmrAttachments(r.attachments);
    updateInsightGrid();
    renderQueue();
  }

  function onEditorInput() {
    if (!state.record || state.approved) return;
    state.record.summary = el.summaryEditor.value;
    state.record.edited = true;
    const trail = state.record.auditTrail || [];
    if (!trail.length || trail[trail.length - 1].action !== 'note_edited') logAudit('note_edited', T('Not içeriği düzenlendi'));
    updateWordMeta();
  }

  function toggleSoap() {
    const r = state.record;
    if (!r || state.approved || state.loading) return;
    if (r.viewMode === 'summary') {
      r.baseSummary = el.summaryEditor.value;
      r.summary = Core.toSoapNote({ summary: r.baseSummary, answers: r.answers, specialty: r.specialty, triage: r.triage, attachments: r.attachments, lang: state.lang });
      r.viewMode = 'soap';
      el.soapBtnText.textContent = T('Dört Bölümlü Nota Dön');
      logAudit('soap_on', T('S / O / A / P görünümü'));
    } else {
      r.summary = r.baseSummary;
      r.viewMode = 'summary';
      el.soapBtnText.textContent = T('SOAP Formatına Çevir');
      logAudit('soap_off', T('Dört bölümlü görünüm'));
    }
    el.summaryEditor.value = r.summary;
    updateWordMeta();
    el.summaryEditor.focus({ preventScroll: true });
  }

  function copyNote() {
    const r = state.record;
    if (!r) return;
    const text = el.summaryEditor.value;
    const done = function () {
      logAudit('note_copied', r.viewMode === 'soap' ? T('SOAP görünümü') : T('Dört bölümlü not'));
      showToast(T('Not panoya kopyalandı.'), 'success', 2200);
    };
    const fallback = function () {
      try {
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove(); done();
      } catch (err) { showToast(T('Kopyalama başarısız oldu. Notu elle seçip kopyalayın.'), 'warn'); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }

  function openTriageDialog() {
    const r = state.record;
    if (!r || !r.triage) return;
    const t = r.triage;
    logAudit('triage_viewed', t.label + ' · ' + t.score + '/100');
    el.triageBody.replaceChildren();
    const summary = makeEl('div', 'triage-summary');
    const pill = makeEl('span', 'triage-pill', t.label + ' · ' + t.title);
    pill.dataset.level = t.level;
    summary.appendChild(pill);
    summary.appendChild(makeEl('span', 'triage-score-big', t.score + '/100'));
    el.triageBody.appendChild(summary);
    el.triageBody.appendChild(makeEl('h3', '', T('Öncelik gerekçesi')));
    const ul = makeEl('ul', 'triage-reasons');
    (t.reasons || []).forEach(function (reason) { ul.appendChild(makeEl('li', '', reason)); });
    el.triageBody.appendChild(ul);
    [
      ['Kırmızı:', 'En az bir uyarı semptomu seçildiyse: 85 puan + ek her uyarı semptomu için 5 puan + “Dinlenirken de devam ediyor” ise 10 puan (en fazla 100).'],
      ['Sarı:', 'Uyarı semptomu yok; “Dinlenirken de devam ediyor” seçildiyse veya en az 3 ana şikayet varsa: 55 puan + istirahatte sürüyorsa 15 + ilk şikayet dışındaki her şikayet için 5 (en fazla 80).'],
      ['Yeşil:', 'Diğer durumlar: 20 puan + “Bugün başladı” için 10, “2–3 gün önce” için 5 + ek şikayet başına 5 (en fazla 45).']
    ].forEach(function (row) {
      const p = makeEl('p', 'triage-rule');
      p.appendChild(makeEl('strong', '', T(row[0])));
      p.appendChild(document.createTextNode(' ' + T(row[1])));
      el.triageBody.appendChild(p);
    });
    el.triageBody.appendChild(makeEl('p', 'triage-note', T('Bu kural hasta beyanına dayalı bir önceliklendirme aracıdır; tanı koymaz ve hekim değerlendirmesinin yerine geçmez. Hasta tarafından bildirilen ölçümler (tansiyon, nabız, ateş, oksijen) ayrı bir ölçüm satırında ve uyarı olarak gösterilir; triyaj puanını tek başına değiştirmez.')));
    el.triageDialog.showModal();
    el.triageCloseBtn.focus();
  }

  function renderDiffLine(line, sign) {
    const row = makeEl('div', 'diff-line is-' + line.type);
    row.appendChild(makeEl('span', 'diff-sign', sign));
    row.appendChild(makeEl('span', '', line.text === '' ? ' ' : line.text));
    return row;
  }

  function openDiffDialog() {
    const r = state.record;
    if (!r) return;
    const original = typeof r.originalSummary === 'string' ? r.originalSummary : r.baseSummary;
    const current = el.summaryEditor.value;
    const lines = Core.diffLines(original, current);
    const added = lines.filter(function (l) { return l.type === 'added'; }).length;
    const removed = lines.filter(function (l) { return l.type === 'removed'; }).length;
    el.diffSummary.replaceChildren();
    el.diffSummary.appendChild(makeEl('span', 'pill is-added', T('+{n} satır eklendi', { n: added })));
    el.diffSummary.appendChild(makeEl('span', 'pill is-removed', T('−{n} satır çıkarıldı', { n: removed })));
    el.diffSummary.appendChild(makeEl('span', '', added + removed === 0 ? T('Not ilk yapılandırılmış hâliyle aynı.') : T('Değişiklikler aşağıda işaretlendi.')));
    el.diffBody.replaceChildren();
    lines.forEach(function (line) {
      const sign = line.type === 'added' ? '+' : line.type === 'removed' ? '−' : ' ';
      el.diffBody.appendChild(renderDiffLine(line, sign));
    });
    logAudit('diff_viewed', '+' + added + ' / −' + removed);
    el.diffDialog.showModal();
    el.diffCloseX.focus();
  }

  function openCompareAiDialog() {
    const r = state.record;
    if (!r || r.mode !== 'llm' || r.contentLang !== 'tr') return;
    const ruleText = r.ruleSummary || Core.ruleBasedSummary(r.answers, r.specialty, state.lang);
    const llmText = r.originalSummary || r.baseSummary || r.summary;
    const lines = Core.diffLines(ruleText, llmText);
    const added = lines.filter(function (l) { return l.type === 'added'; }).length;
    const removed = lines.filter(function (l) { return l.type === 'removed'; }).length;

    el.compareAiBody.replaceChildren();
    const makeCol = function (engine, title, badge, note, keepTypes, signFor) {
      const col = makeEl('section', 'compare-col');
      col.dataset.engine = engine;
      const head = makeEl('div', 'compare-col-head');
      head.appendChild(makeEl('h3', '', title));
      const b = makeEl('span', 'compare-badge', badge);
      b.dataset.engine = engine;
      head.appendChild(b);
      col.appendChild(head);
      col.appendChild(makeEl('p', 'compare-col-note', note));
      const text = makeEl('div', 'compare-text');
      lines.forEach(function (line) {
        if (keepTypes.indexOf(line.type) < 0) return;
        const row = makeEl('div', 'diff-line ' + (line.type === 'same' ? 'is-same' : (engine === 'rule' ? 'is-removed' : 'is-added')));
        row.appendChild(makeEl('span', 'diff-sign', signFor(line.type)));
        row.appendChild(makeEl('span', '', line.text === '' ? ' ' : line.text));
        text.appendChild(row);
      });
      col.appendChild(text);
      return col;
    };
    el.compareAiBody.appendChild(makeCol('rule', T('Akıllı Kural Motoru'), T('Deterministik'), T('Şablon + kural tabanlı, LLM olmadan üretilen referans çıktı.'), ['same', 'removed'], function (type) { return type === 'removed' ? '−' : ' '; }));
    el.compareAiBody.appendChild(makeCol('llm', T('LLM · {provider}', { provider: r.providerLabel }), T('Doğrulandı'), T('{model} · biçim, klinik dil güvenlik filtresi ve birebir sadakat kontrollerinden geçti.', { model: r.model || 'LLM' }), ['same', 'added'], function (type) { return type === 'added' ? '+' : ' '; }));
    if (added + removed === 0) {
      const note = makeEl('p', 'compare-ai-empty', T('İki çıktı birebir aynı.'));
      el.compareAiBody.appendChild(note);
    }
    logAudit('ai_compared', r.providerLabel + ' · +' + added + ' / −' + removed);
    el.compareAiDialog.showModal();
    el.compareAiCloseX.focus();
  }

  function buildFhirForRecord(r) {
    return Core.buildFhirBundle({
      id: r.id, answers: r.answers, specialty: r.specialty, triage: r.triage,
      receivedAt: r.receivedAt, sourceLang: r.sourceLang, visitId: PATIENT.visitId,
      clinician: PATIENT.clinician, consent: r.consent
    });
  }

  function updateFhirValidationBadge(bundle) {
    if (!el.fhirValidation) return null;
    const report = Core.validateFhirBundle(bundle, state.lang);
    el.fhirValidation.hidden = false;
    el.fhirValidation.dataset.state = report.ok ? 'ok' : 'error';
    el.fhirValidation.textContent = T('FHIR R4 şema: {v}', { v: report.passed + '/' + report.total + (report.ok ? ' ✓' : ' ✕') });
    el.fhirValidation.title = report.ok
      ? T('Zorunlu kaynak ve alan kontrollerinin tamamı geçti: {list}', { list: report.checks.map(function (c) { return c.label; }).join('; ') })
      : T('Eksik kontroller: {list}', { list: report.errors.join('; ') });
    return report;
  }

  function approveRecord() {
    if (!state.record || state.approved) return;
    if (!el.summaryEditor.value.trim()) {
      showToast(T('HBYS\'ye onaylamadan önce not içeriği ekleyin.'), 'warn');
      el.summaryEditor.focus();
      return;
    }
    const r = state.record;
    r.summary = el.summaryEditor.value;
    state.approved = true;
    state.approvedAt = new Date();
    const time = formatTime(state.approvedAt);
    el.summaryEditor.readOnly = true;
    el.noteCard.classList.add('is-approved');
    el.approveBtn.disabled = true;
    el.approveBtn.classList.add('is-approved');
    el.approveBtnIcon.setAttribute('href', '#i-lock');
    el.approveBtnText.textContent = T('HBYS\'ye Onaylandı');
    el.soapBtn.disabled = true;
    syncExportButton();
    const aiLabel = (r.mode === 'llm' && r.contentLang === 'tr')
      ? T('LLM · {provider}', { provider: r.providerLabel })
      : (r.mode !== 'llm' && r.fallbackReason ? T('Kural yedeği devrede') : T('Akıllı Kural Motoru'));
    setEngineBadge('approved', T('Onaylandı ve kilitlendi'), T('{clinician} tarafından {time} itibarıyla onaylandı.', { clinician: PATIENT.clinician, time: time }), 'i-lock');
    el.fallbackNotice.hidden = true;
    el.approveNotice.hidden = false;
    el.approveNoticeText.textContent = T('{clinician} tarafından {time} itibarıyla imzalandı. Not salt okunur; PDF / Yazdır ile rapor alabilirsiniz.', { clinician: PATIENT.clinician, time: time });
    setIntakeStatus('approved', T('Onaylandı ve kilitlendi'));
    setWorkflow(['done', T('Gönderildi {time}', { time: formatTime(r.receivedAt) })], ['done', aiLabel], ['approved', T('İmzalandı {time}', { time: time })]);
    logAudit('approved', PATIENT.clinician + ' · ' + time);
    el.approveNotice.focus({ preventScroll: false });
  }

  /* ================= Print / PDF ================= */

  function buildPrintReport(r) {
    const loc = specL10n(r.specialty);
    const lang = state.lang;
    const draft = !state.approved;
    const root = el.printReport;
    const dirMeta = I18n.LANG_META[lang];
    root.setAttribute('dir', dirMeta.dir);
    root.setAttribute('lang', lang);
    root.replaceChildren();
    root.classList.toggle('is-draft', draft);
    const head = makeEl('div', 'pr-head');
    const brand = makeEl('div', 'pr-brand');
    brand.appendChild(makeEl('span', 'pr-mark', 'P'));
    const bt = makeEl('div');
    bt.appendChild(makeEl('strong', '', T('Özel Sağlık Hastanesi')));
    bt.appendChild(makeEl('span', '', T('HBYS · Poliklinik Ön Anamnez Raporu')));
    brand.appendChild(bt);
    head.appendChild(brand);
    const hr = makeEl('div', 'pr-head-right');
    hr.appendChild(makeEl('strong', '', T('Rapor No: {id}', { id: r.id })));
    hr.appendChild(makeEl('span', '', T('Oluşturma: {date}', { date: formatDate(new Date()) + ' ' + formatTime(new Date()) })));
    head.appendChild(hr);
    root.appendChild(head);
    if (draft) {
      root.appendChild(makeEl('div', 'pr-draft', T('TASLAK — Bu rapor hekim onayından önce oluşturulmuştur; imzalı klinik kayıt değildir. Hekim onayından sonra “PDF / Yazdır” ile nihai raporu alabilirsiniz.')));
    }
    root.appendChild(makeEl('h1', 'pr-title', T('Ön Anamnez ve Muayene Özeti — {spec}', { spec: loc.label })));

    const grid = makeEl('div', 'pr-grid');
    [
      [T('Hasta'), T('M. K. · 48 yaş')], [T('Klinik'), loc.clinic], [T('Branş'), loc.label],
      [T('Kayıt No'), r.id], [T('Geliş'), formatTime(r.receivedAt)], [T('Form dili'), I18n.LANG_META[r.sourceLang].name],
      [T('Ön triyaj'), r.triage.label + ' · ' + r.triage.title + ' (' + r.triage.score + '/100)'], [T('Hekim'), PATIENT.clinician],
      [T('Durum'), draft ? T('Taslak — hekim onayı bekliyor') : T('Onaylandı ve kilitlendi')]
    ].forEach(function (pair) {
      const cell = makeEl('div');
      cell.appendChild(makeEl('span', '', pair[0]));
      cell.appendChild(makeEl('strong', '', pair[1]));
      grid.appendChild(cell);
    });
    root.appendChild(grid);

    const printFlags = r.clinicalFlags.map(function (f) { return f.title + ': ' + f.detail; });
    if (r.answers.painScore !== null && r.answers.painScore !== undefined) printFlags.push(T('Ağrı şiddeti: {v}/10', { v: r.answers.painScore }));
    Core.describeVitals(r.answers.vitals, lang).forEach(function (line) { printFlags.push(T('Hasta beyanı ölçüm: {v}', { v: line })); });
    Core.analyzeVitals(r.answers.vitals, lang).forEach(function (f) { printFlags.push(f.title + ': ' + f.detail); });
    if (r.answers.adaptive && r.answers.adaptive.answer) {
      const aq = Core.getAdaptiveQuestion(r.answers, r.specialty);
      printFlags.push(T('Ek hasta yanıtı: {q} → {a}', { q: Core.adaptiveQuestionText(lang, aq.id), a: opt(r.answers.adaptive.answer) }));
    }
    Core.describeAdditionalHistory(r.answers, r.specialty, lang).forEach(function (line) { printFlags.push(line); });
    printFlags.push(r.compareText || Core.compareWithPrevious(r.answers, r.specialty, lang));
    (r.dataWarnings || []).forEach(function (w) { printFlags.push(T('Eksik veri uyarısı: {v}', { v: w.title + ' — ' + w.detail })); });
    if (r.consent && r.consent.version) {
      const ca = new Date(r.consent.acceptedAt);
      printFlags.push(T('KVKK onayı: {v}', { v: r.consent.version + ' · ' + formatDate(ca) + ' ' + formatTime(ca) }));
    }
    if (printFlags.length) {
      const fl = makeEl('div', 'pr-flags');
      printFlags.forEach(function (line) { fl.appendChild(makeEl('span', 'pr-flag', line)); });
      root.appendChild(fl);
    }
    const noteSec = makeEl('section', 'pr-section');
    noteSec.appendChild(makeEl('h2', '', draft
      ? (r.viewMode === 'soap' ? T('SOAP Notu (Taslak) — S / O / A / P') : T('Klinik Ön Anamnez Notu (Taslak)'))
      : (r.viewMode === 'soap' ? T('Onaylı SOAP Notu (S / O / A / P)') : T('Onaylı Klinik Ön Anamnez Notu'))));
    noteSec.appendChild(makeEl('pre', 'pr-note', r.summary));
    root.appendChild(noteSec);

    if (r.triage.level === 'red') {
      const steps = Core.protocolSteps(r.specialty, lang) || [];
      const ps = makeEl('section', 'pr-section');
      ps.appendChild(makeEl('h2', '', T('Kırmızı Bayrak Protokol Kontrol Listesi')));
      const ul = makeEl('ul', 'pr-followups');
      steps.forEach(function (step, idx) {
        ul.appendChild(makeEl('li', '', (r.protocolChecks && r.protocolChecks[idx] ? '[✓] ' : '[ ] ') + step));
      });
      ps.appendChild(ul);
      root.appendChild(ps);
    }

    if (r.followUpQuestions.length) {
      const fs = makeEl('section', 'pr-section');
      fs.appendChild(makeEl('h2', '', T('Hekime Sorulması Önerilen Ek Sorular')));
      const ol = makeEl('ol', 'pr-followups');
      r.followUpQuestions.forEach(function (q) { ol.appendChild(makeEl('li', '', q)); });
      fs.appendChild(ol);
      root.appendChild(fs);
    }

    if (r.attachments.length) {
      const as = makeEl('section', 'pr-section');
      as.appendChild(makeEl('h2', '', T('Hasta Tarafından Yüklenen Belgeler')));
      const ag = makeEl('div', 'pr-attachments');
      r.attachments.forEach(function (a) {
        const d = makeEl('div', 'pr-attachment');
        const img = document.createElement('img'); img.src = a.dataUrl; img.alt = a.name;
        d.appendChild(img);
        d.appendChild(makeEl('span', '', T('{name} · Hasta yükledi, hekim incelemesi bekliyor', { name: a.name })));
        ag.appendChild(d);
      });
      as.appendChild(ag);
      root.appendChild(as);
    }

    const sign = makeEl('div', 'pr-sign');
    const s1 = makeEl('div');
    s1.appendChild(makeEl('span', '', T('Sorumlu hekim')));
    s1.appendChild(makeEl('strong', '', PATIENT.clinician + ' · ' + loc.label));
    const s2 = makeEl('div');
    s2.appendChild(makeEl('span', '', T('Onay zamanı')));
    s2.appendChild(makeEl('strong', '', state.approvedAt ? formatDate(state.approvedAt) + ' ' + formatTime(state.approvedAt) : T('Onay bekliyor')));
    sign.appendChild(s1); sign.appendChild(s2);
    root.appendChild(sign);
    root.appendChild(makeEl('p', 'pr-foot', draft
      ? T('Bu belge taslaktır; hekim onayı olmadan klinik kayıt olarak kullanılamaz. Hasta beyanı ve ön anamnez özetidir; tanı ve tedavi kararı yerine geçmez. Demo oturumunda üretilmiştir.')
      : T('Bu belge hasta beyanı ve hekim onaylı ön anamnez özetidir; tanı ve tedavi kararı yerine geçmez. Demo oturumunda üretilmiştir.')));
  }

  function exportPdf() {
    const r = state.record;
    if (!r) return;
    const approved = state.approved;
    logAudit('pdf_exported', (approved ? T('Onaylı') : T('Taslak')) + ' · ' + (r.viewMode === 'soap' ? T('SOAP görünümü') : T('Dört bölümlü not')));
    buildPrintReport(r);
    showToast(approved
      ? T('Yazdırma penceresi açıldı; hedef olarak “PDF olarak kaydet”i seçin.')
      : T('Taslak rapor hazır: yazdırma penceresinde “PDF olarak kaydet”i seçin. Onaydan sonra rapor imzalı olur.'), 'info', 5200);
    try {
      if (typeof window.print === 'function') { window.print(); return; }
    } catch (err) { /* fallback below */ }
    try {
      const w = window.open('', '_blank', 'width=900,height=1100');
      if (!w) { showToast(T('Tarayıcı yazdırmayı engelledi. Ctrl+P ile yazdırmayı deneyin.'), 'warn', 5200); return; }
      const meta = I18n.LANG_META[state.lang];
      const extraCss = '<link rel="stylesheet" href="' + window.location.origin + '/styles.css">' +
        '<style>@media screen{html,body{background:#fff!important;margin:0!important}.print-report{display:block!important;padding:16mm;max-width:190mm;margin:0 auto}}@media print{body>*:not(.print-report){display:none!important}}</style>';
      w.document.write('<!doctype html><html lang="' + state.lang + '" dir="' + meta.dir + '"><head><meta charset="utf-8"><title>' + escapeHtml(T('{id} · Ön Anamnez Raporu', { id: r.id })) + '</title>' + extraCss + '</head><body><div class="print-report" dir="' + meta.dir + '">' + el.printReport.innerHTML + '</div></body></html>');
      w.document.close();
      w.focus();
      setTimeout(function () { try { w.print(); } catch (e) { /* ignore */ } }, 450);
    } catch (err) {
      showToast(T('PDF penceresi açılamadı. Ctrl+P ile yazdırmayı deneyin.'), 'warn', 5200);
    }
  }

  function downloadFhir() {
    const r = state.record;
    if (!r) return;
    const bundle = buildFhirForRecord(r);
    const report = Core.validateFhirBundle(bundle, state.lang);
    updateFhirValidationBadge(bundle);
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/fhir+json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = r.id + '-fhir-r4.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    logAudit('fhir_exported', T('FHIR R4 Bundle (JSON) · şema doğrulaması {v}', { v: report.passed + '/' + report.total }));
    showToast(report.ok
      ? T('FHIR R4 paketi indirildi · şema doğrulaması {v} geçti.', { v: report.passed + '/' + report.total })
      : T('FHIR R4 paketi indirildi ancak şema doğrulaması eksik: {list}', { list: report.errors.join('; ') }), report.ok ? 'success' : 'warn', 3600);
  }

  /* ================= Raw responses drawer ================= */

  function rawChipList(values, styleFor) {
    const wrap = makeEl('div', 'raw-chips');
    values.forEach(function (value) {
      const cls = styleFor ? styleFor(value) : '';
      wrap.appendChild(makeEl('span', 'raw-chip' + (cls ? ' ' + cls : ''), value));
    });
    return wrap;
  }

  function addRawSection(fragment, index, label, content) {
    const section = makeEl('section', 'raw-section');
    const heading = makeEl('div', 'raw-label');
    heading.appendChild(makeEl('span', 'raw-index', String(index)));
    heading.appendChild(makeEl('span', '', label));
    section.appendChild(heading);
    section.appendChild(content);
    fragment.appendChild(section);
  }

  function displayAllergy(a) {
    const lang = state.lang;
    if (lang === 'tr') return a.allergies || '';
    if (a.allergyStatus === 'yok') return T('Bilinen alerji yok');
    if (a.allergyStatus === 'emin_degilim') return T('Emin değilim (alerji durumu doğrulanmadı)');
    if (a.allergyStatus === 'var' && (!a.allergies || a.allergies === 'Var (ayrıntı belirtilmedi)')) return T('Var (ayrıntı belirtilmedi)');
    return Core.localizePhrase(a.allergies, lang);
  }

  function openRawDrawer() {
    const r = state.record;
    if (!r) return;
    const a = r.answers;
    const loc = specL10n(r.specialty);
    const lang = state.lang;
    logAudit('raw_viewed', T('Özgün yanıtlar çekmecesi'));
    const fragment = document.createDocumentFragment();
    let index = 0;

    addRawSection(fragment, ++index, T('Ana şikayet'), rawChipList(a.chiefComplaints.map(opt)));
    if (a.painRegions.length) addRawSection(fragment, ++index, T('Ağrı bölgesi'), rawChipList(a.painRegions.map(opt)));
    addRawSection(fragment, ++index, T('Başlangıç / süre'), rawChipList([opt(a.duration)]));
    if (a.onsetMode || a.course) {
      const timeline = [];
      if (a.onsetMode) timeline.push(T('Başlangıç şekli: {v}', { v: opt(a.onsetMode) }));
      if (a.course) timeline.push(T('Seyir: {v}', { v: opt(a.course) }));
      addRawSection(fragment, ++index, T('Semptom zaman çizelgesi'), rawChipList(timeline));
    }
    addRawSection(fragment, ++index, loc.severityLabel, rawChipList([opt(a.severity)]));
    addRawSection(fragment, ++index, T('Uyarı semptomları'), rawChipList(a.redFlags.map(opt), function (v) { return v === opt(NONE) ? 'is-neutral' : 'is-warning'; }));
    if (a.painScore !== null && a.painScore !== undefined) addRawSection(fragment, ++index, T('Ağrı şiddeti'), rawChipList(['\u200E' + a.painScore + ' / 10']));
    if (a.adaptive && a.adaptive.answer) {
      const aq = Core.getAdaptiveQuestion(a, r.specialty);
      const box = makeEl('p', 'raw-free', Core.adaptiveQuestionText(lang, aq.id) + '\n→ ' + opt(a.adaptive.answer));
      addRawSection(fragment, ++index, T('Adaptif ek soru yanıtı'), box);
    }
    const vitalsParts = Core.describeVitals(a.vitals, lang);
    if (vitalsParts.length) addRawSection(fragment, ++index, T('Hasta bildirimi ölçümler'), rawChipList(vitalsParts));
    addRawSection(fragment, ++index, T('Kronik hastalıklar ve düzenli ilaçlar'), makeEl('p', 'raw-free' + (a.medicalHistory ? '' : ' is-empty'), a.medicalHistory ? Core.localizePhrase(a.medicalHistory, lang) : T('Hasta tarafından belirtilmedi.')));
    if (a.allergyStatus) {
      const statusLabel = a.allergyStatus === 'var' ? T('Var') : a.allergyStatus === 'yok' ? T('Yok') : T('Emin değilim (doğrulanmadı)');
      addRawSection(fragment, ++index, T('Alerji durumu'), rawChipList([statusLabel], function () { return a.allergyStatus === 'var' ? 'is-warning' : 'is-neutral'; }));
    }
    addRawSection(fragment, ++index, T('Bilinen alerjiler'), makeEl('p', 'raw-free' + (a.allergies ? '' : ' is-empty'), a.allergies ? displayAllergy(a) : T('Hasta tarafından belirtilmedi.')));
    if (a.allergyStatus === 'var' && (a.allergyReaction || a.allergySeverity)) {
      const reactionParts = [];
      if (a.allergyReaction) reactionParts.push(T('Reaksiyon: {v}', { v: opt(a.allergyReaction) }));
      if (a.allergySeverity) reactionParts.push(T('Şiddet: {v}', { v: opt(a.allergySeverity) }));
      addRawSection(fragment, ++index, T('Alerji reaksiyonu ve şiddeti'), rawChipList(reactionParts));
    }
    if (a.pregnancy) addRawSection(fragment, ++index, T('Hamilelik / emzirme durumu'), rawChipList([opt(a.pregnancy)]));
    if (a.recentTests.length) addRawSection(fragment, ++index, T('Son 6 ay tetkik / görüntüleme'), rawChipList(a.recentTests.map(opt).concat(a.recentTestsWhen ? [opt(a.recentTestsWhen)] : [])));
    if (a.accessibilityNeeds.length) addRawSection(fragment, ++index, T('Erişilebilirlik / refakatçi'), rawChipList(a.accessibilityNeeds.map(opt)));
    addRawSection(fragment, ++index, T('Hastanın ek notu'), makeEl('p', 'raw-free' + (a.note ? '' : ' is-empty'), a.note ? Core.localizePhrase(a.note, lang) : T('Hasta tarafından belirtilmedi.')));
    addRawSection(fragment, ++index, T('Önceki ziyaret karşılaştırması'), makeEl('p', 'raw-free', r.compareText || Core.compareWithPrevious(a, r.specialty, lang)));
    if (r.attachments.length) {
      const attWrap = makeEl('div', 'raw-chips');
      r.attachments.forEach(function (att) { attWrap.appendChild(makeEl('span', 'raw-chip', att.name)); });
      addRawSection(fragment, ++index, T('Yüklenen belgeler'), attWrap);
    }
    if (r.sourceLang !== 'tr' && r.rawAnswers) {
      const originals = [];
      if (r.rawAnswers.medicalHistory) originals.push(T('Düzenli ilaçlar / kronik hastalıklar: {v}', { v: r.rawAnswers.medicalHistory }));
      if (r.rawAnswers.allergies) originals.push(T('Alerjiler: {v}', { v: r.rawAnswers.allergies }));
      if (r.rawAnswers.note) originals.push(T('Ek not: {v}', { v: r.rawAnswers.note }));
      if (originals.length) addRawSection(fragment, ++index, T('Hastanın özgün dili ({lang})', { lang: I18n.LANG_META[r.sourceLang].name }), makeEl('p', 'raw-free', originals.join('\n')));
    }

    const meta = makeEl('div', 'raw-meta');
    const modeLabel = (r.mode === 'llm' && r.contentLang === 'tr')
      ? T('LLM · {provider}', { provider: r.providerLabel }) + ' (' + r.model + ')'
      : (r.mode !== 'llm' && r.fallbackReason ? T('Akıllı Kural Motoru (yedek)') : T('Akıllı Kural Motoru'));
    const consentAt = r.consent && r.consent.acceptedAt ? new Date(r.consent.acceptedAt) : null;
    const consentLabel = r.consent && r.consent.version
      ? r.consent.version + (consentAt ? ' · ' + formatDate(consentAt) + ' ' + formatTime(consentAt) : '')
      : T('Kayıt yok');
    [
      [T('Alındı'), formatTime(r.receivedAt) + ', ' + formatDate(r.receivedAt)],
      [T('Kayıt No'), r.id],
      [T('Form dili'), I18n.LANG_META[r.sourceLang].name],
      [T('Yapılandırma'), modeLabel],
      [T('KVKK onayı'), consentLabel],
      [T('Güncel durum'), state.approved ? T('Onaylandı ve kilitlendi {time}', { time: formatTime(state.approvedAt) }) : (r.viewMode === 'soap' ? T('SOAP görünümü · onay bekliyor') : T('Taslak · hekim onayı bekliyor'))]
    ].forEach(function (item) {
      const cell = makeEl('div');
      cell.appendChild(makeEl('span', '', item[0]));
      cell.appendChild(makeEl('strong', '', item[1]));
      meta.appendChild(cell);
    });
    fragment.appendChild(meta);

    const auditBox = makeEl('div', 'audit-box');
    auditBox.appendChild(makeEl('p', 'audit-title', T('İşlem Geçmişi (Denetim İzi)')));
    const auditList = makeEl('ul', 'audit-list');
    (r.auditTrail || []).forEach(function (ev) {
      const li = makeEl('li', '');
      const at = new Date(ev.at);
      const clock = [at.getHours(), at.getMinutes(), at.getSeconds()].map(function (n) { return String(n).padStart(2, '0'); }).join(':');
      li.appendChild(makeEl('span', 'audit-time', clock));
      const txt = makeEl('span', '', T(AUDIT_LABELS[ev.action] || ev.action) + (ev.detail ? ' — ' : ''));
      if (ev.detail) txt.appendChild(makeEl('span', 'audit-detail', ev.detail));
      li.appendChild(txt);
      auditList.appendChild(li);
    });
    auditBox.appendChild(auditList);
    fragment.appendChild(auditBox);

    const payload = {
      intake_id: r.id,
      received_at: r.receivedAt.toISOString(),
      patient: { initials: PATIENT.initials, age: PATIENT.age, clinic: loc.clinic, visit_id: PATIENT.visitId },
      specialty: r.specialty,
      source_language: r.sourceLang,
      consent: r.consent ? { version: r.consent.version, accepted_at: r.consent.acceptedAt, language: r.consent.language } : null,
      triage: { level: r.triage.level, title: r.triage.title, score: r.triage.score, reasons: r.triage.reasons },
      previous_visit_comparison: r.compareText || Core.compareWithPrevious(a, r.specialty, lang),
      data_warnings: r.dataWarnings || [],
      responses: a,
      audit_trail: (r.auditTrail || []).map(function (ev) { return { at: ev.at, action: ev.action, label: AUDIT_LABELS[ev.action] || ev.action, detail: ev.detail }; })
    };
    if (r.sourceLang !== 'tr' && r.rawAnswers) {
      payload.original_free_text = { medicalHistory: r.rawAnswers.medicalHistory, allergies: r.rawAnswers.allergies, note: r.rawAnswers.note };
    }
    if (r.attachments.length) payload.attachments = r.attachments.map(function (att) { return { id: att.id, name: att.name, type: att.type, size: att.size, demo: Boolean(att.demo) }; });
    const details = makeEl('details', 'raw-json');
    details.appendChild(makeEl('summary', '', T('Ham gönderim verisi (JSON)')));
    details.appendChild(makeEl('pre', '', JSON.stringify(payload, null, 2)));
    fragment.appendChild(details);

    updateFhirValidationBadge(buildFhirForRecord(r));
    el.rawBody.replaceChildren(fragment);
    el.rawDrawer.showModal();
    el.rawBody.scrollTop = 0;
    el.rawCloseX.focus();
  }

  /* ================= Queue drawer ================= */

  function renderQueue() {
    if (!el.queueList) return;
    const loc = specL10n();
    const currentReady = Boolean(state.record);
    const rows = QUEUE_PATIENTS.map(function (p, idx) {
      if (p.current) {
        const priority = state.record && state.record.triage ? state.record.triage.level : null;
        return {
          idx: idx, name: p.name, age: p.age, time: p.time, current: true, ready: currentReady, priority: priority,
          label: currentReady ? T('Form gönderildi · {time}', { time: formatTime(state.record.receivedAt) }) : T('Bekleniyor')
        };
      }
      return {
        idx: idx, name: p.name, age: p.age, time: p.time, current: false, ready: Boolean(p.ready), priority: p.priority || null,
        label: p.ready ? T('Form gönderildi · {time}', { time: p.noteTime }) : T('Bekleniyor')
      };
    });
    rows.sort(function (a, b) {
      const ra = a.priority ? TRIAGE_RANK[a.priority] : 3;
      const rb = b.priority ? TRIAGE_RANK[b.priority] : 3;
      if (ra !== rb) return ra - rb;
      if (a.ready !== b.ready) return a.ready ? -1 : 1;
      return a.idx - b.idx;
    });
    const readyCount = rows.filter(function (r) { return r.ready; }).length;
    const redCount = rows.filter(function (r) { return r.priority === 'red'; }).length;
    el.queueCount.textContent = readyCount + '/' + rows.length;
    el.queueSummary.replaceChildren();
    el.queueSummary.appendChild(makeEl('span', '', T('{ready} / {total} hazır · {red} kırmızı öncelikli · Sıra: Kırmızı → Sarı → Yeşil', { ready: readyCount, total: rows.length, red: redCount })));
    el.queueSummary.appendChild(makeEl('strong', '', T('Öncelikli canlı sıra')));
    el.queueList.replaceChildren();
    rows.forEach(function (row, i) {
      const item = makeEl('div', 'queue-item' + (row.current ? ' is-current' : '') + (row.priority === 'red' ? ' is-red' : ''));
      item.appendChild(makeEl('span', 'queue-num', String(i + 1)));
      const info = makeEl('div', 'queue-info');
      info.appendChild(makeEl('strong', '', T('{name} · {age} yaş{g}', { name: row.name, age: row.age, g: row.current ? T(' · Güncel hasta') : '' })));
      info.appendChild(makeEl('span', 'queue-sub', T('{clinic} · Randevu {time}', { clinic: loc.clinic, time: row.time })));
      const meta = makeEl('div', 'queue-item-meta');
      if (row.priority) {
        const prioLabel = row.priority === 'red' ? T('Kırmızı') : row.priority === 'yellow' ? T('Sarı') : T('Yeşil');
        const prio = makeEl('span', 'queue-prio', T('{label} öncelik', { label: prioLabel }));
        prio.dataset.level = row.priority;
        meta.appendChild(prio);
      }
      const waitMin = i === 0 ? 0 : i * QUEUE_WAIT_MIN;
      meta.appendChild(makeEl('span', 'queue-wait', T('Tahmini bekleme: {v}', { v: waitMin === 0 ? T('0 dk (hemen)') : T('{n} dk', { n: waitMin }) })));
      info.appendChild(meta);
      item.appendChild(info);
      const stateEl = makeEl('span', 'queue-state ' + (row.ready ? 'is-ready' : 'is-waiting'));
      stateEl.appendChild(iconSvg(row.ready ? 'i-check' : 'i-clock'));
      stateEl.appendChild(document.createTextNode(row.label));
      item.appendChild(stateEl);
      el.queueList.appendChild(item);
    });
  }

  function openQueue() {
    renderQueue();
    el.queueDrawer.showModal();
    el.queueCloseX.focus();
  }

  /* ================= ROI dialog ================= */

  function roiNumber(id, min, max, fallback) {
    const raw = String(el[id].value || '').replace(',', '.');
    let v = parseFloat(raw);
    if (!isFinite(v)) v = fallback;
    return Math.min(max, Math.max(min, v));
  }

  function renderRoiSession() {
    if (!el.roiSession) return;
    const s = state.sessionStats;
    el.roiSession.replaceChildren();
    el.roiSession.appendChild(makeEl('span', 'roi-session-label', T('Bu oturum:')));
    if (!s || !s.total) {
      el.roiSession.appendChild(makeEl('span', 'pill', T('Henüz ön anamnez yok')));
      return;
    }
    el.roiSession.appendChild(makeEl('span', 'pill', T('{n} ön anamnez', { n: s.total })));
    const lv = [['red', T('Kırmızı'), 'is-red'], ['yellow', T('Sarı'), 'is-yellow'], ['green', T('Yeşil'), 'is-green']];
    lv.forEach(function (row) {
      const pill = makeEl('span', 'pill ' + row[2], row[1] + ' ' + s[row[0]]);
      el.roiSession.appendChild(pill);
    });
    const langParts = I18n.LANGS.filter(function (l) { return s.languages[l] > 0; }).map(function (l) { return I18n.LANG_META[l].label + ' ' + s.languages[l]; });
    if (langParts.length) el.roiSession.appendChild(makeEl('span', 'pill', T('Diller: {list}', { list: langParts.join(' · ') })));
    const engParts = [];
    if (s.engines.rule) engParts.push(T('Kural {n}', { n: s.engines.rule }));
    if (s.engines.llm) engParts.push('LLM ' + s.engines.llm);
    if (s.engines.fallback) engParts.push(T('Yedek {n}', { n: s.engines.fallback }));
    if (engParts.length) el.roiSession.appendChild(makeEl('span', 'pill', T('Motor: {list}', { list: engParts.join(' · ') })));
  }

  function updateRoi() {
    renderRoiSession();
    const visits = roiNumber('roiVisits', 1, 5000, ROI_DEFAULTS.visits);
    const adoptionPct = roiNumber('roiAdoption', 0, 100, ROI_DEFAULTS.adoption);
    const days = roiNumber('roiDays', 1, 31, ROI_DEFAULTS.days);
    const examMin = roiNumber('roiExamMin', 5, 60, ROI_DEFAULTS.examMin);
    const adoption = adoptionPct / 100;
    const dailySavedMin = visits * adoption * ROI_DEFAULTS.savedMin;
    const monthlySavedMin = dailySavedMin * days;
    const monthlyHours = monthlySavedMin / 60;
    const dailyHours = dailySavedMin / 60;
    const annualHours = monthlyHours * 12;
    const extraVisits = Math.floor(monthlySavedMin / examMin);
    const nf0 = function (v) { return docNumber(v, 0); };
    const nf1 = function (v) { return docNumber(v, 1); };
    el.roiMonthlyHours.textContent = T('{v} saat', { v: nf1(monthlyHours) });
    el.roiMonthlySub.textContent = T('{v} dk/ay · {h} saat/gün', { v: nf0(monthlySavedMin), h: nf1(dailyHours) });
    el.roiExtraVisits.textContent = T('{v} muayene', { v: nf0(extraVisits) });
    el.roiDailyHours.textContent = T('{v} saat', { v: nf1(dailyHours) });
    el.roiAnnualHours.textContent = T('{v} saat', { v: nf0(annualHours) });
    el.roiBarFill.style.width = Math.min(100, Math.max(2, monthlyHours / 600 * 100)) + '%';
    el.roiBarLabel.textContent = T('{v} saat/ay', { v: nf1(monthlyHours) });
    el.roiFormula.textContent = T('Hesap: {visits} muayene/gün × %{adoption} kullanım × 3,5 dk × {days} iş günü = {monthlyMin} dk/ay ({monthlyHours} saat). Ek kapasite: {monthlyMin} dk ÷ {examMin} dk = {extra} ek muayene/ay.', { visits: nf0(visits), adoption: nf0(adoptionPct), days: nf0(days), monthlyMin: nf0(monthlySavedMin), monthlyHours: nf1(monthlyHours), examMin: nf1(examMin), extra: nf0(extraVisits) });
  }

  function openRoi() {
    updateRoi();
    el.roiDialog.showModal();
    el.roiVisits.focus();
    el.roiVisits.select();
  }

  function resetRoi() {
    el.roiVisits.value = String(ROI_DEFAULTS.visits);
    el.roiAdoption.value = String(ROI_DEFAULTS.adoption);
    el.roiDays.value = String(ROI_DEFAULTS.days);
    el.roiExamMin.value = String(ROI_DEFAULTS.examMin);
    updateRoi();
  }

  /* ================= Consent and image dialogs ================= */

  const CONSENT_KICKERS = { tr: 'Hasta bilgilendirmesi', en: 'Patient information', ar: 'معلومات للمريض' };
  const CONSENT_SUBS = { tr: 'Demo amaçlı sadeleştirilmiş bilgilendirme.', en: 'Simplified information for this demo.', ar: 'معلومات مبسطة لهذا العرض التجريبي.' };

  function openConsentDialog() {
    const L = ui();
    const kicker = el.consentDialog.querySelector('.drawer-kicker');
    const sub = el.consentDialog.querySelector('.drawer-sub');
    if (kicker) kicker.textContent = CONSENT_KICKERS[state.lang] || CONSENT_KICKERS.tr;
    if (sub) sub.textContent = CONSENT_SUBS[state.lang] || CONSENT_SUBS.tr;
    el.consentTitle.textContent = L.consent.dialogTitle;
    el.consentBody.replaceChildren();
    L.consent.dialogBody.forEach(function (paragraph) { el.consentBody.appendChild(makeEl('p', '', paragraph)); });
    if (el.consentVersionLabel) el.consentVersionLabel.textContent = 'Metin sürümü: ' + Core.CONSENT_VERSION + ' · Onay zamanı denetim izine kaydedilir.';
    el.consentCloseBtn.textContent = L.consent.close;
    el.consentCloseX.setAttribute('aria-label', L.consent.close);
    el.consentDialog.setAttribute('dir', I18n.LANG_META[state.lang].dir);
    el.consentDialog.showModal();
    el.consentCloseBtn.focus();
  }

  function openImageDialog(att) {
    el.imageDialogTitle.textContent = att.name;
    el.imageDialogImg.src = att.dataUrl;
    el.imageDialogImg.alt = att.name;
    el.imageDialog.showModal();
    el.imageCloseX.focus();
  }

  /* ================= Arrival notice, chime, sound toggle ================= */

  function updateSoundToggle() {
    const on = state.soundEnabled;
    const stateWord = T(on ? 'açık' : 'kapalı');
    el.soundToggle.setAttribute('aria-pressed', on ? 'true' : 'false');
    el.soundToggle.setAttribute('aria-label', T('Yeni hasta sesli bildirimi {state}', { state: stateWord }));
    el.soundToggle.title = T('Yeni hasta sesli bildirimi: {state}', { state: stateWord });
    el.soundToggleIcon.setAttribute('href', on ? '#i-volume' : '#i-volume-off');
  }

  function toggleSound() {
    state.soundEnabled = !state.soundEnabled;
    updateSoundToggle();
    showToast(T(state.soundEnabled ? 'Yeni hasta sesli bildirimi açıldı.' : 'Yeni hasta sesli bildirimi kapatıldı.'), 'info', 2200);
  }

  function playArrivalChime() {
    if (!state.soundEnabled) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime + 0.02;
      [[880, 0, 0.16], [1174.66, 0.12, 0.24]].forEach(function (tone) {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = 'sine'; osc.frequency.value = tone[0];
        gain.gain.setValueAtTime(0.0001, now + tone[1]);
        gain.gain.exponentialRampToValueAtTime(0.05, now + tone[1] + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + tone[1] + tone[2]);
        osc.connect(gain); gain.connect(audioCtx.destination);
        osc.start(now + tone[1]); osc.stop(now + tone[1] + tone[2] + 0.02);
      });
    } catch (err) { /* audio is best-effort */ }
  }

  function hideArrivalNotice() {
    if (state.arrivalTimer) { clearTimeout(state.arrivalTimer); state.arrivalTimer = null; }
    if (state.highlightTimer) { clearTimeout(state.highlightTimer); state.highlightTimer = null; }
    el.arrivalNotice.hidden = true;
    el.noteCard.classList.remove('just-arrived');
  }

  function announceArrival() {
    hideArrivalNotice();
    el.arrivalNoticeText.textContent = T('Yeni hasta ön anamnezi geldi · M. K. ({spec})', { spec: specL10n().label });
    el.arrivalNotice.hidden = false;
    const anim = el.arrivalNotice.firstElementChild;
    void anim.offsetWidth;
    el.arrivalNotice.style.animation = 'none';
    void el.arrivalNotice.offsetWidth;
    el.arrivalNotice.style.animation = '';
    el.noteCard.classList.remove('just-arrived');
    void el.noteCard.offsetWidth;
    el.noteCard.classList.add('just-arrived');
    playArrivalChime();
    state.arrivalTimer = setTimeout(function () { el.arrivalNotice.hidden = true; state.arrivalTimer = null; }, 2600);
    state.highlightTimer = setTimeout(function () { el.noteCard.classList.remove('just-arrived'); state.highlightTimer = null; }, 2100);
  }

  /* ================= Demo, submit, reset ================= */

  function runDemoScenario() {
    if (state.loading) return;
    const list = SCENARIOS[state.specialty] || [];
    const idx = (state.scenarioIndex[state.specialty] || 0) % list.length;
    const scenario = list[idx];
    state.scenarioIndex[state.specialty] = (idx + 1) % list.length;
    updateScenarioCounter();
    stopVoice(false);
    state.answers = I18n.localizeScenarioAnswers(scenario.answers, state.lang);
    state.attachments = (scenario.attachments || []).map(function (kind) { return kind === 'demo-ekg' ? createDemoEkgAttachment() : null; }).filter(Boolean);
    state.consent = true;
    state.consentAt = new Date().toISOString();
    state.consentVersion = Core.CONSENT_VERSION;
    state.noticeDismissed = true;
    state.step = currentSteps().length - 1;
    state.view = 'form';
    state.loading = false;
    state.record = null;
    state.approved = false;
    renderPhone();
    submitIntake();
  }

  async function submitIntake() {
    const L = ui();
    if (!state.consent) {
      showToast(L.consent.required, 'warn');
      return;
    }
    const sourceLang = state.lang;
    const rawAnswers = clone(state.answers);
    const doctorAnswers = I18n.prepareAnswersForDoctor(state.answers, sourceLang);
    const specialty = state.specialty;
    const validation = Core.validateAnswers(doctorAnswers, specialty);
    if (!validation.ok) return;
    const answers = validation.answers;
    const consentSnapshot = {
      version: state.consentVersion || Core.CONSENT_VERSION,
      acceptedAt: state.consentAt || new Date().toISOString(),
      language: sourceLang
    };

    state.loading = true;
    state.record = null;
    state.approved = false;
    state.approvedAt = null;
    state.requestSeq += 1;
    const seq = state.requestSeq;
    const focusWasInPhone = el.phoneBody.contains(document.activeElement) || el.phoneFooter.contains(document.activeElement);
    stopVoice(false);
    hideArrivalNotice();

    el.demoBtn.disabled = true;
    el.emptyDemoBtn.disabled = true;
    renderPhone();
    renderEmrLoading(answers);

    let result = null;
    let serviceError = null;

    try {
      const response = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: answers, specialty: specialty, lang: sourceLang })
      });
      if (response.ok) {
        const data = await response.json();
        if (data && data.ok === true && typeof data.summary === 'string' && data.fields && typeof data.fields === 'object' && I18n.normalizeLang(data.lang) === sourceLang) result = data;
        else serviceError = T('Özetleme servisi beklenmeyen bir yanıt döndürdü.');
      } else {
        serviceError = T('Özetleme servisi HTTP {n} döndürdü.', { n: response.status });
      }
    } catch (err) {
      serviceError = T('Özetleme servisine ulaşılamadı.');
    }

    if (seq !== state.requestSeq) return;

    const spec = Core.getSpecialty(specialty);
    const locSpec = Core.localizedSpecialty(spec.id, sourceLang);
    if (!result) {
      // Client-side safety net: even if the Node server is down, the demo still completes.
      const fields = Core.ruleBasedFields(answers, spec.id, sourceLang);
      result = {
        mode: 'rule', fields: fields, summary: Core.renderSummary(fields, spec.id, sourceLang), elapsedMs: 0,
        provider: null, providerLabel: null, model: null, fallbackReason: null, serviceError: serviceError || null
      };
    }

    const warnings = Core.getWarningSymptoms(answers, spec.id);
    const triage = Core.computeTriage(answers, spec.id, sourceLang);
    const analysis = Core.analyzeClinicalFlags(answers, spec.id, sourceLang);
    const followUp = Array.isArray(result.followUpQuestions) && result.followUpQuestions.length
      ? result.followUpQuestions : Core.generateFollowUpQuestions(answers, spec.id, sourceLang);
    const isLlm = result.mode === 'llm';

    state.loading = false;
    state.view = 'success';
    const receivedDate = new Date();
    const nowIso = receivedDate.toISOString();
    const engineDetail = isLlm ? 'LLM · ' + result.providerLabel : (result.fallbackReason ? T('Akıllı Kural Motoru (yedek)') : T('Akıllı Kural Motoru'));
    state.record = {
      id: makeIntakeId(),
      receivedAt: receivedDate,
      specialty: spec.id,
      answers: clone(answers),
      rawAnswers: rawAnswers,
      sourceLang: sourceLang,
      contentLang: sourceLang,
      edited: false,
      consent: clone(consentSnapshot),
      summary: result.summary,
      baseSummary: result.summary,
      originalSummary: result.summary,
      ruleSummary: Core.ruleBasedSummary(answers, spec.id, sourceLang),
      viewMode: 'summary',
      fields: result.fields,
      mode: isLlm ? 'llm' : 'rule',
      provider: result.provider || null,
      providerLabel: result.providerLabel || null,
      model: result.model || null,
      elapsedMs: Number(result.elapsedMs) || 0,
      fallbackReason: isLlm ? null : (result.fallbackReason || null),
      llmSummary: isLlm ? result.summary : null,
      llmFields: isLlm ? clone(result.fields) : null,
      llmFollowUps: isLlm ? followUp : null,
      warningSymptoms: warnings,
      triage: triage,
      clinicalFlags: analysis.flags,
      dataWarnings: Core.getMissingData(answers, spec.id, sourceLang),
      compareText: Core.compareWithPrevious(answers, spec.id, sourceLang),
      protocolChecks: (Core.protocolSteps(spec.id, sourceLang) || []).map(function () { return false; }),
      followUpQuestions: followUp,
      attachments: clone(state.attachments),
      auditTrail: [
        { at: consentSnapshot.acceptedAt, action: 'consent_accepted', detail: consentSnapshot.version + ' · ' + I18n.LANG_META[consentSnapshot.language].name },
        { at: nowIso, action: 'intake_received', detail: I18n.LANG_META[sourceLang].name + ' · ' + locSpec.label },
        { at: nowIso, action: 'structured', detail: engineDetail + (result.serviceError ? ' · ' + result.serviceError : '') }
      ]
    };
    state.sessionStats.total += 1;
    state.sessionStats[triage.level] = (state.sessionStats[triage.level] || 0) + 1;
    state.sessionStats.languages[sourceLang] = (state.sessionStats.languages[sourceLang] || 0) + 1;
    state.sessionStats.engines[isLlm ? 'llm' : (result.fallbackReason ? 'fallback' : 'rule')] += 1;

    el.demoBtn.disabled = false;
    el.emptyDemoBtn.disabled = false;
    renderPhone({ focusTitle: focusWasInPhone });
    if (state.lang !== state.record.contentLang) rerenderRecordForLang();
    renderEmrRecord();
    announceArrival();
  }

  function resetAll() {
    state.requestSeq += 1;
    state.loading = false;
    state.view = 'form';
    state.step = 0;
    state.answers = emptyAnswers();
    state.attachments = [];
    state.consent = false;
    state.consentAt = null;
    state.consentVersion = Core.CONSENT_VERSION;
    state.noticeDismissed = false;
    state.scenarioIndex = { cardiology: 0, orthopedics: 0, ent: 0, internal: 0 };
    state.record = null;
    state.approved = false;
    state.approvedAt = null;
    stopVoice(false);
    hideArrivalNotice();
    ['rawDrawer', 'queueDrawer', 'consentDialog', 'imageDialog', 'diffDialog', 'compareAiDialog'].forEach(function (id) { if (el[id] && el[id].open) el[id].close(); });
    el.demoBtn.disabled = false;
    el.emptyDemoBtn.disabled = false;
    el.phoneBody.inert = false;
    if (el.specialtySelect.value !== state.specialty) el.specialtySelect.value = state.specialty;
    updateScenarioCounter();
    applyPhoneDir();
    updateLangSwitch();
    applySpecialtyChrome();
    renderPhone();
    renderEmrEmpty();
  }

  /* ================= Dialogs and init ================= */

  function wireDialog(dialog, closeEls, onClose) {
    closeEls.forEach(function (node) { if (node) node.addEventListener('click', function () { dialog.close(); }); });
    dialog.addEventListener('click', function (event) { if (event.target === dialog) dialog.close(); });
    if (onClose) dialog.addEventListener('close', onClose);
  }

  function cacheElements() {
    [
      'specialtySelect',
      'demoBtn', 'scenarioCount', 'roiBtn', 'themeBtn', 'themeBtnIcon', 'resetBtn', 'langSwitch', 'phoneScreen', 'phoneClinicChip',
      'phoneProgress', 'progressLabel', 'progressPct', 'progressTrack', 'progressFill', 'phoneBody', 'phoneFooter',
      'emrBar', 'queueBtn', 'queueCount', 'emrCrumbClinic', 'soundToggle', 'soundToggleIcon', 'emrUserDept',
      'arrivalNotice', 'arrivalNoticeText', 'emrScroll', 'patientCard', 'intakeStatus', 'intakeStatusText',
      'triageBadge', 'patientClinicMeta', 'vitalsLine', 'compareLine', 'alertSlot', 'clinicalFlags', 'missingData', 'noteCard', 'noteVitals', 'noteTitle', 'engineBadge',
      'engineBadgeIcon', 'engineBadgeText', 'copyBtn', 'fallbackNotice', 'approveNotice', 'approveNoticeText', 'editorWrap',
      'editorEmpty', 'editorLoading', 'loadingSubtext', 'summaryEditor', 'noteMetaLeft', 'noteMetaRight', 'diffBtn', 'compareAiBtn',
      'approveBtn', 'approveBtnIcon', 'approveBtnText', 'rawBtn', 'soapBtn', 'soapBtnText', 'exportBtn',
      'insightGrid', 'protocolCard', 'protocolList', 'protocolProgress', 'followUpCard', 'followUpList', 'attachmentsCard', 'attachmentsList',
      'wfStepForm', 'wfStepAi', 'wfStepSign', 'wfForm', 'wfAi', 'wfSign',
      'rawDrawer', 'rawBody', 'rawCloseX', 'rawCloseBtn', 'fhirBtn', 'fhirValidation', 'queueDrawer', 'queueSummary', 'queueList', 'queueCloseX', 'queueCloseBtn',
      'roiDialog', 'roiVisits', 'roiAdoption', 'roiDays', 'roiExamMin', 'roiMonthlyHours', 'roiMonthlySub',
      'roiExtraVisits', 'roiDailyHours', 'roiAnnualHours', 'roiBarFill', 'roiBarLabel', 'roiFormula', 'roiReset', 'roiSession',
      'roiCloseX', 'roiCloseBtn', 'consentDialog', 'consentTitle', 'consentBody', 'consentVersionLabel', 'consentCloseX', 'consentCloseBtn',
      'imageDialog', 'imageDialogTitle', 'imageDialogImg', 'imageCloseX', 'imageCloseBtn', 'reportFileInput',
      'triageDialog', 'triageBody', 'triageCloseX', 'triageCloseBtn', 'diffDialog', 'diffSummary', 'diffBody', 'diffCloseX', 'diffCloseBtn',
      'compareAiDialog', 'compareAiBody', 'compareAiCloseX', 'compareAiCloseBtn', 'printReport', 'toast', 'emptyDemoBtn'
    ].forEach(function (id) { el[id] = document.getElementById(id); });
  }

  function init() {
    cacheElements();
    state = {
      lang: 'tr',
      specialty: 'cardiology',
      sessionStats: { total: 0, red: 0, yellow: 0, green: 0, languages: { tr: 0, en: 0, ar: 0 }, engines: { rule: 0, llm: 0, fallback: 0 } },
      step: 0,
      answers: emptyAnswers(),
      attachments: [],
      consent: false,
      consentAt: null,
      consentVersion: Core.CONSENT_VERSION,
      noticeDismissed: false,
      view: 'form',
      loading: false,
      record: null,
      approved: false,
      approvedAt: null,
      scenarioIndex: { cardiology: 0, orthopedics: 0, ent: 0, internal: 0 },
      requestSeq: 0,
      toastTimer: null,
      arrivalTimer: null,
      highlightTimer: null,
      soundEnabled: true,
      theme: 'light',
      voice: { recognizer: null, active: false, targetId: null, baseText: '', finalText: '' }
    };
    applyTheme(readStoredTheme() || 'light');

    el.phoneBody.addEventListener('click', onPhoneBodyClick);
    el.phoneBody.addEventListener('input', onPhoneBodyInput);
    el.phoneBody.addEventListener('change', onPhoneBodyInput);
    el.phoneBody.addEventListener('keydown', onPhoneBodyKeydown);
    el.phoneFooter.addEventListener('click', onPhoneFooterClick);
    el.phoneFooter.addEventListener('input', onPhoneBodyInput);
    el.phoneFooter.addEventListener('change', onPhoneBodyInput);

    el.langSwitch.addEventListener('click', function (event) {
      const btn = event.target.closest('button[data-lang]');
      if (btn) setLanguage(btn.dataset.lang);
    });
    el.specialtySelect.addEventListener('change', onSpecialtyChange);
    el.demoBtn.addEventListener('click', runDemoScenario);
    el.emptyDemoBtn.addEventListener('click', runDemoScenario);
    el.resetBtn.addEventListener('click', resetAll);
    el.themeBtn.addEventListener('click', toggleTheme);
    el.roiBtn.addEventListener('click', openRoi);
    el.queueBtn.addEventListener('click', openQueue);
    el.soundToggle.addEventListener('click', toggleSound);

    el.approveBtn.addEventListener('click', approveRecord);
    el.rawBtn.addEventListener('click', openRawDrawer);
    el.copyBtn.addEventListener('click', copyNote);
    el.soapBtn.addEventListener('click', toggleSoap);
    el.exportBtn.addEventListener('click', exportPdf);
    el.fhirBtn.addEventListener('click', downloadFhir);
    el.triageBadge.addEventListener('click', openTriageDialog);
    el.diffBtn.addEventListener('click', openDiffDialog);
    el.compareAiBtn.addEventListener('click', openCompareAiDialog);
    el.protocolList.addEventListener('change', function (event) {
      const box = event.target.closest('input[data-protocol-index]');
      const r = state.record;
      if (!box || !r || !Array.isArray(r.protocolChecks)) return;
      const idx = Number(box.dataset.protocolIndex);
      if (idx < 0 || idx >= r.protocolChecks.length) return;
      r.protocolChecks[idx] = box.checked;
      const steps = Core.protocolSteps(r.specialty, state.lang) || [];
      const done = r.protocolChecks.filter(Boolean).length;
      logAudit('protocol_step', (box.checked ? T('Tamamlandı') : T('Geri alındı')) + ' · ' + (done + '/' + steps.length) + ' · ' + (steps[idx] || ''));
      updateProtocolChecks();
    });
    el.summaryEditor.addEventListener('input', onEditorInput);
    el.attachmentsList.addEventListener('click', function (event) {
      const tile = event.target.closest('[data-att-index]');
      if (!tile || !state.record) return;
      const att = state.record.attachments[Number(tile.dataset.attIndex)];
      if (att) openImageDialog(att);
    });
    el.clinicalFlags.addEventListener('click', function (event) {
      const tile = event.target.closest('.flag-attach');
      if (!tile || !state.record) return;
      const att = state.record.attachments[Number(tile.dataset.attIndex)];
      if (att) openImageDialog(att);
    });
    el.reportFileInput.addEventListener('change', onReportFileChange);

    wireDialog(el.rawDrawer, [el.rawCloseX, el.rawCloseBtn], function () {
      if (state.record && !el.rawBtn.disabled) el.rawBtn.focus({ preventScroll: true });
    });
    wireDialog(el.queueDrawer, [el.queueCloseX, el.queueCloseBtn]);
    wireDialog(el.roiDialog, [el.roiCloseX, el.roiCloseBtn]);
    [el.roiVisits, el.roiAdoption, el.roiDays, el.roiExamMin].forEach(function (input) { input.addEventListener('input', updateRoi); });
    el.roiReset.addEventListener('click', resetRoi);
    wireDialog(el.consentDialog, [el.consentCloseX, el.consentCloseBtn]);
    wireDialog(el.imageDialog, [el.imageCloseX, el.imageCloseBtn]);
    wireDialog(el.triageDialog, [el.triageCloseX, el.triageCloseBtn]);
    wireDialog(el.diffDialog, [el.diffCloseX, el.diffCloseBtn]);
    wireDialog(el.compareAiDialog, [el.compareAiCloseX, el.compareAiCloseBtn]);

    collectDocStatic();
    updateLangSwitch();
    applyPhoneDir();
    updateScenarioCounter();
    applyDocLanguage();
    renderPhone();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
