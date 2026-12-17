import assert from 'node:assert/strict';
import {existsSync, readFileSync, readdirSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

test('SW tüm statik dosyaları önbelleğe alır ve ağ kesilince son yanıtı döndürür', async () => {
  const isleyiciler = new Map();
  const kapsam = 'https://ornek.test/yz-tespit-hata-payi/';
  const istek = {url: kapsam + 'app.js', method: 'GET'};
  const agYaniti = {ok: true, type: 'basic', clone() { return this; }};
  const onbellek = new Map();
  const silinen = [];
  const eklenen = [];
  let cevrimici = true;
  let kontrol = false;
  const kaynak = readFileSync('docs/sw.js', 'utf8');
  vm.runInNewContext(kaynak, {
    self: {
      registration: {scope: kapsam},
      addEventListener: (ad, fn) => isleyiciler.set(ad, fn),
      skipWaiting: async () => {},
      clients: {claim: async () => { kontrol = true; }}
    },
    caches: {
      open: async ad => {
        assert.match(ad, /^yz-tespit-hata-payi-v\d+$/);
        return {
          addAll: async yollar => eklenen.push(...yollar),
          match: async ({url}) => onbellek.get(url),
          put: async ({url}, yanit) => onbellek.set(url, yanit)
        };
      },
      keys: async () => ['yz-tespit-hata-payi-v0', 'yz-tespit-hata-payi-v1', 'yz-tespit-hata-payi-v2', 'baska-proje'],
      delete: async ad => silinen.push(ad)
    },
    fetch: async () => {
      if (!cevrimici) throw new Error('Çevrimdışı');
      return agYaniti;
    },
    Response
  });
  async function tetikle(ad, event = {}) {
    let islem;
    isleyiciler.get(ad)({...event, waitUntil: p => { islem = p; }, respondWith: p => { islem = p; }});
    return islem;
  }

  await tetikle('install');
  for (const dosya of readdirSync('docs', {recursive: true}).filter(x => x !== 'lib')) {
    assert.ok(eklenen.includes('./' + dosya), dosya);
  }
  for (const yol of eklenen) assert.ok(existsSync('docs/' + yol));
  await tetikle('activate');
  assert.deepEqual(silinen, ['yz-tespit-hata-payi-v0', 'yz-tespit-hata-payi-v1']);
  assert.equal(kontrol, true);
  onbellek.set(istek.url, {eski: true});
  assert.equal(await tetikle('fetch', {request: istek}), agYaniti);
  cevrimici = false;
  assert.equal(await tetikle('fetch', {request: istek}), agYaniti);
  assert.equal(await tetikle('fetch', {request: {url: kapsam + 'yok', method: 'GET'}}).then(x => x.type), 'error');
  assert.equal(await tetikle('fetch', {request: {url: 'https://ornek.test/diger/', method: 'GET'}}), undefined);
});
