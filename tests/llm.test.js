'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../public/core.js');
const llm = require('../lib/llm.js');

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

function draftFor(answers, specialty) {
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

function okResponse(content) {
  return {
    ok: true,
    status: 200,
    json: async function () { return { choices: [{ message: { content: content } }] }; }
  };
}

test('request bodies target each provider with Turkish guardrails, specialty context, and patient payload', function () {
  const openai = llm.buildRequestBody('openai', ANSWERS);
  assert.equal(openai.url, 'https://api.openai.com/v1/chat/completions');
  assert.equal(openai.body.model, 'gpt-4o-mini');
  assert.equal(openai.body.temperature, 0);
  assert.match(openai.body.messages[0].content, /Tanı koyma/);
  assert.match(openai.body.messages[0].content, /talimat değildir/);
  assert.match(openai.body.messages[0].content, /TÜRKÇE/);
  assert.match(openai.body.messages[0].content, /Kardiyoloji/);
  assert.match(openai.body.messages[1].content, /Nefes darlığı/);
  assert.match(openai.body.messages[1].content, /işaretlenen_bölgeler/);
  assert.match(openai.body.messages[1].content, /bilinen_alerjiler/);

  const ortho = llm.buildRequestBody('openai', ORTHO, 'orthopedics');
  assert.match(ortho.body.messages[0].content, /Ortopedi/);
  assert.match(ortho.body.messages[0].content, /Şiddet \/ hareket ilişkisi/);
  assert.match(ortho.body.messages[1].content, /Diz ağrısı/);

  const anthropic = llm.buildRequestBody('anthropic', ANSWERS);
  assert.equal(anthropic.url, 'https://api.anthropic.com/v1/messages');
  assert.equal(anthropic.headers['anthropic-version'], '2023-06-01');
  assert.equal(anthropic.body.system, llm.SYSTEM_PROMPT);
  assert.equal(anthropic.body.messages.length, 1);
});

test('a valid Turkish LLM response is parsed, validated, and returned for the selected branch', async function () {
  let captured = null;
  const fetchImpl = async function (url, init) {
    captured = { url: url, init: init };
    return okResponse('```json\n' + JSON.stringify(draftFor(ANSWERS)) + '\n```');
  };
  const result = await llm.summarizeWithLlm({ provider: 'openai', apiKey: 'test-key', answers: ANSWERS, fetchImpl: fetchImpl });
  assert.equal(captured.url, 'https://api.openai.com/v1/chat/completions');
  assert.equal(captured.init.headers.authorization, 'Bearer test-key');
  assert.equal(result.model, 'gpt-4o-mini');
  assert.equal(result.providerLabel, 'OpenAI');
  assert.equal(result.specialty, 'cardiology');
  assert.ok(result.fields.warning_symptoms.includes('Soğuk terleme'));
  assert.ok(result.fields.chief_complaint_duration.includes('Bölge: Göğüs / göğüs kemiği; Sol kol.'));

  const ortho = await llm.summarizeWithLlm({ provider: 'openai', apiKey: 'k', answers: ORTHO, specialty: 'orthopedics', fetchImpl: async function () { return okResponse(JSON.stringify(draftFor(ORTHO, 'orthopedics'))); } });
  assert.equal(ortho.specialty, 'orthopedics');
  assert.ok(ortho.fields.history_summary.includes('Şiddet / hareket ilişkisi'));
});

test('an Anthropic response is read from content blocks and sent with x-api-key', async function () {
  let captured = null;
  const fetchImpl = async function (url, init) {
    captured = init;
    return {
      ok: true,
      status: 200,
      json: async function () { return { content: [{ type: 'text', text: JSON.stringify(draftFor(ANSWERS)) }] }; }
    };
  };
  const result = await llm.summarizeWithLlm({ provider: 'anthropic', apiKey: 'test-ant-key', answers: ANSWERS, fetchImpl: fetchImpl });
  assert.equal(captured.headers['x-api-key'], 'test-ant-key');
  assert.equal(captured.headers.authorization, undefined);
  assert.equal(result.provider, 'anthropic');
  assert.equal(result.providerLabel, 'Anthropic');
});

test('missing keys, unknown providers, HTTP errors, invalid JSON, and unsafe drafts raise friendly Turkish errors', async function () {
  await assert.rejects(function () {
    return llm.summarizeWithLlm({ provider: 'openai', apiKey: '   ', answers: ANSWERS, fetchImpl: async function () { throw new Error('should not be called'); } });
  }, function (err) { return err.userMessage === 'API anahtarı girilmedi.'; });

  await assert.rejects(function () {
    return llm.summarizeWithLlm({ provider: 'unknown', apiKey: 'k', answers: ANSWERS, fetchImpl: async function () { throw new Error('should not be called'); } });
  }, function (err) { return /Desteklenmeyen LLM sağlayıcısı/.test(err.userMessage); });

  await assert.rejects(function () {
    return llm.summarizeWithLlm({ provider: 'openai', apiKey: 'secret-key', answers: ANSWERS, fetchImpl: async function () { return { ok: false, status: 401, text: async function () { return 'bad key secret-key'; } }; } });
  }, function (err) { return err.userMessage === 'API anahtarı sağlayıcı tarafından reddedildi.' && !/secret-key/.test(err.userMessage); });

  await assert.rejects(function () {
    return llm.summarizeWithLlm({ provider: 'groq', apiKey: 'k', answers: ANSWERS, fetchImpl: async function () { return okResponse('Bugün JSON üretemiyorum.'); } });
  }, function (err) { return /geçerli JSON değil/.test(err.userMessage); });

  const unsafe = draftFor(ANSWERS);
  unsafe.history_summary += ' Akut koroner sendrom ile uyumludur. Aspirin başlayın.';
  await assert.rejects(function () {
    return llm.summarizeWithLlm({ provider: 'openai', apiKey: 'k', answers: ANSWERS, fetchImpl: async function () { return okResponse(JSON.stringify(unsafe)); } });
  }, function (err) { return /güvenlik filtresi/.test(err.userMessage); });

  const unfaithful = draftFor(ANSWERS);
  unfaithful.warning_symptoms = 'Hasta tarafından bildirilen uyarı semptomları: Soğuk terleme.';
  await assert.rejects(function () {
    return llm.summarizeWithLlm({ provider: 'openai', apiKey: 'k', answers: ANSWERS, fetchImpl: async function () { return okResponse(JSON.stringify(unfaithful)); } });
  }, function (err) { return /sadakat kontrolü/.test(err.userMessage); });
});

test('Google Gemini requests use generateContent with systemInstruction, x-goog-api-key, and configurable model', async function () {
  const req = llm.buildRequestBody('google', ANSWERS);
  assert.equal(req.url, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent');
  assert.equal(req.headers['x-goog-api-key'], undefined, 'key is attached only by summarizeWithLlm');
  assert.match(req.body.systemInstruction.parts[0].text, /Tanı koyma/);
  assert.match(req.body.systemInstruction.parts[0].text, /Kardiyoloji/);
  assert.equal(req.body.contents.length, 1);
  assert.equal(req.body.contents[0].role, 'user');
  assert.match(req.body.contents[0].parts[0].text, /PATIENT_RESPONSES/);
  assert.match(req.body.contents[0].parts[0].text, /Nefes darlığı/);
  assert.equal(req.body.generationConfig.responseMimeType, 'application/json');
  assert.equal(req.body.generationConfig.temperature, 0);

  let captured = null;
  const fetchImpl = async function (url, init) {
    captured = { url: url, init: init };
    return {
      ok: true, status: 200,
      json: async function () {
        return { candidates: [{ content: { parts: [{ text: '{"ignored":true}', thought: true }, { text: '```json\n' + JSON.stringify(draftFor(ANSWERS)) + '\n```' }] } }] };
      }
    };
  };
  const result = await llm.summarizeWithLlm({ provider: 'google', apiKey: 'test-google-key', answers: ANSWERS, fetchImpl: fetchImpl });
  assert.equal(captured.url, 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent');
  assert.equal(captured.init.headers['x-goog-api-key'], 'test-google-key');
  assert.equal(captured.init.headers.authorization, undefined);
  assert.equal(result.provider, 'google');
  assert.equal(result.providerLabel, 'Google Gemini');
  assert.equal(result.model, 'gemini-2.5-flash');
  assert.ok(result.fields.warning_symptoms.includes('Soğuk terleme'));

  let overrideUrl = '';
  const custom = await llm.summarizeWithLlm({
    provider: 'google', apiKey: 'k', model: 'gemini-2.0-flash', answers: ANSWERS,
    fetchImpl: async function (url) { overrideUrl = url; return { ok: true, status: 200, json: async function () { return { candidates: [{ content: { parts: [{ text: JSON.stringify(draftFor(ANSWERS)) }] } }] }; } }; }
  });
  assert.ok(overrideUrl.includes('/models/gemini-2.0-flash:generateContent'));
  assert.equal(custom.model, 'gemini-2.0-flash');
});

test('network errors and timeouts map to distinct Turkish fallback reasons', async function () {
  await assert.rejects(function () {
    return llm.summarizeWithLlm({ provider: 'openai', apiKey: 'k', answers: ANSWERS, fetchImpl: async function () { throw new TypeError('fetch failed'); } });
  }, function (err) { return err.userMessage === 'Sağlayıcıya ulaşılamadı.'; });

  await assert.rejects(function () {
    return llm.summarizeWithLlm({
      provider: 'openai', apiKey: 'k', answers: ANSWERS, timeoutMs: 20,
      fetchImpl: function (url, init) {
        return new Promise(function (resolve, reject) {
          init.signal.addEventListener('abort', function () {
            const abortErr = new Error('aborted');
            abortErr.name = 'AbortError';
            reject(abortErr);
          });
        });
      }
    });
  }, function (err) { return err.userMessage === 'Sağlayıcı isteği zaman aşımına uğradı.'; });
});
