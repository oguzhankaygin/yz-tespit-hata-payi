# YZ Tespit Aracı Hata Payı Simülatörü

Ödevleri yapay zekâ (YZ) tespit aracıyla tarayan bir kurumda küçük bir yanlış pozitif oranı bile çok sayıda teslim üzerinden birikebilir. Bu simülatör öğrenci riskini, kurum ölçeğindeki beklenen etkiyi ve bir işaretin güvenilirliğini hesaplar. Sonuçları itirazda veya politika önerisinde kullanabileceğiniz kısa bir not olarak sunar.

[GitHub Pages’te aç](https://oguzhankaygin.github.io/yz-tespit-hata-payi/)

## Kullanım

1. **Benim riskim** bölümünde ödev başına yanlış pozitif oranını ve YZ kullanmadan teslim ettiğiniz ödev sayısını girin. İsterseniz dönem × dönem başına ders × ders başına ödev hesabını kullanın. Eşiği değiştirerek birden fazla yanlış işaretin olasılığını görün. **Yayımlanmış oranlardan seç** listesinden kaynağı belli bir oranı (OpenAI 2023: yanlış pozitif %9, duyarlılık %26; Turnitin 2023 belge düzeyi <%1 ve cümle düzeyi ~%4 beyanları; Liang vd. 2023: anadili İngilizce olmayan yazarların TOEFL kompozisyonlarında ortalama %61,22) tek tıkla uygulayabilirsiniz. Oran değiştirilmediği sürece politika notunun sonuna kaynak ve atıf eklenir. Eğri örnek oranları karşılaştırır. Tohumu 1 olan 5.000 öğrencilik Monte Carlo histogramı aynı girdilerde tekrarlanabilir.
2. **Bölüm/kurum geneli** bölümüne aynı sayıda ödev teslim eden öğrenci sayısını girin. Dönemlik sonuç için dönem başına ödev sayısını kullanın.
3. **İşaret ne kadar güvenilir?** bölümüne gerçek YZ kullanım oranını ve duyarlılığı girin. Bin karelik ızgara, işaretlenen ve işaretlenmeyen ödevleri gerçek durumlarına göre ayırır. Grafikleri tablolarıyla da okuyabilirsiniz.
4. **Politika notu** bölümünde aynı sayılarla hazırlanan kısa Türkçe notu Markdown olarak indirin veya yazdırın.
5. İsterseniz kurum bağlamını yazıp **Claude’da aç** düğmesine basın. Panoya erişim engellenirse seçilebilir istem alanını kullanın. İstemi kendi sohbetinize yapıştırın, dönen JSON’u sayfaya alıp doğrulayın. Sayısal uyuşmazlık veya kaynakta bulunmayan alıntı içeren öğeler çıkarılır ve sayıları gösterilir. Hesaplar tarayıcıda yapılır. Claude’a aktarım istemi sohbetinize yapıştırdığınızda gerçekleşir.

Site statiktir. Hesaplayıcı API anahtarı, ücret veya özel bir sunucu gerektirmez. İlk çevrimiçi yüklemede önbellek hazırlandıktan sonra çevrimdışı çalışır. Yerelde denemek için `python3 -m http.server --bind 127.0.0.1 --directory docs 8000` komutuyla [localhost](http://localhost:8000/) adresini açın. GitHub Pages yayın kaynağı `docs/` dizinidir.

İtiraz için taslak ve sürüm geçmişini [Yazım Süreci Günlüğü](https://oguzhankaygin.github.io/yazim-sureci-gunlugu/) ile toplayabilir, dersinizin kurallarını [Ders Bazlı YZ Kullanım Rehberi](https://oguzhankaygin.github.io/ders-yz-rehberi/) ile inceleyebilirsiniz.

## Gerekli bilgiler

- **Yanlış pozitif oranı (`p`)** — YZ kullanılmadan yazılmış bir ödevin yanlış işaretlenme olasılığı.
- **Ödev sayısı (`n`) ve eşik (`k`)** — İncelenen sürede taranan ödev sayısı ve kaç yanlış işaretten itibaren olasılığın hesaplanacağı. En fazla 100.000 ödev girilebilir.
- **Öğrenci sayısı (`N`)** — Aynı sayıda ödevi YZ kullanmadan teslim ettiği varsayılan öğrenci sayısı.
- **Gerçek YZ kullanım oranı (`π`)** — İlgili ödev topluluğunda tespit edilmesi hedeflenen YZ kullanımının payı.
- **Duyarlılık (`s`)** — YZ kullanılmış bir ödevin doğru işaretlenme olasılığı.

Aracın kendi belgelerindeki veya bağımsız çalışmalardaki oranları girin. Ölçümlerin ilgili dile, ödev türüne ve tespit eşiğine uygunluğunu kontrol edin. Arayüzdeki başlangıç değerleri ve hazır senaryolar örnek değerlerdir.

## Formüller

Yanlış işaret sayısı `X`, her ödev için ortak `p` ve bağımsız işaretler varsayıldığında `Binom(n, p)` dağılımına uyar.

| Ölçüm | Formül |
| --- | --- |
| En az bir yanlış işaret | `P(X ≥ 1) = 1 − (1 − p)^n` |
| Öğrenci başına beklenen yanlış işaret | `E[X] = n·p` |
| En az k yanlış işaret | `P(X ≥ k) = Σ[j=k..n] C(n,j)·p^j·(1−p)^(n−j)` |
| Kurumda en az bir kez yanlış işaretlenmesi beklenen öğrenci | `N·[1 − (1 − p)^n]` |
| İşaretlenen bir ödevde gerçek YZ kullanımı (PPV) | `π·s / [π·s + (1−π)·p]` |
| İşaretlenen bir ödevde YZ kullanılmamış olma olasılığı | `(1−π)·p / [π·s + (1−π)·p]` |

Hiç işaret beklenmediğinde Bayes oranları tanımsızdır. Doğal frekanslar için `π·s`, `(1−π)·p`, `π·(1−s)` ve `(1−π)·(1−p)` payları 1.000 ile çarpılır. Önce her değer aşağı yuvarlanır, kalan ödevler kesirli kısmı en büyük olan hücrelere dağıtılır.

### Örnek değerler

Dört yıl × yılda 8 ders × ders başına 3 ödev = 96 ödev.

| Ödev başına yanlış pozitif | Öğrencinin en az bir yanlış işaret riski | 5.000 öğrencide en az bir kez yanlış işaretlenen beklenen kişi |
| --- | ---: | ---: |
| %1 | %61,9 | ≈ 3.095 |
| %5 | %99,3 | ≈ 4.964 |
| %10 | %100,0 | ≈ 5.000 |

Son satırdaki yüzde bir ondalık basamağa yuvarlanmıştır. Gerçek YZ kullanım oranı %10, duyarlılık %90 ve yanlış pozitif oranı %5 ise 1.000 ödevde 90 doğru pozitif, 45 yanlış pozitif, 10 yanlış negatif ve 855 doğru negatif beklenir. İşaretlenen ödevlerde gerçek YZ kullanımı yaklaşık %66,7 olur.

### Yayımlanmış oranların kaynakları

- OpenAI (2023). [New AI classifier for indicating AI-written text](https://openai.com/index/new-ai-classifier-for-indicating-ai-written-text/). Araç düşük doğruluk nedeniyle 20 Temmuz 2023'te kapatıldı.
- Turnitin (2023). [Understanding false positives within our AI writing detection capabilities](https://www.turnitin.com/blog/understanding-false-positives-within-our-ai-writing-detection-capabilities.html) ve [cümle düzeyi yanlış pozitif oranı](https://www.turnitin.co.uk/blog/understanding-the-false-positive-rate-for-sentences-of-our-ai-writing-detection-capability). Şirket beyanıdır; bağımsız ölçüm değildir.
- Liang, W., Yuksekgonul, M., Mao, Y., Wu, E. ve Zou, J. (2023). [GPT detectors are biased against non-native English writers](https://pmc.ncbi.nlm.nih.gov/articles/PMC10382961/). *Patterns*, 4(7), 100779.

Bu oranlar İngilizce metinlerde ve belirli araç sürümlerinde ölçülmüştür. Türkçe metinler ve güncel sürümler için oranlar farklı olabilir.

## Sınırlamalar

- **Ödevler arası bağımsızlık.** Aynı öğrencinin yazım tarzı, konu veya ödev biçimi yanlış alarmları ilişkili kılabilir. Bu durumda risk öğrenciler arasında farklı dağılır.
- **Hata oranı belirsizliği.** Hesaplar girilen oranlara bağlıdır. Araç güncellemeleri, eşikler, dil, metin uzunluğu ve değerlendirme verisi oranları değiştirebilir. Belirsiz oranları birkaç senaryoyla karşılaştırın.
- **Ortak oran ve ödev sayısı.** Kurum hesabı her öğrenciye aynı ödev sayısını ve yanlış pozitif oranını uygular. Farklı ders gruplarını ayrı hesaplayabilirsiniz.
- **Monte Carlo.** Simülasyon analitik formülü örneklemle kontrol eder ve aynı varsayımları kullanır. Tarayıcı ile Python farklı tohumlu rastgele sayı üreteçleri kullandığından histogramları farklı olabilir.
- **Claude doğrulaması.** Yüzdeler ve metindeki 10 ve üzeri sayılar, hesaplanan kümeyle 0,1 toleransla karşılaştırılır. Bu denetim bir sayının cümlede doğru anlamda kullanıldığını belirlemez.

## Python CLI

Üçüncü taraf paket gerekmez. Oranları 0–1 aralığında girin. `--esik`, `--taban`, `--duyarlilik` ve `--orneklem` ile ek ayarlar yapabilirsiniz.

```sh
python3 simulasyon/hata_payi.py --fp 0.01 --odev 96 --ogrenci 5000 --tohum 1
python3 simulasyon/hata_payi.py --fp 0.01 --odev 96 --ogrenci 5000 --tohum 1 --csv --svg risk.svg > sonuc.csv
```

`--csv` özet ölçümleri ve histogram satırlarını standart çıktıya yazar. `--svg` risk eğrisini belirtilen dosyaya yazar.

## Testler

```sh
npm test
python3 -m unittest discover -s tests
find docs tests -name '*.js' -exec node --check {} \;
```

JavaScript ve Python analitik hesapları `tests/parite.json` fikstürünün ortak sonuçlarına göre doğrulanır. Lisans MIT.
