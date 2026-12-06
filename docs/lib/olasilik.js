export function oran(deger, ad = 'Oran') {
  if (!Number.isFinite(deger) || deger < 0 || deger > 1) {
    throw new RangeError(`${ad} 0 ile 1 arasında olmalı (formda %0–%100).`);
  }
  return deger;
}

export function tamSayi(deger, ad, alt, ust) {
  if (!Number.isInteger(deger) || deger < alt || deger > ust) {
    throw new RangeError(`${ad} ${alt} ile ${ust} arasında bir tam sayı olmalı.`);
  }
  return deger;
}

export function enAzBir(p, n) {
  oran(p, 'Yanlış pozitif oranı');
  tamSayi(n, 'Ödev sayısı', 0, 100000);
  if (!n || !p) return 0;
  return -Math.expm1(n * Math.log1p(-p));
}

export function ogrenciRiski(p, n, k = 1) {
  const risk = enAzBir(p, n);
  tamSayi(k, 'İşaret eşiği', 0, 100001);
  return {risk, beklenen: n * p, kuyruk: binomKuyruk(p, n, k)};
}

export function kurumRiski(p, n, N) {
  tamSayi(N, 'Öğrenci sayısı', 0, 1000000000);
  return N * enAzBir(p, n);
}

export function binomKuyruk(p, n, k) {
  const risk = enAzBir(p, n);
  tamSayi(k, 'İşaret eşiği', 0, 100001);
  if (!k) return 1;
  if (k > n || !p) return 0;
  if (p === 1) return 1;
  if (k === 1) return risk;

  // Kuyruğu moddan uzağa doğru topla, böylece terimler büyümez.
  const ust = k > Math.floor((n + 1) * p);
  const baslangic = ust ? k : k - 1;
  const q = 1 - p;
  const logP = Math.log(p);
  const logQ = Math.log1p(-p);
  const secim = Math.min(baslangic, n - baslangic);
  let logKatsayi = 0;
  let duzeltme = 0;
  for (let i = 1; i <= secim; i++) {
    const terim = Math.log((n - i + 1) / i) - duzeltme;
    const toplam = logKatsayi + terim;
    duzeltme = (toplam - logKatsayi) - terim;
    logKatsayi = toplam;
  }

  let terim = 1;
  let toplam = 1;
  for (let i = baslangic; ust ? i < n : i > 0; i += ust ? 1 : -1) {
    terim *= ust ? ((n - i) * p) / ((i + 1) * q) : (i * q) / ((n - i + 1) * p);
    if (toplam + terim === toplam) break;
    toplam += terim;
  }

  const logToplam = Math.min(0, logKatsayi + baslangic * logP + (n - baslangic) * logQ + Math.log(toplam));
  return ust ? Math.exp(logToplam) : -Math.expm1(logToplam);
}

export function bayes(pi, s, p) {
  oran(pi, 'Gerçek YZ kullanım oranı');
  oran(s, 'Duyarlılık');
  oran(p, 'Yanlış pozitif oranı');
  const tp = pi * s;
  const fp = (1 - pi) * p;
  const paylar = [tp, fp, pi * (1 - s), (1 - pi) * (1 - p)].map(x => x * 1000);
  const sayilar = paylar.map(Math.floor);
  const oncelik = [0, 1, 2, 3].sort((a, b) => (paylar[b] - sayilar[b]) - (paylar[a] - sayilar[a]));
  const kalan = 1000 - sayilar.reduce((a, b) => a + b, 0);
  for (const i of oncelik.slice(0, kalan)) sayilar[i]++;
  const [TP, FP, FN, TN] = sayilar;
  return {ppv: tp + fp ? tp / (tp + fp) : null, masum: tp + fp ? fp / (tp + fp) : null, TP, FP, FN, TN};
}

export function mulberry32(tohum) {
  tamSayi(tohum, 'Tohum', 0, 4294967295);
  return () => {
    tohum = (tohum + 0x6d2b79f5) >>> 0;
    let t = Math.imul(tohum ^ (tohum >>> 15), tohum | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function monteCarlo(p, n, K, tohum = 1) {
  enAzBir(p, n);
  tamSayi(K, 'Simülasyon öğrenci sayısı', 1, 100000);
  const rastgele = mulberry32(tohum);
  const histogram = new Uint32Array(n + 1);
  if (!p || p === 1 || !n) {
    histogram[p === 1 ? n : 0] = K;
  } else {
    // Modun ağırlığını 1 alıp iki yana açılmak, P(X=0) alt taşmasını önler.
    const mod = Math.floor((n + 1) * p);
    const cdf = new Float64Array(n + 1);
    cdf[mod] = 1;
    for (let i = mod; i > 0; i--) cdf[i - 1] = cdf[i] * (i * (1 - p)) / ((n - i + 1) * p);
    for (let i = mod; i < n; i++) cdf[i + 1] = cdf[i] * ((n - i) * p) / ((i + 1) * (1 - p));
    for (let i = 1; i <= n; i++) cdf[i] += cdf[i - 1];
    for (let j = 0; j < K; j++) {
      const hedef = rastgele() * cdf[n];
      let alt = 0;
      let ust = n;
      while (alt < ust) {
        const orta = (alt + ust) >>> 1;
        if (cdf[orta] <= hedef) alt = orta + 1;
        else ust = orta;
      }
      histogram[alt]++;
    }
  }
  return {histogram, risk: (K - histogram[0]) / K};
}
