# QuizWorld

Türkçe bilgi yarışması platformu — v0.10.

## Çalıştırma
`index.html` dosyasını tarayıcıda açabilir veya GitHub Pages üzerinden oynayabilirsin. Kurulum gerekmez.

## Dosya yapısı
- `index.html`: Sayfanın iskeleti
- `css/style.css`: Görünüm ve mobil uyum
- `js/questions.js`: Ortak soru havuzu kaydı
- `js/questions/*.js`: Kategori başına ayrı soru dosyaları (soru, 4 seçenek, doğru indeks, zorluk)
- `js/engine.js`: Soru seçimi, karıştırma ve profil kuralları
- `js/app.js`: Ekranlar, etkileşim ve yerel kayıt
- `tests/quizworld.test.cjs`: Otomatik oyun ve veri testleri (`node tests/quizworld.test.cjs`)

## Güncelleme geçmişi (v0.10)
Ana sayfanın altındaki güncelleme notları, v0.1–v0.10 sürümlerini en yeniden en eskiye gösterir. Tarihler Avrupa/Berlin saatine göre GitHub geçmişinden alınmıştır; v0.4 ayrı yayınlanmamış, v0.5 ile birlikte yayına girmiştir. Yeni sürümlerde tabloyu güncel tut. Geçmiş, varsayılan olarak kapalı tek bir erişilebilir açılır bölümde yer alır.

## Duyuru barı (v0.10)
Dört yüzlü bar her beş saniyede aşağıdan yukarıya döner, 20 saniyede başa döner. Duraklatma kontrolü ve azaltılmış hareket desteği vardır. Üyelik bonusu, 10.000 TL ödül havuzu, 10.000+ soru ve çok oyunculu oyun modları **henüz mevcut olmayan geliştirme hedefleridir**. Bu sürüm bu özellikleri etkinleştirmez; canlı soru sayısı 3.500 olarak kalır.

## Görünüm (v0.6)
- Yumuşak mavi-gri pastel zemin, renkli kartlar ve koyu indigo giriş alanı.
- Açılış, buton, cevap ve sonuç animasyonları; hareket azaltma tercihine uyum.
- Kurallar, soru bankası ve yerel kayıt anahtarları değişmedi.

## Oyun kuralları
- 7 kategori, her kategoride 500 soru; toplam 3.500 soru. İlk 1.000 soru korunmuştur; 2.500 yeni soru kategori başına `*-extra.js` dosyalarındadır.
- Klasik: Her tur 5 soru, en çok 50 puan. Karma zorlukta 2 kolay, 2 orta, 1 zor rastgele soru.
- Maraton: 7 kategorinin tamamından 10 rastgele karma soru (4 kolay, 4 orta, 2 zor), en çok 100 puan, ayrı rekor.
- Günlük Yarışma: Türkiye saatiyle (Europe/Istanbul) her gün aynı 10 soru ve seçenek sırası. İlk tamamlamada normal XP + 20 bonus XP; aynı gün tekrar puanlanmaz. Yarım bırakılan tur yeniden oynanabilir. Tamamlanmış günün sonucu gösterilir. Gün serisi takip edilir.
- Günlük soru seti, başlangıç tarihi ve mevcut soru bankası sürümüyle belirlenir. İstemci tarihi ve yerel depolama kullandığından rekabetçi güvenlik sağlamaz.
- Sorular ve seçenekler karışır; aynı turda aynı soru tekrarlanmaz.
- Klasik ve Maraton ortak soru geçmişini tarayıcıda saklar. Uygun kategori/zorluk havuzundaki görülmemiş sorular önceliklidir; havuz tükenirse en eski görülenler yeniden kullanılır. Turu yarıda bırakmak veya sayfayı yenilemek geçmişi sıfırlamaz. Tarayıcı verileri silinirse veya farklı cihaz kullanılırsa geçmiş paylaşılmaz. Günlük Yarışma aynı gün sabit kalır; 3 Ocak 2027 itibarıyla genişletilmiş havuzu kullanır.
- Soru başına 15 saniye, doğru cevap başına 10 puan ve tamamlanan turda 10 XP.
- Her 100 XP ile yeni seviye; doğru cevap serisi, tamamlanan tur sayısı ve doğruluk oranı.
- Eski kişisel rekor korunur. v0.3 ilerleme bilgileri korunur. Modlara göre rekor ve toplamlar ayrı saklanır.

Not: Hesap, sunucu veya çevrimiçi liderlik tablosu henüz yoktur. Rekor ve ilerleme sadece kullanılan tarayıcıda saklanır. Zorluk etiketleri ilk editoryal değerlendirmedir; kullanıcı testleriyle iyileştirilebilir.

## Soru kalitesi
Yeni sorular özgün biçimde hazırlandı; v0.9 için elle derlenmiş olgular ve Wikidata CC0 yapılandırılmış verileri kullanıldı (https://www.wikidata.org/wiki/Wikidata:Licensing). sözdizimi, benzersizlik, seçenek ve doğru cevap indeksleri otomatik test edilir. Tüm soruların içerik bazında bağımsız kaynaklarla doğrulanması ve zorluk kalibrasyonu tamamlanmadı. Seçilmiş spor kuralları için başvurulan kaynaklar:
- FIVB: https://www.fivb.com/volleyball/the-game/official-volleyball-rules/
- FIBA 2024 kural kitabı: https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2024-v10a.pdf
- IOC: https://www.olympics.com/ioc/faq/history-and-origin-of-the-games/when-were-the-first-olympic-winter-games-held
- 2027 badminton puanlama değişikliği (Deutscher Badminton-Verband): https://www.badminton.de/news/badminton/neue-zaehlweise-kommt-ab-2027-wird-international-bis-15-gespielt/

## Soru bildirimi (v0.7)
- Her sorunun altında bildirim formu; soru metni sabit olarak alınır, seçenek sıralaması değişse de doğru kayıt bulunur. Yarışma süresi durdurulmaz.
- Gerçek sunucu onayı gelmeden başarılı kaydedildi denmez. Bağlantı yoksa gönderim kapalıdır.
- `supabase/001_question_reports.sql`: yeni projede tablo ve sunucuya özel RPC oluşturur. RLS ve erişim izinleriyle ziyaretçiler kayıtları okuyamaz veya düzenleyemez. `supabase/functions/question-report/index.ts` doğrulama ve sınırlı gönderim için Edge Function kodudur. Sunucu anahtarı yalnızca Supabase ortamından okunur.
- Soru kataloğunu mevcut kaynaktan yüklemek için `node scripts/seed-report-questions.cjs` (veya tek bir kategori adı argümanı) ile SQL üretip yönetici olarak çalıştır. v0.9 ek kayıtları için kategori adından sonra `--new-only` argümanı kullanılabilir; mevcut kayıtlar değiştirilmez.
- `js/report-config.js` yalnızca proje URL'si ve publishable key içerir; gizli anahtar veya service_role kesinlikle eklenmez.
- Raporlar Supabase Table Editor'da `question_reports` tablosunda; soru ve şıklar `quiz_questions` tablosunda izlenebilir. Durumlar: new, reviewing, resolved, dismissed.
- Otomatik kontroller: `node tests/reports.test.cjs` ve mevcut oyun testleri.
- Anonim bildirimlerin işlem hacmi veritabanında sınırlanır (100/saat, 500/gün, soru başına 20/gün). Bu bot koruması değildir; geniş kitleye açılmadan CAPTCHA/ek hız sınırlama planlanmalı. Kullanıcı adı, e-posta veya cihaz kimliği istenmez. Açıklamalarda kişisel bilgi yazılmaması hatırlatılır. Sunucu testleri: 1.000 kayıt doğrulandı; geçerli bildirim, tekrar gönderim, hatalı girdi, farklı tarayıcı origin’i, anonim doğrudan erişim reddi ve soru başına kota test edildi. Bir adet açıkça işaretlenmiş sistem testi kaydı bırakıldı. RLS politikası olmaması bu iki tablo için bilinçli: anonim ve authenticated rollerin bütün tablo hakları geri alınmıştır; yalnızca sunucu rolü yazabilir. Gerçek tarayıcı görsel kontrolü henüz yapılmadı.
