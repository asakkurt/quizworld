// QuizWorld ilk soru havuzu: her kategoride 5 soru.
const QUIZ_DATA = {
  "Genel Kültür": { icon:"🧠", questions:[
    ["Dünyanın en büyük okyanusu hangisidir?",["Atlas Okyanusu","Hint Okyanusu","Pasifik Okyanusu","Arktik Okyanusu"],2],
    ["Bir yılda kaç ay vardır?",["10","11","12","13"],2],
    ["Türkiye'nin başkenti neresidir?",["İstanbul","Ankara","İzmir","Bursa"],1],
    ["Gökkuşağında geleneksel olarak kaç renk sayılır?",["5","6","7","8"],2],
    ["En küçük asal sayı hangisidir?",["0","1","2","3"],2]
  ]},
  "Tarih": { icon:"🏛️", questions:[
    ["Türkiye Cumhuriyeti hangi yıl ilan edildi?",["1919","1920","1923","1938"],2],
    ["İstanbul hangi yıl fethedildi?",["1453","1299","1071","1517"],0],
    ["İlk Türk alfabesi olarak bilinen yazı sistemi hangisidir?",["Latin","Göktürk","Kiril","Arap"],1],
    ["Fransız Devrimi hangi yıl başladı?",["1492","1683","1789","1914"],2],
    ["Çanakkale Savaşı hangi savaş sırasında gerçekleşti?",["I. Dünya Savaşı","II. Dünya Savaşı","Kore Savaşı","Kırım Savaşı"],0]
  ]},
  "Coğrafya": { icon:"🌍", questions:[
    ["Dünyanın en yüksek dağı hangisidir?",["K2","Everest","Ağrı","Kilimanjaro"],1],
    ["Nil Nehri hangi kıtadadır?",["Asya","Avrupa","Afrika","Güney Amerika"],2],
    ["Japonya'nın başkenti neresidir?",["Seul","Pekin","Kyoto","Tokyo"],3],
    ["Türkiye kaç coğrafi bölgeye ayrılır?",["5","6","7","8"],2],
    ["Yüz ölçümü bakımından dünyanın en büyük ülkesi hangisidir?",["Kanada","Çin","ABD","Rusya"],3]
  ]},
  "Bilim": { icon:"🔬", questions:[
    ["Suyun kimyasal formülü nedir?",["CO2","H2O","O2","NaCl"],1],
    ["İnsan vücudunda kanı pompalayan organ hangisidir?",["Akciğer","Beyin","Kalp","Karaciğer"],2],
    ["Işığın boşluktaki hızı yaklaşık kaç km/s'dir?",["30.000","150.000","300.000","1.000.000"],2],
    ["Bitkiler fotosentez sırasında hangi gazı kullanır?",["Oksijen","Karbondioksit","Azot","Hidrojen"],1],
    ["Dünya'nın doğal uydusu hangisidir?",["Mars","Güneş","Ay","Venüs"],2]
  ]},
  "Teknoloji": { icon:"💻", questions:[
    ["Bilgisayarın temel işlem birimi hangisidir?",["RAM","CPU","SSD","GPU"],1],
    ["HTML ne için kullanılır?",["Web sayfası yapısını oluşturmak","Fotoğraf düzenlemek","Virüs taramak","Video sıkıştırmak"],0],
    ["'www' kısaltmasının açılımı nedir?",["World Wide Web","Web World Window","Wide Web World","World Web Wire"],0],
    ["İkili sayı sisteminde hangi rakamlar kullanılır?",["0 ve 1","1 ve 2","0 ve 9","2 ve 8"],0],
    ["Akıllı telefonlarda dokunmayı algılayan ekran türü hangisidir?",["Tüplü","Dokunmatik","E-ink yalnızca","Plazma"],1]
  ]},
  "Spor": { icon:"⚽", questions:[
    ["Bir futbol takımında sahada kaç oyuncu bulunur?",["9","10","11","12"],2],
    ["Olimpiyat halkaları kaç tanedir?",["4","5","6","7"],1],
    ["Basketbolda üç sayı çizgisinin gerisinden başarılı atış kaç puandır?",["1","2","3","4"],2],
    ["Wimbledon hangi spor dalıyla ilişkilidir?",["Golf","Tenis","Yüzme","Atletizm"],1],
    ["Maraton koşusunun resmi mesafesi yaklaşık kaç kilometredir?",["21,1","30","42,195","50"],2]
  ]},
  "Sinema & Dizi": { icon:"🎬", questions:[
    ["Oscar ödülleri ağırlıklı olarak hangi alanla ilgilidir?",["Müzik","Sinema","Spor","Bilim"],1],
    ["Bir filmin yönetmeni temel olarak ne yapar?",["Filmi yönetir","Bilet satar","Müziği besteler","Salonu işletir"],0],
    ["Animasyon filmlerinde hareket yanılsaması nasıl oluşturulur?",["Hareketsiz karelerin ardışık gösterimiyle","Sadece sesle","Tek fotoğrafla","Işık kapatılarak"],0],
    ["Senaryo neyi içerir?",["Filmin hikâyesi ve diyalogları","Kamera fiyatları","Salon koltukları","Bilet listesi"],0],
    ["Bir dizinin bölümlerinin yayınlandığı platform türü hangisidir?",["Akış platformu","Arama motoru","İşletim sistemi","E-posta istemcisi"],0]
  ]}
};
