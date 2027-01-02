# QuizWorld

Türkçe bilgi yarışması platformu — v0.14.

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

## Güncelleme geçmişi (v0.14)
Ana sayfanın altındaki güncelleme notları, v0.1–v0.14 sürümlerini en yeniden en eskiye gösterir. Tarihler Avrupa/Berlin saatine göre GitHub geçmişinden alınmıştır; v0.4 ayrı yayınlanmamış, v0.5 ile birlikte yayına girmiştir. Yeni sürümlerde tabloyu güncel tut. Geçmiş, varsayılan olarak kapalı tek bir erişilebilir açılır bölümde yer alır.

## Duyuru barı (v0.10)
Dört yüzlü bar her beş saniyede aşağıdan yukarıya döner, 20 saniyede başa döner. Duraklatma kontrolü ve azaltılmış hareket desteği vardır. v0.11 doğrulanmış üyelere 100 bonus puanı etkinleştirir; 10.000 TL ödül havuzu, 10.000+ soru ve çok oyunculu oyun modları **henüz mevcut olmayan geliştirme hedefleridir**. Canlı soru sayısı 3.500 olarak kalır.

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

Not: v0.11 isteğe bağlı hesap ekler. Kişisel rekor, oyun seviyesi, cihaz XP’si ve eski ilerleme tarayıcıda kalır. Üyelik bonusu ve yeni üye oyunlarından kazanılan ayrı hesap XP’si sunucuda saklanır. Çevrimiçi liderlik tablosu yoktur. Zorluk etiketleri ilk editoryal değerlendirmedir; kullanıcı testleriyle iyileştirilebilir.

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

## Üyelik (v0.11)
- Oyunlar giriş yapmadan kullanılabilir; oyuncu adı, e-posta ve en az 8 karakterli şifre ile kayıt, e-posta doğrulaması, giriş, oturumun saklanması, yerel çıkış, şifre sıfırlama ve doğrulama e-postasını yeniden gönderme.
- Resmi Supabase SDK v2.121.0, sürümü sabitlenerek yerel `js/vendor/supabase-2.121.0.js` dosyasına alındı. Paket kilidi ve MIT lisansı saklandı; istemcide yalnızca publishable anahtar bulunur. SDK oturumları PKCE ve standart tarayıcı depolamasıyla yönetir. E-posta bağlantısını isteğin yapıldığı aynı tarayıcıda açmak önerilir.
- `supabase/002_members.sql` yalnızca yeni üyelik tablolarını/işlevlerini ekler; mevcut 3.500 soru, bildirimler ve yerel ilerleme korunur.
- `member_profiles`: doğrulanmış hesap başına tek profil; 100 başlangıç bonusu, hesap XP’si. Sadece hesap sahibi okuyabilir; tarayıcı doğrudan değiştiremez. E-posta ikinci bir tabloya kopyalanmaz. Doğrulama sonrası tetikleyici profili bir kez oluşturur.
- `member_practice_rounds`: her tur için sunucuda idempotent hesap XP’si; doğru seçenek merkezi soru kataloğuyla kontrol edilir. Günlük oyun bir kez bonus kazanır, hesap başına 100 tur/gün sınırı vardır. Mevcut sorular/cevaplar istemciye açık olduğu için **bu XP doğrulanmış rekabet puanı değildir, gerçek ödüllerle ilişkilendirilmemelidir.** Önceki yerel XP taşınmaz; hesap XP’si giriş yaptıktan sonra başlatılan yeni turlardan gelir. Bağlantı hatasında yerel oyun devam eder fakat hesap XP kaydı gerçekleşmeyebilir.
- Haftalık ödül havuzu, davet bonusları, hesap silme arayüzü, kötüye kullanım koruması ve herkese açık gizlilik/ödül koşulları sonraki adımlardır.
- Test: `node tests/members.test.cjs` (SDK taklidiyle kullanıcı akışları), diğer oyun testleri. `tests/members-db.sql` yönetici SQL oturumunda rollback ile üyelik izolasyonu, bonus, XP ve tekrar gönderim doğrulamasıdır. Yeni gerçek kullanıcı e-postası gönderilmemiştir.
- Güvenlik danışmanı, RLS etkin olup politikası olmayan `member_practice_rounds`, `quiz_questions`, `question_reports` tablolarında INFO bildirir; tüm istemci hakları kaldırıldığından bu kısıt bilinçli. Performans uyarısı yok.

### Kullanıcıya açmadan önce e-posta ayarı (zorunlu)
1. Supabase [Authentication → URL Configuration](https://supabase.com/dashboard/project/rguhboyfkgqnpwsxidma/auth/url-configuration) bölümünde Site URL ve Redirect URLs içerisinde tam `https://asakkurt.github.io/quizworld/` adresi olmalı. Yeni domain eklenirse bu ayar ve `js/members.js` içindeki doğrulama dönüş adresi güncellenir.
2. Email provider açık ve Confirm email etkin kalmalı. Varsayılan Supabase SMTP yalnızca proje ekibi e-postalarına gönderim yapar; [özel SMTP](https://supabase.com/docs/guides/auth/auth-smtp) veya e-posta gönderim hook'u genel kayıt için gereklidir. SMTP bilgileri sadece Supabase dashboard'da girilmeli, GitHub'a eklenmemelidir.
3. Projenin [SMTP ekranı](https://supabase.com/dashboard/project/rguhboyfkgqnpwsxidma/auth/smtp) üzerinden kullanıcının seçtiği servisi yapılandır. Ardından proje ekibindeki ve ekip dışındaki yetkili test adresleriyle gerçek kayıt/e-posta doğrulama, yeniden giriş, şifre resetleme ve üye XP senaryolarını doğrula. v0.11 yayında gerçek kayıt, doğrulama ve hesap XP’si kurucu tarafından başarıyla test edildi. v0.12 bildirimlerinin gerçek e-posta akışı ayrıca test edilmelidir.

## Üyelik doğrulama bildirimleri (v0.12)
- Kayıt API tarafından kabul edildiğinde yeşil onay ekranı gösterilir; mesaj e-posta teslimatını garanti etmez (mevcut hesap ayrımını ifşa etmez). Spam klasörünü kontrol etme, giriş ve yeniden gönderme seçenekleri sunulur.
- PKCE dönüş kodu tek kez açıkça değiştirilir; Supabase `getUser()` üzerinden aynı üyenin `email_confirmed_at` alanı doğrulanmadan yeşil doğrulandı bildirimi gösterilmez. Önceki oturum, sahte URL veya başarısız kod başarı sayılmaz. Kullanılmış/süresi dolmuş bağlantı ve farklı tarayıcı için hata mesajı vardır. Şifre sıfırlama dönüşü ayrı akış olarak korunur.
- Giriş/şifre sıfırlama/doğrulama dönüş URL’si, kullanılan gerçek siteye göre eski GitHub Pages adresi veya `https://quizworld.net/` olarak seçilir. İki adres de Supabase Redirect URLs listesinde bulunmalıdır. Yeni domainin HTTPS ve hata bildirimi CORS uyumu v0.13 kapsamında ele alınır.
- Türkçe onay e-postası taslağı: `supabase/templates/confirm-signup.html`. Supabase Auth → Email Templates → Confirm signup ekranında konu **QuizWorld e-posta adresini doğrula** olarak girilip şablon yapıştırılabilir. `{{ .ConfirmationURL }}` değiştirilmemelidir. Şablon bu sürümde Supabase’e otomatik uygulanmaz.
- Resend domaininde DKIM, SPF için CNAME kayıtları ve DMARC kaydı (p=none) görülebilir. Resend Domains ayarlarında Auth e-postaları için Click Tracking kapalı tutulmalıdır; açık izleme doğrulama bağlantılarını değiştirebilir. Teslimatın spam klasörüne düşmesi yeni domain itibarı, posta sağlayıcısı ve e-posta içeriğine bağlıdır; gelen kutusu garanti edilmez. Kullanıcıdan istenmeyen toplu e-posta göndermeyin.
- Test: `node tests/members.test.cjs` ile kayıt, yeşil onay ekranı, başarılı/başarısız/yanlış hesaplı PKCE geri dönüşü, şifre değiştirme ve yeni domain dönüş adresi; gerçek tarayıcı/e-posta akışı v0.12 için henüz tekrarlanmadı.


## Yeni alan adı ve geri bildirim uyumu (v0.13)
- Ana adres: https://quizworld.net/; GitHub Pages HTTPS yönlendirmesi etkin.
- Hata bildirimi Edge Function yalnızca quizworld.net, www.quizworld.net ve asakkurt.github.io HTTPS origin'lerini kabul eder. Başka origin'lere CORS izni verilmez. Veritabanı kayıtları, anahtar kontrolleri ve kota kuralları değişmez.
- Supabase Site URL yeni adres; Redirect URLs listesinde yeni ve eski oyun adresi korunur. Türkçe e-posta şablonu dashboard üzerinden ayrıca uygulanır.
- Otomatik test: `node tests/report-cors.test.cjs`. Canlı tam bildirim gönderimi ayrıca kullanıcı tarafından denenmelidir.

## Yönetim paneli (v0.14 — test, henüz canlı değil)
- `admin.html`: yönetici hesabı ile giriş. Ayrı, geçici bellek oturumu; normal üyelik oturumu kullanılmaz. Oturum sunucuda en çok 30 dakika, istemcide 10 dakika hareketsizlik ile kapatılır. Yalnızca izinli ve e-postası doğrulanmış hesaplar.
- `supabase/admin_setup.sql`: ayrı, API'ye açılmayan şema; hiçbir yöneticiye kendiliğinden yetki vermez. Sadece proje veritabanı sahibi yönetici hesabını kaydedebilir. Onaylı TOTP faktörü sahibi tarafından ayrıca atanır. Her okuma/yazmada gerçek kullanıcı, sunucu oturumu, AAL2, onaylı faktör, süre ve izin denetlenir. Yetki iptali eski token olsa bile etkilidir. Raporlara doğrudan istemci erişimi kapalı kalır. Durum değişikliği audit tablosuna aynı işlemde yazılır.
- Yönetim ekranı yalnızca toplu istatistikleri ve soru bildirimlerini gösterir; üye e-postalarını listelemez. Rapor içeriği metin olarak işlenir; HTML olarak çalıştırılmaz. Gizli anahtar veya doğrulama sırrı GitHub'a eklenmez.
- Canlıya almadan önce: `begin;` + admin_setup.sql + tests/admin-db.sql + `rollback;` ile yetki testlerini çalıştır; başarılı testten sonra şemayı kalıcı uygula, Supabase güvenlik danışmanını kontrol et. 2 Ocak 2027: işlem geri alınarak yürütülen SQL testi başarılı (anonim, normal üye, onaysız yönetici, AAL1, yanlış faktör, süresi dolan oturum, onaylı MFA, sınırlı yazma, audit, yetki iptali). Test sonrası geçici şema ve iki sentetik hesap kalmadığı doğrulandı; soru, üye profili ve bildirim sayıları aynı kaldı. Gerçek TOTP ve oturum akışı da doğrulanmadan üretim erişimi açılmamalıdır.
- Kurulum: kurucu ayrı bir hesap açıp e-postasını doğrular; proje sahibi doğrulanmış kullanıcı UUID'sini ve hesabın kendisine ait olduğunu kontrol ederek registry'ye sadece user_id ekler. Önceki oyuncu hesabı kullanılmaz. Yönetici admin.html sayfasında TOTP kurar. Kurucu kendi cihazındaki TOTP'yi doğrular, proje sahibi doğrulanmış faktörün kimliğini (sır veya QR değil) kontrol edip registry.factor_id olarak onaylar. Ekrandaki 6 haneli kod, şifre veya QR hiçbir üçüncü kişiye verilmez. Faktör kaybolursa mevcut izin kaldırılır ve yeni cihaz sadece proje sahibi tarafından kontrollü şekilde onaylanır.
- Admin hesabı için ayrı güçlü benzersiz şifre ve güvenli e-posta hesabı kullan; bu sürümde destek posta kutusu, ödül ve soru düzenleme henüz eklenmedi.
