import {enAzBir, ogrenciRiski, kurumRiski, bayes, monteCarlo, tamSayi} from './lib/olasilik.js';
import {baslik, markdown, ortalama, politikaNotu, sayi, yuzde} from './lib/politika.js';
import {istemOlustur, yanitiDogrula} from './lib/claude.js';
import {etkinKaynak, kaynaklar} from './lib/kaynaklar.js';

const bul = id => document.getElementById(id);
const yaz = (id, metin) => { bul(id).textContent = metin; };
const svgNS = 'http://www.w3.org/2000/svg';
const K = 5000;
let veri;
let bolumler;
let claudeVerisi;
let secilenKaynak = null;

function oge(ad, metin, ebeveyn) {
  const dugum = document.createElement(ad);
  dugum.textContent = metin;
  ebeveyn?.append(dugum);
  return dugum;
}

function svg(ad, nitelikler, ebeveyn, metin = '') {
  const dugum = document.createElementNS(svgNS, ad);
  for (const [anahtar, deger] of Object.entries(nitelikler)) dugum.setAttribute(anahtar, deger);
  dugum.textContent = metin;
  ebeveyn?.append(dugum);
  return dugum;
}

function tablo(id, basliklar, satirlar) {
  const t = oge('table', '');
  const h = oge('tr', '', oge('thead', '', t));
  basliklar.forEach(ad => { oge('th', ad, h).scope = 'col'; });
  const govde = oge('tbody', '', t);
  for (const [ad, ...degerler] of satirlar) {
    const satir = oge('tr', '', govde);
    oge('th', ad, satir).scope = 'row';
    degerler.forEach(deger => oge('td', deger, satir));
  }
  bul(id).replaceChildren(t);
}

function grafik(id, viewBox, aciklama) {
  const g = svg('svg', {viewBox, role: 'img', 'aria-label': aciklama});
  bul(id).replaceChildren(g);
  return g;
}

function eksenler(g, olcek, bicim, xEtiket, yEtiket) {
  svg('text', {x: 54, y: 22}, g, yEtiket);
  for (let i = 0; i <= 4; i++) {
    const y = 196 - i * 39;
    svg('line', {x1: 54, x2: 530, y1: y, y2: y, class: 'izgara-cizgi'}, g);
    svg('text', {x: 48, y: y + 4, 'text-anchor': 'end'}, g, bicim(i * olcek / 4));
  }
  svg('text', {x: 292, y: 249, 'text-anchor': 'middle'}, g, xEtiket);
}

function egriCiz(n) {
  const g = grafik('egri', '0 0 560 260', 'Yüzde 1, 5 ve 10 örnek oranlarıyla birikimli yanlış işaret riski');
  const oranlar = [0.01, 0.05, 0.1];
  const ust = Math.max(96, n);
  const adim = Math.ceil(ust / 4);
  const olcek = 4 * adim;
  eksenler(g, 1, yuzde, 'Ödev sayısı', 'En az bir yanlış işaret olasılığı');
  const satirlar = [];
  for (let i = 0; i <= 4; i++) {
    const adet = i * adim;
    const x = 54 + i * 119;
    svg('line', {x1: x, x2: x, y1: 40, y2: 196, class: 'izgara-cizgi'}, g);
    svg('text', {x, y: 220, 'text-anchor': 'middle'}, g, sayi(adet));
    satirlar.push([sayi(adet), ...oranlar.map(p => yuzde(enAzBir(p, Math.min(adet, 100000))))]);
  }
  const nDegerleri = [...new Set([
    ...Array.from({length: 101}, (_, i) => Math.round(olcek * i / 100)),
    ...Array.from({length: Math.min(96, olcek) + 1}, (_, i) => i)
  ])].sort((a, b) => a - b);
  bul('egri-lejant').replaceChildren();
  for (const [i, p] of oranlar.entries()) {
    const noktalar = nDegerleri.map(adet => `${54 + 476 * adet / olcek},${196 - 156 * enAzBir(p, adet)}`).join(' ');
    svg('polyline', {points: noktalar, class: `seri seri-${i}`}, g);
    oge('li', yuzde(p), bul('egri-lejant')).className = `lejant-${i}`;
  }
  const x = 54 + 476 * n / olcek;
  svg('line', {x1: x, x2: x, y1: 40, y2: 196, class: 'secim'}, g);
  tablo('egri-tablo', ['Ödev', ...oranlar.map(yuzde)], [
    ...satirlar, [`${sayi(n)} (seçili)`, ...oranlar.map(p => yuzde(enAzBir(p, n)))]
  ]);
}

function histogramCiz({histogram, risk}, analitik) {
  const g = grafik('histogram', '0 0 560 260', 'Simüle edilen öğrencilerin yanlış işaret sayısı dağılımı');
  let alt = histogram.findIndex((adet, i) => i > 0 && adet > 0);
  let ust = histogram.length - 1;
  while (ust > 0 && !histogram[ust]) ust--;
  const araliklar = [[0, 0]];
  if (alt > 1) araliklar.push([1, alt - 1]);
  if (alt > 0) {
    const genislik = Math.ceil((ust - alt + 1) / 10);
    for (; alt <= ust; alt += genislik) araliklar.push([alt, Math.min(ust, alt + genislik - 1)]);
  }
  const satirlar = araliklar.map(([a, b]) => {
    let toplam = 0;
    for (let i = a; i <= b; i++) toplam += histogram[i];
    return [a === b ? sayi(a) : `${sayi(a)}–${sayi(b)}`, toplam];
  });
  const tavan = 4 * Math.ceil(Math.max(...satirlar.map(([, adet]) => adet)) / 4);
  eksenler(g, tavan, sayi, 'Yanlış işaret sayısı', 'Öğrenci sayısı');
  const genislik = 476 / satirlar.length;
  satirlar.forEach(([ad, adet], i) => {
    const x = 54 + i * genislik;
    const boy = adet / tavan * 156;
    const cubuk = Math.min(genislik * 0.68, 56);
    svg('rect', {x: x + (genislik - cubuk) / 2, y: 196 - boy, width: cubuk, height: boy, class: 'cubuk'}, g);
    if (satirlar.length <= 8 || i % 2 === 0) {
      svg('text', {x: x + genislik / 2, y: 220, 'text-anchor': 'middle'}, g, ad);
    }
  });
  yaz('monte-ozet', `${sayi(K)} öğrenci, tohum 1. En az bir yanlış işaret alanların payı simülasyonda ${yuzde(risk)}, formülle ${yuzde(analitik)}.`);
  tablo('histogram-tablo', ['Yanlış işaret', 'Öğrenci'], satirlar.map(([ad, adet]) => [ad, sayi(adet)]));
}

const siniflar = [
  ['TP', 'Doğru pozitif', 'YZ var', 'İşaretlendi', '●', 'M3 2.5a.5.5 0 1 0 0 1a.5.5 0 1 0 0-1'],
  ['FP', 'Yanlış pozitif', 'YZ yok', 'İşaretlendi', '×', 'M1.5 1.5l3 3m0-3l-3 3'],
  ['FN', 'Yanlış negatif', 'YZ var', 'İşaretlenmedi', '−', 'M1 3h4'],
  ['TN', 'Doğru negatif', 'YZ yok', 'İşaretlenmedi', '□', '']
];

function izgaraCiz(v) {
  const g = grafik('izgara', '0 0 300 120', '1.000 ödevin dört sonuç türüne göre dağılımı. Sayılar aşağıdaki tablodadır.');
  const defs = svg('defs', {}, g);
  let sira = 0;
  for (const [kod, , , , , yol] of siniflar) {
    const desen = svg('pattern', {id: `kare-${kod}`, width: 6, height: 6, patternUnits: 'userSpaceOnUse'}, defs);
    svg('rect', {width: 5, height: 5, x: 0.5, y: 0.5, rx: 0.55, class: kod}, desen);
    if (yol) svg('path', {d: yol, class: 'kare-simgesi'}, desen);
    for (let i = 0; i < v[kod]; i++, sira++) {
      svg('rect', {x: (sira % 50) * 6, y: Math.floor(sira / 50) * 6, width: 6, height: 6, fill: `url(#kare-${kod})`}, g);
    }
  }
  tablo('bayes-tablo', ['Sonuç', 'Gerçek durum', 'Araç', 'Ödev'],
    siniflar.map(([kod, ad, gercek, arac, simge]) => [`${simge} ${ad}`, gercek, arac, sayi(v[kod])]));
}

function notuGoster() {
  const not = bul('not');
  not.replaceChildren();
  oge('h3', baslik, not);
  for (const [ad, maddeler] of bolumler) {
    oge('h4', ad, not);
    if (ad === 'Öneriler') {
      const liste = oge('ul', '', not);
      maddeler.forEach(m => oge('li', m, liste));
    } else maddeler.forEach(m => oge('p', m, not));
  }
}

function sayisalGirdi(id, ad) {
  const alan = bul(id);
  if (!Number.isFinite(alan.valueAsNumber)) throw new Error(`${ad} için bir sayı girin.`);
  return alan.valueAsNumber;
}

function claudeSifirla() {
  claudeVerisi = undefined;
  bul('istem-alani').hidden = true;
  bul('istem').value = '';
  bul('uyarlama').replaceChildren();
  yaz('claude-durum', '');
  bul('dogrula').disabled = !veri;
}

function guncelle() {
  try {
    const p = sayisalGirdi('fp', 'Yanlış pozitif oranı') / 100;
    const n = sayisalGirdi('odev', 'Ödev sayısı');
    const k = sayisalGirdi('esik', 'İşaret eşiği');
    const N = sayisalGirdi('ogrenci', 'Öğrenci sayısı');
    const pi = sayisalGirdi('taban', 'Gerçek YZ kullanım oranı') / 100;
    const s = sayisalGirdi('duyarlilik', 'Duyarlılık') / 100;
    const riskler = ogrenciRiski(p, n, k);
    const kurum = kurumRiski(p, n, N);
    const guven = bayes(pi, s, p);
    const sim = monteCarlo(p, n, K);
    const kaynak = etkinKaynak(secilenKaynak, p * 100, s * 100);
    yaz('kaynak-durum', kaynak ? `Kullanılan oran: ${kaynak.ad}.` : '');
    veri = {p, n, k, N, pi, s, ...riskler, kurum, ...guven, K, simulasyon: sim.risk, kaynak};
    bolumler = politikaNotu(veri);
    yaz('durum', '');
    yaz('risk', yuzde(veri.risk));
    yaz('ogrenci-ozet', `Beklenen yanlış işaret sayısı ${ortalama(veri.beklenen)}. En az ${sayi(k)} yanlış işaret olasılığı ${yuzde(veri.kuyruk)}.`);
    yaz('kurum-sonuc', sayi(Math.round(kurum)));
    yaz('ppv', yuzde(veri.ppv));
    yaz('masum', veri.masum === null ? 'Bu değerlerle hiçbir ödev işaretlenmez.' : `İşaretlenen ödevlerin ${yuzde(veri.masum)} kadarı YZ kullanılmadan hazırlanmıştır.`);
    egriCiz(n);
    histogramCiz(sim, veri.risk);
    izgaraCiz(veri);
    notuGoster();
  } catch (hata) {
    veri = undefined;
    yaz('durum', hata.message);
    for (const id of ['risk', 'kurum-sonuc', 'ppv']) yaz(id, '—');
    for (const id of ['ogrenci-ozet', 'masum', 'egri', 'egri-lejant', 'egri-tablo',
      'monte-ozet', 'histogram', 'histogram-tablo', 'izgara', 'bayes-tablo', 'not']) yaz(id, '');
  }
  for (const id of ['indir', 'yazdir', 'claude-ac']) bul(id).disabled = !veri;
  claudeSifirla();
}

bul('girdiler').addEventListener('submit', event => event.preventDefault());
bul('girdiler').addEventListener('input', event => {
  if (['donem', 'ders', 'ders-odev'].includes(event.target.id)) return;
  guncelle();
});
for (const k of kaynaklar) {
  const li = oge('li', '');
  const baslikOge = oge('strong', `${k.ad}: yanlış pozitif %${k.fp.toLocaleString('tr-TR')}` +
    (k.duyarlilik != null ? `, duyarlılık %${k.duyarlilik.toLocaleString('tr-TR')}` : ''));
  const aciklama = oge('p', k.aciklama);
  const baglanti = oge('a', 'Kaynak');
  baglanti.href = k.url;
  baglanti.rel = 'noopener';
  const dugme = oge('button', 'Bu oranı kullan');
  dugme.type = 'button';
  dugme.addEventListener('click', () => {
    secilenKaynak = k.id;
    bul('fp').value = k.fp;
    if (k.duyarlilik != null) bul('duyarlilik').value = k.duyarlilik;
    guncelle();
  });
  li.append(baslikOge, aciklama, baglanti, ' ', dugme);
  bul('kaynak-liste').append(li);
}
document.querySelectorAll('[data-fp]').forEach(dugme => {
  dugme.addEventListener('click', () => {
    bul('fp').value = dugme.dataset.fp;
    guncelle();
  });
});
bul('plan').addEventListener('click', () => {
  try {
    const n = [['donem', 'Dönem'], ['ders', 'Dönem başına ders'], ['ders-odev', 'Ders başına ödev']]
      .reduce((toplam, [id, ad]) => toplam * tamSayi(sayisalGirdi(id, ad), ad, 0, 100000), 1);
    bul('odev').value = tamSayi(n, 'Toplam ödev sayısı', 0, 100000);
    yaz('plan-durum', `${sayi(n)} ödev hesaplamaya uygulandı.`);
    guncelle();
  } catch (hata) {
    yaz('plan-durum', hata.message);
  }
});

bul('indir').addEventListener('click', () => {
  const adres = URL.createObjectURL(new Blob([markdown(bolumler)], {type: 'text/markdown;charset=utf-8'}));
  const a = oge('a', '');
  a.href = adres;
  a.download = 'yz-tespit-politika-notu.md';
  a.click();
  setTimeout(() => URL.revokeObjectURL(adres), 1000);
});
bul('yazdir').addEventListener('click', () => window.print());
bul('baglam').addEventListener('input', claudeSifirla);
bul('yanit').addEventListener('input', () => {
  bul('uyarlama').replaceChildren();
  yaz('claude-durum', '');
});
bul('claude-ac').addEventListener('click', async () => {
  const anlik = claudeVerisi = {veri, baglam: bul('baglam').value};
  const istem = istemOlustur(veri, anlik.baglam);
  window.open('https://claude.ai/new', '_blank', 'noopener,noreferrer');
  try {
    await navigator.clipboard.writeText(istem);
    if (claudeVerisi === anlik) yaz('claude-durum', 'İstem kopyalandı. Claude sohbetine yapıştırabilirsiniz.');
  } catch {
    if (claudeVerisi !== anlik) return;
    bul('istem-alani').hidden = false;
    bul('istem').value = istem;
    bul('istem').focus();
    bul('istem').select();
    yaz('claude-durum', 'İstemi seçili metin alanından kopyalayabilirsiniz.');
  }
});
bul('dogrula').addEventListener('click', () => {
  const alan = bul('uyarlama');
  alan.replaceChildren();
  try {
    const sonuc = yanitiDogrula(bul('yanit').value, veri, bul('baglam').value);
    oge('h3', sonuc.baslik, alan);
    sonuc.paragraflar.forEach(p => oge('p', p, alan));
    if (sonuc.oneriler.length) {
      const liste = oge('ul', '', alan);
      sonuc.oneriler.forEach(o => oge('li', o, liste));
    }
    yaz('claude-durum', `${sayi(sonuc.atilan)} öğe çıkarıldı.`);
  } catch (hata) {
    yaz('claude-durum', hata.message);
  }
});

guncelle();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(() => {});
