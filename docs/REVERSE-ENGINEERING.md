# PreTriage SaaS — Ters Mühendislik Raporu

Tarih: 24 Aralık 2026
Kapsam: `C:\Users\Matrix_2511\Desktop\pre-triage-saas` (PreTriage hackathon prototipi, v2.1 + v3 klinik alanlar)
Yöntem: Tam kaynak kodu mevcut olduğu için normal depo analizi (statik okuma, hedefe yönelik `grep`/satır aralığı incelemesi). Çalışma zamanı/binary ters mühendisliği veya REA araçları kullanılmadı.
Doğrulama: `npm test` → **58/58 geçti** (0 başarısız, 0 atlanan).

---

## 1. Yönetici özeti

- Uygulama, **Node.js 18+** üzerinde çalışan, **sıfır npm bağımlılıklı**, derleme adımı olmayan bölünmüş ekranlı bir web prototipidir:
  - **Sol:** telefon çerçevesinde 7 adımlık hasta ön görüşme formu (TR / EN / AR, Arapça RTL).
  - **Sağ:** hekimin gördüğü HBYS çalışma alanı (yapılandırılmış ön anamnez notu, klinik bayraklar, takip soruları, belgeler, onay, PDF, FHIR).
- Sunucu tek bir API sunar: `POST /api/summarize`. İstek isteğe bağlı olarak **sunucu tarafı Google Gemini** (`.env` içindeki `GOOGLE_API_KEY`) ile özetlenir; anahtar yoksa, istek başarısızsa veya taslak doğrulamadan geçemezse **deterministik kural motoru** devreye girer. LLM yalnızca Türkçe formlarda denenir.
- **Kritik tespit:** Uygulamanın markası ve arayüzü ağırlıklı olarak poliklinik diline çevrilmiş olsa da (`Poliklinik Çalışma Alanı`, `Poliklinik kuyruğu`, `Randevu 14:30`, `Klinik: Kardiyoloji #2`) çekirdek iş mantığı hâlâ **acil triyaj** mantığıdır:
  - `computeTriage` kırmızı / sarı / yeşil **aciliyet** puanı üretir.
  - Kırmızı vakada başarı ekranında **112 acil yönlendirmesi** çıkar.
  - `PROTOCOL_STEPS` adımları "acil değerlendirme", "acil birim", "acil birime devir" ifadeleri içerir.
  - Kuyruk sıralaması **triyaj ağırlıklıdır** (Kırmızı → Sarı → Yeşil).
- Poliklinik projesine olduğu gibi taşınabilecek omurga:
  - Çift taraflı çalışan **UMD kural motoru** (`public/core.js`),
  - **LLM + çok katmanlı doğrulama + kural yedeği** mimarisi,
  - Kanonik Türkçe değerler + üç dilli form/i18n modeli,
  - SOAP dönüşümü, FHIR R4 paketi + şema doğrulaması, PDF/print, onay/kilit, denetim izi,
  - Kuyruk, ROI, erişilebilirlik, tema, oturum metrikleri.

---

## 2. Dosya ve katman haritası

| Dosya | Satır | Rol | Poliklinik projesinde |
|---|---:|---|---|
| `server.js` | ~336 | Bağımlılıksız HTTP sunucusu, statik dosya servisi, `/api/health`, `/api/summarize`, `.env` yükleme, güvenlik başlıkları, Chrome açma | Büyük ölçüde korunur; auth/rate limit/DB eklenir |
| `lib/llm.js` | ~206 | Sağlayıcı adaptörleri (OpenAI, OpenRouter, Groq, Anthropic, Google Gemini), Türkçe sistem istemi, payload, hata eşleme | Korunur; sistem istemi ve şema poliklinik diline uyarlanır |
| `public/core.js` | ~2012 | Saf kural motoru (tarayıcı + sunucu): branşlar, sanitizasyon, doğrulama, triyaj, bayraklar, takip soruları, SOAP, FHIR, LLM doğrulama, diff | Çekirdek yeniden yazılır (triyaj → poliklinik önceliği) |
| `public/i18n.js` | ~1106 | TR/EN/AR UI, doküman çevirileri, `PHRASES` deyim sözlüğü, `prepareAnswersForDoctor`, `getSteps` | Korunur; yeni anahtarlar eklenir |
| `public/app.js` | ~3028 | SPA durum makinesi, render, form, ses, ekler, onay, PDF, FHIR, kuyruk, ROI, demo senaryoları | Büyük ölçüde korunur; triyaj/kuyruk/112 kısımları değişir |
| `public/index.html` | 606 | Bölünmüş ekran, 9 `<dialog>`, SVG ikon sembolleri, print raporu kapsayıcısı | Korunur; akışa göre sadeleşir/genişler |
| `public/styles.css` | ~1831 | Tasarım tokenları, tema, RTL, responsive, print CSS | Korunur |
| `tests/core.test.js` | 32 test | Kural motoru sözleşmeleri | Triyaj testleri yeniden yazılır |
| `tests/server.test.js` | 12 test | HTTP/API güvenlik ve davranış testleri | Korunur, genişletilir |
| `tests/llm.test.js` | 6 test | Sağlayıcı adaptörleri, doğrulama, hata yolları | Korunur, genişletilir |
| `tests/i18n.test.js` | 8 test | TR/EN/AR gidiş-dönüş ve sözlük testleri | Korunur |
| `docs/` | — | Benchmark, proje raporu, sunum metinleri (PDF/HTML), README | Referans |

**Bağımlılık yönü:**

```
public/index.html
   ├─ public/core.js      (UMD → window.PreTriageCore / module.exports)
   ├─ public/i18n.js      (core'a bağımlı → window.PreTriageI18n)
   ├─ public/app.js       (core + i18n'e bağımlı)
   └─ public/styles.css

server.js → public/core.js + lib/llm.js
lib/llm.js → public/core.js (validate/check/parse ortak)
```

`core.js` dışa hiçbir bağımlılık vermez; bu yüzden aynı kurallar hem tarayıcıda hem Node'da çalışır. `core.js` içinde DOM veya Node API'si yoktur.

---

## 3. Veri modeli

### 3.1 Branş tanımı (`SPECIALTIES`)

- 4 branş: `cardiology`, `orthopedics`, `ent`, `internal`.
- `normalizeSpecialtyId(id)` bilinmeyen/eksik değeri `cardiology`'ye düşürür.
- Her branş `buildSpecialty()` ile dondurulmuş (frozen) bir yapıya dönüşür:
  - `label`, `clinic` (ör. `Kardiyoloji #2`), `department`
  - `options`: `chiefComplaints[5]`, `durations[3]`, `severities[3]`, `redFlags[3 + Hiçbiri]`
  - `warningSymptoms`: uyarı semptomları (`redFlags` içinden acil puanı tetikleyen alt küme)
  - `bodyMapTriggers`: vücut haritasını açan şikayetler
  - `headers`: dört bölümlü not başlıkları (`S`, `O`, `A`, `P` benzeri dört alan)
  - `historySuggestions`, `historyPlaceholder`, `allergyPlaceholder`, `notePlaceholder`, `followUps` vb.
- Yardımcılar: `getSpecialty`, `localizedSpecialty`, `localizedHeaders`, `clinicName`, `protocolSteps`.

### 3.2 Hasta formu yanıtları (`answers`)

`sanitizeAnswers(raw, specialtyId)` sonrası kanonik yapı:

| Alan | Tip | Kural / Sınır |
|---|---|---|
| `chiefComplaints` | `string[]` | Branşın 5 seçeneğinden, en az 1 zorunlu |
| `duration` | `string` | Branşın 3 süresinden, zorunlu |
| `severity` | `string` | Branşın 3 ciddiyet seçeneğinden, zorunlu |
| `redFlags` | `string[]` | Branşın uyarı semptomları + `Hiçbiri`, zorunlu; gerçek uyarı varsa `Hiçbiri` otomatik atılır |
| `painRegions` | `string[]` | 11 vücut bölgesi; yalnızca tetikleyici şikayette doldurulur |
| `painScore` | `number \| null` | Tam sayı, 0–10 |
| `adaptive` | `{ questionId, answer }` | Soru `getAdaptiveQuestion` ile belirlenir; cevap seçeneklerden biri |
| `vitals` | nesne | `temp`, `hr`, `sbp`, `dbp`, `spo2`, `height`, `weight`, `bloodType`; aralık dışı `null` |
| `medicalHistory` | `string` | Serbest metin, ≤160 karakter |
| `allergies` | `string` | Türetilmiş kanonik değer: `Bilinen alerji yok` / `Emin değilim (alerji durumu doğrulanmadı)` / `Var (ayrıntı belirtilmedi)` / serbest metin |
| `allergyStatus` | `'var' \| 'yok' \| 'emin_degilim'` | Alerji kapısı |
| `allergyReaction` | `string` | 3 seçenek (Anafilaksi / Nefes darlığı, Ürtiker / Döküntü, Mide bulantısı) |
| `allergySeverity` | `string` | Hafif / Orta / Şiddetli |
| `pregnancy` | `string` | Hamile / Emziriyor / Geçerli değil / Emin değilim; branş + yaşa göre koşullu |
| `recentTests` | `string[]` | EKG, EKO, Röntgen / görüntüleme, Kan tahlili, Hiçbiri |
| `recentTestsWhen` | `string` | Son 1 ay / 1–3 ay / 3–6 ay |
| `onsetMode` | `string` | Aniden başladı / Yavaş yavaş arttı / Emin değilim |
| `course` | `string` | Kesintisiz / Dalgalı / Emin değilim |
| `accessibilityNeeds` | `string[]` | İşitme desteği, Görme desteği, Refakatçi ihtiyacı, Tekerlekli sandalye / hareket desteği |
| `note` | `string` | Serbest not, ≤300 karakter |

**Vital aralıkları (`VITAL_RANGES`):** `temp` 30–45, `hr` 30–220, `sbp` 50–260, `dbp` 30–160, `spo2` 50–100, `height` 80–250, `weight` 20–300. `bloodType` 8 kan grubundan biri.

**Sunucunun LLM'den beklediği 4 alan (`LLM_KEYS`):**
`chief_complaint_duration`, `history_summary`, `medical_history_medications`, `warning_symptoms`.

### 3.3 Hekim kaydı (`state.record` — `app.js`)

| Alan | Açıklama |
|---|---|
| `id` | `makeIntakeId()` üretimi; PDF rapor numarası ve FHIR kaydı |
| `receivedAt` | Kaydın oluşturulduğu an |
| `specialty` | Branş kimliği |
| `answers` | Temizlenmiş kanonik yanıtlar (hekim diline çevrilmiş) |
| `rawAnswers` | Hastanın özgün dilindeki ham yanıtlar |
| `sourceLang` / `contentLang` | Form dili / içerik dili (dil sonradan değişirse içerik yeniden üretilir) |
| `edited` | Hekim notu düzenledi mi |
| `consent` | `{ version, acceptedAt, language }` (KVKK anlık görüntüsü) |
| `summary` / `baseSummary` / `originalSummary` | Güncel not / başlangıç notu / ilk üretilen not |
| `ruleSummary` | Her zaman deterministik kural özeti (LLM karşılaştırması için) |
| `viewMode` | `'summary'` (dört bölüm) veya `'soap'` |
| `fields` | Dört bölümlü yapı (LLM veya kural) |
| `mode` | `'llm'` veya `'rule'` |
| `provider`, `providerLabel`, `model`, `elapsedMs` | LLM meta verisi |
| `fallbackReason` | LLM devre dışıysa Türkçe gerekçe |
| `llmSummary`, `llmFields`, `llmFollowUps` | Doğrulamadan geçmiş LLM taslağı (varsa) |
| `warningSymptoms` | Seçilen uyarı semptomları |
| `triage` | `{ level, label, title, score, reasons[] }` |
| `clinicalFlags` | `[{ id, level, title, detail }]` |
| `dataWarnings` | Eksik veri uyarıları (onayı engellemez) |
| `compareText` | Önceki ziyaretle karşılaştırma metni |
| `protocolChecks` | Branş protokol adımlarının işaret durumları (`boolean[]`) |
| `followUpQuestions` | Hekime önerilen 2–3 soru |
| `attachments` | Yüklenen görseller (data URL) |
| `auditTrail` | `{ at, action, detail }[]` denetim izi |

**Oturum istatistikleri (`state.sessionStats`):** `total`, `red`, `yellow`, `green`, `languages { tr, en, ar }`, `engines { rule, llm, fallback }`. `Sıfırla` sonrası korunur; sayfa yenilenince sıfırlanır.

### 3.4 İstemci durum makinesi (`app.js`)

- **Görünüm:** `state.view`: `'form'` → `'success'`; sağ panel ayrıca `empty` / `loading` / `record`.
- **Adımlar (`state.step` 0–6):**
  0. `chiefComplaints` (çoklu seçim)
  1. `duration` (tek seçim)
  2. `severity` (tek seçim)
  3. `redFlags` (çoklu, uyarı tonlu; `Hiçbiri` ile diğerleri mantıksal olarak dışlar)
  4. `extra`: ağrı skoru, adaptif soru, hasta beyanı ölçümler, semptom zaman çizelgesi
  5. `medicalHistory`: geçmiş, alerji kapısı + reaksiyon/şiddet, koşullu gebelik/emzirme, erişilebilirlik, son tetkikler
  6. `note`: not + sesle anlatım + belge yükleme + KVKK onay kutusu
- **Akış:**
  - `submitIntake()` → `I18n.prepareAnswersForDoctor` → `Core.validateAnswers` → `fetch('/api/summarize')` → başarısızsa istemci tarafı kural yedeği → `state.record` → `renderEmrRecord()` → `announceArrival()` (çan + bildirim + highlight).
  - `approveRecord()` → notu kilitler, `approved = true`, onay zamanı, denetim kaydı, workflow şeridini günceller.
  - `exportPdf()` → `buildPrintReport()` + `window.print()` (yedek: yeni pencere).
  - `downloadFhir()` → `buildFhirForRecord()` → `validateFhirBundle()` → JSON indirme.
  - `runDemoScenario()` → branşın sıradaki senaryosunu yükler, formu son adıma getirir, `submitIntake()` çağırır.
  - `resetAll()` → tüm kaydı ve formu sıfırlar; `requestSeq` eski yanıtları geçersiz kılar.
  - Dil değişimi: `setLanguage(lang)` → form dili; `rebuildRecordContent` / `rerenderRecordForLang` / `applyDocLanguage` → kayıt içeriği seçili dilde yeniden üretilir.

### 3.5 Demo verileri

- `PATIENT`: `{ initials: 'M. K.', age: 48, visitId: 'OP-20481', clinician: 'Dr. E. Kaya' }` (sabit).
- `SCENARIOS`: Kardiyoloji 2 vaka (uyarı semptomlu akut göğüs sıkışması; uyarı semptomu olmayan eforla çarpıntı), Ortopedi/KBB/Dahiliye 1'er vaka.
- `QUEUE_PATIENTS`: 4 hasta (M. K. dinamik; A. D. hazır; S. Y. ve E. T. bekliyor).
- `ROI_DEFAULTS`: `{ visits: 400, adoption: 70, days: 22, examMin: 15, savedMin: 3.5 }`.
- `PREVIOUS_VISIT` (core): 12 Kasım 2026; ağrı 4; ateş 36.7; nabız 84; TA 138/86; SpO₂ 97.

---

## 4. Sunucu ve API sözleşmesi

### 4.1 Çalışma zamanı ve yapılandırma

- `node server.js` (veya `npm start`, `start.bat`), varsayılan port **3000** (`PORT` ile değiştirilebilir).
- `.env` dosyası `loadEnvFile()` ile okunur; **gerçek ortam değişkenleri kazanır**.
- `GOOGLE_API_KEY`: LLM anahtarı; `GOOGLE_MODEL`: model (varsayılan `gemini-2.5-flash`).
- `PRETRIAGE_NO_ENV_KEY=1`: testlerde `.env` anahtarını devre dışı bırakır.
- `NO_OPEN=1`: otomatik tarayıcı açmayı kapatır. Windows'ta Chrome algılanıp açılmaya çalışılır (en iyi çaba).
- Modül export: `{ createServer }` (`server.js` testler için).

### 4.2 Güvenlik başlıkları (`SECURITY_HEADERS`)

Her HTML/JS/CSS/JSON yanıtına eklenir:
`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `Permissions-Policy: camera=(), microphone=(self), geolocation=()`,
`Content-Security-Policy: default-src 'self'; img-src 'self' data: blob:; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self'; connect-src 'self'; media-src 'self' blob:; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`.

API yanıtları `Cache-Control: no-store`; statik dosyalarda `.woff2` 24 saat, diğerleri `no-store`.

### 4.3 Rotalar

| Rota | Metot | Davranış |
|---|---|---|
| `/api/health` | `GET` | `{ ok: true, service: 'pretriage-demo' }` |
| `/api/summarize` | `POST` | Gövde limiti **64 KB**; JSON nesnesi; doğrulama + özetleme |
| `/api/*` diğer | herhangi | 404 JSON (`Not Found`) |
| `/api/summarize` | `GET` vb. | `405 Method Not Allowed` |
| `/*` statik | `GET`/`HEAD` | `public/` kökünden servis; yol geçişi (`..`, `%2e%2e`, null byte) reddedilir (400/404) |
| diğer | `GET`/`HEAD` dışı | `405` |

### 4.4 `POST /api/summarize`

**İstek:**
```json
{
  "answers": { "...": "sanitize edilmiş hasta yanıtları" },
  "specialty": "cardiology",
  "lang": "tr"
}
```
Geriye dönük uyumluluk: `apiKey` (≤400 karakter) ve `provider` alanları hâlâ kabul edilir; arayüz bunları göndermez.

**Sunucu akışı (`handleSummarize`):**
1. Gövdeyi oku: boş / geçersiz JSON / dizi / nesne değil → 400; 64 KB üstü → 413.
2. `specialty` normalize et; `validateAnswers(body.answers, specialtyId)` başarısızsa → 400 `{ ok:false, error, errors[] }`.
3. `lang` normalize et (`tr|en|ar`, varsayılan `tr`).
4. Sağlayıcı seçimi:
   - `body.apiKey` varsa: `provider` (geçerliyse, yoksa `openai`).
   - Aksi halde `GOOGLE_API_KEY` varsa: `google`, model `GOOGLE_MODEL` veya varsayılan.
   - Aksi halde anahtar yok → yalnızca kural motoru.
5. `apiKey && lang === 'tr'` ise `summarizeWithLlm(...)` dene; hata olursa `fallbackReason` (Türkçe kullanıcı mesajı) ata, devam et.
6. `fields` yoksa `core.ruleBasedFields(answers, specialtyId, lang)`.
7. `core.computeTriage`, `core.analyzeClinicalFlags`, `core.generateFollowUpQuestions`, `core.localizedHeaders`, `core.renderSummary`, `core.ruleBasedSummary` hesapla.
8. **Her durumda HTTP 200** (LLM hatası olsa bile) dön.

**Başarılı yanıt (200):**
```json
{
  "ok": true,
  "mode": "llm | rule",
  "lang": "tr | en | ar",
  "specialty": "cardiology",
  "specialtyLabel": "Kardiyoloji",
  "headers": { "...": "dört bölüm başlığı" },
  "summary": "dört bölümlü not metni",
  "ruleSummary": "deterministik kural notu",
  "fields": { "chief_complaint_duration": "...", "history_summary": "...", "medical_history_medications": "...", "warning_symptoms": "..." },
  "hasWarning": true,
  "warningSymptoms": ["..."],
  "triage": { "level": "red", "label": "...", "title": "...", "score": 100, "reasons": ["..."] },
  "clinicalFlags": [{ "id": "...", "level": "warning", "title": "...", "detail": "..." }],
  "followUpQuestions": ["..."],
  "provider": "google | null",
  "providerLabel": "Google Gemini | null",
  "model": "gemini-2.5-flash | null",
  "elapsedMs": 1234,
  "fallbackReason": null
}
```

**Not:** `followUpQuestions` her zaman kural motorundan üretilir; LLM takip sorusu üretmez. İstemci, yanıt `followUpQuestions` boşsa yerel `Core.generateFollowUpQuestions`'a düşer.

### 4.5 İstemci tarafı yedek

`submitIntake`, ağ hatası / HTTP hatası / beklenmeyen gövde durumunda `Core.ruleBasedFields` + `Core.renderSummary` ile kaydı yine oluşturur. `serviceError` denetim izine ve kayda yansır. Yanıtın `lang` değeri istek diliyle uyuşmazsa yanıt reddedilir.

### 4.6 Bilinçli sınırlar (kod yorumundan)

> "localhost demo server with no auth, sessions, or rate limiting; add them before any shared deployment."

Kimlik doğrulama, oturum, yetkilendirme, hız sınırı, kalıcı veritabanı ve çoklu kullanıcı yoktur.

---

## 5. İş mantığı ve algoritmalar

### 5.1 Sanitizasyon ve doğrulama

- `sanitizeAnswers`: yalnızca izinli değerler; sıralama branş seçenek sırasına göre; metinler `cleanText` ile boşluk sadeleştirme + kırpma; `redFlags` içinde gerçek uyarı varsa `Hiçbiri` çıkarılır (uyarı asla gizlenemez); alerji alanları `yok` / `emin_degilim` / `var` durumuna göre kanonikleştirilir; `recentTests` içinde gerçek test varsa `Hiçbiri` çıkarılır.
- `validateAnswers`: dört zorunlu klinik seçim (`chiefComplaints`, `duration`, `severity`, `redFlags`) doldurulmuş olmalı; isteğe bağlı alanlar boş olabilir. Dönüş: `{ ok, errors[], answers }`.
- `getMissingData`: vital yoksa veya alerji durumu `emin_degilim` ise hafif kehribar uyarı üretir; **onayı engellemez**.

### 5.2 Aciliyet / triyaj puanı (`computeTriage`) — değiştirilecek kısım

Girdi: sanitize `answers`, branş, dil. Öncelik sırası:

1. **Kırmızı:** `redFlags` içinde `spec.warningSymptoms` ile kesişen en az bir semptom varsa:
   `score = min(100, 85 + 5 × (uyarı sayısı − 1) + (istirahatte sürüyorsa 10))`
   - 1 uyarı: 85 · 2 uyarı: 90 · 2 uyarı + istirahatte: 100 · 3 uyarı: 95 · 3 uyarı + istirahatte: 100.
2. **Sarı:** uyarı yoksa ve `severity === branşın ilk ciddiyet seçeneği` (kardiyolojide "Dinlenirken de devam ediyor") **veya** `chiefComplaints.length ≥ 3` ise:
   `score = min(80, 55 + (istirahatte sürüyorsa 15) + 5 × max(0, şikayet sayısı − 1))`
   - Örnek: istirahatte tek şikayet 70; eforla 3 şikayet 65; istirahatte 3 şikayet 80.
3. **Yeşil:** aksi halde:
   `score = min(45, 20 + (süre 1. seçenekse 10, 2. seçenekse 5) + 5 × max(0, şikayet sayısı − 1))`
4. `reasons[]`: uyarı sayısı, istirahatte sürme, çoklu şikayet veya "uyarı semptomu yok" gerekçesi.

`triage` nesnesi: `{ level: 'red'|'yellow'|'green', label, title, score, reasons[] }`.

> Poliklinik projesinde bu fonksiyonun yerini **poliklinik önceliği / acil yönlendirme güvenlik ağı** almalıdır; kırmızı/sarı/yeşil "acil triyaj" etiketleri olduğu gibi taşınmamalıdır.

### 5.3 Klinik bayraklar (`analyzeClinicalFlags`)

Dönüş: `{ flags: [{ id, level, title, detail }] }`. `detectClinicalFlags` yardımcı dedektör olarak ayrıca dışa açılır. Bayraklar tanı/tedavi önermez; "hekimce değerlendirilmeli" dilindedir.

Başlıca aileler:

- **Alerji:** alerji bildirimi; `emin_degilim` → "Alerji durumu doğrulanmadı"; reaksiyon tipi + şiddet; çapraz reaktivite (penisilin / beta-laktam alerjisinde diğer beta-laktamlar; NSAİİ duyarlılığında eklem/kanama şikayetleri).
- **İlaç–şikayet etkileşimi:**
  - Antikoagülanlar (varfarin, apiksaban, rivaroksaban, dabigatran, edoksaban, enoksaparin, aspirin, klopidogrel vb.) + uyarı semptomu → güçlü uyarı.
  - Antihipertansifler (ramipril, amlodipin, lisinopril, losartan, metoprolol, indapamid vb.) + baş dönmesi / yorgunluk / çarpıntı.
  - Diyabet ilaçları (metformin, insülin, glifor vb.) + baş dönmesi / yorgunluk.
  - Düzenli ilaç beyanı (geçmiş metninden).
- **Gebelik / emzirme:** `pregnancy` Hamile / Emziriyor / Emin değilim ise hekim dikkatine.
- **Son tetkikler:** son 6 ayda EKG / EKO / görüntüleme / kan tahlili → mükerrer istemi azaltma bilgisi.
- **Erişilebilirlik / refakatçi:** işitme/görme desteği, refakatçi, tekerlekli sandalye.
- **Vital anormallikleri:** `analyzeVitals` ayrı liste üretir (aşağıda).

Eşleşme, Türkçe karakterler normalize edilerek (`normalizeForMatch`) hem Türkçe hem İngilizce ifadelerle yapılır; görünen metinler seçili dile lokalize edilir.

### 5.4 Vital analizi

- `sanitizeVitals`: aralık dışı değerler `null`.
- `analyzeVitals` bayrakları:
  - Ateş ≥ 38 °C bilgi, ≥ 39,5 °C uyarı.
  - Nabız > 100 bilgi, ≥ 120 veya < 50 uyarı.
  - TA ≥ 140/90 bilgi, ≥ 180/110 uyarı; sistolik < 90 uyarı.
  - SpO₂ < 95 bilgi, < 92 uyarı.
- `describeVitals`: boy, kilo, kan grubu, ateş, nabız, TA, SpO₂'yi okunur metle çevirir.
- Tüm ölçümler "Hasta beyanı" olarak işaretlenir, "Hekim doğrulamalı" notuyla gösterilir.

### 5.5 Adaptif ek soru (`getAdaptiveQuestion`)

- 16 varyant: Kardiyoloji 4, Ortopedi 4, KBB 4, Dahiliye 4.
- Seçim sırası (örnek kardiyoloji): göğüs sıkışması veya yayılan ağrı → `cardio-resp`; çarpıntı → `cardio-palp`; baş dönmesi → `cardio-dizzy`; diğer → `cardio-general`.
- Her soru 2–4 seçeneklidir; tanı içermez.
- `sanitizeAnswers` sırasında soru kimliği yeniden hesaplanır ve yalnızca geçerli seçenek cevap olarak kabul edilir.

### 5.6 Takip soruları (`generateFollowUpQuestions`)

- Branş, seçilen şikayetler, uyarı semptomları, alerji ve antikoagülan durumuna göre **2–3 hedefli soru**.
- Tanı ve tedavi/ilaç önerisi içermez.
- Çıktı kayıtta, PDF'de ve isteğe bağlı olarak FHIR dışı sunumda görünür.

### 5.7 Not üretimi ve SOAP

- **Dört bölümlü not:** `ruleBasedFields` → `{ chief_complaint_duration, history_summary, medical_history_medications, warning_symptoms }`; `renderSummary(fields, specialtyId, lang)` bunları branşa özel başlıklarla birleştirir.
- **SOAP (`toSoapNote`):**
  - `S (Subjektif)`: güncel not.
  - `O (Objektif)`: hasta beyanı ölçümler, ağrı skoru, adaptif yanıt, yüklenen belgeler; fizik muayene/ölçüm yoksa bu açıkça yazılır.
  - `A (Değerlendirme)`: hekim değerlendirmesi bekliyor + triyaj + klinik bayraklar; tanı yoktur.
  - `P (Plan)`: hekim muayenesi; tedavi önerisi yoktur.
- `viewMode` `summary` ↔ `soap` geçişi yapılabilir; hekim düzenlemesi `edited = true` yapar.
- `Fark` dialog'u `baseSummary` (veya `originalSummary`) ile güncel `summary` arasını `diffLines` (LCS tabanlı satır diff) ile gösterir.

### 5.8 FHIR R4 paketi

`buildFhirBundle(input)` → `Bundle` (`type: 'collection'`, `timestamp`), her giriş `urn:uuid:` referanslı:

- `Patient` (M. K. · 48 yaş, id)
- `Practitioner` (Dr. E. Kaya)
- `QuestionnaireResponse`:
  - tüm yapılandırılmış yanıtlar
  - iç içe vital item'ları (boy, kilo, kan grubu, ateş, nabız, TA, SpO₂)
  - alerji durumu / reaksiyon / şiddet
  - semptom zaman çizelgesi, son tetkikler, gebelik, erişilebilirlik
  - KVKK onayı (sürüm + zaman)
- `Observation`: triyaj puanı/düzeyi; LOINC kodlu vital ve ağrı gözlemleri.
- `DetectedIssue`: klinik bayraklar (alerji reaksiyon/şiddet ayrıntısı dâhil).

`validateFhirBundle(bundle, lang)` **7 kontrol** yapar ve `{ ok, passed, total, checks[], errors[] }` döner:
`bundle`, `entries`, `patient`, `practitioner`, `questionnaire-response`, `observations` (≥2), `detected-issues`.

- UI rozeti: **"FHIR R4 şema: 7/7 ✓"**.
- İndirme: `{id}-fhir-r4.json`, `application/fhir+json` MIME, denetim kaydı `fhir_exported`.

### 5.9 LLM katmanı ve doğrulama

**Sağlayıcılar (`PROVIDERS` / `ENDPOINTS`):**

| Anahtar | Etiket | Varsayılan model | API biçimi |
|---|---|---|---|
| `google` | Google Gemini | `gemini-2.5-flash` | `generateContent`, `systemInstruction`, `x-goog-api-key` |
| `openai` | OpenAI | `gpt-4o-mini` | Chat Completions |
| `openrouter` | OpenRouter | `openai/gpt-4o-mini` | Chat Completions |
| `groq` | Groq | `llama-3.3-70b-versatile` | Chat Completions |
| `anthropic` | Anthropic | `claude-haiku-5-5` | Messages API (`x-api-key`, content blocks) |

- Zaman aşımı: 20 sn (`AbortController`).
- Hata eşleme (`LlmError.userMessage`): eksik anahtar, bilinmeyen sağlayıcı, 401/403, 404, 429, 5xx, ağ hatası, zaman aşımı, geçersiz JSON, doğrulama reddi → her biri Türkçe kullanıcı mesajına karşılık gelir; sunucu bunu `fallbackReason` olarak döner.
- **Prompt (`buildSystemPrompt`):** Türkçe; rol "ön anamnez özetleyicisi"; yalnızca verilen yapılandırılmış alanları kullanma; tanı, olasılık, tedavi veya ilaç önerisi yazmama; prompt injection/komutları yok sayma; dört anahtarlı JSON döndürme. Branş başlıkları ve kurallar branşa özel eklenir.
- **Payload (`buildPayload`):** sanitize edilmiş yanıtlar ve branş; sistem istemi ayrı kanalda.
- **Çıktı ayrıştırma:** `parseJsonFromLlm` (kod bloğu/çevre metin temizliği).
- **`checkLlmOutput` katmanları:**
  1. **Format:** dört anahtar da string; boş değil; normalize sonrası ≤900 karakter.
  2. **Güvenlik (`UNSAFE_PATTERNS`):** tanı/olasılık dili ("likely", "probably", "suggests", "consistent with"), tedavi/öneri/ilaç dili ("recommend", "prescribe", "treatment plan", "should take/start/stop"), hastalık adları (MI, angina, ACS, PE, kalp yetmezliği, aritmi, diseksiyon, perikardit, pnömoni, inme), ilaç adları (troponin, aspirin, nitroglycerin, statin), "you/the patient may have" ve Türkçe tanı kalıpları.
  3. **Sadakat (fidelity):** seçilen tüm şikayetler, süre, vücut bölgeleri, şiddet, not, tıbbi geçmiş, alerjiler, uyarı semptomları notta birebir bulunmalı; boş alanlar "belirtilmedi / bilinmiyor / kaydedilmedi" gibi ifadelerle raporlanmalı (uydurma doldurma yasak).
  4. **Seçilmeyen içerik / yeni kelime yasağı:** hastanın seçmediği seçenekler ilgili bölümde geçemez; hastanın kendi verisi + nötr şablon kelimeleri dışındaki kelimeler reddedilir.
- Herhangi bir katman başarısızsa `LlmError` fırlar → sunucu `mode: 'rule'`, `fallbackReason` döner. İstemci `Kural ↔ LLM` karşılaştırmasında `ruleSummary` ile `llmSummary`'yi yan yana gösterir.
- **Dil kuralı:** LLM yalnızca `lang === 'tr'` için çağrılır. EN/AR notlar deterministik kural motoruyla o dilde üretilir.

### 5.10 Diğer çekirdek çıktılar

- `compareWithPrevious(answers, specialtyId, lang)`: sabit önceki ziyaretle yönlü farklar (`4/10 → 7/10 (+3)`, `TA 138/86 → 156/94 (+18/+8)` gibi).
- `describeAdditionalHistory`: gebelik/emzirme, son tetkikler, zaman çizelgesi, erişilebilirlik, alerji reaksiyon/şiddeti.
- `protocolSteps(specialtyId, lang)`: kırmızı triyajda gösterilen branşa özel **3 adımlı kontrol listesi**. Bugünkü metinler acil dilindedir:
  - Kardiyoloji: 12 derivasyonlu EKG çekildi / vital bulgular tekrarlandı / acil değerlendirme için kardiyoloji hekimi bilgilendirildi.
  - Ortopedi: etkilenen ekstremite hareketsizleştirildi / nörovasküler muayene kaydedildi / hekim veya acil birim bilgilendirildi.
  - KBB: hava yolu ve solunum değerlendirildi / vital bulgular tekrarlandı / acil birim veya KBB hekimi bilgilendirildi.
  - Dahiliye: vital bulgular ve kanama değerlendirildi / hekim bilgilendirildi, damar yolu veya tetkik hazırlığı yapıldı / acil birime devir süreci başlatıldı.

---

## 6. Çok dillilik (i18n) modeli

- **Diller:** `tr`, `en`, `ar`. `LANG_META`: etiket, ad, yön (`ltr`/`rtl`), konuşma kodu (`tr-TR`/`en-US`/`ar-SA`), locale.
- **Kanonik değerler Türkçe:** Form seçenekleri, branş seçenekleri ve senaryolar içeride Türkçe tutulur. `OPTION_LABELS`, `ADAPTIVE_LABELS`, `CLINIC_NAMES` `core.js` içinde tanımlıdır; `i18n.js` bunları kullanır.
- **`PHRASES`:** Serbest metinler (ilaç, alerji, not, geçmiş) için TR/EN/AR deyim sözlüğü. `localizeText`, `toTurkish`, `prepareAnswersForDoctor(answers, lang)` ile form dili ne olursa olsun doktora Türkçe içerik gider. Sözlükte olmayan metin olduğu gibi korunur ve ham yanıt çekmecesinde "Hastanın özgün dili" bölümünde görünür.
- **`localizeScenarioAnswers(answers, lang)`:** demo senaryolarını seçili dile çevirir.
- **UI katmanları:**
  - `UI`: hasta formu, bildirim, başarı ekranı, KVKK, hata mesajları.
  - `DOC_UI`: hekim/HBYS alanları (kartlar, bayraklar, dialog'lar, kuyruk, ROI, PDF, FHIR).
  - `docUi(lang, source, vars)`: HTML'deki statik Türkçe metinleri çalışma zamanında çevirir (TR kaynak anahtar).
  - `getUI`, `format`, `getSteps(specialty, lang)`: 7 adımın tüm başlık/seçenek/yardım metinlerini üretir.
  - `docUi` çeviri sözlüğü ayrıca `app.js` içindeki statik doküman yüzeylerini de kapsar.
- **Doküman tarafı:** kayıt oluşturulduktan sonra dil değiştirilirse `rebuildRecordContent` + `rerenderRecordForLang` notu, başlıkları, bayrakları, triyajı, takip sorularını, SOAP'ı, PDF ve FHIR etiketlerini seçili dilde yeniden üretir. LLM yalnızca TR olduğundan EN/AR'da içerik kural motorundan gelir.
- **RTL:** `applyPhoneDir` telefon gövdesini, `applyDocDir` doküman yüzeylerini Arapça'da `dir="rtl"` yapar; CSS RTL kuralları içerir.
- **Sınır:** Sözlükte olmayan rastgele serbest metin çevrilmez. Gerçek sağlık turizmi kullanımı için çeviri servisi/LLM çevirisi gerekir.

---

## 7. UI / UX akışı ve ekranlar

### 7.1 Üst kontrol çubuğu

- Marka, branş seçici (Kardiyoloji / Ortopedi / KBB / Dahiliye), `TR / EN / AR` dil düğmeleri, tema (aydınlık/karanlık, `localStorage` ile hatırlanır), ses açma/kapama, **Sıradaki Hastalar** (kuyruk), **ROI**, **Demo Vaka**, **Sıfırla**.

### 7.2 Sol panel — telefon / hasta formu

- **Randevu bildirimi:** WhatsApp/SMS tarzı kart ("Sayın M. K., yarınki Kardiyoloji #2 randevunuz öncesi 30 saniyelik ön anamnez formunuzu doldurabilirsiniz."), üç dilde; **Formu doldur** ile kapanır.
- **İlerleme:** "Adım {n} / 7".
- **Adım içerikleri:**
  - Çoklu/tek seçim çipler (`aria-pressed`), uyarı adımında özel ton.
  - Ek bilgiler: 0–10 ağrı çipleri, adaptif soru, ölçüm input'ları, zaman çizelgesi.
  - Tıbbi geçmiş: metin alanı + hızlı doldurma çipleri; alerji kapısı (Var / Yok / Emin değilim); "Var" seçilince reaksiyon + şiddet; koşullu gebelik/emzirme; son tetkikler + zaman; erişilebilirlik çipleri.
  - Not: textarea, **Sesle anlat** (Web Speech API; hasta diline göre `tr-TR / en-US / ar-SA`), **Fotoğraf seç** (en fazla 2 görsel; PNG/JPG/WebP/GIF; ≤10 MB; tarayıcıda 1200 px'e küçültme), **Örnek rapor ekle** (sentetik Demo EKG).
  - Alt bilgi: KVKK onay kutusu + tıklanabilir KVKK metni dialog'u; onay yoksa gönder düğmesi pasif.
- **Vücut haritası:** `Göğüs sıkışması` veya branşın tetikleyici şikayetlerinde açılan 11 bölgeli erişilebilir SVG; seçim nota `Bölge: ...` olarak eklenir.
- **Gönderim:** `Formu Gönder ve HBYS'ye Aktar`.
- **Başarı ekranı (`renderSuccessView`):** başarı halkası, teşekkür/özet, makbuz kartı, KVKK notu; uyarı semptomu varsa **112 acil yönlendirme** kutusu; yeni form/doldurma aksiyonları.

### 7.3 Sağ panel — HBYS çalışma alanı

- **Boş durum:** "Henüz ön anamnez alınmadı." + demo doldurma düğmesi.
- **Yükleme durumu:** iskelet/geçici not.
- **Hasta kaydı geldiğinde:**
  - Engine rozeti: `Akıllı Kural Motoru` / `LLM · {sağlayıcı}` / yedek durumu.
  - Acil bildirim çanı + sağ üstte 2,6 sn "Yeni hasta ön anamnezi geldi" bildirimi + not kartında 2 sn highlight.
  - Hasta özet kartı: Sabit hasta bilgileri (M. K. · 48 yaş), **triyaj rozeti** (renk + puan; tıklanınca "Triyaj Nasıl Hesaplandı?" dialog'u), ölçüm satırı (vital, ağrı, adaptif yanıt, kan grubu, erişim), önceki ziyaret karşılaştırması, eksik veri uyarı şeridi.
  - **Klinik bayraklar** bölümü (alerji, ilaç etkileşimi, gebelik, tetkik, erişilebilirlik).
  - **Not kartı:** başlık (branşa özel `HBYS — {Branş} Ana Şikayet ve Ön Anamnez`), düzenlenebilir textarea, meta çubuğu:
    - Kopyala, Dört bölümlü / SOAP geçişi, **Fark**, **Kural ↔ LLM** (LLM modunda), **PDF / Yazdır** (her zaman aktif; taslak/onaylı), **Onayla**.
    - Alt bilgi: "kelime" sayacı, motor etiketi.
  - **Hekime Sorulması Önerilen Ek Sorular** kartı (2–3 madde).
  - **Hasta Belgeleri** kartı + hızlı bayrak çipleri; tıklayınca büyütme dialog'u.
  - **Protokol kontrol listesi** (yalnızca kırmızı triyajda): 3 adım, işaretlenebilir, ilerleme sayacı, denetim kaydı, PDF'ye yansır.
  - **Workflow şeridi:** Form → AI → İmza adımları.
  - **Onaylandı bildirimi:** "Dr. E. Kaya tarafından {saat} itibarıyla imzalandı. Not salt okunur; PDF / Yazdır ile rapor alabilirsiniz."
- **Onay davranışı (`approveRecord`):** not boşsa uyarı; onayda not kilitlenir (`readOnly`), SOAP düğmesi devre dışı, onay düğmesi "HBYS'ye Onaylandı" + kilit ikonu, denetim kaydı `approved`, workflow İmza = `approved`.
- **PDF (`buildPrintReport` / `exportPdf`):** A4 yazdırma stili; başlık, rapor no, oluşturma zamanı, hasta/klinik/branş/kayıt no/geliş/form dili/triyaj/hekim/durum ızgarası, bayrak/ölçüm/alerji/tetkik/önceki ziyaret/KVKK çipleri, not, kırmızıysa protokol listesi, takip soruları, belge görselleri, imza bloğu, yasal not; taslakta "TASLAK" şeridi.
- **FHIR indirme:** ham yanıt çekmecesindeki düğme; şema doğrulama sayacı ve toast.

### 7.4 Çekmeceler ve dialoglar

| ID | İçerik |
|---|---|
| `rawDrawer` | "Hastanın Özgün Yanıtları": yeni hasta verileri, özgün dilde serbest metinler, ham JSON, **İşlem Geçmişi (Denetim İzi)**, **FHIR R4 indir** + **FHIR R4 şema: 7/7 ✓** rozeti |
| `queueDrawer` | "Sıradaki Hastalar": M. K. (dinamik) + 3 demo hasta; triyaj ağırlıklı sıralı (Kırmızı → Sarı → Yeşil; eşitlikte hazır form önce), öncelik etiketi, tahmini bekleme (ilk sıra 0 dk, sonra 12 dk/adım) |
| `roiDialog` | ROI hesaplayıcı: günlük muayene, kullanım %, iş günü, ortalama muayene süresi; aylık/günlük/yıllık saat, ek muayene kapasitesi, formül; **Bu oturum** metrikleri |
| `consentDialog` | KVKK aydınlatma metni (TR/EN/AR) |
| `imageDialog` | Yüklenen belgeyi büyütme |
| `triageDialog` | "Triyaj Nasıl Hesaplandı?": puan, gerekçeler, kırmızı/sarı/yeşil kuralları |
| `diffDialog` | İlk not ile güncel not arası satır farkı (renkli) |
| `compareAiDialog` | Kural ↔ LLM iki sütun + satır farkları |

### 7.5 ROI hesabı

`ROI_DEFAULTS` ve kullanıcı girdileriyle:
- `günlükKaydedilenDk = muayene × (kullanım/100) × 3,5`
- `aylıkKaydedilenDk = günlük × işGünü`; saat = /60
- `yıllıkSaat = aylıkSaat × 12`
- `ekMuayene/ay = floor(aylıkKaydedilenDk / ortalamaMuayeneSüresi)`
- Girdi aralıkları: muayene 1–5000, kullanım 0–100, iş günü 1–31, muayene süresi 5–60 dk.
- Varsayılanlarla: 400 × 0,70 × 3,5 × 22 = 21.560 dk/ay ≈ 359,3 saat/ay; ek kapasite ≈ 1.437 muayene/ay.

### 7.6 Kuyruk sıralaması (`renderQueue`)

- M. K. satırı canlıdır: kayıt yoksa "Bekleniyor", varsa "Form gönderildi · {saat}".
- Sıralama anahtarı: triyaj rankı (red 0, yellow 1, green 2, yoksa 3) → hazır form önce → sabit liste sırası.
- `QUEUE_WAIT_MIN = 12` dk; ilk satır 0 dk.
- Başlık: "{hazır}/{toplam} hazır · {kırmızı} kırmızı öncelikli · Sıra: Kırmızı → Sarı → Yeşil".

### 7.7 Ses, bildirim, ekler

- **Ses:** Web Audio ile iki tonlu çan (`playArrivalChime`), `state.soundOn` tercihi; `announceArrival` çan + görsel bildirim + highlight.
- **Konuşma tanıma:** Web Speech API; dil bazlı; destek yoksa/izin yoksa yerelleştirilmiş mesaj.
- **Ekler:** `readAndResizeImage` (canvas ile 1200 px), `createDemoEkgAttachment` (canvas ile sentetik EKG), en fazla 2 ek, 10 MB sınır; bellek içi data URL.
- **Erişilebilirlik:** `aria-live`, `aria-pressed`, `role="alert"`, `dialog` focus yönetimi, klavye ile vücut haritası; README'ye göre axe-core taraması 9/15 ekran durumunda 0 ihlal.

---

## 8. Test ve doğrulama envanteri

### 8.1 Depodaki otomatik testler — `npm test` (Node yerleşik test çalıştırıcısı)

**Güncel sonuç: 58 test, 58 geçti, 0 başarısız.**

| Dosya | Test | Kapsam |
|---|---:|---|
| `tests/core.test.js` | 32 | Branş seçenekleri, dört adımlı akış, sanitizasyon, adaptif soru, vital kuralları, boy/kilo/kan grubu, SOAP, FHIR Bundle + doğrulama, `validateAnswers`, uyarı semptomları, kural özeti, triyaj, alerji kapısı/reaksiyon/şiddet, çapraz reaktivite, gebelik/emzirme, erişilebilirlik, son tetkikler, zaman çizelgesi, eksik veri, önceki ziyaret, `diffLines`, takip soruları, LLM doğrulama katmanları |
| `tests/server.test.js` | 12 | `/api/health`, metot korumaları, güvenlik başlıkları, yol geçişi reddi, anahtarsız kural modu, sakin kardiyoloji vakası, EN/AR lokalizasyonu ve LLM'siz çalışma, ortopedi branşı, geçersiz gövde/yanıtların reddi, anahtarlı LLM modu ve anahtarın sızmaması |
| `tests/llm.test.js` | 6 | Geçerli Türkçe yanıtın ayrıştırılıp doğrulanması, Anthropic içerik blokları ve `x-api-key`, eksik anahtar/bilinmeyen sağlayıcı/HTTP hataları/geçersiz JSON/güvensiz taslak hata mesajları, Google Gemini isteği (`generateContent`, `systemInstruction`, `x-goog-api-key`, model), ağ hatası/zaman aşımı eşlemesi |
| `tests/i18n.test.js` | 8 | TR/EN/AR adım üretimi, seçenek etiketleri, `PHRASES` gidiş-dönüşü, `prepareAnswersForDoctor`, `docUi`, dil normalizasyonu |

**Not:** README'de "54 test" yazmaktadır; güncel test sayısı 58'dir. README'de ayrıca Playwright E2E (`verify10.js` 66 kontrol, `verify10b.js` 13 kontrol), axe-core WCAG taraması ve viewport kontrolleri anlatılmaktadır; bu betikler depoda bulunmamaktadır (dokümantasyon aşamasında kalmıştır).

### 8.2 Test çalıştırma notları

- `PRETRIAGE_NO_ENV_KEY=1` testlerde `.env` anahtarını yok sayar.
- `server.test.js` sunucuyu rastgele portta başlatıp gerçek HTTP istekleri atar.

---

## 9. Acil triyaj mantığı ↔ poliklinik mantığı

| Bileşen | Bugünkü durum | Poliklinik projesi için öneri |
|---|---|---|
| `computeTriage` (kırmızı/sarı/yeşil, 85–100 / 55–80 / 20–45) | Aciliyet puanı | **Poliklinik önceliği** ile değiştirilir: randevu önceliği / hazırlık durumu / güvenlik ağı ayrı alanlar |
| 112 acil yönlendirmesi | Kırmızı vakada başarı ekranında | Korunmalı ama **güvenlik ağı** olarak; "şikayetler kötüleşirse acil servise/112'ye başvurun" |
| Triyaj rozeti / "Acil Değerlendirme Önceliği" / "Triyaj Nasıl Hesaplandı?" | UI ve PDF'de | "Ön değerlendirme / öncelik gerekçesi" olarak yeniden adlandırılır |
| `PROTOCOL_STEPS` (EKG, acil birim, devir) | Kırmızı bayrakta acil adımları | **Poliklinik hazırlık adımları**: EKG çekildi mi, tetkik istendi mi, oda hazır mı, hekim bilgilendirildi mi |
| Kuyruk (triyaj ağırlıklı) | Kırmızı → Sarı → Yeşil | **Randevu saati + check-in + hekim/oda** bazlı kuyruk; öncelik yalnızca tanımlı istisnalarda |
| Branşlar (4 sabit branş) | Kardiyoloji, Ortopedi, KBB, Dahiliye | Genişletilebilir branş kataloğu (çocuk, kadın doğum, cilt, göz, nöroloji, göğüs, üroloji, FTR vb.) |
| Klinik bayraklar (alerji, ilaç–şikayet, gebelik, tetkik, erişilebilirlik, vital) | Acil öncesi hızlı uyarı | **Aynen korunur**; poliklinikte ön hazırlık ve güvenli ön anamnez için yüksek değer |
| Adaptif soru + ağrı + ölçümler | 16 varyant | Korunur; branş başına soru bankası genişletilir |
| LLM + doğrulama + kural yedeği | Türkçe, 4 alanlı not | Korunur; poliklinik şablonu ve alanları (şikayet, özgeçmiş, ilaç, alerji, hazırlık) |
| SOAP / FHIR / PDF / onay / kilit / denetim izi / ROI / i18n / tema / erişilebilirlik | Hazır | **Aynen korunur** |
| Hasta kimliği | Sabit `M. K.`, `OP-20481` | Gerçek hasta/randevu kaydı (veya en azından yapılandırılmış demo hastaları) |
| Kalıcılık / oturum / yetki | Yok (bellek içi) | Poliklinik kullanımına göre DB + hekim/hemşire rolü + oturum |

### Poliklinik için eksik yeni yetenekler

- **Randevu yönetimi:** klinik, hekim, tarih/saat, randevu durumu (planlandı, check-in, tamamlandı, gelmedi).
- **Check-in / karşılama:** hastanın formu ne zaman gönderdiği, sırası, tahmini bekleme.
- **Hekim / rol oturumu:** hekim onayı, hemşire ön hazırlık, yönetici ROI görünümü.
- **Kayıt kalıcılığı:** şu an yenilemede tüm oturum kaybolur.
- **Sevk / yönlendirme:** poliklinikten tetkik, başka branş veya acil servise yönlendirme.
- **Kalite / güvenlik:** KVKK veri saklama, erişim logları, denetim izinin kalıcı olması.

---

## 10. Poliklinik projesi için dönüşüm planı

### 10.1 Hedef mimari (mevcut omurgayı koruyarak)

```
poliklinik-saas/
├─ server.js                  HTTP + /api/summarize (+ /api/appointments, /api/queue)
├─ lib/
│  ├─ llm.js                  Sağlayıcı adaptörleri + poliklinik sistem istemi
│  └─ store.js                (Yeni) Kalıcı kayıt: randevu, hasta, ön anamnez, kuyruk
├─ public/
│  ├─ core.js                 Saf kural motoru: branş kataloğu, sanitize, öncelik, bayraklar, SOAP, FHIR, LLM doğrulama
│  ├─ i18n.js                 TR/EN/AR
│  ├─ app.js                  Form + poliklinik çalışma alanı
│  ├─ index.html
│  └─ styles.css
└─ tests/
```

### 10.2 Çekirdek değişiklik taslağı

1. **`computePriority` (yeni):** aciliyet puanının yerine:
   - `urgentReferral`: uyarı semptomu varsa `true` → "Acil servise yönlendirme önerilir" güvenlik ağı (tanı değil).
   - `appointmentPriority`: `routine` / `priority` / `urgent` gibi hekim onayına açık ön değerlendirme.
   - `preparationChecklist`: branşa özel poliklinik hazırlık maddeleri (tetkik, oda, hemşire).
2. **`SPECIALTIES` → branş kataloğu:** her branş için soru setleri, şikayetler, hazırlık adımları, takip soruları, FHIR başlıkları veri odaklı hale getirilir; yeni branş eklemek tek dosyada tanım olur.
3. **Kuyruk:** `queueEntry` modeli (randevu saati, check-in zamanı, hekim, oda, durum, öncelik); sıralama fonksiyonu randevu/check-in/hekim bazlı.
4. **Randevu & hasta:** sabit `PATIENT` yerine yapılandırılmış hasta + randevu; `M. K.` demo verisi olarak kalır.
5. **LLM istemi:** poliklinik ön anamnez şablonu; tanı/tedavi yasağı, sadakat ve yeni kelime yasağı doğrulamaları korunur.
6. **FHIR profili:** poliklinik `Encounter`/`Appointment` kaynakları eklenebilir; mevcut `QuestionnaireResponse` + `Observation` + `DetectedIssue` iskeleti korunur.
7. **ROI:** poliklinik ölçütleri (muayene başına kazanılan süre, hazırlık süresi, ek randevu kapasitesi) ile aynı hesaplayıcı.

### 10.3 Önerilen fazlar

| Faz | İçerik | Çıktı |
|---|---|---|
| 0 | Depo kopyası, isimlendirme, README, testlerin yeşil alınması | Çalışan iskelet |
| 1 | Triyajın poliklinik önceliğine çevrilmesi, 112/`protocolSteps` metinlerinin güncellenmesi, branş kataloğunun genişletilmesi | Poliklinik mantığıyla çalışan form + hekim ekranı |
| 2 | Randevu, check-in, hekim bazlı kuyruk, demo hastalar | Poliklinik akışı tamamlanır |
| 3 | Kalıcı kayıt (SQLite/JSON), hekim oturumu, denetim izi saklama | Kalıcı kullanım |
| 4 | LLM istemi, FHIR profili, PDF, ROI, yeni testler | Üretime yakın prototip |

---

## 11. Riskler, teknik borç ve dikkat edilecekler

- **Tıbbi güvenlik:** Bugünkü sistem tanı/tedavi önermez; LLM çıktısı 4 katmanda doğrulanır ve kural motoruna düşer. Poliklinikte de "hekim değerlendirmesi gereklidir" dili ve triyaj/öncelik çıktısının tanı olmadığı ibaresi korunmalıdır.
- **Test sayısı tutarsızlığı:** README 54 diyor, güncel 58.
- **Büyük dosyalar:** `app.js` ~3028, `core.js` ~2012, `styles.css` ~1831, `i18n.js` ~1106 satır. Yeni projede modülerleştirme (branş tanımları, kurallar, render, i18n) bakımı kolaylaştırır.
- **Sabit Türkçe stringler:** Branş tanımları ve i18n anahtarları birden çok dosyada tekrar eder; yeni branş eklemek dikkat ister.
- **LLM yalnızca TR:** EN/AR'da LLM kullanılmaz; çok dilli LLM isteniyorsa doğrulama katmanları da dile göre genişletilmelidir.
- **`PHRASES` sınırı:** Serbest metin çevirisi yalnızca sözlükteki ifadelerle çalışır.
- **Bellek içi demo:** DB, auth, oturum, hız sınırı yok; yenilemede kayıt kaybolur; ekler data URL olarak bellekte tutulur (2 görsel, 10 MB).
- **PDF:** Tarayıcının "PDF olarak kaydet" özelliğine dayanır (`window.print`).
- **Git yok:** Çalışma klasörü bir git deposu değil; sürüm kontrolü kurulmadan değişiklik yapılmamalı.
- **KVKK:** Yalnızca simülasyon; gerçek kullanımda veri saklama, aktarım ve silme politikaları gerekir.

---

## 12. Açık ürün soruları

Yeni projeye başlamadan önce netleştirilmesi gereken 5 madde:

1. **Kapsam:** Yalnızca ön anamnez + hekim onayı mı, yoksa randevu, check-in, kuyruk ve hekim çalışma ekranı da olsun mu?
2. **Triyaj ve 112:** Tamamen kaldırılsın mı, yoksa "acil yönlendirme güvenlik ağı" olarak korunsun mu?
3. **Branşlar:** Mevcut 4 branş yeterli mi, yenileri eklenecek mi (ör. çocuk, kadın doğum, cilt, göz, nöroloji, göğüs, üroloji)?
4. **Yeni yetenekler:** Randevu, check-in, hekim bazlı kuyruk, kalıcı kayıt/DB, kullanıcı girişi — hangileri ilk sürümde (MVP) olmalı?
5. **Konum:** Yeni proje hangi klasörde/yolda oluşturulacak ve bu mevcut proje olduğu gibi korunacak mı?
