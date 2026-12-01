/* vn-engine Service Worker: cache-first app shell & asset caching */
const CACHE_PREFIX = 'vn-engine-cache-';
const CACHE_VERSION = 'v1-5cf35af53e';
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
  "./.git/objects/00/69f2247b88d09374102fbdd9170370b74d6fca",
  "./.git/objects/00/e5f4b2ef9576e4604bdf0130a059f2148e6cb9",
  "./.git/objects/02/015c3fd32fcf23201f70a7c6f9f2e00484f0e8",
  "./.git/objects/06/eaf6ff56c8b8ecd46d0d8a2ebf56196ddbd2a2",
  "./.git/objects/07/54108108d08393ab336e1dbb869b8bc51e0e3c",
  "./.git/objects/08/fe7a4af3d2c06459ed082fddd2f34abeaa3a91",
  "./.git/objects/0b/21902d03c4ca769fa440455d7c1752bb6792de",
  "./.git/objects/0b/b904d73da13cbe53827016e74499b4daf7c932",
  "./.git/objects/12/7149dc0f29a62b33a145d34cbde9fae2853287",
  "./.git/objects/15/fbf43accbe6f645d012ccbcc8cc2004ba081bf",
  "./.git/objects/16/09e2bf3d7778c1c32a8c0d07612b9ac9d5d58c",
  "./.git/objects/17/4f5c31dce67bb59275fa27e28a5933f2c3ef13",
  "./.git/objects/1a/cf52850e19f93709c9f8091885832828e962a3",
  "./.git/objects/1b/cfa3ffc35fe35c66eb5b148c6a4a9460008c92",
  "./.git/objects/1d/2ac39f2364e8dac20b879691c1779a14bdb8e6",
  "./.git/objects/1f/381eaf7caccf4953d25601e55a82e7f0d3c4d0",
  "./.git/objects/25/90e2f56b13d7c03f5ef4592f713722bb8f034f",
  "./.git/objects/2a/409f1d848fdf1028752d5b5e0caa01f0ff1017",
  "./.git/objects/2c/11760d500d948b17d60fc7386c4b20e3bcf213",
  "./.git/objects/2d/92e3690bc457b696042117e60b6b29525d25d9",
  "./.git/objects/2d/a17a1cf58a407237bce1aa6384e1120a0d80d1",
  "./.git/objects/32/6626478bb120642306dddd93fc8372086a5d6b",
  "./.git/objects/39/a4be50cdec570ec23e5b9ca7387f19bc738506",
  "./.git/objects/3a/55e2914910ba1066dcc2860c39348f9fb778b7",
  "./.git/objects/3b/d2d33338f73c06681635d0208d1acf889ee27c",
  "./.git/objects/3b/d476dcb1b538e8c1dd9aa618c599e8ab15c749",
  "./.git/objects/3f/231dd0169b65ae20ae371f9d5f9b647c1a1ad1",
  "./.git/objects/43/9c762b67773caec3668aa281fd38fdfb945c9c",
  "./.git/objects/45/4ad4b49a335e355770527baa728af9f6827e42",
  "./.git/objects/45/fed1700bb86706f1c6e021cf6396bd7182418b",
  "./.git/objects/4b/6441dfdd020b8f648c3e0357a7dbec68a07f03",
  "./.git/objects/4e/ecbcad05c3f161b2d6779f4e638e863a6d91a0",
  "./.git/objects/52/324bfb720cfdb86982424fb2bfa155970fa8e1",
  "./.git/objects/52/d9d8992f4f4dd75568e6bbacbb6a498036792f",
  "./.git/objects/54/e08b7dc5f4d5d2c5142a333264bf34e977462b",
  "./.git/objects/56/301a3bc00806996758933a4f2cb507a820de04",
  "./.git/objects/56/7112ee41d0b0d4b4b9c5253eb9473174464e5d",
  "./.git/objects/5b/8e067dd043394a7288575e139d640c992a4576",
  "./.git/objects/5f/9cfb60b85c0ef4730f2cd56a5fe39cc9ac9000",
  "./.git/objects/63/97c06438b3a5f619c073a0410432e19545e4bb",
  "./.git/objects/63/a5b2a60f2d794eda721a18f6d676cd772aef7e",
  "./.git/objects/66/d35d23f8a2a25fb2e32e0c6788eaa5a2e2f432",
  "./.git/objects/68/107cdda6f8365cbd738ddaf418daf9bad04637",
  "./.git/objects/69/d14118804758e0539697c94367df726f141fe6",
  "./.git/objects/6a/883a52b74a20a87db8fa891729efd67847d15a",
  "./.git/objects/6d/378001de7d16da736ad26e966840bc3b34c750",
  "./.git/objects/6e/5a89ace4ec005fe69cb4adbba0643ad6c7baee",
  "./.git/objects/70/62010e6bbc9db89fa719b618e35bc5850e3e13",
  "./.git/objects/78/f387c04d237da30501a1ca5281e634f597d700",
  "./.git/objects/79/c0a53179b5389a21a640ddae9bd36f4e1b4c23",
  "./.git/objects/79/e68b7514a2252ab6ce6100a8d958732dee4f65",
  "./.git/objects/7b/0b0919b7fee8f03dae81429da6c1cb12ca3354",
  "./.git/objects/7b/7b35b953a6c4e7d84b69478255d09565e56421",
  "./.git/objects/7d/86feea3209e89723af5da26ed3efd1cf767544",
  "./.git/objects/7e/838c41d4b01b95c0051305bef27d5ad3897c51",
  "./.git/objects/7e/9e258eadadc559e373dc16a43df1b4f3ac91d5",
  "./.git/objects/7f/1f5b99aa4811d384891752db9f0543c777c10a",
  "./.git/objects/81/33e059ecc3030be3a3fdc56c5787071d111ff8",
  "./.git/objects/8b/f009ac0ca71a4f43f934283ef0fc89eae8adad",
  "./.git/objects/8d/e920dfafbea6005295dbe2574a965829c60f3b",
  "./.git/objects/92/9f7235006f5fbda8a44311da14cc663775fee3",
  "./.git/objects/93/a1abd69507b05c617520cef605465bdfb35985",
  "./.git/objects/98/1e492683b698b177785db4151a7a8ed7f20eeb",
  "./.git/objects/98/7a418f244f746b7c23a1e740082a72bf5f7284",
  "./.git/objects/9a/dd7b7e8cef2b13a8ad515c8847847dd8e3b22a",
  "./.git/objects/9d/b2a404046b0f30ee69c523cb958f2aff507de4",
  "./.git/objects/9f/486a452fa4789a06827bd25aede7aa0877f132",
  "./.git/objects/9f/dc4ed07aebf44d3ad66c679c6a74cd51f3707e",
  "./.git/objects/a2/e20c80c5d6942bbe57ecd5432efc6d4692cc89",
  "./.git/objects/a3/a32592a4d2abff9dc3c64407fc1c8d4f1a8637",
  "./.git/objects/a6/01ee638d34415a6c3bd048fad8202287e4c1c4",
  "./.git/objects/b3/c855771434605c6cfbd9a482202d2777dbebc2",
  "./.git/objects/b4/452686e9158cc5d4c1c70c27ae774130faf632",
  "./.git/objects/c1/e05400fcab59c5ac3ffc61045ba8f86433cbf2",
  "./.git/objects/c9/ab5091e35bdffc146c8228288a52e29cae9c02",
  "./.git/objects/ce/2265ceb396c31b972b8b1188194e0cf511659b",
  "./.git/objects/ce/fee942e58d0bc1ee1ce1fef655a34e7c10d4b2",
  "./.git/objects/d1/30c45180807e1d79e4aead2cdd523c8b5bef66",
  "./.git/objects/d1/942dec3b27e47e31a178ff6334ee0687f495c9",
  "./.git/objects/d3/1fda9f55d95ae22b487a4ea1d4b57b767ef3a2",
  "./.git/objects/d3/cbd32fe940f6c4a3033e5120d27b55a38bc6f4",
  "./.git/objects/d4/6e54e223d201299ed90fb5cef8e4183682ff6a",
  "./.git/objects/d8/8bc2064ff8da7fb175ca237650637f2f006061",
  "./.git/objects/da/89acd014312901ad30964fc6901dff3a4f664f",
  "./.git/objects/db/7ed985034cff732c4410b425dc5acbc0c34ffc",
  "./.git/objects/e6/9de29bb2d1d6434b8b29ae775ad8c2e48c5391",
  "./.git/objects/ed/b136d072f29ddf6cfa296bd10633c1cee4d1de",
  "./.git/objects/ef/6afa51748fd1808ca84c03aa897e50fd54f70e",
  "./.git/objects/f0/aa96bc62e541e4044f54f1b9baddfb50be290e",
  "./.git/objects/f8/3146b0dca61c21f2bf944de3d4054679221d46",
  "./.git/objects/ff/d2342e5de2bc565ce18adaf256143065dc9c10",
  "./.git/objects/ff/fe2130f3ad82f177bf30d85f4e7086266e3bd3",
  "./.git/refs/heads/main",
  "./.git/refs/remotes/origin/main",
  "./.nojekyll",
  "./assets/bg/corridor.jpg",
  "./assets/bg/entrance.jpg",
  "./assets/bg/forest_road.jpg",
  "./assets/bg/forest_spring.jpg",
  "./assets/bg/forge.jpg",
  "./assets/bg/guild_hall.jpg",
  "./assets/bg/inn_room_night.jpg",
  "./assets/bg/iwao_room_day.jpg",
  "./assets/bg/iwao_room_evening.jpg",
  "./assets/bg/summer_corridor.jpg",
  "./assets/bg/tavern.jpg",
  "./assets/cg/cg_onigawara.mp4",
  "./assets/cg/cg_onigawara_poster.jpg",
  "./assets/cg/cg_raizo.mp4",
  "./assets/cg/cg_raizo_poster.jpg",
  "./assets/cg/cg_rikiya.mp4",
  "./assets/cg/cg_rikiya_poster.jpg",
  "./assets/cg/cg_spring.mp4",
  "./assets/cg/cg_spring_poster.jpg",
  "./assets/cg/iwao_drink.mp4",
  "./assets/cg/iwao_drink_poster.jpg",
  "./assets/cg/kumakichi_drink.mp4",
  "./assets/cg/kumakichi_drink_poster.jpg",
  "./assets/chara/iwao_angry.png",
  "./assets/chara/iwao_blushing.png",
  "./assets/chara/iwao_neutral.png",
  "./assets/chara/iwao_smile.png",
  "./assets/chara/iwao_surprised.png",
  "./assets/chara/kumakichi_angry.png",
  "./assets/chara/kumakichi_neutral.png",
  "./assets/chara/kumakichi_smile.png",
  "./assets/chara/onigawara_angry.png",
  "./assets/chara/onigawara_embarrassed.png",
  "./assets/chara/onigawara_flustered.png",
  "./assets/chara/onigawara_neutral.png",
  "./assets/chara/onigawara_serious.png",
  "./assets/chara/onigawara_smile.png",
  "./assets/chara/raizo_angry.png",
  "./assets/chara/raizo_embarrassed.png",
  "./assets/chara/raizo_flustered.png",
  "./assets/chara/raizo_neutral.png",
  "./assets/chara/raizo_serious.png",
  "./assets/chara/raizo_smile.png",
  "./assets/chara/rikiya_neutral.png",
  "./assets/chara/taketo_blushing.png",
  "./assets/chara/taketo_neutral.png",
  "./assets/chara/toranosuke_angry.png",
  "./assets/chara/toranosuke_embarrassed.png",
  "./assets/chara/toranosuke_flustered.png",
  "./assets/chara/toranosuke_neutral.png",
  "./assets/chara/toranosuke_serious.png",
  "./assets/chara/toranosuke_smile.png",
  "./assets/index-2KXSzpYG.js",
  "./assets/index-BLGoH2ok.js",
  "./assets/index-BZ5IUI9W.js",
  "./assets/index-BoyNBAMD.css",
  "./assets/index-CRAkpuCG.css",
  "./assets/index-CbOFw0iD.js",
  "./assets/index-CvaDXkND.js",
  "./assets/index-DR6D4c-I.js",
  "./assets/index-DSsTZuDB.css",
  "./assets/index-DTRnf3Ud.css",
  "./assets/index-Dy-vGo6j.js",
  "./assets/index-JrlMWZU4.js",
  "./assets/index-Q1y6ASQI.css",
  "./assets/index-QphNnfGb.css",
  "./assets/index-jZ4r4yZp.css",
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
