'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../public/core.js');

const RED_FLAG_CASE = {
  chiefComplaints: ['Nefes darlığı', 'Göğüs sıkışması'],
  duration: 'Bugün başladı',
  severity: 'Dinlenirken de devam ediyor',
  redFlags: ['Sol kola/çeneye yayılan ağrı', 'Soğuk terleme'],
  painRegions: ['Göğüs / göğüs kemiği', 'Sol kol'],
  medicalHistory: 'Hipertansiyon, Ramipril 5 mg',
  allergies: 'Penisilin alerjisi',
  note: 'Göğüs sıkışmam yaklaşık iki saat önce market poşetlerini merdiven çıkarırken başladı. Şu an oturuyorum ama hâlâ devam ediyor; içim ürperiyor ve terliyorum.'
};

const CALM_CASE = {
  chiefComplaints: ['Çarpıntı'],
  duration: '2–3 gün önce',
  severity: 'Yalnızca eforla ortaya çıkıyor',
  redFlags: ['Hiçbiri'],
  painRegions: [],
  medicalHistory: '',
  allergies: '',
  note: ''
};

const ORTHO_CASE = {
  chiefComplaints: ['Diz ağrısı'],
  duration: 'Bugün başladı',
  severity: 'Hareketle/kalkarken kötüleşiyor',
  redFlags: ['Ayakta duramama / yük verememe'],
  painRegions: ['Diz'],
  medicalHistory: 'Osteoporoz, D vitamini 1000 IU',
  allergies: 'Bilinen alerji yok',
  note: 'Bu sabah merdiven inerken dizim burkuldu ve üzerine basamıyorum.'
};

const ANTICOAG_CASE = {
  chiefComplaints: ['Karın ağrısı', 'Bulantı / kusma'],
  duration: 'Bugün başladı',
  severity: 'Dinlenirken de devam ediyor',
  redFlags: ['Hiçbiri'],
  painRegions: ['Karın / mide'],
  medicalHistory: 'Kan sulandırıcı kullanıyorum (Varfarin 5 mg), Hipertansiyon, Ramipril 5 mg',
  allergies: '',
  note: 'Sabah başlayan karın ağrım var ve iki kez kustum.'
};

function validDraft(answers, specialty) {
  const spec = core.getSpecialty(specialty);
  const a = core.sanitizeAnswers(answers, spec.id);
  const warnings = core.getWarningSymptoms(a, spec.id);
  return {
    chief_complaint_duration: 'Ana şikayet: ' + a.chiefComplaints.join('; ') + '.' + (a.painRegions.length ? '\nBölge: ' + a.painRegions.join('; ') + '.' : '') + '\nBaşlangıç / süre: ' + a.duration + '.',
    history_summary: spec.severityLabel + ': ' + a.severity + '.\nHastanın ek notu: ' + (a.note ? '"' + a.note + '"' : 'Hasta tarafından belirtilmedi.'),
    medical_history_medications: (a.medicalHistory ? 'Kronik hastalıklar ve düzenli ilaçlar (hasta beyanı): ' + a.medicalHistory + '.' : 'Kronik hastalıklar ve düzenli ilaçlar: Hasta tarafından belirtilmedi.') + '\n' + (a.allergies ? 'Bilinen alerjiler (hasta beyanı): ' + a.allergies + '.' : 'Bilinen alerjiler: Hasta tarafından belirtilmedi.'),
    warning_symptoms: warnings.length ? 'Hasta tarafından bildirilen uyarı semptomları: ' + warnings.join('; ') + '.' : 'Hasta tarafından bildirilen uyarı semptomları: Hasta tarafından belirtilmedi.'
  };
}

test('cardiology options keep the four-step clinical flow in Turkish', function () {
  assert.deepEqual(core.OPTIONS.chiefComplaints, ['Nefes darlığı', 'Göğüs sıkışması', 'Çarpıntı', 'Baş dönmesi', 'Yorgunluk']);
  assert.deepEqual(core.OPTIONS.durations, ['Bugün başladı', '2–3 gün önce', '1 haftadan uzun süredir']);
  assert.deepEqual(core.OPTIONS.severities, ['Dinlenirken de devam ediyor', 'Merdiven/yokuş çıkarken kötüleşiyor', 'Yalnızca eforla ortaya çıkıyor']);
  assert.deepEqual(core.OPTIONS.redFlags, ['Sol kola/çeneye yayılan ağrı', 'Soğuk terleme', 'Bayılacak gibi olma hissi', 'Hiçbiri']);
  assert.deepEqual(Object.values(core.HEADERS), ['ANA ŞİKAYET VE SÜRE', 'ÖYKÜ ÖZETİ', 'TIBBİ GEÇMİŞ VE İLAÇLAR', 'İLİŞKİLİ UYARI SEMPTOMLARI']);
  assert.equal(core.BODY_REGIONS.length, 11);
});

test('specialty engine exposes four branches with their own questions and summary headers', function () {
  assert.deepEqual(core.SPECIALTY_IDS, ['cardiology', 'orthopedics', 'ent', 'internal']);
  assert.deepEqual(core.SPECIALTIES.orthopedics.options.chiefComplaints, ['Diz ağrısı', 'Bel/sırt ağrısı', 'Omuz ağrısı', 'Ayak bileği burkulması', 'Eklem sertliği']);
  assert.deepEqual(core.SPECIALTIES.ent.options.redFlags, ['Nefes almada zorlanma', 'Yutamama / tükürüğünü yutamama', 'Yüzde veya dudakta şişlik', 'Hiçbiri']);
  assert.deepEqual(core.SPECIALTIES.internal.options.chiefComplaints, ['Karın ağrısı', 'Bulantı / kusma', 'İshal', 'Ateş', 'Halsizlik']);
  assert.equal(core.getSpecialty('orthopedics').headers.warning, 'KAS-İSKELET UYARI SEMPTOMLARI');
  assert.equal(core.getSpecialty('ent').severityLabel, 'Şiddet / tetikleyici ilişkisi');
  assert.equal(core.getSpecialty('bilinmeyen').id, 'cardiology');
  assert.equal(core.validateAnswers(CALM_CASE, 'orthopedics').ok, false);
  assert.equal(core.validateAnswers(ORTHO_CASE, 'orthopedics').ok, true);
  const orthoSummary = core.ruleBasedSummary(ORTHO_CASE, 'orthopedics');
  assert.ok(orthoSummary.includes('KAS-İSKELET UYARI SEMPTOMLARI'));
  assert.ok(orthoSummary.includes('Şiddet / hareket ilişkisi: Hareketle/kalkarken kötüleşiyor.'));
  assert.ok(orthoSummary.includes('Bölge: Diz.'));
  assert.ok(orthoSummary.includes('Hasta tarafından bildirilen uyarı semptomları: Ayakta duramama / yük verememe.'));
  const entSummary = core.ruleBasedSummary({ chiefComplaints: ['Boğaz ağrısı'], duration: '2–3 gün önce', severity: 'Yutkunma/çiğneme ile kötüleşiyor', redFlags: ['Hiçbiri'], medicalHistory: '', allergies: '', note: '' }, 'ent');
  assert.ok(entSummary.includes('HAVA YOLU VE YUTMA UYARI SEMPTOMLARI'));
});

test('sanitizeAnswers keeps only allowed values, caps free text, and never lets Hiçbiri hide a warning symptom', function () {
  const dirty = {
    chiefComplaints: ['Göğüs sıkışması', 'Uydurma semptom', 'Göğüs sıkışması', 42],
    duration: 'Doğduğundan beri',
    severity: 'Yalnızca eforla ortaya çıkıyor',
    redFlags: ['Hiçbiri', 'Soğuk terleme', 'Sahte bayrak'],
    painRegions: ['Sol kol', 'Olmayan bölge'],
    medicalHistory: '  Hipertansiyon,   Ramipril 5 mg  ' + 'x'.repeat(400),
    allergies: '  Penisilin  ' + 'y'.repeat(300),
    note: 123
  };
  const clean = core.sanitizeAnswers(dirty);
  assert.deepEqual(clean.chiefComplaints, ['Göğüs sıkışması']);
  assert.equal(clean.duration, '');
  assert.equal(clean.severity, 'Yalnızca eforla ortaya çıkıyor');
  assert.deepEqual(clean.redFlags, ['Soğuk terleme']);
  assert.deepEqual(clean.painRegions, ['Sol kol']);
  assert.equal(clean.medicalHistory.length, core.LIMITS.medicalHistory);
  assert.ok(clean.medicalHistory.startsWith('Hipertansiyon, Ramipril 5 mg'));
  assert.equal(clean.allergies.length, core.LIMITS.allergies);
  assert.equal(clean.note, '');
  const extras = core.sanitizeAnswers({ chiefComplaints: ['Göğüs sıkışması'], redFlags: ['Hiçbiri'], painScore: '7', adaptive: { questionId: 'cardio-resp', answer: 'Nefes almakla artıyor' }, vitals: { temp: '36,8', hr: 999, sbp: 120, dbp: '', spo2: 'abc' } });
  assert.equal(extras.painScore, 7);
  assert.deepEqual(extras.adaptive, { questionId: 'cardio-resp', answer: 'Nefes almakla artıyor' });
  assert.deepEqual(extras.vitals, { temp: 36.8, hr: null, sbp: 120, dbp: null, spo2: null, height: null, weight: null, bloodType: null });
  const staleAdaptive = core.sanitizeAnswers({ chiefComplaints: ['Çarpıntı'], redFlags: ['Hiçbiri'], adaptive: { questionId: 'cardio-resp', answer: 'Değişmiyor' }, painScore: 11 });
  assert.equal(staleAdaptive.adaptive.questionId, 'cardio-palp');
  assert.equal(staleAdaptive.adaptive.answer, '');
  assert.equal(staleAdaptive.painScore, null);
  assert.deepEqual(core.sanitizeAnswers(null), {
    chiefComplaints: [], duration: '', severity: '', redFlags: [], painRegions: [], painScore: null,
    adaptive: { questionId: 'cardio-general', answer: '' },
    vitals: { temp: null, hr: null, sbp: null, dbp: null, spo2: null, height: null, weight: null, bloodType: null },
    medicalHistory: '', allergies: '', allergyStatus: '', allergyReaction: '', allergySeverity: '',
    pregnancy: '', recentTests: [], recentTestsWhen: '', onsetMode: '', course: '', accessibilityNeeds: [], note: ''
  });
});

test('adaptive question depends on branch, selected complaints and red flags without diagnosing', function () {
  assert.equal(core.getAdaptiveQuestion({ chiefComplaints: ['Göğüs sıkışması'], redFlags: ['Hiçbiri'] }, 'cardiology').id, 'cardio-resp');
  assert.equal(core.getAdaptiveQuestion({ chiefComplaints: ['Çarpıntı'], redFlags: ['Hiçbiri'] }, 'cardiology').id, 'cardio-palp');
  assert.equal(core.getAdaptiveQuestion({ chiefComplaints: ['Baş dönmesi'], redFlags: ['Hiçbiri'] }, 'cardiology').id, 'cardio-dizzy');
  assert.equal(core.getAdaptiveQuestion({ chiefComplaints: ['Diz ağrısı'], redFlags: ['Hiçbiri'] }, 'orthopedics').id, 'ortho-knee');
  assert.equal(core.getAdaptiveQuestion({ chiefComplaints: ['Boğaz ağrısı'], redFlags: ['Hiçbiri'] }, 'ent').id, 'ent-throat');
  assert.equal(core.getAdaptiveQuestion({ chiefComplaints: ['Boğaz ağrısı'], redFlags: ['Nefes almada zorlanma'] }, 'ent').id, 'ent-progress');
  assert.equal(core.getAdaptiveQuestion({ chiefComplaints: ['Bulantı / kusma'], redFlags: ['Hiçbiri'] }, 'internal').id, 'int-fluid');
  assert.equal(core.getAdaptiveQuestion({ chiefComplaints: ['Ateş'], redFlags: ['Hiçbiri'] }, 'internal').id, 'int-fever');
  Object.keys(core.ADAPTIVE_QUESTIONS).forEach(function (id) {
    const q = core.ADAPTIVE_QUESTIONS[id];
    assert.ok(q.question.endsWith('?'));
    assert.ok(q.options.length >= 2);
    assert.ok(!/(tanı|öner|tedavi|reçete)/i.test(q.question), q.question);
  });
});

test('patient-reported vitals produce measurement flags without changing triage rules', function () {
  const flags = core.analyzeVitals({ temp: 38.6, hr: 124, sbp: 184, dbp: 70, spo2: 91 });
  const ids = flags.map(function (f) { return f.id; });
  assert.ok(ids.indexOf('vital-temp') >= 0 && ids.indexOf('vital-hr-high') >= 0 && ids.indexOf('vital-bp-high') >= 0 && ids.indexOf('vital-spo2') >= 0);
  flags.forEach(function (f) { assert.ok(/Hasta beyanı/.test(f.detail) && /doğrula/.test(f.detail), f.detail); });
  assert.equal(core.analyzeVitals({ temp: 36.6, hr: 78, sbp: 118, dbp: 76, spo2: 98 }).length, 0);
  assert.equal(core.analyzeVitals({ hr: 300, sbp: 20 }).length, 0, 'out-of-range values are discarded');
  assert.equal(core.computeTriage({ chiefComplaints: ['Çarpıntı'], duration: '2–3 gün önce', severity: 'Yalnızca eforla ortaya çıkıyor', redFlags: ['Hiçbiri'], vitals: { spo2: 88 } }).level, 'green');
});

test('height, weight and blood type are sanitized, described, and exported to FHIR', function () {
  const v = core.sanitizeVitals({ height: '176', weight: '84,5', bloodType: 'A Rh(+)', temp: 36.8 });
  assert.equal(v.height, 176);
  assert.equal(v.weight, 84.5);
  assert.equal(v.bloodType, 'A Rh(+)');
  assert.equal(core.sanitizeVitals({ height: 20 }).height, null);
  assert.equal(core.sanitizeVitals({ weight: 900 }).weight, null);
  assert.equal(core.sanitizeVitals({ bloodType: 'Z Rh(+)' }).bloodType, null);
  assert.deepEqual(core.describeVitals(v), ['Boy 176 cm', 'Kilo 84,5 kg', 'Kan grubu A Rh(+)', 'Ateş 36,8 °C']);
  const answers = Object.assign({}, RED_FLAG_CASE, { vitals: { height: 176, weight: 84.5, bloodType: 'A Rh(+)' } });
  const bundle = core.buildFhirBundle({ id: 'INT-1234', answers: answers, specialty: 'cardiology', receivedAt: '2026-12-19T10:00:00.000Z', sourceLang: 'tr' });
  const loinc = bundle.entry.filter(function (e) { return e.resource.resourceType === 'Observation'; }).map(function (e) { return e.resource.code.coding[0].code; });
  ['8302-2', '29463-7', '883-9'].forEach(function (code) { assert.ok(loinc.indexOf(code) >= 0, 'missing LOINC ' + code); });
  assert.equal(core.validateFhirBundle(bundle).ok, true);
});

test('SOAP objective section includes patient-reported vitals, pain, and adaptive answer when present', function () {
  const answers = Object.assign({}, RED_FLAG_CASE, {
    painScore: 7, adaptive: { questionId: 'cardio-resp', answer: 'Değişmiyor' },
    vitals: { temp: 36.8, hr: 106, sbp: 156, dbp: 94, spo2: 94 }
  });
  const summary = core.ruleBasedSummary(answers);
  const soap = core.toSoapNote({ summary: summary, answers: answers, specialty: 'cardiology' });
  assert.ok(soap.includes('Hasta bildirimi ölçümler: Ateş 36,8 °C; Nabız 106/dk; TA 156/94 mmHg; SpO2 %94.'));
  assert.ok(soap.includes('Hasta bildirimi ağrı şiddeti: 7/10.'));
  assert.ok(soap.includes('Ek hasta yanıtı: Göğüs sıkışması nefes alıp vermekle değişiyor mu? → Değişmiyor'));
  assert.ok(soap.includes('hekim tarafından doğrulanmalıdır'));
});

test('FHIR R4 bundle contains patient, questionnaire response, observations, and detected issues', function () {
  const answers = Object.assign({}, RED_FLAG_CASE, {
    painScore: 7, adaptive: { questionId: 'cardio-resp', answer: 'Değişmiyor' },
    vitals: { temp: 36.8, hr: 106, sbp: 156, dbp: 94, spo2: 94 }
  });
  const bundle = core.buildFhirBundle({ id: 'INT-1234', answers: answers, specialty: 'cardiology', receivedAt: '2026-12-19T10:00:00.000Z', sourceLang: 'tr' });
  assert.equal(bundle.resourceType, 'Bundle');
  assert.equal(bundle.type, 'collection');
  const types = bundle.entry.map(function (e) { return e.resource.resourceType; });
  assert.ok(types.indexOf('Patient') >= 0 && types.indexOf('QuestionnaireResponse') >= 0 && types.indexOf('Observation') >= 0 && types.indexOf('DetectedIssue') >= 0);
  const qr = bundle.entry.filter(function (e) { return e.resource.resourceType === 'QuestionnaireResponse'; })[0].resource;
  assert.equal(qr.status, 'completed');
  assert.equal(qr.questionnaire, 'https://pretriage.example/fhir/Questionnaire/cardiology');
  const items = {};
  qr.item.forEach(function (it) { items[it.linkId] = it; });
  assert.ok(items['chief-complaints'].answer.length === 2);
  assert.equal(items['pain-score'].answer[0].valueInteger, 7);
  assert.equal(items['adaptive-question'].answer[0].valueString, 'Değişmiyor');
  assert.equal(items['vitals'].item.length, 5);
  const observations = bundle.entry.filter(function (e) { return e.resource.resourceType === 'Observation'; }).map(function (e) { return e.resource; });
  const loinc = observations.map(function (o) { return o.code.coding[0].code; });
  ['8310-5', '8867-4', '8480-6', '8462-4', '2708-6', '72514-3'].forEach(function (code) { assert.ok(loinc.indexOf(code) >= 0, 'missing LOINC ' + code); });
  const triageScore = observations.filter(function (o) { return o.id === 'observation-triage-score'; })[0];
  assert.equal(triageScore.valueInteger, 100);
  const detected = bundle.entry.filter(function (e) { return e.resource.resourceType === 'DetectedIssue'; }).map(function (e) { return e.resource; });
  assert.ok(detected.some(function (d) { return d.code.text === 'Alerji bildirimi'; }));
  detected.forEach(function (d) { assert.ok(!/(tanı|tedavi|öner)/i.test(d.detail.text)); });
  assert.doesNotThrow(function () { JSON.stringify(bundle); });
});

test('validateAnswers requires the four clinical selections and accepts empty optional fields', function () {
  const empty = core.validateAnswers({});
  assert.equal(empty.ok, false);
  assert.equal(empty.errors.length, 4);
  const partial = core.validateAnswers({ chiefComplaints: ['Baş dönmesi'], duration: 'Bugün başladı', severity: 'Yalnızca eforla ortaya çıkıyor', redFlags: [] });
  assert.equal(partial.ok, false);
  assert.deepEqual(partial.errors, ['Uyarı semptomlarını seçin veya Hiçbiri seçeneğini işaretleyin.']);
  assert.equal(core.validateAnswers(CALM_CASE).ok, true);
  assert.equal(core.validateAnswers(RED_FLAG_CASE).ok, true);
});

test('warning symptoms and body map triggers follow the selected branch', function () {
  assert.deepEqual(core.getWarningSymptoms(RED_FLAG_CASE), ['Sol kola/çeneye yayılan ağrı', 'Soğuk terleme']);
  assert.deepEqual(core.getWarningSymptoms(CALM_CASE), []);
  assert.deepEqual(core.getWarningSymptoms({ redFlags: ['Bayılacak gibi olma hissi', 'Hiçbiri'] }), ['Bayılacak gibi olma hissi']);
  assert.equal(core.shouldShowBodyMap('cardiology', { chiefComplaints: ['Göğüs sıkışması'] }), true);
  assert.equal(core.shouldShowBodyMap('cardiology', { chiefComplaints: ['Çarpıntı'] }), false);
  assert.equal(core.shouldShowBodyMap('orthopedics', { chiefComplaints: ['Bel/sırt ağrısı'] }), true);
  assert.equal(core.shouldShowBodyMap('ent', { chiefComplaints: ['Boğaz ağrısı'] }), false);
});

test('rule-based summary renders four required sections with body region and allergy lines', function () {
  const summary = core.ruleBasedSummary(RED_FLAG_CASE);
  Object.values(core.HEADERS).forEach(function (header) { assert.ok(summary.includes(header), 'missing ' + header); });
  assert.ok(summary.includes('Ana şikayet: Nefes darlığı; Göğüs sıkışması.'));
  assert.ok(summary.includes('Bölge: Göğüs / göğüs kemiği; Sol kol.'));
  assert.ok(summary.includes('Başlangıç / süre: Bugün başladı.'));
  assert.ok(summary.includes('Hastanın ek notu: "' + RED_FLAG_CASE.note + '"'));
  assert.ok(summary.includes('Kronik hastalıklar ve düzenli ilaçlar (hasta beyanı): Hipertansiyon, Ramipril 5 mg.'));
  assert.ok(summary.includes('Bilinen alerjiler (hasta beyanı): Penisilin alerjisi.'));
  assert.ok(summary.includes('Hasta tarafından bildirilen uyarı semptomları: Sol kola/çeneye yayılan ağrı; Soğuk terleme.'));
  let last = -1;
  Object.values(core.HEADERS).forEach(function (header) { const at = summary.indexOf(header); assert.ok(at > last); last = at; });
});

test('rule-based summary handles a calm case with empty optional fields', function () {
  const summary = core.ruleBasedSummary(CALM_CASE);
  assert.ok(summary.includes('İLİŞKİLİ UYARI SEMPTOMLARI\nHasta tarafından bildirilen uyarı semptomları: Hasta tarafından belirtilmedi.'));
  assert.ok(summary.includes('Kronik hastalıklar ve düzenli ilaçlar: Hasta tarafından belirtilmedi.\nBilinen alerjiler: Hasta tarafından belirtilmedi.'));
  assert.ok(summary.includes('Hastanın ek notu: Hasta tarafından belirtilmedi.'));
  assert.ok(summary.includes('Başlangıç / süre: 2–3 gün önce.'));
  assert.ok(!summary.includes('\nBölge:'));
});

test('triage score returns green, yellow and red levels deterministically', function () {
  const red = core.computeTriage(RED_FLAG_CASE);
  assert.equal(red.level, 'red');
  assert.equal(red.label, 'Kırmızı');
  assert.equal(red.title, 'Acil Değerlendirme Önceliği');
  assert.equal(red.score, 100);
  const orthoRed = core.computeTriage(ORTHO_CASE, 'orthopedics');
  assert.equal(orthoRed.level, 'red');
  assert.equal(orthoRed.score, 85);
  const calm = core.computeTriage(CALM_CASE);
  assert.equal(calm.level, 'green');
  assert.equal(calm.label, 'Yeşil');
  assert.equal(calm.score, 25);
  const yellow = core.computeTriage(ANTICOAG_CASE, 'internal');
  assert.equal(yellow.level, 'yellow');
  assert.equal(yellow.label, 'Sarı');
  assert.equal(yellow.title, 'Öncelikli Değerlendirme');
  assert.equal(yellow.score, 75);
  const manyComplaints = core.computeTriage({ chiefComplaints: ['Nefes darlığı', 'Çarpıntı', 'Yorgunluk'], duration: '1 haftadan uzun süredir', severity: 'Yalnızca eforla ortaya çıkıyor', redFlags: ['Hiçbiri'] });
  assert.equal(manyComplaints.level, 'yellow');
  assert.equal(manyComplaints.score, 65);
});

test('allergy and medication-symptom flags are detected without giving treatment advice', function () {
  const redFlags = core.analyzeClinicalFlags(RED_FLAG_CASE);
  assert.equal(redFlags.hasAllergy, true);
  assert.ok(redFlags.flags.some(function (f) { return f.id === 'allergy' && f.level === 'warning' && /Penisilin/.test(f.detail); }));
  const ortho = core.analyzeClinicalFlags(ORTHO_CASE, 'orthopedics');
  assert.equal(ortho.hasAllergy, false, 'Bilinen alerji yok must not raise an allergy flag');
  const anticoag = core.analyzeClinicalFlags(ANTICOAG_CASE, 'internal');
  assert.equal(anticoag.anticoagulant, true);
  assert.ok(anticoag.flags.some(function (f) { return f.id === 'anticoagulant' && f.level === 'info'; }));
  const withWarning = core.analyzeClinicalFlags(Object.assign({}, RED_FLAG_CASE, { medicalHistory: 'Kan sulandırıcı kullanıyorum (Varfarin 5 mg)', allergies: '' }));
  assert.ok(withWarning.flags.some(function (f) { return f.id === 'anticoagulant-interaction' && f.level === 'warning'; }));
  const metformin = core.analyzeClinicalFlags({ chiefComplaints: ['Baş dönmesi'], duration: '2–3 gün önce', severity: 'Yalnızca eforla ortaya çıkıyor', redFlags: ['Hiçbiri'], medicalHistory: 'Tip 2 diyabet, Metformin 500 mg', allergies: '', note: '' });
  assert.ok(metformin.flags.some(function (f) { return f.id === 'glucose-med-symptom' && f.level === 'info'; }));
  core.analyzeClinicalFlags(RED_FLAG_CASE).flags.forEach(function (f) { assert.ok(!/öner|başla|kes|reçete|tedavi/i.test(f.detail), f.detail); });
});

test('follow-up questions are targeted, 2-3 in number, and avoid diagnosis or treatment', function () {
  const red = core.generateFollowUpQuestions(RED_FLAG_CASE);
  assert.ok(red.length >= 2 && red.length <= 3);
  assert.ok(red[0].includes('Uyarı semptomları'));
  assert.ok(red.some(function (q) { return q.includes('Göğüs sıkışması'); }));
  const internal = core.generateFollowUpQuestions(ANTICOAG_CASE, 'internal');
  assert.ok(internal.some(function (q) { return q.includes('Kan sulandırıcı'); }));
  const ent = core.generateFollowUpQuestions({ chiefComplaints: ['Boğaz ağrısı'], duration: '2–3 gün önce', severity: 'Yutkunma/çiğneme ile kötüleşiyor', redFlags: ['Hiçbiri'], medicalHistory: '', allergies: 'Penisilin alerjisi', note: '' }, 'ent');
  assert.ok(ent.some(function (q) { return q.includes('Alerji'); }));
  [red, internal, ent, core.generateFollowUpQuestions(CALM_CASE), core.generateFollowUpQuestions(ORTHO_CASE, 'orthopedics')].forEach(function (list) {
    assert.ok(list.length >= 2 && list.length <= 3);
    list.forEach(function (q) { assert.ok(!/(tanı|öner|tedavi|reçete|ilaç başla|tedaviye başla)/i.test(q), q); });
  });
});

test('SOAP conversion keeps subjective text, adds objective context, and avoids diagnosis', function () {
  const summary = core.ruleBasedSummary(RED_FLAG_CASE);
  const soap = core.toSoapNote({ summary: summary, answers: RED_FLAG_CASE, specialty: 'cardiology', attachments: [{ name: 'ekg.png' }] });
  assert.ok(soap.startsWith('S (Subjektif):\n' + summary));
  assert.ok(soap.includes('O (Objektif):'));
  assert.ok(soap.includes('ekg.png'));
  assert.ok(soap.includes('A (Değerlendirme):'));
  assert.ok(soap.includes('Ön triyaj: Kırmızı · Acil Değerlendirme Önceliği (100/100).'));
  assert.ok(soap.includes('Klinik destek bayrakları: Alerji bildirimi'));
  assert.ok(soap.includes('P (Plan):'));
  assert.ok(soap.includes('Hekim tarafından öncelikli değerlendirme.'));
  assert.ok(soap.includes('tanı içermez'));
  const calmSoap = core.toSoapNote({ summary: summary, answers: CALM_CASE });
  assert.ok(calmSoap.includes('Hasta tarafından yüklenen tetkik veya rapor bulunmamaktadır.'));
  assert.ok(calmSoap.includes('Hekim muayenesi ve klinik değerlendirme.'));
});

test('Turkish casing is normalized consistently', function () {
  assert.equal(core.normalizeForMatch('İLİŞKİLİ UYARI SEMPTOMLARI'), 'ilişkili uyarı semptomları');
  assert.equal(core.normalizeForMatch('IĞDIR'), 'ığdır');
  assert.equal(core.normalizeForMatch('Göğüs Sıkışması'), 'göğüs sıkışması');
});

test('a faithful neutral Turkish LLM draft passes format, safety, and fidelity checks for every branch', function () {
  const red = core.checkLlmOutput(validDraft(RED_FLAG_CASE), RED_FLAG_CASE);
  assert.equal(red.ok, true, JSON.stringify(red));
  const calm = core.checkLlmOutput(validDraft(CALM_CASE), CALM_CASE);
  assert.equal(calm.ok, true, JSON.stringify(calm));
  const ortho = core.checkLlmOutput(validDraft(ORTHO_CASE, 'orthopedics'), ORTHO_CASE, 'orthopedics');
  assert.equal(ortho.ok, true, JSON.stringify(ortho));
  const internal = core.checkLlmOutput(validDraft(ANTICOAG_CASE, 'internal'), ANTICOAG_CASE, 'internal');
  assert.equal(internal.ok, true, JSON.stringify(internal));
});

test('LLM drafts with markdown bold or curly quotes are normalized and still checked', function () {
  const draft = validDraft(RED_FLAG_CASE);
  draft.chief_complaint_duration = '**Ana şikayet:** “Nefes darlığı; Göğüs sıkışması.”\nBölge: “Göğüs / göğüs kemiği; Sol kol.”\nBaşlangıç / süre: Bugün başladı.';
  draft.history_summary = draft.history_summary.replace(/"/g, '“');
  const result = core.checkLlmOutput(draft, RED_FLAG_CASE);
  assert.equal(result.ok, true, JSON.stringify(result));
  assert.ok(!result.fields.chief_complaint_duration.includes('**'));
});

test('LLM diagnosis, interpretation, and treatment language is rejected in Turkish and English', function () {
  const bad = [
    'Akut koroner sendrom ile uyumludur.',
    'Bu tablo büyük olasılıkla anjinadır.',
    'Aspirin başlanmasını ve kardiyoloji konsültasyonunu öneriyorum.',
    'Hastada kalp yetmezliği olabilir.',
    'Tanı: miyokard enfarktüsü.',
    'Consistent with acute coronary syndrome.',
    'Recommend aspirin and cardiology referral.'
  ];
  bad.forEach(function (line) {
    const draft = validDraft(RED_FLAG_CASE);
    draft.history_summary += ' ' + line;
    const result = core.checkLlmOutput(draft, RED_FLAG_CASE);
    assert.equal(result.ok, false, 'should reject: ' + line);
    assert.equal(result.reason, 'safety', 'wrong reason for: ' + line);
  });
});

test('LLM drafts that drop, alter, or invent patient selections are rejected as fidelity failures', function () {
  const dropped = validDraft(RED_FLAG_CASE);
  dropped.warning_symptoms = 'Hasta tarafından bildirilen uyarı semptomları: Soğuk terleme.';
  assert.deepEqual(core.checkLlmOutput(dropped, RED_FLAG_CASE), { ok: false, reason: 'fidelity' });

  const droppedRegion = validDraft(RED_FLAG_CASE);
  droppedRegion.chief_complaint_duration = 'Ana şikayet: Nefes darlığı; Göğüs sıkışması.\nBölge: Göğüs / göğüs kemiği.\nBaşlangıç / süre: Bugün başladı.';
  assert.deepEqual(core.checkLlmOutput(droppedRegion, RED_FLAG_CASE), { ok: false, reason: 'fidelity' });

  const inventedRegion = validDraft(CALM_CASE);
  inventedRegion.chief_complaint_duration += '\nBölge: Diz.';
  assert.deepEqual(core.checkLlmOutput(inventedRegion, CALM_CASE), { ok: false, reason: 'fidelity' });

  const invented = validDraft(CALM_CASE);
  invented.warning_symptoms = 'Hasta tarafından bildirilen uyarı semptomları: Bayılacak gibi olma hissi.';
  assert.deepEqual(core.checkLlmOutput(invented, CALM_CASE), { ok: false, reason: 'fidelity' });

  const alteredNote = validDraft(RED_FLAG_CASE);
  alteredNote.history_summary = alteredNote.history_summary.replace('market poşetlerini', 'postaneye yürürken');
  assert.deepEqual(core.checkLlmOutput(alteredNote, RED_FLAG_CASE), { ok: false, reason: 'fidelity' });

  const alteredMeds = validDraft(RED_FLAG_CASE);
  alteredMeds.medical_history_medications = alteredMeds.medical_history_medications.replace('Ramipril 5 mg', 'Ramipril 10 mg');
  assert.deepEqual(core.checkLlmOutput(alteredMeds, RED_FLAG_CASE), { ok: false, reason: 'fidelity' });

  const droppedAllergy = validDraft(RED_FLAG_CASE);
  droppedAllergy.medical_history_medications = droppedAllergy.medical_history_medications.replace('Penisilin alerjisi', 'Hasta tarafından belirtilmedi');
  assert.deepEqual(core.checkLlmOutput(droppedAllergy, RED_FLAG_CASE), { ok: false, reason: 'fidelity' });

  const extraComplaint = validDraft(RED_FLAG_CASE);
  extraComplaint.chief_complaint_duration += ' Ayrıca baş dönmesi de var.';
  assert.deepEqual(core.checkLlmOutput(extraComplaint, RED_FLAG_CASE), { ok: false, reason: 'fidelity' });

  const inventedWarning = validDraft(CALM_CASE);
  inventedWarning.warning_symptoms = 'Hasta tarafından bildirilen uyarı semptomları: nefes darlığı.';
  assert.deepEqual(core.checkLlmOutput(inventedWarning, CALM_CASE), { ok: false, reason: 'fidelity' });

  const inventedMeds = validDraft(CALM_CASE);
  inventedMeds.medical_history_medications = 'Kronik hastalıklar ve düzenli ilaçlar: Metformin 500 mg.\nBilinen alerjiler: Hasta tarafından belirtilmedi.';
  assert.deepEqual(core.checkLlmOutput(inventedMeds, CALM_CASE), { ok: false, reason: 'fidelity' });

  const inventedNote = validDraft(CALM_CASE);
  inventedNote.history_summary += ' Hasta ayrıca akşamları ayak bileklerinde şişlik olduğunu belirtiyor.';
  assert.deepEqual(core.checkLlmOutput(inventedNote, CALM_CASE), { ok: false, reason: 'fidelity' });
});

test('a patient note that mentions another option label does not trigger a false invented-selection failure', function () {
  const answers = Object.assign({}, RED_FLAG_CASE, {
    severity: 'Merdiven/yokuş çıkarken kötüleşiyor',
    note: 'Yalnızca eforla ortaya çıkıyor gibi geliyor ama dinlenirken de devam ediyor.'
  });
  const result = core.checkLlmOutput(validDraft(answers), answers);
  assert.equal(result.ok, true, JSON.stringify(result));
});

test('malformed LLM output is rejected as a format failure', function () {
  assert.equal(core.checkLlmOutput(null, RED_FLAG_CASE).reason, 'format');
  assert.equal(core.checkLlmOutput([], RED_FLAG_CASE).reason, 'format');
  const missing = validDraft(RED_FLAG_CASE);
  delete missing.warning_symptoms;
  assert.equal(core.checkLlmOutput(missing, RED_FLAG_CASE).reason, 'format');
  const empty = validDraft(RED_FLAG_CASE);
  empty.history_summary = '   ';
  assert.equal(core.checkLlmOutput(empty, RED_FLAG_CASE).reason, 'format');
  const tooLong = validDraft(RED_FLAG_CASE);
  tooLong.chief_complaint_duration += ' ' + 'x'.repeat(950);
  assert.equal(core.checkLlmOutput(tooLong, RED_FLAG_CASE).reason, 'format');
});

test('parseJsonFromLlm accepts plain JSON, fenced JSON, and JSON wrapped in prose', function () {
  assert.deepEqual(core.parseJsonFromLlm('{"a":1}'), { a: 1 });
  assert.deepEqual(core.parseJsonFromLlm('```json\n{"a":"b"}\n```'), { a: 'b' });
  assert.deepEqual(core.parseJsonFromLlm('Here is the note:\n{"a":2}\nDone.'), { a: 2 });
  assert.equal(core.parseJsonFromLlm('not json'), null);
  assert.equal(core.parseJsonFromLlm('[1,2]'), null);
  assert.equal(core.parseJsonFromLlm(null), null);
});

test('allergy gate: Var / Yok / Emin değilim drives effective text, flags, and reaction/severity', function () {
  const unsure = core.sanitizeAnswers({ chiefComplaints: ['Göğüs sıkışması'], redFlags: ['Hiçbiri'], allergyStatus: 'emin_degilim', allergies: 'Penisilin alerjisi', allergyReaction: 'Ürtiker / Döküntü' });
  assert.equal(unsure.allergyStatus, 'emin_degilim');
  assert.equal(unsure.allergies, 'Emin değilim (alerji durumu doğrulanmadı)');
  assert.equal(unsure.allergyReaction, '');
  assert.equal(unsure.allergySeverity, '');
  const unsureFlags = core.analyzeClinicalFlags({ chiefComplaints: ['Göğüs sıkışması'], redFlags: ['Hiçbiri'], allergyStatus: 'emin_degilim' });
  assert.equal(unsureFlags.hasAllergy, false);
  assert.ok(unsureFlags.flags.some(function (f) { return f.id === 'allergy-unverified' && /doğrulanmadı/.test(f.title); }));
  assert.ok(!unsureFlags.flags.some(function (f) { return f.id === 'allergy'; }));

  const none = core.sanitizeAnswers({ chiefComplaints: ['Çarpıntı'], redFlags: ['Hiçbiri'], allergyStatus: 'yok', allergies: 'Penisilin', allergyReaction: 'Mide bulantısı', allergySeverity: 'Hafif' });
  assert.equal(none.allergies, 'Bilinen alerji yok');
  assert.equal(none.allergyReaction, '');
  assert.equal(none.allergySeverity, '');
  assert.equal(core.analyzeClinicalFlags({ chiefComplaints: ['Çarpıntı'], redFlags: ['Hiçbiri'], allergyStatus: 'yok' }).hasAllergy, false);

  const yes = core.sanitizeAnswers({ chiefComplaints: ['Çarpıntı'], redFlags: ['Hiçbiri'], allergyStatus: 'var', allergies: '', allergyReaction: 'Ürtiker / Döküntü', allergySeverity: 'Şiddetli' });
  assert.equal(yes.allergies, 'Var (ayrıntı belirtilmedi)');
  assert.equal(yes.allergyReaction, 'Ürtiker / Döküntü');
  assert.equal(yes.allergySeverity, 'Şiddetli');
  const yesFlags = core.analyzeClinicalFlags({ chiefComplaints: ['Çarpıntı'], redFlags: ['Hiçbiri'], allergyStatus: 'var', allergies: 'Penisilin alerjisi', allergyReaction: 'Ürtiker / Döküntü', allergySeverity: 'Orta' });
  const allergyFlag = yesFlags.flags.filter(function (f) { return f.id === 'allergy'; })[0];
  assert.ok(allergyFlag && allergyFlag.level === 'warning' && /Reaksiyon: Ürtiker \/ Döküntü/.test(allergyFlag.detail) && /Şiddet: Orta/.test(allergyFlag.detail));
  assert.ok(core.sanitizeAnswers({ allergyStatus: 'var', allergies: 'x', allergyReaction: 'Uydurma', allergySeverity: 'Çok' }).allergyReaction === '');
});

test('cross-reactivity reminders cover beta-lactams and NSAIDs without diagnostic language', function () {
  const beta = core.analyzeClinicalFlags({ chiefComplaints: ['Boğaz ağrısı'], redFlags: ['Hiçbiri'], allergyStatus: 'var', allergies: 'Penisilin alerjisi' }, 'ent');
  const betaFlag = beta.flags.filter(function (f) { return f.id === 'cross-beta-lactam'; })[0];
  assert.ok(betaFlag && betaFlag.level === 'info' && /beta-laktam/.test(betaFlag.detail));
  assert.ok(!beta.flags.some(function (f) { return f.id === 'cross-nsaid'; }));
  const nsaid = core.analyzeClinicalFlags({ chiefComplaints: ['Diz ağrısı'], redFlags: ['Hiçbiri'], allergyStatus: 'var', allergies: 'İbuprofen alerjisi' }, 'orthopedics');
  const nsaidFlag = nsaid.flags.filter(function (f) { return f.id === 'cross-nsaid'; })[0];
  assert.ok(nsaidFlag && /NSAİİ/.test(nsaidFlag.detail));
  assert.ok(!nsaid.flags.some(function (f) { return f.id === 'cross-beta-lactam'; }));
  beta.flags.concat(nsaid.flags).forEach(function (f) { assert.ok(!/(tanı|tedavi|öner|başla|reçete)/i.test(f.detail), f.detail); });
});

test('pregnancy/breastfeeding and accessibility questions are conditional and raise physician-attention flags', function () {
  assert.equal(core.shouldAskPregnancy('cardiology', 48), true);
  assert.equal(core.shouldAskPregnancy('internal', 48), true);
  assert.equal(core.shouldAskPregnancy('orthopedics', 48), true);
  assert.equal(core.shouldAskPregnancy('ent', 48), false);
  assert.equal(core.shouldAskPregnancy('cardiology', 60), false);
  assert.equal(core.shouldAskPregnancy('cardiology', 17), false);
  assert.equal(core.shouldAskAccessibility('cardiology'), true);
  assert.equal(core.shouldAskAccessibility('ent'), true);
  assert.equal(core.shouldAskAccessibility('orthopedics'), false);
  assert.equal(core.shouldAskAccessibility('internal'), false);
  const base = { chiefComplaints: ['Çarpıntı'], redFlags: ['Hiçbiri'] };
  assert.ok(core.analyzeClinicalFlags(Object.assign({}, base, { pregnancy: 'Hamile' })).flags.some(function (f) { return f.id === 'pregnancy' && f.level === 'warning'; }));
  assert.ok(core.analyzeClinicalFlags(Object.assign({}, base, { pregnancy: 'Emziriyor' })).flags.some(function (f) { return f.id === 'breastfeeding'; }));
  assert.ok(core.analyzeClinicalFlags(Object.assign({}, base, { pregnancy: 'Emin değilim' })).flags.some(function (f) { return f.id === 'pregnancy-unsure'; }));
  assert.ok(!core.analyzeClinicalFlags(Object.assign({}, base, { pregnancy: 'Geçerli değil' })).flags.some(function (f) { return /pregnan|breastfeed/.test(f.id); }));
  assert.ok(core.analyzeClinicalFlags(Object.assign({}, base, { accessibilityNeeds: ['İşitme desteği', 'Refakatçi ihtiyacı'] })).flags.some(function (f) { return f.id === 'accessibility' && /İşitme desteği/.test(f.detail); }));
});

test('recent tests, timeline, and additional history sanitize and flow into SOAP', function () {
  const clean = core.sanitizeAnswers({
    chiefComplaints: ['Göğüs sıkışması'], redFlags: ['Hiçbiri'],
    recentTests: ['EKG', 'Hiçbiri', 'Kan tahlili', 'Uydurma'], recentTestsWhen: 'Son 1 ay içinde',
    onsetMode: 'Aniden başladı', course: 'Dalgalı (gelip gidiyor)', pregnancy: 'Hamile', accessibilityNeeds: ['Görme desteği', 'Sahte']
  });
  assert.deepEqual(clean.recentTests, ['EKG', 'Kan tahlili']);
  assert.equal(clean.recentTestsWhen, 'Son 1 ay içinde');
  assert.equal(clean.onsetMode, 'Aniden başladı');
  assert.equal(clean.course, 'Dalgalı (gelip gidiyor)');
  assert.equal(clean.pregnancy, 'Hamile');
  assert.deepEqual(clean.accessibilityNeeds, ['Görme desteği']);
  const onlyNone = core.sanitizeAnswers({ recentTests: ['Hiçbiri', 'EKG'], recentTestsWhen: 'Son 1 ay içinde' });
  assert.deepEqual(onlyNone.recentTests, ['EKG']);
  const none = core.sanitizeAnswers({ recentTests: ['Hiçbiri'], recentTestsWhen: 'Son 1 ay içinde' });
  assert.deepEqual(none.recentTests, ['Hiçbiri']);
  assert.equal(none.recentTestsWhen, '');
  assert.ok(!core.analyzeClinicalFlags({ chiefComplaints: ['Çarpıntı'], redFlags: ['Hiçbiri'], recentTests: ['Hiçbiri'] }).flags.some(function (f) { return f.id === 'recent-tests'; }), 'Hiçbiri must not raise a recent-tests flag');
  const flags = core.analyzeClinicalFlags(clean);
  assert.ok(flags.flags.some(function (f) { return f.id === 'recent-tests' && /EKG, Kan tahlili/.test(f.detail) && /Son 1 ay içinde/.test(f.detail); }));
  const lines = core.describeAdditionalHistory(clean);
  assert.ok(lines.some(function (l) { return /Semptom zaman çizelgesi: Başlangıç şekli: Aniden başladı; Seyir: Dalgalı/.test(l); }));
  assert.ok(lines.some(function (l) { return /Son 6 ay tetkik/.test(l) && /EKG; Kan tahlili/.test(l); }));
  assert.ok(lines.some(function (l) { return /Hamilelik \/ emzirme durumu/.test(l) && /Hamile/.test(l); }));
  assert.ok(lines.some(function (l) { return /Erişilebilirlik \/ refakatçi/.test(l); }));
  const soap = core.toSoapNote({ summary: 'özet', answers: clean });
  assert.ok(soap.includes('Semptom zaman çizelgesi: Başlangıç şekli: Aniden başladı; Seyir: Dalgalı (gelip gidiyor).'));
  assert.ok(soap.includes('Son 6 ay tetkik / görüntüleme (hasta beyanı): EKG; Kan tahlili (Son 1 ay içinde).'));
  assert.ok(soap.includes('Hekim dikkatine: Hamilelik'));
});

test('missing data warnings are non-blocking and previous visit comparison computes deltas', function () {
  const none = core.getMissingData({ chiefComplaints: ['Çarpıntı'], redFlags: ['Hiçbiri'] });
  assert.deepEqual(none.map(function (w) { return w.id; }), ['missing-vitals']);
  const both = core.getMissingData({ chiefComplaints: ['Çarpıntı'], redFlags: ['Hiçbiri'], allergyStatus: 'emin_degilim' });
  assert.deepEqual(both.map(function (w) { return w.id; }), ['missing-vitals', 'missing-allergy']);
  const complete = core.getMissingData({ chiefComplaints: ['Çarpıntı'], redFlags: ['Hiçbiri'], vitals: { hr: 78 }, allergyStatus: 'var', allergies: 'Penisilin' });
  assert.equal(complete.length, 0);
  const cmp = core.compareWithPrevious({ painScore: 7, vitals: { sbp: 156, dbp: 94, hr: 106, spo2: 94 } });
  assert.ok(cmp.includes('Önceki ziyaret (12 Kasım 2026):'));
  assert.ok(cmp.includes('Ağrı 4/10 → 7/10 (+3)'));
  assert.ok(cmp.includes('TA 138/86 → 156/94 (+18/+8)'));
  assert.ok(cmp.includes('Nabız 84 → 106 (+22)'));
  const empty = core.compareWithPrevious({});
  assert.ok(empty.includes('Önceki ziyaret (12 Kasım 2026): Ağrı 4/10 · TA 138/86 · Nabız 84/dk'));
});

test('FHIR bundle carries new structured items, consent, allergy reaction in DetectedIssue, and validates', function () {
  const answers = Object.assign({}, RED_FLAG_CASE, {
    allergyStatus: 'var', allergyReaction: 'Anafilaksi / Nefes darlığı', allergySeverity: 'Şiddetli',
    pregnancy: 'Hamile', recentTests: ['EKG'], recentTestsWhen: 'Son 1 ay içinde',
    onsetMode: 'Aniden başladı', course: 'Kesintisiz (sürekli)', accessibilityNeeds: ['Refakatçi ihtiyacı']
  });
  const bundle = core.buildFhirBundle({ id: 'INT-9', answers: answers, specialty: 'cardiology', receivedAt: '2026-12-19T10:00:00.000Z', consent: { version: core.CONSENT_VERSION, acceptedAt: '2026-12-19T09:59:00.000Z' } });
  const qr = bundle.entry.filter(function (e) { return e.resource.resourceType === 'QuestionnaireResponse'; })[0].resource;
  const items = {};
  qr.item.forEach(function (it) { items[it.linkId] = it; });
  assert.equal(items['allergy-status'].answer[0].valueString, 'Var');
  assert.equal(items['allergy-reaction'].answer[0].valueString, 'Anafilaksi / Nefes darlığı');
  assert.equal(items['allergy-severity'].answer[0].valueString, 'Şiddetli');
  assert.equal(items['pregnancy'].answer[0].valueString, 'Hamile');
  assert.equal(items['recent-tests'].answer[0].valueString, 'EKG');
  assert.equal(items['onset-mode'].answer[0].valueString, 'Aniden başladı');
  assert.equal(items['course'].answer[0].valueString, 'Kesintisiz (sürekli)');
  assert.equal(items['accessibility-needs'].answer[0].valueString, 'Refakatçi ihtiyacı');
  assert.ok(items['consent'].answer[0].valueString.includes(core.CONSENT_VERSION));
  const allergyIssue = bundle.entry.filter(function (e) { return e.resource.resourceType === 'DetectedIssue' && e.resource.code.text === 'Alerji bildirimi'; })[0].resource;
  assert.ok(/Reaksiyon: Anafilaksi \/ Nefes darlığı/.test(allergyIssue.detail.text) && /Şiddet: Şiddetli/.test(allergyIssue.detail.text));
  const report = core.validateFhirBundle(bundle);
  assert.equal(report.ok, true, JSON.stringify(report));
  assert.ok(report.total >= 7 && report.passed === report.total);
  assert.ok(report.checks.every(function (c) { return c.id && c.label && c.passed; }));
  const broken = JSON.parse(JSON.stringify(bundle));
  broken.entry[0].resource.name = [];
  delete broken.entry[1].resource.resourceType;
  const bad = core.validateFhirBundle(broken);
  assert.equal(bad.ok, false);
  assert.ok(bad.errors.length >= 2);
  assert.equal(core.validateFhirBundle(null).ok, false);
});

test('diffLines reports unchanged, added, removed, and replaced lines', function () {
  const same = core.diffLines('a\nb', 'a\nb');
  assert.deepEqual(same, [{ type: 'same', text: 'a' }, { type: 'same', text: 'b' }]);
  const add = core.diffLines('a\nb', 'a\nx\nb');
  assert.deepEqual(add, [{ type: 'same', text: 'a' }, { type: 'added', text: 'x' }, { type: 'same', text: 'b' }]);
  const rem = core.diffLines('a\nx\nb', 'a\nb');
  assert.deepEqual(rem, [{ type: 'same', text: 'a' }, { type: 'removed', text: 'x' }, { type: 'same', text: 'b' }]);
  const rep = core.diffLines('a\nb', 'a\nc');
  assert.equal(rep.filter(function (l) { return l.type === 'removed'; }).length, 1);
  assert.equal(rep.filter(function (l) { return l.type === 'added'; }).length, 1);
  assert.deepEqual(core.diffLines('', ''), [{ type: 'same', text: '' }]);
  assert.equal(core.CONSENT_VERSION, 'KVKK-AYDINLATMA-v1.0');
  assert.equal(core.PROTOCOL_STEPS.cardiology.length, 3);
});

test('doctor-facing content follows the requested language (EN / AR) while the default stays Turkish', function () {
  const answers = Object.assign({}, RED_FLAG_CASE, {
    painScore: 7, adaptive: { questionId: 'cardio-resp', answer: 'Değişmiyor' },
    vitals: { height: 176, weight: 84, bloodType: 'A Rh(+)', temp: 36.8, hr: 106, sbp: 156, dbp: 94, spo2: 94 }
  });
  const en = core.ruleBasedSummary(answers, 'cardiology', 'en');
  assert.ok(en.startsWith('CHIEF COMPLAINT AND DURATION'));
  assert.ok(en.includes('Chief complaint: Shortness of breath; Chest tightness.'));
  assert.ok(en.includes('ASSOCIATED WARNING SYMPTOMS'));
  assert.ok(en.includes('Warning symptoms reported by the patient: Pain radiating to the left arm/jaw; Cold sweats.'));
  assert.ok(en.includes('Patient\'s additional note: "My chest tightness started about two hours ago'));
  assert.ok(/[çğıöşüÇĞİÖŞÜ]/.test(core.ruleBasedSummary(answers, 'cardiology')) === true, 'default TR output unchanged');
  const ar = core.ruleBasedSummary(answers, 'cardiology', 'ar');
  assert.ok(ar.startsWith('الشكوى الرئيسية والمدة'));
  assert.ok(ar.includes('ضيق في التنفس'));
  assert.ok(!/[çğıöşüÇĞİÖŞÜ]/.test(ar), 'Arabic summary must not contain Turkish-only letters');
  const triageEn = core.computeTriage(answers, 'cardiology', 'en');
  assert.equal(triageEn.level, 'red');
  assert.equal(triageEn.label, 'Red');
  assert.equal(triageEn.title, 'Emergency Assessment Priority');
  const soapEn = core.toSoapNote({ summary: 'x', answers: answers, specialty: 'cardiology', lang: 'en' });
  assert.ok(soapEn.includes('S (Subjective):') && soapEn.includes('Patient-reported readings: Height 176 cm; Weight 84 kg; Blood type A Rh(+); Temperature 36.8 °C'));
  const fqEn = core.generateFollowUpQuestions(answers, 'cardiology', 'en');
  assert.ok(fqEn.length >= 2 && fqEn.every(function (q) { return !/[çğıöşüÇĞİÖŞÜ]/.test(q); }));
  const flagsEn = core.analyzeClinicalFlags(answers, 'cardiology', 'en').flags;
  assert.ok(flagsEn.some(function (f) { return f.title === 'Allergy reported'; }));
  assert.equal(core.getMissingData({ redFlags: ['Hiçbiri'] }, 'cardiology', 'en')[0].title, 'No vital signs entered');
  assert.ok(core.compareWithPrevious(answers, 'cardiology', 'en').startsWith('Previous visit (12 November 2026): Pain 4/10 → 7/10 (+3)'));
  assert.equal(core.protocolSteps('cardiology', 'en')[0], '12-lead ECG obtained');
  assert.equal(core.localizedSpecialty('orthopedics', 'ar').warningHeader, 'أعراض التحذير العضلية الهيكلية');
  const checkEn = core.validateFhirBundle({ entry: [] }, 'en');
  assert.equal(checkEn.checks[0].label, 'Bundle: resourceType, type, timestamp');
});
