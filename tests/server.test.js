'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
// Keep unit tests independent from any developer .env / GOOGLE_API_KEY on the machine.
process.env.PRETRIAGE_NO_ENV_KEY = '1';
const { createServer } = require('../server.js');
const core = require('../public/core.js');

const ANSWERS = {
  chiefComplaints: ['Nefes darlığı', 'Göğüs sıkışması'],
  duration: 'Bugün başladı',
  severity: 'Dinlenirken de devam ediyor',
  redFlags: ['Sol kola/çeneye yayılan ağrı', 'Soğuk terleme'],
  painRegions: ['Göğüs / göğüs kemiği', 'Sol kol'],
  medicalHistory: 'Hipertansiyon, Ramipril 5 mg',
  allergies: 'Penisilin alerjisi',
  note: 'Göğüs sıkışmam yaklaşık iki saat önce başladı.'
};

const ORTHO = {
  chiefComplaints: ['Diz ağrısı'],
  duration: 'Bugün başladı',
  severity: 'Hareketle/kalkarken kötüleşiyor',
  redFlags: ['Ayakta duramama / yük verememe'],
  painRegions: ['Diz'],
  medicalHistory: 'Osteoporoz, D vitamini 1000 IU',
  allergies: 'Bilinen alerji yok',
  note: 'Bu sabah merdiven inerken dizim burkuldu.'
};

let server;
let baseUrl;

test.before(async function () {
  server = createServer();
  await new Promise(function (resolve) { server.listen(0, '127.0.0.1', resolve); });
  baseUrl = 'http://127.0.0.1:' + server.address().port;
});

test.after(async function () {
  await new Promise(function (resolve) { server.close(resolve); });
});

async function postJson(path, payload) {
  return fetch(baseUrl + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
}

test('serves the Turkish app shell with security headers and rejects path traversal', async function () {
  const res = await fetch(baseUrl + '/');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/html/);
  assert.match(res.headers.get('content-security-policy'), /default-src 'self'/);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  const html = await res.text();
  assert.match(html, /<html lang="tr">/);
  assert.match(html, /PreTriage/);
  assert.match(html, /HBYS'ye Tek Tıkla Onayla/);
  assert.match(html, /Tahmini Hekim Zamanı Tasarrufu:/);

  const font = await fetch(baseUrl + '/fonts/manrope-latin.woff2');
  assert.equal(font.status, 200);
  assert.match(font.headers.get('content-type'), /font\/woff2/);
  const i18n = await fetch(baseUrl + '/i18n.js');
  assert.equal(i18n.status, 200);

  assert.equal((await fetch(baseUrl + '/..%2fserver.js')).status, 404);
  assert.equal((await fetch(baseUrl + '/server.js')).status, 404);
});

test('health endpoint and method guards respond correctly', async function () {
  const health = await fetch(baseUrl + '/api/health');
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { ok: true, service: 'pretriage-demo' });
  const getSummarize = await fetch(baseUrl + '/api/summarize');
  assert.equal(getSummarize.status, 405);
  assert.equal((await getSummarize.json()).ok, false);
});

test('POST /api/summarize without a key uses the Smart Rule Engine and returns triage, flags, and questions', async function () {
  const res = await postJson('/api/summarize', { answers: ANSWERS, apiKey: '', provider: 'openai' });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('cache-control'), 'no-store');
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.mode, 'rule');
  assert.equal(body.specialty, 'cardiology');
  assert.equal(body.provider, null);
  assert.equal(body.fallbackReason, null);
  assert.equal(body.hasWarning, true);
  assert.deepEqual(body.warningSymptoms, ['Sol kola/çeneye yayılan ağrı', 'Soğuk terleme']);
  assert.equal(body.summary, core.ruleBasedSummary(ANSWERS));
  assert.equal(body.ruleSummary, core.ruleBasedSummary(ANSWERS));
  assert.ok(body.summary.includes('ANA ŞİKAYET VE SÜRE'));
  assert.equal(body.triage.level, 'red');
  assert.equal(body.triage.score, 100);
  assert.ok(body.clinicalFlags.some(function (f) { return f.id === 'allergy'; }));
  assert.ok(Array.isArray(body.followUpQuestions) && body.followUpQuestions.length >= 2);
});

test('a calm cardiology intake returns green triage and no warning symptoms', async function () {
  const calm = { chiefComplaints: ['Baş dönmesi'], duration: '2–3 gün önce', severity: 'Yalnızca eforla ortaya çıkıyor', redFlags: ['Hiçbiri'], painRegions: [], medicalHistory: '', allergies: '', note: '' };
  const body = await (await postJson('/api/summarize', { answers: calm })).json();
  assert.equal(body.hasWarning, false);
  assert.deepEqual(body.warningSymptoms, []);
  assert.equal(body.triage.level, 'green');
  assert.ok(body.summary.includes('İLİŞKİLİ UYARI SEMPTOMLARI\nHasta tarafından bildirilen uyarı semptomları: Hasta tarafından belirtilmedi.'));
  assert.ok(body.summary.includes('Bilinen alerjiler: Hasta tarafından belirtilmedi.'));
});

test('POST /api/summarize localizes doctor content for English and Arabic and skips LLM for non-Turkish', async function () {
  const en = await (await postJson('/api/summarize', { answers: ANSWERS, lang: 'en', apiKey: 'sk-should-not-be-called', provider: 'openai' })).json();
  assert.equal(en.ok, true);
  assert.equal(en.mode, 'rule', 'LLM validation is Turkish-only, so EN uses the deterministic rule engine');
  assert.equal(en.lang, 'en');
  assert.equal(en.specialtyLabel, 'Cardiology');
  assert.ok(en.summary.startsWith('CHIEF COMPLAINT AND DURATION'));
  assert.ok(en.summary.includes('ASSOCIATED WARNING SYMPTOMS'));
  assert.equal(en.triage.label, 'Red');
  assert.ok(en.followUpQuestions.every(function (q) { return !/[çğıöşüÇĞİÖŞÜ]/.test(q); }));
  const ar = await (await postJson('/api/summarize', { answers: ANSWERS, lang: 'ar' })).json();
  assert.equal(ar.lang, 'ar');
  assert.equal(ar.specialtyLabel, 'طب القلب');
  assert.ok(ar.summary.startsWith('الشكوى الرئيسية والمدة'));
  assert.ok(/[\u0600-\u06FF]/.test(ar.summary));
  const fallback = await (await postJson('/api/summarize', { answers: ANSWERS, lang: 'de' })).json();
  assert.equal(fallback.lang, 'tr');
});

test('orthopedics specialty uses its own validation, headers, and triage', async function () {
  const wrong = await postJson('/api/summarize', { answers: ANSWERS, specialty: 'orthopedics' });
  assert.equal(wrong.status, 400, 'cardiology options must not pass as orthopedics');
  const res = await postJson('/api/summarize', { answers: ORTHO, specialty: 'orthopedics' });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.specialty, 'orthopedics');
  assert.equal(body.specialtyLabel, 'Ortopedi');
  assert.ok(body.summary.startsWith('ANA ŞİKAYET VE SÜRE'));
  assert.ok(body.summary.includes('KAS-İSKELET UYARI SEMPTOMLARI'));
  assert.ok(body.summary.includes('Bölge: Diz.'));
  assert.equal(body.triage.level, 'red');
  assert.equal(body.triage.score, 85);
  const unknown = await (await postJson('/api/summarize', { answers: ANSWERS, specialty: 'does-not-exist' })).json();
  assert.equal(unknown.specialty, 'cardiology');
});

test('invalid intakes and malformed bodies are rejected at the trust boundary', async function () {
  const missing = await postJson('/api/summarize', { answers: { chiefComplaints: ['Baş dönmesi'] } });
  assert.equal(missing.status, 400);
  const missingBody = await missing.json();
  assert.equal(missingBody.ok, false);
  assert.equal(missingBody.errors.length, 3);

  const badJson = await fetch(baseUrl + '/api/summarize', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oops' });
  assert.equal(badJson.status, 400);
  assert.equal((await badJson.json()).ok, false);
  assert.equal((await fetch(baseUrl + '/api/summarize', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '[]' })).status, 400);
  assert.equal((await postJson('/api/summarize', { answers: ANSWERS, junk: 'x'.repeat(70 * 1024) })).status, 413);
});

function llmDraft(answers, specialty) {
  const spec = core.getSpecialty(specialty);
  const a = core.sanitizeAnswers(answers, spec.id);
  const warnings = core.getWarningSymptoms(a, spec.id);
  return {
    chief_complaint_duration: 'Ana şikayet: ' + a.chiefComplaints.join('; ') + '.' + (a.painRegions.length ? '\nBölge: ' + a.painRegions.join('; ') + '.' : '') + '\nBaşlangıç / süre: ' + a.duration + '.',
    history_summary: spec.severityLabel + ': ' + a.severity + '.\nHastanın ek notu: "' + a.note + '".',
    medical_history_medications: 'Kronik hastalıklar ve düzenli ilaçlar (hasta beyanı): ' + a.medicalHistory + '.\nBilinen alerjiler (hasta beyanı): ' + a.allergies + '.',
    warning_symptoms: 'Hasta tarafından bildirilen uyarı semptomları: ' + warnings.join('; ') + '.'
  };
}

async function withProviderStub(providerHandler, run) {
  const realFetch = globalThis.fetch;
  globalThis.fetch = function (url, init) {
    if (String(url).startsWith('https://api.openai.com/')) return providerHandler(url, init);
    return realFetch(url, init);
  };
  try {
    return await run();
  } finally {
    globalThis.fetch = realFetch;
  }
}

test('with a key, a valid provider draft is returned in LLM mode and the key stays server-side', async function () {
  let providerCall = null;
  const res = await withProviderStub(async function (url, init) {
    providerCall = { url: url, auth: init.headers.authorization, body: JSON.parse(init.body) };
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(llmDraft(ANSWERS)) } }] }), { status: 200, headers: { 'content-type': 'application/json' } });
  }, function () {
    return postJson('/api/summarize', { answers: ANSWERS, apiKey: 'sk-server-test-key', provider: 'openai' });
  });
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.mode, 'llm');
  assert.equal(body.provider, 'openai');
  assert.equal(body.providerLabel, 'OpenAI');
  assert.equal(body.model, 'gpt-4o-mini');
  assert.equal(body.fallbackReason, null);
  assert.equal(body.hasWarning, true);
  assert.ok(body.summary.startsWith('ANA ŞİKAYET VE SÜRE'));
  assert.equal(providerCall.auth, 'Bearer sk-server-test-key');
  assert.equal(providerCall.body.model, 'gpt-4o-mini');
  assert.ok(!JSON.stringify(body).includes('sk-server-test-key'));
});

test('when the provider rejects the key, the server answers 200 with a rule-based fallback and reason', async function () {
  const originalWarn = console.warn;
  const warnings = [];
  console.warn = function () { warnings.push(Array.from(arguments).join(' ')); };
  let res;
  try {
    res = await withProviderStub(async function () {
      return new Response('{"error":{"message":"Incorrect API key provided: sk-leak-me"}}', { status: 401, headers: { 'content-type': 'application/json' } });
    }, function () {
      return postJson('/api/summarize', { answers: ANSWERS, apiKey: 'sk-leak-me', provider: 'openai' });
    });
  } finally {
    console.warn = originalWarn;
  }
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.mode, 'rule');
  assert.equal(body.fallbackReason, 'API anahtarı sağlayıcı tarafından reddedildi.');
  assert.equal(body.providerLabel, 'OpenAI');
  assert.equal(body.model, null);
  assert.equal(body.summary, core.ruleBasedSummary(ANSWERS));
  assert.ok(!JSON.stringify(body).includes('sk-leak-me'));
  assert.equal(warnings.length, 1);
  assert.ok(!warnings[0].includes('sk-leak-me'));
});

test('an unsafe LLM draft falls back to the rule engine instead of reaching the physician', async function () {
  const originalWarn = console.warn;
  console.warn = function () {};
  let res;
  try {
    const unsafe = llmDraft(ANSWERS);
    unsafe.history_summary += ' Akut koroner sendrom ile uyumludur; aspirin başlanmasını öneriyorum.';
    res = await withProviderStub(async function () {
      return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(unsafe) } }] }), { status: 200, headers: { 'content-type': 'application/json' } });
    }, function () {
      return postJson('/api/summarize', { answers: ANSWERS, apiKey: 'sk-test', provider: 'openai' });
    });
  } finally {
    console.warn = originalWarn;
  }
  const body = await res.json();
  assert.equal(body.mode, 'rule');
  assert.match(body.fallbackReason, /güvenlik filtresi/);
  assert.ok(!/(koroner|aspirin|uyumlu)/i.test(body.summary));
});

async function withGoogleEnvKey(envKey, handler, run) {
  const prevFlag = process.env.PRETRIAGE_NO_ENV_KEY;
  const prevKey = process.env.GOOGLE_API_KEY;
  const prevModel = process.env.GOOGLE_MODEL;
  delete process.env.PRETRIAGE_NO_ENV_KEY;
  process.env.GOOGLE_API_KEY = envKey;
  delete process.env.GOOGLE_MODEL;
  const realFetch = globalThis.fetch;
  let providerCall = null;
  globalThis.fetch = function (url, init) {
    if (String(url).startsWith('https://generativelanguage.googleapis.com/')) {
      providerCall = { url: String(url), headers: init.headers, body: JSON.parse(init.body) };
      return handler(url, init);
    }
    return realFetch(url, init);
  };
  try {
    const result = await run();
    return { result: result, providerCall: providerCall };
  } finally {
    globalThis.fetch = realFetch;
    if (prevFlag === undefined) delete process.env.PRETRIAGE_NO_ENV_KEY; else process.env.PRETRIAGE_NO_ENV_KEY = prevFlag;
    if (prevKey === undefined) delete process.env.GOOGLE_API_KEY; else process.env.GOOGLE_API_KEY = prevKey;
    if (prevModel === undefined) delete process.env.GOOGLE_MODEL; else process.env.GOOGLE_MODEL = prevModel;
  }
}

test('server-side GOOGLE_API_KEY is used automatically without the browser sending a key', async function () {
  const envKey = 'AIza-test-env-google-key';
  const run = await withGoogleEnvKey(envKey, async function () {
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(llmDraft(ANSWERS)) }] } }] }), { status: 200, headers: { 'content-type': 'application/json' } });
  }, function () {
    return postJson('/api/summarize', { answers: ANSWERS, specialty: 'cardiology' });
  });
  const res = run.result;
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.ok, true);
  assert.equal(body.mode, 'llm');
  assert.equal(body.provider, 'google');
  assert.equal(body.providerLabel, 'Google Gemini');
  assert.equal(body.model, 'gemini-2.5-flash');
  assert.equal(body.fallbackReason, null);
  assert.equal(body.ruleSummary, core.ruleBasedSummary(ANSWERS));
  assert.ok(run.providerCall.url.includes('/models/gemini-2.5-flash:generateContent'));
  assert.equal(run.providerCall.headers['x-goog-api-key'], envKey);
  assert.equal(run.providerCall.headers.authorization, undefined);
  assert.ok(!JSON.stringify(body).includes(envKey), 'key must never be echoed to the client');
});

test('when the server-side Google key is rejected, the API falls back to the rule engine without leaking the key', async function () {
  const envKey = 'AIza-test-rejected-key';
  const originalWarn = console.warn;
  const warnings = [];
  console.warn = function () { warnings.push(Array.from(arguments).join(' ')); };
  let run;
  try {
    run = await withGoogleEnvKey(envKey, async function () {
      return new Response('{"error":{"message":"API key not valid: ' + envKey + '"}}', { status: 403, headers: { 'content-type': 'application/json' } });
    }, function () {
      return postJson('/api/summarize', { answers: ANSWERS, specialty: 'cardiology' });
    });
  } finally {
    console.warn = originalWarn;
  }
  const body = await run.result.json();
  assert.equal(body.mode, 'rule');
  assert.equal(body.fallbackReason, 'API anahtarı sağlayıcı tarafından reddedildi.');
  assert.equal(body.providerLabel, 'Google Gemini');
  assert.equal(body.summary, core.ruleBasedSummary(ANSWERS));
  assert.ok(!JSON.stringify(body).includes(envKey));
  assert.equal(warnings.length, 1);
  assert.ok(!warnings[0].includes(envKey));
});
