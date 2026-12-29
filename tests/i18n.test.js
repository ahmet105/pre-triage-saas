'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../public/core.js');
const i18n = require('../public/i18n.js');

test('every canonical option and body region has English and Arabic labels', function () {
  const canonical = new Set(core.DURATION_OPTIONS.concat(core.BODY_REGIONS));
  core.SPECIALTY_IDS.forEach(function (id) {
    const opts = core.getSpecialty(id).options;
    opts.chiefComplaints.concat(opts.severities, opts.redFlags).forEach(function (v) { canonical.add(v); });
  });
  ['en', 'ar'].forEach(function (lang) {
    canonical.forEach(function (value) {
      const label = i18n.optionLabel(lang, value);
      assert.ok(label && label.length > 0, 'missing ' + lang + ' label for ' + value);
      if (lang !== 'tr') assert.notEqual(label, value, 'untranslated ' + lang + ' label for ' + value);
    });
  });
  assert.equal(i18n.optionLabel('tr', 'Nefes darlığı'), 'Nefes darlığı');
  assert.equal(i18n.optionLabel('en', 'Hiçbiri'), 'None');
  assert.equal(i18n.optionLabel('ar', 'Hiçbiri'), 'لا شيء');
});

test('mobile steps are generated for all four branches in three languages', function () {
  core.SPECIALTY_IDS.forEach(function (specialty) {
    i18n.LANGS.forEach(function (lang) {
      const steps = i18n.getSteps(specialty, lang);
      assert.equal(steps.length, 7);
      assert.equal(steps[0].key, 'chiefComplaints');
      assert.equal(steps[3].key, 'redFlags');
      assert.equal(steps[4].key, 'extra');
      assert.equal(steps[4].kind, 'extra');
      assert.equal(steps[5].key, 'medicalHistory');
      assert.equal(steps[6].key, 'note');
      assert.ok(steps[4].painLabel && steps[4].vitalsLabel && steps[4].vitalLabels.temp && steps[4].vitalLabels.bp);
      assert.ok(steps[4].vitalLabels.height && steps[4].vitalLabels.weight && steps[4].vitalLabels.blood);
      const spec = core.getSpecialty(specialty);
      assert.deepEqual(steps[0].options.map(function (o) { return o.value; }), spec.options.chiefComplaints.slice());
      assert.ok(steps[0].options.every(function (o) { return o.label && o.label.length > 0; }));
      assert.ok(steps[5].suggestions.length >= 3);
      assert.ok(steps[5].allergySuggestions.length === 2);
      assert.ok(steps[6].placeholder.length > 0);
    });
  });
  Object.keys(core.ADAPTIVE_QUESTIONS).forEach(function (id) {
    assert.ok(i18n.adaptiveQuestionText('tr', id).length > 5);
    assert.notEqual(i18n.adaptiveQuestionText('en', id), i18n.adaptiveQuestionText('tr', id));
    assert.ok(/[\u0600-\u06FF]/.test(i18n.adaptiveQuestionText('ar', id)));
    core.ADAPTIVE_QUESTIONS[id].options.forEach(function (opt) {
      ['en', 'ar'].forEach(function (lang) { assert.notEqual(i18n.optionLabel(lang, opt), opt, lang + ' missing adaptive option ' + opt); });
    });
  });
  assert.equal(i18n.getSteps('cardiology', 'en')[0].title, 'What brings you in today?');
  assert.equal(i18n.getSteps('cardiology', 'en')[0].options[1].label, 'Chest tightness');
  assert.equal(i18n.getSteps('cardiology', 'en')[0].options[1].value, 'Göğüs sıkışması');
  assert.equal(i18n.LANG_META.ar.dir, 'rtl');
  assert.equal(i18n.LANG_META.en.speech, 'en-US');
});

test('demo free text round-trips from English and Arabic back to canonical Turkish', function () {
  const canonical = {
    chiefComplaints: ['Nefes darlığı', 'Göğüs sıkışması'],
    duration: 'Bugün başladı',
    severity: 'Dinlenirken de devam ediyor',
    redFlags: ['Sol kola/çeneye yayılan ağrı', 'Soğuk terleme'],
    painRegions: ['Göğüs / göğüs kemiği', 'Sol kol'],
    medicalHistory: 'Hipertansiyon, Ramipril 5 mg',
    allergies: 'Penisilin alerjisi',
    note: 'Göğüs sıkışmam yaklaşık iki saat önce market poşetlerini merdiven çıkarırken başladı. Şu an oturuyorum ama hâlâ devam ediyor; içim ürperiyor ve terliyorum.'
  };
  ['en', 'ar'].forEach(function (lang) {
    const localized = i18n.localizeScenarioAnswers(canonical, lang);
    assert.equal(localized.chiefComplaints[0], canonical.chiefComplaints[0], 'structured selections stay canonical');
    assert.notEqual(localized.note, canonical.note);
    assert.notEqual(localized.medicalHistory, canonical.medicalHistory);
    const doctor = i18n.prepareAnswersForDoctor(localized, lang);
    assert.equal(doctor.note, canonical.note);
    assert.equal(doctor.medicalHistory, canonical.medicalHistory);
    assert.equal(doctor.allergies, canonical.allergies);
  });
});

test('quick-fill suggestions in English and Arabic translate back to canonical Turkish', function () {
  core.SPECIALTY_IDS.forEach(function (specialty) {
    const spec = core.getSpecialty(specialty);
    ['en', 'ar'].forEach(function (lang) {
      const steps = i18n.getSteps(specialty, lang);
      const canonicalAll = spec.historySuggestions.concat(['Penisilin alerjisi', 'Bilinen alerji yok']);
      const localizedAll = steps[5].suggestions.concat(steps[5].allergySuggestions);
      localizedAll.forEach(function (text, idx) {
        assert.equal(i18n.toTurkish(text, lang), canonicalAll[idx]);
      });
    });
  });
});

test('unknown free text is preserved and Turkish passes through unchanged', function () {
  assert.equal(i18n.toTurkish('  Kendi yazdığım not.  ', 'tr'), 'Kendi yazdığım not.');
  assert.equal(i18n.toTurkish('Custom unreviewed sentence.', 'en'), 'Custom unreviewed sentence.');
  const answers = { chiefComplaints: ['Çarpıntı'], note: 'Custom text', medicalHistory: 'Hypertension, Ramipril 5 mg', allergies: '' };
  const doctor = i18n.prepareAnswersForDoctor(answers, 'en');
  assert.equal(doctor.note, 'Custom text');
  assert.equal(doctor.medicalHistory, 'Hipertansiyon, Ramipril 5 mg');
});

test('clinic names and UI templates format per specialty and language', function () {
  assert.equal(i18n.clinicName('cardiology', 'tr'), 'Kardiyoloji #2');
  assert.equal(i18n.clinicName('orthopedics', 'en'), 'Orthopedics #3');
  assert.equal(i18n.clinicName('ent', 'ar'), 'عيادة الأنف والأذن 1');
  const ui = i18n.getUI('en');
  assert.equal(i18n.format(ui.progress, { n: 2, total: 6 }), 'Step 2 of 6');
  assert.match(i18n.format(ui.notice.text, { clinic: 'Cardiology #2' }), /Cardiology #2/);
  assert.equal(i18n.getUI('xx').steps.length, 7, 'unknown language falls back to Turkish');
});

test('new eligibility, allergy, timeline, test and accessibility options are localized in EN and AR', function () {
  const values = [].concat(
    core.ALLERGY_REACTIONS, core.ALLERGY_SEVERITIES, core.PREGNANCY_OPTIONS, core.RECENT_TEST_OPTIONS,
    core.RECENT_TEST_WHEN, core.ONSET_MODES, core.COURSE_OPTIONS, core.ACCESSIBILITY_OPTIONS
  );
  ['en', 'ar'].forEach(function (lang) {
    values.forEach(function (value) {
      const label = i18n.optionLabel(lang, value);
      assert.ok(label && label.length > 0, 'missing ' + lang + ' label for ' + value);
      assert.notEqual(label, value, 'untranslated ' + lang + ' label for ' + value);
    });
  });
  const stepsTr = i18n.getSteps('cardiology', 'tr');
  assert.ok(stepsTr[4].timelineTitle && stepsTr[4].onsetOptions.length === 3 && stepsTr[4].courseOptions.length === 3);
  assert.equal(stepsTr[5].allergyGateOptions.length, 3);
  assert.deepEqual(stepsTr[5].allergyGateOptions.map(function (o) { return o.value; }), ['var', 'yok', 'emin_degilim']);
  assert.equal(stepsTr[5].reactionOptions.length, 3);
  assert.equal(stepsTr[5].severityOptions.length, 3);
  assert.equal(stepsTr[5].pregnancyOptions.length, 4);
  assert.equal(stepsTr[5].recentTestOptions.length, 5);
  assert.equal(stepsTr[5].recentWhenOptions.length, 3);
  assert.equal(stepsTr[5].accessibilityOptions.length, 4);
  ['en', 'ar'].forEach(function (lang) {
    const s = i18n.getSteps('cardiology', lang);
    assert.ok(s[4].onsetOptions.every(function (o) { return o.label !== o.value; }));
    assert.ok(s[5].allergyGateOptions.every(function (o) { return o.label && o.label !== o.value; }));
    assert.ok(s[5].pregnancyOptions.every(function (o) { return o.label !== o.value; }));
    assert.ok(s[5].accessibilityOptions.every(function (o) { return o.label !== o.value; }));
  });
});

test('doctor workspace UI strings exist in English and Arabic with matching key sets', function () {
  const en = Object.keys(i18n.DOC_UI.en).sort();
  const ar = Object.keys(i18n.DOC_UI.ar).sort();
  assert.deepEqual(en, ar);
  assert.ok(en.length > 300);
  assert.equal(i18n.docUi('en', 'Jüri Demo Vakasını Doldur'), 'Load Jury Demo Case');
  assert.equal(i18n.docUi('tr', 'Fark'), 'Fark');
  assert.ok(/[\u0600-\u06FF]/.test(i18n.docUi('ar', 'Hastanın Özgün Yanıtları')));
  assert.equal(i18n.docUi('en', 'Alındı {time} · {id} · Form dili: {lang}', { time: '09:45', id: 'INT-1', lang: 'English' }), 'Received 09:45 · INT-1 · Form language: English');
  assert.equal(i18n.docUi('ar', 'Sayfa yok'), 'Sayfa yok', 'unknown keys fall back to the source');
});
