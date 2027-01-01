# QuizWorld

Türkçe bilgi yarışması platformu — v0.3.

## Çalıştırma
`index.html` dosyasını tarayıcıda açabilir veya GitHub Pages üzerinden oynayabilirsin. Kurulum gerekmez.

## Dosya yapısı
- `index.html`: Sayfanın iskeleti
- `css/style.css`: Görünüm ve mobil uyum
- `js/questions.js`: Soru havuzu (soru, seçenekler, doğru indeks, zorluk)
- `js/engine.js`: Soru seçimi, karıştırma ve profil kuralları
- `js/app.js`: Ekranlar, etkileşim ve yerel kayıt
- `tests/quizworld.test.cjs`: Otomatik oyun ve veri testleri (`node tests/quizworld.test.cjs`)

## Oyun kuralları
- 7 kategori, 147 soru; her kategori için 7 kolay, 7 orta, 7 zor.
- Her tur 5 soru. Karma modda 2 kolay, 2 orta, 1 zor rastgele soru.
- Sorular ve seçenekler karışır; aynı turda aynı soru tekrarlanmaz.
- Aynı kategori ve modda bir önceki turdaki soruları mümkün olduğunca kullanmaz.
- Soru başına 15 saniye, doğru cevap başına 10 puan ve tamamlanan turda 10 XP.
- Her 100 XP ile yeni seviye; doğru cevap serisi, tamamlanan tur sayısı ve doğruluk oranı.
- Eski kişisel rekor korunur. İlerleme bilgisi yeni sürümden itibaren kaydedilir.

Not: Hesap, sunucu veya çevrimiçi liderlik tablosu henüz yoktur. Rekor ve ilerleme sadece kullanılan tarayıcıda saklanır. Zorluk etiketleri ilk editoryal değerlendirmedir; kullanıcı testleriyle iyileştirilebilir.
