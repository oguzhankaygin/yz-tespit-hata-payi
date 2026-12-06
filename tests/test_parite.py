import csv
import io
import json
from pathlib import Path
import subprocess
import sys
import unittest

from simulasyon.hata_payi import bayes, binom_kuyruk, en_az_bir, kurum_riski, monte_carlo

FIKSTUR = json.loads(Path(__file__).with_name("parite.json").read_text(encoding="utf-8"))


class PariteTesti(unittest.TestCase):
    def test_risk(self):
        for v in FIKSTUR["risk"]:
            with self.subTest(v=v):
                p, n = v["p"], v["n"]
                self.assertAlmostEqual(en_az_bir(p, n), v["enAzBir"], delta=1e-14)
                self.assertAlmostEqual(n * p, v["beklenen"], delta=1e-10)
                self.assertAlmostEqual(binom_kuyruk(p, n, v["k"]), v["kuyruk"], delta=1e-10)
                self.assertAlmostEqual(kurum_riski(p, n, v["N"]), v["N"] * v["enAzBir"], delta=1e-10)

    def test_bayes(self):
        for v in FIKSTUR["bayes"]:
            sonuc = bayes(v["pi"], v["s"], v["p"])
            for anahtar, deger in sonuc.items():
                if isinstance(deger, float):
                    self.assertAlmostEqual(deger, v[anahtar])
                else:
                    self.assertEqual(deger, v[anahtar])
            self.assertEqual(sum(sonuc[kod] for kod in ("TP", "FP", "FN", "TN")), 1000)

    def test_monte_carlo(self):
        h = monte_carlo(0.01, 96, 25000, 1)
        self.assertEqual(sum(h), 25000)
        self.assertAlmostEqual(1 - h[0] / sum(h), en_az_bir(0.01, 96), delta=0.015)
        self.assertEqual(h, monte_carlo(0.01, 96, 25000, 1))
        self.assertEqual(monte_carlo(1, 2, 10), [0, 0, 10])

    def test_cli_csv(self):
        cikti = subprocess.check_output([
            sys.executable, "simulasyon/hata_payi.py", "--fp", "0.01", "--odev", "96",
            "--ogrenci", "5000", "--tohum", "1", "--csv"
        ], text=True)
        satirlar = list(csv.DictReader(io.StringIO(cikti)))
        self.assertAlmostEqual(float(satirlar[0]["deger"]), 0.6189528818954504)
        self.assertEqual(sum(int(r["deger"]) for r in satirlar if r["olcum"] == "histogram"), 5000)

    def test_gecersiz_girdi(self):
        with self.assertRaisesRegex(ValueError, "Ödev sayısı"):
            en_az_bir(0.01, 100001)
        with self.assertRaisesRegex(ValueError, "Yanlış pozitif"):
            en_az_bir(float("nan"), 3)
