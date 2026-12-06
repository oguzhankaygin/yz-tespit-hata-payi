import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {bayes, enAzBir, kurumRiski, monteCarlo, ogrenciRiski} from '../docs/lib/olasilik.js';
import {markdown, politikaNotu} from '../docs/lib/politika.js';

const parite = JSON.parse(readFileSync(new URL('./parite.json', import.meta.url)));
const yakin = (gercek, hedef, tolerans = 1e-10) =>
  assert.ok(Math.abs(gercek - hedef) <= tolerans, `${gercek} ≈ ${hedef}`);

test('ortak parite fikstüründe öğrenci, kuyruk ve kurum hesapları', () => {
  for (const v of parite.risk) {
    const sonuc = ogrenciRiski(v.p, v.n, v.k);
    yakin(sonuc.risk, v.enAzBir, 1e-14);
    yakin(sonuc.beklenen, v.beklenen);
    yakin(sonuc.kuyruk, v.kuyruk);
    yakin(kurumRiski(v.p, v.n, v.N), v.N * v.enAzBir);
  }
});

test('Bayes, tanımsız PPV ve 1000 kareye tutarlı yuvarlama', () => {
  for (const {pi, s, p, ppv, masum, ...frekans} of parite.bayes) {
    const sonuc = bayes(pi, s, p);
    if (ppv === null) {
      assert.equal(sonuc.ppv, null);
      assert.equal(sonuc.masum, null);
    } else {
      yakin(sonuc.ppv, ppv);
      yakin(sonuc.masum, masum);
    }
    for (const [kod, adet] of Object.entries(frekans)) assert.equal(sonuc[kod], adet);
    assert.equal(sonuc.TP + sonuc.FP + sonuc.FN + sonuc.TN, 1000);
  }
});

test('Monte Carlo yakınsar ve aynı tohumla aynı histogramı verir', () => {
  const sonuc = monteCarlo(0.01, 96, 25000, 1);
  yakin(sonuc.risk, enAzBir(0.01, 96), 0.015);
  assert.equal(sonuc.histogram.reduce((a, b) => a + b), 25000);
  assert.deepEqual(sonuc, monteCarlo(0.01, 96, 25000, 1));
  assert.deepEqual([...monteCarlo(1, 3, 15).histogram], [0, 0, 0, 15]);
  assert.deepEqual([...monteCarlo(0, 3, 15).histogram], [15, 0, 0, 0]);
  const buyuk = monteCarlo(0.5, 100000, 1000, 4);
  assert.ok(buyuk.histogram[0] === 0 && buyuk.histogram[100000] === 0);
});

test('Türkçe doğrulama ve uç değerler', () => {
  assert.throws(() => enAzBir(NaN, 1), /Yanlış pozitif oranı/);
  assert.throws(() => enAzBir(0.1, 1.5), /Ödev sayısı/);
  assert.throws(() => enAzBir(0.1, 100001), /tam sayı/);
  assert.throws(() => ogrenciRiski(0.1, 1, -1), /İşaret eşiği/);
  assert.throws(() => kurumRiski(0.1, 1, -1), /Öğrenci sayısı/);
  assert.throws(() => bayes(0, 1.1, 0), /Duyarlılık/);
  assert.throws(() => monteCarlo(0, 0, 1, 4294967296), /Tohum/);
});

test('politika notu Türkçe sayı biçimiyle hesapları ve itiraz adımlarını içerir', () => {
  const not = markdown(politikaNotu({
    p: .01, n: 96, risk: .6189529, beklenen: .96, k: 2, kuyruk: .24945,
    N: 5000, kurum: 3094.7644, pi: .1, s: .9, ppv: null
  }));
  for (const metin of ['%61,9', '5.000', '3.095', '## Sorun', '## Öneriler', 'sözlü görüşme', 'İtiraz']) {
    assert.ok(not.includes(metin), metin);
  }
  assert.doesNotMatch(not, /örnek değer|Claude|arayüz/i);
});
