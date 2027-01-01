# QuizWorld

Türkçe bilgi yarışması platformu — v0.6.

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

## Görünüm (v0.6)
- Yumuşak mavi-gri pastel zemin, renkli kartlar ve koyu indigo giriş alanı.
- Açılış, buton, cevap ve sonuç animasyonları; hareket azaltma tercihine uyum.
- Kurallar, soru bankası ve yerel kayıt anahtarları değişmedi.

## Oyun kuralları
- 7 kategori, tam 1.000 soru. Altı kategoride 143, Sinema & Dizi kategorisinde 142 soru. Toplam 335 kolay, 336 orta, 329 zor.
- Klasik: Her tur 5 soru, en çok 50 puan. Karma zorlukta 2 kolay, 2 orta, 1 zor rastgele soru.
- Maraton: 7 kategorinin tamamından 10 rastgele karma soru (4 kolay, 4 orta, 2 zor), en çok 100 puan, ayrı rekor.
- Günlük Yarışma: Türkiye saatiyle (Europe/Istanbul) her gün aynı 10 soru ve seçenek sırası. İlk tamamlamada normal XP + 20 bonus XP; aynı gün tekrar puanlanmaz. Yarım bırakılan tur yeniden oynanabilir. Tamamlanmış günün sonucu gösterilir. Gün serisi takip edilir.
- Günlük soru seti, başlangıç tarihi ve mevcut soru bankası sürümüyle belirlenir. İstemci tarihi ve yerel depolama kullandığından rekabetçi güvenlik sağlamaz.
- Sorular ve seçenekler karışır; aynı turda aynı soru tekrarlanmaz.
- Aynı kategori ve modda bir önceki turdaki soruları mümkün olduğunca kullanmaz.
- Soru başına 15 saniye, doğru cevap başına 10 puan ve tamamlanan turda 10 XP.
- Her 100 XP ile yeni seviye; doğru cevap serisi, tamamlanan tur sayısı ve doğruluk oranı.
- Eski kişisel rekor korunur. v0.3 ilerleme bilgileri korunur. Modlara göre rekor ve toplamlar ayrı saklanır.

Not: Hesap, sunucu veya çevrimiçi liderlik tablosu henüz yoktur. Rekor ve ilerleme sadece kullanılan tarayıcıda saklanır. Zorluk etiketleri ilk editoryal değerlendirmedir; kullanıcı testleriyle iyileştirilebilir.

## Soru kalitesi
Yeni sorular özgün biçimde hazırlandı; sözdizimi, benzersizlik, seçenek ve doğru cevap indeksleri otomatik test edilir. Tüm soruların içerik bazında bağımsız kaynaklarla doğrulanması ve zorluk kalibrasyonu tamamlanmadı. Seçilmiş spor kuralları için başvurulan kaynaklar:
- FIVB: https://www.fivb.com/volleyball/the-game/official-volleyball-rules/
- FIBA 2024 kural kitabı: https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2024-v10a.pdf
- IOC: https://www.olympics.com/ioc/faq/history-and-origin-of-the-games/when-were-the-first-olympic-winter-games-held
- 2027 badminton puanlama değişikliği (Deutscher Badminton-Verband): https://www.badminton.de/news/badminton/neue-zaehlweise-kommt-ab-2027-wird-international-bis-15-gespielt/
