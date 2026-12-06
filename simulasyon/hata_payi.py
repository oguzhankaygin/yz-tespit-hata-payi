"""Bağımsız ödevler için yanlış işaret olasılığı ve simülasyonu."""
import argparse
import bisect
import csv
import math
import random
import sys
from pathlib import Path


def oran(deger, ad):
    if not math.isfinite(deger) or not 0 <= deger <= 1:
        raise ValueError(f"{ad} 0 ile 1 arasında olmalı.")


def tam_sayi(deger, ad, alt, ust):
    if type(deger) is not int or not alt <= deger <= ust:
        raise ValueError(f"{ad} {alt} ile {ust} arasında bir tam sayı olmalı.")


def en_az_bir(p, n):
    oran(p, "Yanlış pozitif oranı")
    tam_sayi(n, "Ödev sayısı", 0, 100000)
    if not n or not p:
        return 0.0
    return 1.0 if p == 1 else -math.expm1(n * math.log1p(-p))


def binom_kuyruk(p, n, k):
    risk = en_az_bir(p, n)
    tam_sayi(k, "İşaret eşiği", 0, 100001)
    if not k:
        return 1.0
    if k > n or not p:
        return 0.0
    if p == 1:
        return 1.0
    if k == 1:
        return risk
    ust = k > math.floor((n + 1) * p)
    baslangic = k if ust else k - 1
    secim = min(baslangic, n - baslangic)
    log_katsayi = math.fsum(math.log((n - i + 1) / i) for i in range(1, secim + 1))
    q = 1 - p
    terim = toplam = 1.0
    for i in (range(baslangic, n) if ust else range(baslangic, 0, -1)):
        terim *= ((n - i) * p) / ((i + 1) * q) if ust else (i * q) / ((n - i + 1) * p)
        if toplam + terim == toplam:
            break
        toplam += terim
    log_toplam = min(0, log_katsayi + baslangic * math.log(p)
                     + (n - baslangic) * math.log1p(-p) + math.log(toplam))
    return math.exp(log_toplam) if ust else -math.expm1(log_toplam)


def kurum_riski(p, n, ogrenci):
    tam_sayi(ogrenci, "Öğrenci sayısı", 0, 1000000000)
    return ogrenci * en_az_bir(p, n)


def bayes(pi, s, p):
    oran(pi, "Gerçek YZ kullanım oranı")
    oran(s, "Duyarlılık")
    oran(p, "Yanlış pozitif oranı")
    tp, fp = pi * s, (1 - pi) * p
    paylar = [x * 1000 for x in (tp, fp, pi * (1 - s), (1 - pi) * (1 - p))]
    sayilar = [math.floor(x) for x in paylar]
    oncelik = sorted(range(4), key=lambda i: paylar[i] - sayilar[i], reverse=True)
    for i in oncelik[:1000 - sum(sayilar)]:
        sayilar[i] += 1
    return dict(ppv=tp / (tp + fp) if tp + fp else None,
                masum=fp / (tp + fp) if tp + fp else None,
                **dict(zip(("TP", "FP", "FN", "TN"), sayilar)))


def monte_carlo(p, n, k, tohum=1):
    en_az_bir(p, n)
    tam_sayi(k, "Simülasyon öğrenci sayısı", 1, 100000)
    tam_sayi(tohum, "Tohum", 0, 4294967295)
    histogram = [0] * (n + 1)
    if not p or p == 1 or not n:
        histogram[n if p == 1 else 0] = k
        return histogram
    cdf = [0.0] * (n + 1)
    mod = math.floor((n + 1) * p)
    cdf[mod] = 1.0
    for i in range(mod, 0, -1):
        cdf[i - 1] = cdf[i] * (i * (1 - p)) / ((n - i + 1) * p)
    for i in range(mod, n):
        cdf[i + 1] = cdf[i] * ((n - i) * p) / ((i + 1) * (1 - p))
    for i in range(1, n + 1):
        cdf[i] += cdf[i - 1]
    rastgele = random.Random(tohum)
    for _ in range(k):
        histogram[bisect.bisect_right(cdf, rastgele.random() * cdf[-1])] += 1
    return histogram


def svg_grafik(p, n):
    noktalar = " ".join(f"{55 + i * 4.8:g},{235 - en_az_bir(p, round(n * i / 100)) * 195:.3f}"
                        for i in range(101))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 290" role="img">
<title>En az bir yanlış işaret olasılığı</title>
<rect width="580" height="290" fill="white"/>
<path d="M55 40V235H535 M55 40H535" fill="none" stroke="#999"/>
<text x="8" y="46">%100</text><text x="23" y="236">%0</text>
<text x="55" y="255">0</text><text x="535" y="255" text-anchor="end">{n}</text>
<text x="295" y="280" text-anchor="middle">Ödev sayısı</text>
<polyline points="{noktalar}" fill="none" stroke="#2752ae" stroke-width="3"/>
</svg>
'''


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fp", type=float, default=0.01, help="Yanlış pozitif oranı (0-1). Varsayılan: %(default)s")
    parser.add_argument("--odev", type=int, default=96, help="Öğrencinin tespit aracından geçen ödev sayısı. Varsayılan: %(default)s")
    parser.add_argument("--ogrenci", type=int, default=5000, help="Kurumdaki öğrenci sayısı. Varsayılan: %(default)s")
    parser.add_argument("--esik", type=int, default=2, help='"En az k yanlış işaret" olasılığı için k. Varsayılan: %(default)s')
    parser.add_argument("--tohum", type=int, default=1, help="Monte Carlo rastgele tohumu. Varsayılan: %(default)s")
    parser.add_argument("--orneklem", type=int, default=5000, help="Monte Carlo ile simüle edilen öğrenci sayısı. Varsayılan: %(default)s")
    parser.add_argument("--taban", type=float, default=0.1, help="Gerçek YZ kullanım oranı (taban oran, 0-1). Varsayılan: %(default)s")
    parser.add_argument("--duyarlilik", type=float, default=0.9, help="Aracın duyarlılığı (doğru pozitif oranı, 0-1). Varsayılan: %(default)s")
    parser.add_argument("--csv", action="store_true", help="Özeti ve histogramı CSV olarak yaz.")
    parser.add_argument("--svg", type=Path, help="Risk eğrisini verilen dosyaya yaz.")
    args = parser.parse_args()
    try:
        p, n = args.fp, args.odev
        h = monte_carlo(p, n, args.orneklem, args.tohum)
        sonuc = dict(risk=en_az_bir(p, n), beklenen=n * p, kuyruk=binom_kuyruk(p, n, args.esik),
                     kurum=kurum_riski(p, n, args.ogrenci), monte_carlo=1 - h[0] / args.orneklem,
                     **bayes(args.taban, args.duyarlilik, p))
        if args.svg:
            args.svg.write_text(svg_grafik(p, n), encoding="utf-8")
    except (ValueError, OSError) as hata:
        parser.error(str(hata))
    if args.csv:
        cikti = csv.writer(sys.stdout)
        cikti.writerow(("olcum", "yanlis_isaret_sayisi", "deger"))
        cikti.writerows((ad, "", deger) for ad, deger in sonuc.items())
        cikti.writerows(("histogram", i, adet) for i, adet in enumerate(h))
    else:
        for ad, deger in sonuc.items():
            print(f"{ad}: {deger if deger is not None else 'tanımsız'}")


if __name__ == "__main__":
    main()
