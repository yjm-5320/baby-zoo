// 离线缓存：安装时把游戏的全部文件存进手机；之后先用缓存秒开，后台再悄悄取新版本（下次打开生效）
// 改了游戏文件后，把 VERSION 加 1，手机就会换成新缓存
const VERSION = 'baby-zoo-v1';
const FILES = [
  './', 'index.html', 'manifest.webmanifest',
  'js/main.js', 'js/core.js', 'js/audio.js',
  'js/zoo.js', 'js/ocean.js', 'js/farm.js', 'js/dino.js', 'js/abc.js',
  'vendor/three.module.js', 'vendor/zcool-kuaile.woff2',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('baby-zoo-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(req, { ignoreSearch: true });
    const net = fetch(req).then(r => { if (r.ok) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
