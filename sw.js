/* vn-engine Service Worker: cache-first app shell & asset caching */
const CACHE_PREFIX = 'vn-engine-cache-';
const CACHE_VERSION = 'v1-d0146aa1cb';
const CACHE_NAME = `${CACHE_PREFIX}${CACHE_VERSION}`;

const PRECACHE_URLS = [
  "./",
  "./.git/COMMIT_EDITMSG",
  "./.git/HEAD",
  "./.git/config",
  "./.git/description",
  "./.git/hooks/applypatch-msg.sample",
  "./.git/hooks/commit-msg.sample",
  "./.git/hooks/fsmonitor-watchman.sample",
  "./.git/hooks/post-update.sample",
  "./.git/hooks/pre-applypatch.sample",
  "./.git/hooks/pre-commit.sample",
  "./.git/hooks/pre-merge-commit.sample",
  "./.git/hooks/pre-push.sample",
  "./.git/hooks/pre-rebase.sample",
  "./.git/hooks/pre-receive.sample",
  "./.git/hooks/prepare-commit-msg.sample",
  "./.git/hooks/push-to-checkout.sample",
  "./.git/hooks/sendemail-validate.sample",
  "./.git/hooks/update.sample",
  "./.git/index",
  "./.git/info/exclude",
  "./.git/logs/HEAD",
  "./.git/logs/refs/heads/main",
  "./.git/logs/refs/remotes/origin/main",
  "./.git/objects/00/e5f4b2ef9576e4604bdf0130a059f2148e6cb9",
  "./.git/objects/08/fe7a4af3d2c06459ed082fddd2f34abeaa3a91",
  "./.git/objects/0b/21902d03c4ca769fa440455d7c1752bb6792de",
  "./.git/objects/1b/cfa3ffc35fe35c66eb5b148c6a4a9460008c92",
  "./.git/objects/25/90e2f56b13d7c03f5ef4592f713722bb8f034f",
  "./.git/objects/2a/409f1d848fdf1028752d5b5e0caa01f0ff1017",
  "./.git/objects/2d/a17a1cf58a407237bce1aa6384e1120a0d80d1",
  "./.git/objects/45/fed1700bb86706f1c6e021cf6396bd7182418b",
  "./.git/objects/4b/6441dfdd020b8f648c3e0357a7dbec68a07f03",
  "./.git/objects/56/7112ee41d0b0d4b4b9c5253eb9473174464e5d",
  "./.git/objects/5b/8e067dd043394a7288575e139d640c992a4576",
  "./.git/objects/63/97c06438b3a5f619c073a0410432e19545e4bb",
  "./.git/objects/63/a5b2a60f2d794eda721a18f6d676cd772aef7e",
  "./.git/objects/66/d35d23f8a2a25fb2e32e0c6788eaa5a2e2f432",
  "./.git/objects/69/d14118804758e0539697c94367df726f141fe6",
  "./.git/objects/6d/378001de7d16da736ad26e966840bc3b34c750",
  "./.git/objects/79/e68b7514a2252ab6ce6100a8d958732dee4f65",
  "./.git/objects/7d/86feea3209e89723af5da26ed3efd1cf767544",
  "./.git/objects/7f/1f5b99aa4811d384891752db9f0543c777c10a",
  "./.git/objects/81/33e059ecc3030be3a3fdc56c5787071d111ff8",
  "./.git/objects/8b/f009ac0ca71a4f43f934283ef0fc89eae8adad",
  "./.git/objects/8d/e920dfafbea6005295dbe2574a965829c60f3b",
  "./.git/objects/9a/dd7b7e8cef2b13a8ad515c8847847dd8e3b22a",
  "./.git/objects/9f/486a452fa4789a06827bd25aede7aa0877f132",
  "./.git/objects/b4/452686e9158cc5d4c1c70c27ae774130faf632",
  "./.git/objects/d3/cbd32fe940f6c4a3033e5120d27b55a38bc6f4",
  "./.git/objects/d4/6e54e223d201299ed90fb5cef8e4183682ff6a",
  "./.git/objects/e6/9de29bb2d1d6434b8b29ae775ad8c2e48c5391",
  "./.git/refs/heads/main",
  "./.git/refs/remotes/origin/main",
  "./.nojekyll",
  "./assets/bg/corridor.jpg",
  "./assets/bg/entrance.jpg",
  "./assets/bg/iwao_room_day.jpg",
  "./assets/bg/iwao_room_evening.jpg",
  "./assets/bg/summer_corridor.jpg",
  "./assets/cg/iwao_drink.mp4",
  "./assets/cg/iwao_drink_poster.jpg",
  "./assets/chara/iwao_angry.png",
  "./assets/chara/iwao_blushing.png",
  "./assets/chara/iwao_neutral.png",
  "./assets/chara/iwao_smile.png",
  "./assets/chara/iwao_surprised.png",
  "./assets/chara/taketo_blushing.png",
  "./assets/chara/taketo_neutral.png",
  "./assets/index-CRAkpuCG.css",
  "./assets/index-CbOFw0iD.js",
  "./assets/index-DR6D4c-I.js",
  "./assets/index-DTRnf3Ud.css",
  "./assets/index-Q1y6ASQI.css",
  "./assets/index-vhRJsVwZ.js",
  "./icons/apple-touch-icon-180.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png",
  "./index.html",
  "./manifest.webmanifest"
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith(CACHE_PREFIX) && key !== CACHE_NAME)
            .map((oldKey) => caches.delete(oldKey)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) {
        return cached;
      }

      return fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            void caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => {
          if (request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return undefined;
        });
    }),
  );
});
