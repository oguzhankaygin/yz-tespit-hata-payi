const sayiBicimi = new Intl.NumberFormat('tr-TR', {maximumFractionDigits: 1});
const ortalamaBicimi = new Intl.NumberFormat('tr-TR', {maximumFractionDigits: 3});
const yuzdeBicimi = new Intl.NumberFormat('tr-TR', {style: 'percent', maximumFractionDigits: 1});

export const sayi = x => sayiBicimi.format(x);
export const ortalama = x => ortalamaBicimi.format(x);
export const yuzde = x => x === null ? 'Tanımsız' : yuzdeBicimi.format(x);

export function politikaNotu(v) {
  return [
    ['Sorun', [
      'Bir YZ tespit aracı, YZ kullanılmadan hazırlanan bir ödevi yanlışlıkla işaretleyebilir. Aynı öğrenci daha çok ödev teslim ettikçe en az bir yanlış işaretle karşılaşma olasılığı birikir.'
    ]],
    ['Sayılar', [
      `Ödev başına yanlış pozitif oranı ${yuzde(v.p)} ve öğrenci başına ödev sayısı ${sayi(v.n)} alındığında, en az bir yanlış işaret olasılığı ${yuzde(v.risk)}, beklenen yanlış işaret sayısı ${ortalama(v.beklenen)} olur. En az ${sayi(v.k)} yanlış işaret olasılığı ${yuzde(v.kuyruk)} olur.`,
      `Aynı sayıda ödevi YZ kullanmadan teslim eden ${sayi(v.N)} öğrenciden yaklaşık ${sayi(Math.round(v.kurum))} öğrencinin en az bir kez yanlış işaretlenmesi beklenir. Bu hesap, ödevlerdeki yanlış işaretlerin birbirinden bağımsız olduğu varsayımına dayanır.`,
      `Gerçek YZ kullanım oranı ${yuzde(v.pi)} ve duyarlılık ${yuzde(v.s)} alındığında, ${v.ppv === null ? 'hiçbir ödev işaretlenmediği için işaretin doğruluğu hesaplanamaz.' : `işaretlenen ödevlerin ${yuzde(v.ppv)} kadarı gerçekten YZ kullanır ve ${yuzde(v.masum)} kadarı YZ kullanılmadan hazırlanmıştır.`}`
    ]],
    ['Öneriler', [
      'Tespit sonucunu tek başına ihlal kanıtı saymayın. İnsan incelemesiyle ödevin içeriğini ve dersin YZ kullanım kurallarını birlikte değerlendirin.',
      'Öğrenciye taslakları, sürüm geçmişini ve kaynak notlarını süreç kanıtı olarak sunma hakkı tanıyın.',
      'Gerekirse öğrencinin akıl yürütmesini ve yazım sürecini açıklayabileceği kısa bir sözlü görüşme düzenleyin.',
      'İtiraz için başvuru süresini, başvuru kanalını ve bağımsız incelemeyi yazılı olarak duyurun. Kararı gerekçesiyle bildirin.'
    ]],
    ...(v.kaynak ? [['Kaynak', [`${v.kaynak.aciklama} ${v.kaynak.atif} ${v.kaynak.url}`]]] : [])
  ];
}

export const baslik = 'YZ tespit sonuçlarının değerlendirilmesi';

export function markdown(bolumler) {
  return [`# ${baslik}`, ...bolumler.flatMap(([ad, maddeler]) => [
    `## ${ad}`, ...(ad === 'Öneriler' ? [maddeler.map(m => `- ${m}`).join('\n')] : maddeler)
  ])].join('\n\n') + '\n';
}
