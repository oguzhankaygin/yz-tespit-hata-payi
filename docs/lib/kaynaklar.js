// Yayımlanmış hata oranları. Her biri farklı koşulda ölçülmüştür; açıklama arayüzde ve politika notunda gösterilir.
export const kaynaklar = [
  {
    id: 'openai-2023', ad: 'OpenAI AI Classifier (2023)', fp: 9, duyarlilik: 26,
    aciklama: 'OpenAI kendi aracında insan yazısının %9’unu yanlışlıkla “muhtemelen YZ” olarak işaretlediğini, YZ metninin yalnız %26’sını yakaladığını bildirdi. Araç düşük doğruluk nedeniyle 20 Temmuz 2023’te kapatıldı.',
    atif: 'OpenAI (2023). New AI classifier for indicating AI-written text.',
    url: 'https://openai.com/index/new-ai-classifier-for-indicating-ai-written-text/'
  },
  {
    id: 'turnitin-belge', ad: 'Turnitin belge düzeyi beyanı (2023)', fp: 1,
    aciklama: 'Turnitin, en az %20 YZ yazısı bulunan belgelerde belge düzeyi yanlış pozitif oranının %1’in altında olduğunu bildirdi. Bu, şirketin kendi ölçümüdür ve bir üst sınır olarak verilmiştir. %20’nin altındaki skorlarda yanlış pozitifin daha sık olduğunu da belirtti.',
    atif: 'Turnitin (2023). Understanding false positives within our AI writing detection capabilities.',
    url: 'https://www.turnitin.com/blog/understanding-false-positives-within-our-ai-writing-detection-capabilities.html'
  },
  {
    id: 'turnitin-cumle', ad: 'Turnitin cümle düzeyi beyanı (2023)', fp: 4,
    aciklama: 'Turnitin, işaretlenen bir cümlenin insan yazısı olma olasılığını yaklaşık %4 olarak bildirdi. Bu oran cümle başınadır; ödev başına oran olarak kullanırken dikkatli olun.',
    atif: 'Turnitin (2023). Understanding the false positive rate for sentences of our AI writing detection capability.',
    url: 'https://www.turnitin.co.uk/blog/understanding-the-false-positive-rate-for-sentences-of-our-ai-writing-detection-capability'
  },
  {
    id: 'liang-2023', ad: 'Anadili İngilizce olmayan yazarlar (Liang vd., 2023)', fp: 61.22,
    aciklama: 'Yedi GPT dedektörü, anadili İngilizce olmayan öğrencilerin 91 TOEFL kompozisyonunun ortalama %61,22’sini YZ yazısı saydı; ABD’li 8. sınıf öğrencilerinin kompozisyonlarında ise neredeyse hatasızdı. İngilizce ödev yazan Türk öğrenciler için en kötü durum senaryosu olarak kullanılabilir.',
    atif: 'Liang, W., Yuksekgonul, M., Mao, Y., Wu, E. ve Zou, J. (2023). GPT detectors are biased against non-native English writers. Patterns, 4(7), 100779.',
    url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10382961/'
  }
];

// Girdiler hâlâ kaynağın değerleriyle aynıysa kaynağı döndürür (kullanıcı oranı değiştirdiyse atıf düşer).
export function etkinKaynak(id, fpYuzde, duyarlilikYuzde) {
  const k = kaynaklar.find(x => x.id === id);
  if (!k || Math.abs(k.fp - fpYuzde) > 1e-9) return null;
  if (k.duyarlilik != null && Math.abs(k.duyarlilik - duyarlilikYuzde) > 1e-9) return null;
  return k;
}
