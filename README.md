# PreTriage — Akıllı Ön Triyaj, Ön Anamnez ve HBYS Karar Destek Prototipi

Ayaktan hasta poliklinikleri için bölünmüş ekranlı, **tamamen Türkçe** hackathon prototipi. Harici veritabanı, kimlik doğrulama, npm bağımlılığı veya derleme adımı yoktur; tek gereksinim Node.js 18+.

- **Sol:** telefon çerçevesinde 7 adımlık hasta ön görüşmesi (TR / EN / AR; adaptif ek soru, ağrı skoru ve hasta beyanı ölçümler dahil).
- **Sağ:** yapılandırılmış ön anamnezi alan, aciliyet puanı ve klinik bayrakları hesaplayan, SOAP'a çeviren ve tek tıkla onaylanan doktor HBYS ekranı.

## Çalıştırma

```powershell
cd C:\Users\Matrix_2511\Desktop\pre-triage-saas
node server.js
```

Uygulama **http://localhost:3000** adresinde otomatik açılır. `npm start` veya `start.bat` da kullanılabilir. Otomatik tarayıcı için `NO_OPEN=1`, farklı port için `PORT=3001` (PowerShell: `$env:PORT=3001; node server.js`).

**Google Gemini (isteğe bağlı, sunucu tarafı):** Proje kökünde `.env` dosyası oluşturup `.env.example` içeriğini kopyalayın ve `GOOGLE_API_KEY=...` satırına anahtarınızı yazın (`GOOGLE_MODEL` ile model değiştirilebilir; varsayılan `gemini-2.5-flash`). `.env` `.gitignore` içindedir; anahtar tarayıcıya, HTML/JS dosyalarına veya yanıt gövdesine hiçbir zaman girmez. Üst çubuktaki eski sağlayıcı/API anahtarı/durum kontrolleri kaldırılmıştır; anahtar yoksa, istek başarısızsa veya taslak doğrulamadan geçemezse uygulama otomatik olarak Akıllı Kural Motoru ile çalışır. `npm test` çalışırken `PRETRIAGE_NO_ENV_KEY=1` kullanılarak makinedeki `.env` anahtarından bağımsız kalınır.

## Jüri sunumu (3 dakika)

1. **Jüri Demo Vakasını Doldur:** Seçili branşın ilk vakasını yükler, aktarır ve notu açar. Tekrar bastıkça branşın diğer vakasına geçer (Kardiyoloji'de 2 vaka; Ortopedi, KBB, Dahiliye'de 1'er vaka).
2. **Hasta kartı:** Otomatik triyaj rozeti (`Kırmızı · Acil Değerlendirme Önceliği · 100/100` gibi), aciliyet puanı ve renkli kart kenarı.
3. **Klinik bayraklar:** Alerji (`Penisilin alerjisi`), ilaç–şikayet etkileşimi (`Kan sulandırıcı + uyarı semptomu`, `Diyabet ilacı + baş dönmesi` vb.) ve düzenli ilaç beyanı ayrı rozetlerde.
4. **Yeni hasta bildirimi:** Not geldiğinde kısa bir kurumsal ses (kapatılabilir hoparlör düğmesi), sağ üstte 2,6 saniyelik “Yeni hasta ön anamnezi geldi” bildirimi ve not kartında 2 saniyelik yumuşak highlight.
5. **Not ve ek sorular:** Dört bölümlü not, **Hekime Sorulması Önerilen Ek Sorular** kutusu (2-3 hedefli, tanı içermeyen soru) ve hastanın yüklediği belgelerin önizlemeleri (hızlı bayrak satırı + “Hasta Belgeleri” kartı; tıklayınca büyütme).
6. **SOAP Formatına Çevir:** Notu tek tıkla `S (Subjektif) / O (Objektif) / A (Değerlendirme) / P (Plan)` biçimine dönüştürür; düğme `Dört Bölümlü Nota Dön` olur.
7. **HBYS'ye Tek Tıkla Onayla:** Yeşil onay bildirimi + kilit; not salt okunur olur. **PDF / Yazdır** düğmesi not geldiği andan itibaren aktiftir: onaydan önce “TASLAK” filigranlı önizleme, onaydan sonra imzalı nihai rapor üretir; yazdırma penceresinde “PDF olarak kaydet” seçilir.
8. **Sıradaki Hastalar:** HBYS üst çubuğundaki düğme bekleme odası çekmecesini açar; formu gönderenlerde yeşil tik, bekleyenlerde “Bekleniyor” görünür. M. K. not gelmeden önce bekliyor, geldikten sonra `2/4` olur.
9. **ROI paneli:** Üst çubuktaki **ROI** düğmesi; günlük muayene (varsayılan 400), kullanım oranı (%70), iş günü (22) ve ortalama muayene süresi (15 dk) ile aylık hekim zamanı tasarrufunu (~359 saat) ve ek muayene kapasitesini (~1.437 muayene/ay) canlı hesaplar.
10. **Dil, tema ve branş:** Telefon üstündeki `TR / EN / AR` düğmeleri hastanın form dilini değiştirir; HBYS/doktor çalışma alanı da aynı dile döner (Arapçada RTL): arayüz, not, triyaj, bayraklar, takip soruları, SOAP, PDF ve FHIR doğrulama etiketleri. EN/AR notları deterministik kural motoruyla o dilde üretilir (LLM doğrulaması Türkçeye özeldir). Üst çubuktaki güneş/ay düğmesi aydınlık–karanlık temayı değiştirir ve seçim tarayıcıda hatırlanır. Branş seçimi mobil soruları, seçenekleri, vücut haritasını, demo vakasını ve HBYS not başlığını anında değiştirir.
11. **Manuel form:** Karşılama bildirimindeki **Formu doldur** → seçimler → **Ek bilgiler** (ağrı şiddeti 0–10, yanıtlara göre değişen adaptif soru, isteğe bağlı ev ölçümleri: boy, kilo, ateş, nabız, tansiyon, oksijen ve kan grubu) → tıbbi geçmiş/alerji (hızlı doldurma çipleri) → ek notta **Sesle anlat**, **Fotoğraf seç** / **Örnek rapor ekle** → KVKK onay kutusu → **Formu Gönder ve HBYS'ye Aktar**. `Göğüs sıkışması` (veya branşa uygun ağrı şikayeti) seçilince vücut haritası açılır.
12. **Triyaj açıklaması ve ek hasta verileri:** Hasta kartındaki triyaj rozetine tıklayınca “Triyaj Nasıl Hesaplandı?” penceresi açılır (puan, gerekçeler, kırmızı/sarı/yeşil kuralı). Hasta beyanı ölçümler (boy, kilo, kan grubu dahil), ağrı skoru ve adaptif yanıt hasta kartındaki ölçüm satırında ve HBYS not kartının üstündeki çip şeridinde gösterilir; anormal ölçümler kehribar renkte ve “Hekim doğrulanmalı” notuyla belirtilir. Not kartı; teal vurgu çizgisi, kağıt görünümlü düzenlenebilir not alanı ve alt bilgi çubuğuyla yenilendi.
13. **Panoya kopyala, FHIR ve denetim izi:** Not başlığındaki kopyalama düğmesi notu panoya alır. **Hastanın Özgün Yanıtlarını Gör** çekmecesinde yeni hasta verileri, **İşlem Geçmişi (Denetim İzi)** ve **FHIR R4 indir** düğmesi (Patient, QuestionnaireResponse, LOINC kodlu Observation'lar, DetectedIssue içeren Bundle) bulunur. Kırmızı bayraklı hastada telefon başarı ekranında 112 acil yönlendirmesi çıkar. ROI paneli ayrıca bu oturumun anlık sayılarını (toplam, kırmızı/sarı/yeşil, diller, motor) gösterir. Çekmece altında **FHIR R4 şema: 7/7 ✓** doğrulama rozeti bulunur.
14. **Yeni klinik alanlar (v3):** Tıbbi geçmiş adımında **Alerji durumu: Var / Yok / Emin değilim** kapısı (Var seçilirse ayrıntı, reaksiyon tipi ve şiddeti açılır); branş/yaşa göre koşullu hamilelik-emzirme ve erişilebilirlik soruları; son 6 ay tetkikleri; ek bilgiler adımında semptom zaman çizelgesi (başlangıç şekli + kesintisiz/dalgalı seyir). HBYS kartında önceki ziyaret karşılaştırması, erişim bilgisi, eksik veri uyarısı, kırmızı bayrak protokol kontrol listesi, not farkı (`Fark`) ve LLM modunda kural ↔ LLM karşılaştırması (`Kural ↔ LLM`) bulunur. Sıradaki Hastalar çekmecesi triyaj ağırlıklı sıralanır ve tahmini bekleme süresi gösterir.

## Özellik listesi

| # | Özellik | Uygulama |
|---|---|---|
| 1 | Otomatik aciliyet / triyaj skoru (Yeşil–Sarı–Kırmızı) | `core.computeTriage`: kırmızı bayrak → Kırmızı (85-100), istirahatte süren şikayet veya ≥3 ana şikayet → Sarı (55-80), diğer → Yeşil (20-45). Kartta renkli rozet + puan; gerekçe tooltip'te. |
| 2 | İlaç–şikayet etkileşimi ve alerji uyarısı | Ayrı **Bilinen alerjiler** alanı. `core.analyzeClinicalFlags`: alerji bildirimi, kan sulandırıcı (+ uyarı semptomu varsa güçlü uyarı), diyabet/tansiyon ilacı + baş dönmesi/yorgunluk/çarpıntı, düzenli ilaç beyanı. Tedavi önerisi vermez, yalnızca hekim değerlendirmesi gerektiğini belirtir. |
| 3 | SOAP formatına tek tıkla dönüştürme | `core.toSoapNote`: S = mevcut not, O = ölçülmüş veri yok + yüklenen belgeler, A = hekim değerlendirmesi bekliyor + triyaj + bayraklar, P = hekim muayenesi. Geri dönüş destekli. |
| 4 | Hekime sorulması önerilen ek sorular | `core.generateFollowUpQuestions`: branş, seçilen şikayetler, uyarı semptomları, alerji ve antikoagülan durumuna göre 2-3 hedefli soru; tanı/ilaç önerisi içermez. |
| 5 | Poliklinik sırası ve bekleme odası | **Sıradaki Hastalar** çekmecesi: M. K. (dinamik), A. D. (hazır), S. Y. ve E. T. (bekliyor); yeşil tik / “Bekleniyor”. Triyaj ağırlıklı canlı sıralama: Kırmızı → Sarı → Yeşil, eşitlikte hazır form önce; her satırda öncelik etiketi ve tahmini bekleme süresi (12 dk/adım; ilk sıra 0 dk). |
| 6 | Sesle anlatım (Voice-to-Text) | Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`), seçili hasta diline göre `tr-TR / en-US / ar-SA`; ek not alanına canlı ekleme; destek yoksa veya izin yoksa yerelleştirilmiş mesaj. |
| 7 | Çoklu dil (TR / EN / AR) | `public/i18n.js` + `public/core.js`: mobil form, seçenekler, bildirim, KVKK metni, başarı ekranı ve hata mesajları üç dilde; Arapça RTL. Doktor HBYS çalışma alanı da hastanın seçtiği dile döner (arayüz, not, triyaj, bayraklar, takip soruları, SOAP, PDF); EN/AR içeriği kural motoruyla o dilde üretilir. Yapılandırılmış seçimler içeride Türkçe kanonik değerlerdir. |
| 8 | Görsel vücut haritası | 11 bölgeli erişilebilir SVG siluet (klavye + dokunma). `Göğüs sıkışması` ve branşın tetikleyici şikayetlerinde açılır; seçim nota `Bölge: ...` satırı olarak eklenir, LLM doğrulamasına dahil edilir. |
| 9 | Tahlil / rapor fotoğrafı yükleme | En fazla 2 görsel (PNG/JPG/WebP/GIF, ≤10 MB); tarayıcıda 1200 px'e küçültülür, 5xx hatası yoksa bellekte tutulur. Doktor ekranında küçük bayrak çipi + “Hasta Belgeleri” kartı + büyütme penceresi. Demo vaka için sentetik “Demo EKG” belgesi. |
| 10 | SMS / WhatsApp randevu bildirimi | Telefon açılışında WhatsApp tarzı bildirim kartı: “Sayın M. K., yarınki Kardiyoloji #2 randevunuz öncesi 30 saniyelik ön anamnez formunuzu doldurabilirsiniz.” Üç dilde; **Formu doldur** ile kapanır. |
| 11 | Branş değiştirici (dinamik form motoru) | Üst çubukta Kardiyoloji / Ortopedi / KBB / Dahiliye. Her branşın kendi ana şikayetleri, seyrı, kırmızı bayrakları, geçmiş önerileri, vücut haritası tetikleyicileri, takip soruları ve 4. bölüm başlığı vardır; demo vakası ve HBYS başlığı da değişir. |
| 12 | Yönetici / Hastane KPI (ROI) paneli | **ROI** düğmesi: canlı hesaplanan aylık/günlük/yıllık hekim zamanı tasarrufu, ek muayene kapasitesi, formül ve varsayım notu. |
| 13 | KVKK ve aydınlatma onayı | Son adımda gönder düğmesinin hemen üstünde onay kutusu + tıklanabilir KVKK metni (TR/EN/AR). Onay işaretlenmeden gönder düğmesi etkinleşmez. Onay anında kabul edilen metin sürümü (`KVKK-AYDINLATMA-v1.0`) ve zaman damgası denetim izine, ham kayda, FHIR QuestionnaireResponse'a ve PDF raporuna işlenir. |
| 14 | “Yeni hasta geldi” bildirimi | Web Audio ile üretilen yumuşak iki tonlu çan (hoparlör düğmesiyle kapatılabilir), sağ üstte 2,6 sn bildirim balonu ve not kartında 2 sn highlight animasyonu. |
| 15 | PDF / yazdırılabilir muayene özeti | Not geldiği anda aktifleşen **PDF / Yazdır** (onay öncesi TASLAK, onay sonrası imzalı); yazdırma CSS'i yalnızca A4 raporu gösterir (başlık, hasta/klinik/triyaj bilgileri, bayraklar, ölçümler, ağrı skoru, adaptif yanıt, onaylı not, ek sorular, yüklenen belgeler, imza alanı, yasal not). |
| 16 | Adaptif ek soru + ağrı skoru + hasta beyanı ölçümler | 5. adım “Ek bilgiler”: 0–10 ağrı çipleri; branş, seçilen şikayet ve kırmızı bayrağa göre değişen tek hedefli soru (16 soru varyantı); isteğe bağlı ateş, nabız, tansiyon ve SpO₂ girişleri. Ölçümler `core.analyzeVitals` ile aralık dışı değerleri atar, anormal değerleri “hekim doğrulamalı” uyarısına çevirir; SOAP, PDF, ham kayıt ve FHIR'a işlenir. |
| 17 | FHIR R4 Bundle dışa aktarımı | `core.buildFhirBundle`: Patient, Practitioner, QuestionnaireResponse (tüm yanıtlar + iç içe vital item'ları + alerji durumu/reaksiyon/şiddet, zaman çizelgesi, tetkikler, hamilelik, erişilebilirlik, KVKK onayı), triyaj puanı/düzeyi Observation'ları, LOINC kodlu vital ve ağrı Observation'ları, klinik bayraklar için DetectedIssue (alerji reaksiyon/şiddeti dahil). `core.validateFhirBundle` zorunlu kaynak/alanları denetler; çekmecede **FHIR R4 şema: 7/7 ✓** rozeti ve indirmede doğrulama bildirimi gösterilir. |
| 18 | Panoya kopyala | Not başlığındaki kopyalama düğmesi güncel notu (dört bölümlü veya SOAP) panoya kopyalar; Clipboard API yoksa yedek kopyalama kullanır. |
| 19 | Denetim izi | KVKK onayı (sürüm + zaman), ön anamnez alınması, yapılandırma motoru, SOAP geçişleri, hekim düzenlemesi, onay, PDF, FHIR, kopyalama, triyaj, ham kayıt, fark ve AI karşılaştırma görüntüleme, protokol adımı işaretleme olayları zaman damgalı olarak kaydedilir; çekmecede ve JSON yükünde görünür. |
| 20 | Triyaj açıklaması | Triyaj rozeti tıklanabilir: puan, gerekçeler ve kırmızı/sarı/yeşil puanlama kurallarını gösteren pencere. |
| 21 | Acil durum yönlendirmesi | Kırmızı bayraklı hastanın başarı ekranında, üç dilde “şikayetler kötüleşirse veya acil yardım gerekiyorsa 112'yi arayın” bilgilendirmesi. |
| 22 | Canlı oturum metrikleri | ROI paneline eklenen “Bu oturum” satırı: toplam ön anamnez, kırmızı/sarı/yeşil dağılımı, kullanılan diller ve motor dağılımı (sıfırlamada korunur). |
| 23 | Alerji Var / Yok / Emin değilim kapısı | Tıbbi geçmiş adımında üç seçenekli kapı; “Emin değilim” seçilirse HBYS'de **Alerji durumu doğrulanmadı** bayrağı ve eksik veri uyarısı çıkar; “Yok” seçilirse alerji bayrağı açılmaz. |
| 24 | Alerji reaksiyonu ve şiddeti | “Var” seçildiğinde reaksiyon tipi (Anafilaksi / Nefes darlığı, Ürtiker / Döküntü, Mide bulantısı) ve şiddet (Hafif / Orta / Şiddetli) seçilir; alerji bayrağına, SOAP'a, ham kayda, PDF'ye ve FHIR DetectedIssue ayrıntısına yansır. |
| 25 | Çapraz reaktivite hatırlatmaları | Penisilin/beta-laktam alerjisinde diğer beta-laktamlar; NSAİİ duyarlılığında eklem/kanama şikayetleri için tanı koymayan “hekimce değerlendirilmeli” bilgi bayrağı üretilir. |
| 26 | Hamilelik / emzirme (koşullu) | Kardiyoloji, Dahiliye ve Ortopedi'de 18–55 yaş için isteğe bağlı soru; KBB'de ve yaş dışında gizlenir. Hamile/Emziriyor/Emin değilim seçimleri hekim dikkatine bayrağına dönüşür; “Geçerli değil” bayrak üretmez. |
| 27 | Son tetkik / görüntüleme tarihi | Son 6 ayda EKG, EKO, Röntgen/görüntüleme, Kan tahlili (çoklu seçim; Hiçbiri hariç tutulur) ve yaklaşık zaman (Son 1 ay / 1–3 ay / 3–6 ay). Mükerrer istemi azaltmak için bilgi bayrağı ve FHIR item'ları üretilir. |
| 28 | Semptom zaman çizelgesi | Başlangıç şekli (Aniden başladı / Yavaş yavaş arttı / Emin değilim) ile seyir (Kesintisiz / Dalgalı / Emin değilim) ayrı sorulur; SOAP O, ham kayıt, PDF ve FHIR'a işlenir. |
| 29 | Erişilebilirlik ve refakatçi bilgisi | Kardiyoloji ve KBB'de isteğe bağlı çoklu seçim (işitme/görme desteği, refakatçi, tekerlekli sandalye/hareket desteği); hasta kartındaki ölçüm satırında `Erişim: ...` olarak ve bilgi bayrağında gösterilir. |
| 30 | Not değişiklik farkı (Diff) | Not meta satırındaki **Fark** düğmesi, ilk yapılandırılmış not ile hekimin düzenlediği güncel notu `core.diffLines` (LCS) ile satır bazında karşılaştırır; eklenen/çıkarılan satırlar renkli işaretlenir, sayaçlar gösterilir ve görüntüleme denetim izine yazılır. |
| 31 | Kırmızı bayrak protokol kontrol listesi | Kırmızı triyajda branşa özel 3 adımlı onaylanabilir liste (örn. Kardiyoloji: EKG çekildi, vital tekrarlandı, hekim bilgilendirildi). İşaretlemeler ilerleme sayacını, denetim izini ve PDF raporunu günceller. |
| 32 | Önceki ziyaret karşılaştırması | M. K.'nin 12 Kasım 2026 başvurusuyla yan yana kıyas satırı: ağrı skoru, TA, nabız ve değişen SpO₂ için yönlü farklar (`4/10 → 7/10 (+3)`, `TA 138/86 → 156/94 (+18/+8)`); kartta, ham kayıtta ve PDF'de görünür. |
| 33 | Eksik veri uyarısı | Vital bulgu girilmediyse veya alerji “Emin değilim” ise onayı engellemeyen hafif kehribar uyarı şeridi; onay düğmesi etkin kalır. |
| 34 | Triyaj ağırlıklı canlı sıra önerisi | Kuyruk çekmecesi kırmızı vakayı üste taşır (Kırmızı → Sarı → Yeşil, eşitlikte hazır form önce) ve her hasta için tahmini bekleme süresini gösterir; M. K. kırmızı triyajda 0 dk ile ilk sıraya geçer. |
| 35 | FHIR R4 şema doğrulama özeti | `core.validateFhirBundle` Bundle, girişler, Patient, Practitioner, QuestionnaireResponse, Observation ve DetectedIssue zorunlu alanlarını denetler; çekmece altında rozet, indirmede bildirim ve testlerle doğrulanır. |
| 36 | KVKK metin sürümü kaydı | Onay kutusu işaretlendiği anın zaman damgası ve `KVKK-AYDINLATMA-v1.0` sürümü kayda alınır; denetim izinde ilk olay olarak, ham JSON'da, FHIR'da ve PDF'de görünür. |
| 37 | Kural ↔ LLM karşılaştırma modu | LLM modunda **Kural ↔ LLM** düğmesi aynı vaka için deterministik kural çıktısı ile doğrulama katmanlarından geçmiş LLM taslağını iki sütunda, satır farkları işaretli olarak gösterir. LLM yanıtı yoksa düğme gerekçeli tooltip ile devre dışıdır. |

Rakip/kaynak analizi, test sonuçları ve yol haritası için: [`docs/benchmark.md`](docs/benchmark.md).

Önceki sürümden gelen özellikler de korunur: kırmızı uyarı kutusu, sakin “Hiçbiri” şeridi, dört bölümlü düzenlenebilir not, özgün yanıtlar çekmecesi (ham JSON + özgün dilde serbest metin), tek tıkla onay ve kilit, hibrit LLM + otomatik kural motoru yedeği.

## Hibrit AI modu ve klinik güvenlik

**Sunucu tarafı Google Gemini (varsayılan):** Tarayıcı yalnızca yanıtları ve branşı yerel sunucuya (`POST /api/summarize`) gönderir; API anahtarı istemciye hiçbir zaman verilmez ve üst çubukta sağlayıcı/anahtar/durum kontrolü yoktur. Sunucu `.env` (veya gerçek ortam değişkeni) içindeki `GOOGLE_API_KEY` değerini okur, Google Generative Language API'ye `x-goog-api-key` başlığıyla `generateContent` isteği yapar ve taslağı doğrular. **Anahtar yoksa**, istek başarısızsa veya taslak doğrulamadan geçemezse yanıt otomatik olarak Akıllı Kural Motoru ile üretilir (`mode: "rule"`, Türkçe `fallbackReason`). İstemci API'si geriye dönük uyumluluk ve testler için açık `apiKey` + `provider` alanlarını hâlâ kabul eder; arayüz bunları göndermez.

| Sağlayıcı | Varsayılan model | Uç nokta |
|---|---|---|
| **Google Gemini** (sunucu `.env`, varsayılan) | `gemini-2.5-flash` (`GOOGLE_MODEL` ile değiştirilebilir) | `v1beta/models/{model}:generateContent` |
| OpenAI | `gpt-4o-mini` | Chat Completions |
| OpenRouter | `openai/gpt-4o-mini` | Chat Completions |
| Groq | `llama-3.3-70b-versatile` | Chat Completions |
| Anthropic | `claude-haiku-5-5` | Messages API |

Model kimlikleri `public/core.js` → `PROVIDERS`, uç noktalar `lib/llm.js` → `ENDPOINTS` içindedir; sağlayıcı bir modeli kullanımdan kaldırırsa güncelleyin. Yanıt ayrıca her zaman `ruleSummary` (deterministik kural çıktısı) döndürür; `Kural ↔ LLM` karşılaştırması bunu kullanır.

**Doğrulama katmanları:** branşa özel izinli değer temizliği; Türkçe sistem istemi (tanı/yorum/tedavi yasağı, komut enjeksiyonunu yok sayma, yalnızca verilen alanları kullanma); dört anahtarlı JSON biçim kontrolü; Türkçe + İngilizce tanı/tedavi dili filtresi; birebir sadakat (şikayetler, süre, şiddet, **bölge**, uyarı semptomları, not, ilaçlar, **alerjiler**, boş alanların “belirtilmedi” olması, seçilmeyen seçeneklerin bulunmaması); ve yeni içerik kelimesi yasağı (nötr şablon + hastanın kendi verisi dışındaki kelimeler reddedilir). Herhangi bir katman veya sağlayıcı hatası yedeğe düşer; yanıt yine HTTP 200, `mode: "rule"` ve Türkçe `fallbackReason` ile döner.

**API anahtarı:** yalnızca sunucu tarafında (`process.env` / `.env`) tutulur; yanıtlara, istemci dosyalarına ve günlüklere yazılmaz. `.env`, `.gitignore` ile sürüm kontrolü dışındadır; örnek şablon `.env.example` dosyasındadır.

### Çoklu dil ve çeviri hakkında dürüst sınır

Yapılandırılmış tüm seçimler kanonik Türkçe değerlerdir; bu nedenle İngilizce veya Arapça doldurulan formun yapılandırılmış kısmı doktora kusursuz Türkçe yansır. Serbest metinler (ilaç/alerji/not) `public/i18n.js` içindeki yerleşik deyim sözlüğüyle Türkçeye eşlenir; sözlük demo vakalarını, tüm hızlı doldurma çiplerini ve yaygın örnek ifadeleri kapsar. Sözlükte olmayan rastgele bir serbest metin çevrilmeden korunur ve ham yanıtlar çekmecesinde “Hastanın özgün dili” bölümünde de gösterilir. Gerçek sağlık turizmi kullanımı için bu katman bir çeviri servisi veya LLM çevirisiyle değiştirilmelidir.

## Testler

```powershell
npm test
```

Node'un yerleşik test çalıştırıcısıyla **54 test**: branş seçenekleri, dört branşlı özet şablonları, triyaj puanı, alerji kapısı (Var/Yok/Emin değilim), reaksiyon/şiddet, çapraz reaktivite, hamilelik/emzirme ve erişilebilirlik koşulları, son tetkikler, zaman çizelgesi, eksik veri uyarıları, önceki ziyaret karşılaştırması, satır farkı (`diffLines`), FHIR R4 Bundle + yeni item'lar + şema doğrulama, takip soruları, SOAP, sanitizasyon, adaptif soru, ölçüm uyarıları, LLM doğrulama katmanları, sağlayıcı adaptörleri (OpenAI/Anthropic/Google Gemini; sahte fetch, zaman aşımı, 401/403, geçersiz JSON, güvensiz taslak), sunucu tarafı `GOOGLE_API_KEY` otomatik kullanımı ve anahtar sızıntısı kontrolleri, HTTP güvenlik başlıkları, yol geçişi reddi, branşa özel API davranışı ve TR/EN/AR i18n + deyim sözlüğü gidiş-dönüşü.

Ek doğrulama: Playwright E2E (`verify10.js` 66 kontrol, `verify10b.js` 13 kontrol: LLM/karşılaştırma + yedek mod), eski regresyon setleri (`verify_print.js`, `verify8_edge.js`, `verify9.js`, `verify6.js`), axe-core WCAG 2 A/AA taraması (15 ekran durumunda 0 ihlal) ve 1366×768 / 1440×900 / 1536×864 / 1920×1080 / 390×844 düzen kontrolleri. 1366×768, 1440×900 ve 1920×1080'de onay/PDF düğmeleri katlanma çizgisinin üstünde kalır.

## Proje yapısı

```
pre-triage-saas/
├─ server.js              bağımlılıksız HTTP sunucusu + /api/summarize + statik dosyalar
├─ lib/llm.js             sağlayıcı adaptörleri, branşa özel Türkçe sistem istemi, hata eşlemesi
├─ public/
│  ├─ index.html          bölünmüş ekran, SVG simgeler, çekmeceler, ROI/KVKK/görsel/belge pencereleri, yazdırma raporu
│  ├─ styles.css          klinik tasarım sistemi, RTL, yazdırma CSS'i, duyarlı düzen, hareket azaltma
│  ├─ core.js             branşlar, triyaj, bayraklar, takip soruları, SOAP, kural motoru, LLM doğrulayıcıları
│  ├─ i18n.js             TR/EN/AR mobil arayüz, seçenek çevirileri, deyim sözlüğü
│  ├─ app.js              form, vücut haritası, ses, belge, onay, HBYS, kuyruk, ROI, PDF mantığı
│  ├─ favicon.svg
│  └─ fonts/              yerel Manrope + Instrument Serif (SIL OFL)
├─ tests/                 core, i18n, llm, server testleri
├─ datasets/              indirilen referans veriler + datasets/README.md
├─ package.json           bağımlılık yok; start, test
├─ .env.example           sunucu tarafı Google Gemini anahtar şablonu (gerçek anahtar .env'de, gitignored)
├─ .gitignore             .env, node_modules, günlükler
├─ start.bat
└─ README.md
```

## Veri setleri

`datasets/` altında MTSamples (4.999 not), Synthea güncel CSV paketi (112 sentetik hasta / 18 CSV) ve MIMIC-IV-ED Demo v2.2 (222 triyaj satırı) bulunur. Ayrıntılar ve lisanslar için `datasets/README.md`. Ham veriler çalışan uygulama tarafından okunmaz.

## Bilinen sınırlar

- **Demo amaçlıdır, tıbbi cihaz değildir.** Tek sahte hasta (M. K., 48 yaş), sabit “~3,5 dk / başvuru” varsayımı ve sınırlı sayıda demo vakası vardır. Triyaj puanı ve bayraklar hekim kararının yerine geçmez; her not hekim tarafından incelenip onaylanmalıdır.
- **Bellek içi oturum:** veritabanı, kimlik doğrulama, kalıcı denetim kaydı, gerçek HBYS/FHIR entegrasyonu yoktur. Belge yüklemeleri sunucuya gönderilmez, yalnızca tarayıcı belleğinde tutulur; sayfa yenilenince silinir. Denetim izi ve KVKK onay zamanı yalnızca oturum kaydında tutulur.
- **Sesle yazma** Web Speech API'ye bağlıdır (Chrome/Edge; mikrofon izni gerekir). Brave, Google konuşma tanıma servisini kullanamadığı için (`network` hatası) desteklemez; bu durumda Chrome'a yönlendiren bir uyarı gösterilir. Windows'ta sunucu açılışta Chrome kuruluysa onu, değilse varsayılan tarayıcıyı açar.
- **PDF** tarayıcının yazdırma penceresiyle üretilir; “Kaydet > PDF olarak kaydet” seçilmelidir. Sunucu tarafında PDF kütüphanesi yoktur.
- **LLM sağlayıcıları** bu depoda gerçek anahtarla canlı test edilmedi; Google Gemini dahil tüm sağlayıcı yolları sahte yanıtlarla doğrulanır. Google anahtarı bu ortamda otomatik mod engeli nedeniyle `.env` dosyasına yazılamadı; çalıştırmadan önce `.env` dosyasını siz oluşturmalısınız. Anahtar geçersizse veya model adı kullanımdan kalkmışsa uygulama otomatik olarak kural motoruna düşer; `GOOGLE_MODEL` ile model değiştirilebilir.
- **KVKK metni** hukuki danışmanlık değildir; gerçek kullanımda kurum politikaları ve hukuk onayı gerekir. Gerçek hasta verisi için KVKK/GDPR/HIPAA kontrolleri, şifreleme, açık rıza yönetimi, denetim günlüğü ve kimlik doğrulama eklenmelidir.

---

**Başlatmak için:** `C:\Users\Matrix_2511\Desktop\pre-triage-saas` klasöründe `node server.js` (veya `npm start`) çalıştırın.
**Sonra:** açılan `http://localhost:3000` sayfasında **Jüri Demo Vakasını Doldur** → **HBYS'ye Tek Tıkla Onayla** → **PDF / Yazdır** akışını izleyin.
