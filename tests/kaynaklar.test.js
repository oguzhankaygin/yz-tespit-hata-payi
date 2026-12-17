import test from 'node:test';
import assert from 'node:assert/strict';
import {etkinKaynak, kaynaklar} from '../docs/lib/kaynaklar.js';
import {politikaNotu, markdown} from '../docs/lib/politika.js';
import {bayes} from '../docs/lib/olasilik.js';

test('Yayımlanmış oranlar kaynaklı ve geçerli aralıkta', () => {
  assert.equal(new Set(kaynaklar.map(k => k.id)).size, kaynaklar.length);
  for (const k of kaynaklar) {
    assert.ok(k.fp > 0 && k.fp < 100, k.id);
    assert.ok(k.duyarlilik == null || (k.duyarlilik > 0 && k.duyarlilik <= 100), k.id);
    assert.match(k.url, /^https:\/\//);
    assert.ok(k.atif && k.aciklama.length > 40, k.id);
  }
});

test('Kaynak yalnızca girdiler kaynağın değerleriyle aynıyken etkin', () => {
  assert.equal(etkinKaynak('openai-2023', 9, 26).id, 'openai-2023');
  assert.equal(etkinKaynak('openai-2023', 9, 90), null);
  assert.equal(etkinKaynak('liang-2023', 61.22, 50).id, 'liang-2023');
  assert.equal(etkinKaynak('liang-2023', 5, 50), null);
  assert.equal(etkinKaynak(null, 1, 90), null);
});

test('Politika notu seçilen kaynağı ayrı bölümde atıflar; kaynaksız not değişmez', () => {
  const kaynak = etkinKaynak('openai-2023', 9, 26);
  const v = {p: 0.09, n: 96, k: 2, N: 5000, pi: 0.1, s: 0.26, risk: 0.99, beklenen: 8.64, kuyruk: 0.99, kurum: 4999, ...bayes(0.1, 0.26, 0.09)};
  const md = markdown(politikaNotu({...v, kaynak}));
  assert.match(md, /## Kaynak/);
  assert.match(md, /openai\.com/);
  assert.doesNotMatch(markdown(politikaNotu({...v, kaynak: null})), /## Kaynak/);
});
