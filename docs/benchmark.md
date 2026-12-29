# Analiz, Test ve Kaynak/Karşılaştırma Raporu

Tarih: 19 Aralık 2026 · Kapsam: PreTriage hackathon prototipi (v2.1)

## 1. Yönetici özeti

- Uygulamadaki tüm akışlar yeniden test edildi: **43/43 birim ve entegrasyon testi**, **61 uç durum kontrolü**, **28 yeni özellik kontrolü**, mevcut 4 uçtan uca senaryo seti ve **axe-core WCAG 2 A/AA taraması (9 ekran durumunda 0 ihlal)** geçti.
- Test sırasında bulunan iki gerçek sorun düzeltildi: (1) yükleme sırasında dil değiştirilirse kaydın “form dili” etiketinin yanlış yazılması; (2) 1366×768 ekranlarda yeni hasta kartı ve bayrak satırı büyüdüğü için onay düğmelerinin ilk ekranın altına düşmesi.
- Pazar ve açık kaynak araştırması sonrasında rakiplerin öne çıkan yedi yeteneği prototipe eklendi: **adaptif ek soru + ağrı skoru + hasta beyanı ölçümler**, **FHIR R4 Bundle dışa aktarımı**, **panoya kopyalama**, **denetim izi**, **triyaj gerekçesi açıklaması**, **kırmızı bayrakta acil yönlendirme** ve **ROI panelinde canlı oturum metrikleri**.

## 2. Bu turda yapılan testler

| Test seti | Kapsam | Sonuç |
|---|---|---|
| `npm test` | 43 test: branşlar, triyaj, bayraklar, takip soruları, SOAP, ölçümler, adaptif sorular, FHIR Bundle, LLM doğrulama ve sağlayıcı adaptörleri, HTTP güvenliği, TR/EN/AR i18n | **43/43 geçti** |
| `verify4` | Demo akışı, triyaj, bayraklar, ek sorular, belge, kuyruk, ROI, SOAP, onay, PDF raporu | Geçti, sayfa hatası yok |
| `verify5` | EN ve AR form → Türkçe doktor notu, özgün dil bloğu, 4 branş demo vakaları | Geçti |
| `verify6` | Manuel form, vücut haritası, belge yükleme/silme/limit, ses, KVKK, görsel büyütme, 1366/1280/1920/1024/390 düzenleri | Geçti |
| `verify7` | Ses mock, LLM mock, kuyruk “Bekleniyor” durumu, yazdırma medyası ve gerçek PDF üretimi (≈220 KB) | Geçti |
| `verify8_edge` | 61 uç durum: adım doğrulama, geri gezinme, dil değiştirme, yükleme sırasında sıfırlama/branş değiştirme, 12 branş×dil matrisi, diyalog arka planları, ROI uç girdileri, mobil AR taşması | **61/61 geçti** |
| `verify8_axe` | axe-core WCAG 2.0/2.1/2.2 A+AA; başlangıç, kayıt, onay, çekmece, ROI, Arapça form, mobil | **0 ihlal** |
| `verify9` | Adaptif adım, ölçüm satırı, SOAP ölçümleri, triyaj penceresi, panoya kopyalama, FHIR indirme, denetim izi, PDF, ROI oturum istatistikleri, 1366×768 yerleşimi | **28/28 geçti** |
| Tasarım dedektörü | `impeccable detect` (statik) | 0 anti-pattern (yalnızca bilinçli `Instrument Serif` istisnası kayıtlı) |

## 3. İncelenen kaynaklar ve öne çıkan yetenekler

| Kaynak | Tür | Öne çıkan yetenekler | Bizim için çıkarım |
|---|---|---|---|
| **Infermedica – AI-powered patient intake** | Ticari triyaj/ön görüşme motoru | Randevu sonrası dinamik görüşme; çoktan seçmeli form, sohbet, ses ve **vücut avatarı**; tıbbi geçmiş, ilaç, alerji, risk faktörleri; yapılandırılmış özet, olası durumlar, triyaj düzeyi, önerilen sonraki adım; SNOMED CT / ICD-10; FHIR/HL7; PDF; açıklanabilir deterministik sonuç; 17–26 dil. | Adaptif soru, vücut haritası, açıklanabilir triyaj, FHIR ve acil yönlendirme bizim katı “tanı yok” kuralımızla uyumlu şekilde alındı. “Olası hastalık” listesi bilinçli olarak eklenmedi. |
| **Scribeberry – AI Patient Intake** | Çok kanallı hasta ön görüşmesi | SMS, e-posta, web, bekleme odası QR, otomatik sesli arama; şikayete göre adaptif HPI, ilaç, alerji, PHQ-9/GAD-7; kırmızı bayrakta anında üst sıraya alma ve **acil yardım yönlendirmesi**; 40+ dil; özet doğrudan hekim bağlamına; ön büro durum kovaları (Flagged / Ready / In progress / Sent / Closed); hekim incelemesi olmadan kalıcı kayda yazılmama. | Kuyruk çekmecesi, acil yönlendirme, kırmızı bayrak önceliği ve “onay olmadan kilitlenmez” akışı güçlendirildi. Çok kanallı davet ve daha fazla dil yol haritasına alındı. |
| **Phreesia – Patient Intake** | Dijital check-in platformu | Soru düzeyinde mantık (yalnızca geçerli soruları sorma); mobil, tablet, kiosk, tele-sağlık; gerçek zamanlı kayıt; e-imza ve bağlama göre rıza formları; sigorta uygunluk kontrolü; 25+ branşta tarama ve PRO; HL7/FHIR. | Adaptif dallanma, KVKK onayı ve çoklu branş form motoru zaten vardı; bu turda adaptif adım tek hedefli soru + ölçümlerle derinleştirildi. Sigorta/e-imza kapsam dışı bırakıldı. |
| **Clearstep – Smart Access** | Semptom triyajı ve yönlendirme | Serbest metin NLP + kural tabanlı uzman sistemi; Schmitt–Thompson protokolleri; en az soruyla adaptif görüşme; bakım noktasına yönlendirme, randevu ve ön hazırlık. | Serbest metin girişi ve adaptif soru yaklaşımı benimsendi; hekim onaylı, denetlenebilir kural motoru korundu. |
| **CSIRO AEHRC Smart Forms** | Açık kaynak FHIR SDC form motoru | FHIR `Questionnaire` / `QuestionnaireResponse`; `enableWhen` ile koşullu görünürlük; hesaplanan ifadeler; terminoloji sunucusu; Observation çıkarımı (`$extract`). | FHIR R4 Bundle dışa aktarımı ve adaptif soru mantığı bu standarda yaklaştırıldı. Tam SDC terminoloji sunucusu ve `$extract` entegrasyonu yol haritasında. |
| **OpenMRS / Bahmni / OpenEMR / Medplum** | Açık kaynak EHR platformları | Özelleştirilebilir form/şablon motorları, vital bulgular, triyaj ve acil formları, LOINC/SNOMED eşlemesi, FHIR R4 kaynakları, çok dilli arayüz; OpenEMR eklentisinde PHQ-2/4/9 gibi ölçekler. | Vital ölçümleri ve LOINC kodlu Observation çıktısı eklendi; yapılandırılmış branş şablonları genişletildi. Doğrulanmış ölçekler (PHQ-9 vb.) lisans/klinik doğrulama gerektirdiği için eklenmedi. |
| **Triage Park / TriageAide / CareBridge / TriageFlow** | Açık kaynak LLM + kural tabanlı triyaj demoları | Deterministik kırmızı bayrak kapısı (LLM’den bağımsız, yalnızca yükseltebilen); adaptif 3–7 soru; FHIR QuestionnaireResponse, Observation, DetectedIssue, Task, Flag yazımı; her çıktının kaynak kaynağa izlenebilmesi; SMART-on-FHIR kapsamları. | “LLM yalnızca önerir, kural motoru yükseltir” yaklaşımımız doğrulandı. Denetim izi, DetectedIssue ve adaptif soru eklendi. Gerçek FHIR sunucusuna yazma yol haritasında. |
| **Softmed / FONET / Health Suite Pro / Mangolif (TR HBYS)** | Türkiye’de özel hastane HBYS ve dijital anamnez | Anamnez şablonları, ICD-10, vital bulgular, randevu bağlantılı mobil form, hastaya link gönderme, yanıtların hasta kartına otomatik dolması, sürümlenmiş geçmiş formlar, MEDULA / e-Nabız / e-Reçete, HL7 v2 ve FHIR REST, erişim günlüğü. | Branş bazlı şablonlar, Türkçe klinik dil, KVKK onayı ve denetim izi öne çıkarıldı. MEDULA/e-Nabız entegrasyonu ve gerçek HBYS yazımı kapsam dışı. |

## 4. Bu turda eklenen özellikler

1. **7. adım “Ek bilgiler” (adaptif görüşme):** 0–10 ağrı şiddeti; branş + seçilen şikayet + kırmızı bayrağa göre değişen 16 varyantlı tek hedefli soru (ör. göğüs sıkışmasında “nefes alıp vermekle değişiyor mu?”, kırmızı bayrakta “ne kadar hızlı ilerledi?”); isteğe bağlı hasta beyanı ateş, nabız, tansiyon ve SpO₂. Aralık dışı değerler atılır; yanıtlar değişince eski adaptif yanıt temizlenir.
2. **Ölçüm değerlendirme:** `analyzeVitals` eşikleri (ateş ≥38, nabız >100 / <50, TA ≥140/90 veya ≥180/110, sistolik <90, SpO₂ <95 / <92) “hasta beyanı — hekim doğrulamalı” bayraklarına dönüştürür. Triyaj puanını tek başına değiştirmez; ölçüm satırında kehribar uyarı olarak görünür.
3. **FHIR R4 Bundle:** Patient, Practitioner, QuestionnaireResponse (iç içe vital item’ları ve adaptif yanıt dahil), triyaj puanı ve düzeyi Observation’ları, LOINC kodlu vital ve ağrı Observation’ları (8310-5, 8867-4, 8480-6, 8462-4, 2708-6, 72514-3) ve klinik bayraklar için DetectedIssue. Çekmeceden JSON olarak indirilir.
4. **Panoya kopyala:** Güncel notu (dört bölümlü veya SOAP) tek tıkla kopyalar; Clipboard API engelliyse yedek yöntem kullanır.
5. **Denetim izi:** Ön anamnez alma, yapılandırma motoru, SOAP açma/kapama, hekim düzenlemesi, onay, PDF, FHIR, kopyalama, triyaj açıklaması ve ham kayıt görüntüleme olayları zaman damgalı kaydedilir; çekmecede ve JSON yükünde görünür.
6. **Triyaj gerekçesi penceresi:** Rozete tıklayınca puan, gerekçeler ve üç düzeyin puanlama kuralı açıklanır; ölçümlerin puanı tek başına değiştirmediği açıkça belirtilir.
7. **Acil yönlendirme ve canlı oturum metrikleri:** Kırmızı bayraklı hastada başarı ekranında üç dilde 112 yönlendirmesi; ROI panelinde oturumun toplam/sarı/kırmızı/yeşil, dil ve motor dağılımı.

## 5. Bilinçli olarak eklenmeyenler

- **Olası hastalık / tanı önerisi:** Ürün kuralı (tanı koymama) ve klinik güvenlik nedeniyle eklenmedi.
- **Sertifikalı triyaj içeriği (Schmitt–Thompson) ve PHQ-9/GAD-7 gibi ölçekler:** Lisans ve klinik doğrulama gerektirir.
- **Sigorta uygunluk kontrolü, ödeme, e-imza, kiosk donanımı:** HBYS/ödeme altyapısı gerektirir; hackathon kapsamı dışında.
- **20–40 dil:** Mevcut TR/EN/AR seti ve deyim sözlüğü demo için yeterli; yeni diller çeviri kalitesi doğrulanmadan eklenmedi.
- **Gerçek EHR/FHIR sunucusuna yazma, kimlik doğrulama, kalıcı veritabanı:** Prototip bellekte çalışır; FHIR yalnızca dosya olarak dışa aktarılır.

## 6. Sonraki adımlar (öncelik sırasıyla)

1. HL7 FHIR `Questionnaire` tanımlarını branşlar için sürümleyip `QuestionnaireResponse` dışa aktarımını SDC uyumlu hale getirmek.
2. İsteğe bağlı LLM tabanlı serbest metin çevirisi (TR dışı hastalar için rastgele metinlerde) + daha fazla dil.
3. Kimlik doğrulama, rol tabanlı erişim, kalıcı kayıt ve değiştirilemez denetim günlüğü.
4. Çok kanallı davet: WhatsApp/SMS bağlantısı, bekleme odası QR kodu ve tablet/kiosk modu.
5. Klinik danışmanlarla eşik ve soru bankası doğrulaması; gerçek sağlayıcı anahtarlarıyla LLM uçtan uca testleri.

## 7. Kaynaklar

- Infermedica — AI-powered patient intake: https://infermedica.com/solutions/intake
- Infermedica — teknoloji ve açıklanabilirlik: https://infermedica.com/de/technology
- Scribeberry — AI Patient Intake: https://scribeberry.com/product/intake
- Phreesia — Patient Intake: https://www.phreesia.com/end-front-desk-chaos/intake/ ve karşılaştırma: https://www.phreesia.com/compare/
- Clearstep — Smart Access / sanal triyaj: https://www.clearstep.health/smart-access-virtual-triage
- CSIRO AEHRC Smart Forms — dokümantasyon: https://smartforms.csiro.au/docs/ ve GitHub: https://github.com/aehrc/smart-forms
- Bahmni — özellikler: https://bahmni.atlassian.net/wiki/pages/viewpage.action?pageId=85131341
- OpenEMR clinic forms / tarama formları paketi: https://packagist.org/packages/anun333/oe-module-clinic-forms
- Açık kaynak EHR sistematik incelemesi (JMIR 2017): https://medinform.jmir.org/2017/4/e44/
- Triage Park: https://github.com/eungi-hong/central-park/blob/main/README.md
- TriageAide: https://openexchange.intersystems.com/package/TriageAide
- CareBridge AI: https://github.com/nitrocloudofficial/nitrostack/blob/df62000fdaa942e36053a0ec6d3edae244faf3cb/sample-apps/carebridge-server/README.md
- TriageFlow: https://github.com/SAHU-01/triageflow
- Softmed HBYS: https://softmedyazilim.com/hbys
- Health Suite Pro yetenek raporu: https://www.alfitechnology.com/urunler/health-suite-pro/yetenek-raporu.md
- Mangolif Dijital Anamnez Formu: https://mangolifklinik.com/dijital-anamnez-formu

## 8. v3 güncellemesi (19 Aralık 2026)

- **Birim/entegrasyon testleri:** 54/54 geçti (`npm test`; Google Gemini adaptörü, sunucu tarafı `GOOGLE_API_KEY`, anahtar sızıntısı, alerji kapısı, çapraz reaktivite, koşullu hamilelik/erişilebilirlik, son tetkikler, zaman çizelgesi, eksik veri, önceki ziyaret karşılaştırması, FHIR şema doğrulama ve `diffLines` dahil).
- **Playwright E2E:** `verify10.js` 66/66, `verify10b.js` 13/13 geçti. Eski regresyon setlerinden `verify_print.js`, `verify8_edge.js`, `verify9.js` (alerji kapısı adımı güncellendi) ve `verify6.js` geçti; `verify7.js` kaldırılan üst çubuk AI kontrollerine bağlı olduğu için `verify10b.js` ile değiştirildi.
- **Erişilebilirlik:** axe-core WCAG 2 A/AA; önceki 9 durum + ek adım, tıbbi geçmiş adımı (alerji ayrıntısı açık), kırmızı kayıt + protokol, fark penceresi, öncelikli kuyruk ve mobil tıbbi geçmiş = **15 durumda 0 ihlal**.
- **Düzen:** 1366×768 (onay alt kenarı 744 px), 1440×900 (890 px), 1536×864 (838 px), 1920×1080 (936 px) — onay ve PDF düğmeleri katlanma çizgisinin üstünde. Bayraklar 3 sütunlu kompakt ızgaraya alındı; tam ayrıntı tooltip, ham kayıt ve PDF'de korunur.
- **AI arayüzü:** Üst çubuktaki sağlayıcı, API anahtarı ve durum kontrolleri kaldırıldı. Tarayıcı yalnızca `{answers, specialty}` gönderir; sunucu `.env` içindeki `GOOGLE_API_KEY` ile Google Gemini'yi dener, olmazsa kural motoruna düşer. Anahtarın `.env` dosyasına yazılması ve canlı uç nokta denemesi oturumdaki otomatik mod engeli nedeniyle yapılamadı; Google yolu sahte yanıtlarla test edildi.
- **Eklenen 15 özellik:** alerji Var/Yok/Emin değilim kapısı; alerji reaksiyonu ve şiddeti (FHIR DetectedIssue dahil); çapraz reaktivite hatırlatmaları; koşullu hamilelik/emzirme; son 6 ay tetkikleri; semptom zaman çizelgesi; erişilebilirlik/refakatçi; not değişiklik farkı; kırmızı bayrak protokol kontrol listesi; önceki ziyaret karşılaştırması; eksik veri uyarısı; triyaj ağırlıklı canlı sıra + bekleme süresi; FHIR R4 şema doğrulama rozeti; KVKK metin sürümü + zaman damgası kaydı; Kural ↔ LLM karşılaştırma modu.
