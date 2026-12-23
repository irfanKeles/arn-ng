# Test altyapısı

Kurallar [quality.md](quality.md)'de; bu dosya builder, motor, CI işi, fare ve test setup ayrıntısını taşır. Satırlar kaynaktan birebir taşındı. Boyut ve satır sınırından muaf.

## Builder ve komutlar

- Birim test: Vitest 5.1 browser mode, Playwright Chromium (`@vitest/browser-playwright`), builder `@angular/build:unit-test`; iki projede de `browsers: ["chromium"]`, `browserViewport: "800x600"` (`angular.json`). ui'nin derlemesi ayrı `test-build` hedefinden gelir (`@angular/build:application`, `tsconfig.spec.json`, `polyfills: []`, `styles: ["projects/ui/theme.css"]`); docs testi `docs:build:development,testing` hedefini kullanır (`testing` konfigürasyonu `polyfills: []`). Komutlar: `npm test` (ui, izleme modu), `npm run test:docs`, `npm run test:ci` (`ng test --watch=false --headless --coverage`, tüm projeler, coverage → `coverage/`). Playwright Chromium'u yerelde bir kez kur: `npx playwright install chromium`.

## Çok tarayıcılı koşu

- Çok tarayıcılı koşu: ui ayrıca Firefox ve WebKit (Playwright) ile koşar: `npm run test:firefox`, `npm run test:webkit` (`ng test ui --watch=false --headless --browsers=<x>`; coverage yok: V8 sağlayıcısı yalnız Chromium'da; docs yalnız Chromium). Kurulum: `npx playwright install firefox webkit`. Chromium'a özgü CDP (`cdp()`) Chromium'da kalır; diğerlerinde aynı işi `projects/ui/vitest-base.config.mts`'teki browser command'ları yapar (`runnerConfig`; `arnMouse` → `page.mouse`, `arnClick` → orta / sağ düğmeyle gerçek tıklama (üç motorda da command; yeni sekmeyi yalnız Node'daki browser context görür, `pointer.ts` `middleClickLink`), `arnReducedMotion` → `page.emulateMedia`, `arnAriaSnapshot` → Playwright ARIA snapshot'ı, tarayıcının ağacı değil). Dallanma `projects/ui/testing/browser.ts` ve `pointer.ts`'te. Bir motorda ölçülemeyen test sessizce düşürülmez: çalışma zamanı denetimiyle `skip(koşul, 'neden')`, adı raporda kalır. Belgede ve kodda "Safari" değil "WebKit (Playwright)" yazılır: yerel koşu Windows'ta Playwright'ın WebKit portu, Safari değil. Playwright güncel Firefox/WebKit verir, tarayıcı tabanını doğrulamaz. Paylaşılan test sayfasında pointer / touch emülasyonu (CDP) kullanan test sonraki testlere sızabilir; Linux Chromium'da emülasyonu kapatmak hover / pointer medya sorgusunu geri getirmedi (PR #19, CI #70): böyle test yazılmaz.

## Gerçek fare ve paylaşılan sayfa

- Gerçek fare paylaşılan sayfada kalır: builder Vitest'i `isolate: false` ile koşar; spec dosyaları worker başına bir sayfada ve aynı belgede sırayla koşar, Playwright faresi sayfa başınadır. Bir testin ya da dosyanın bıraktığı fare, sonrakinin aynı yerde çizdiği elemanı `:hover` yapar ve durağan renk yerine hover rengi okunur (PR #21 CI, `ff7f043`: Firefox 5, WebKit 2 hata; dosya dağılımı worker sayısına bağlı, yerelde `maxWorkers: 2` ile Firefox'ta yeniden üretildi). Çözüm: `test-setup.ts` her testten **önce** `parkPointer()` çağırır (`testing/pointer.ts`): `pointer.ts` yardımcılarının basılı bıraktığı düğmeyi basıldığı yerde bırakır, fareyi viewport'un sağ alt köşesindeki 1px `#arn-pointer-park` elemanına taşır (eleman belgeye bir kez eklenir, taşınmaz: her testte yeniden eklemek Chromium'da Tab'ın başlangıcını kaydırdı); `testing/pointer.spec.ts` sınar. Viewport dışına park edilmez: Firefox'ta bir sayfada fare viewport'tan çıkınca eşzamanlı öbür sayfadaki gerçek `:hover` bozuldu (2 worker, ölçüldü). Sınır: top layer (CDK overlay) ve aynı z-index'li sonraki eleman köşeyi örter. Konum karşılaştırmaları (`getBoundingClientRect` farkı) `px()` yuvarlamasıyla yapılır (WebKit `13.000015`, PR #21). Firefox'ta basış ile hareket arasında başka bir worker sayfasının fare olayı (hareket ya da tıklama; tuş değil) gerçek sürükleme seçimini düşürür (2026-12-04: araya sokulan olayla 0/3, olaysız 3/3; `maxWorkers: 2` ile tüm ui 6/19 koşuda kaçtı; WebKit etkilenmedi, Chromium ölçülmedi); diğer worker'ların `userEvent` girdisi sıraya sokulamadığından `input-group.spec`'te odak yokken sürükleme seçimi Firefox'ta skip edilir; diğer gerçek fare testlerinin (ör. `pressAndHold` ile basılı tutma) başka sayfa girdisinden etkilenip etkilenmediği ölçülmedi.

## Test sayısı

- Test sayısı: kesin sayı burada tutulmaz; güncel sayılar (`test:ci` ui + docs, `test:firefox` / `test:webkit` geçen ve atlanan) CI çıktısında. Firefox ve WebKit'te birkaç test çalışma zamanı denetimli `skip` ile atlanır.

## Zoneless test setup

- Testler **zoneless** koşar: zone.js test ortamına yüklenmez (`polyfills: []`); setup dosyaları (`projects/ui/testing/test-setup.ts`, `projects/docs/src/test-setup.ts`) her teste `provideZonelessChangeDetection()` verir (Angular 20.2'den beri `@publicApi`; docs uygulaması da kullanır). Zone'a yaslanan kod testte kırılır. Setup ayrıca `<html lang>`'ı kaldırır: Vitest'in test sayfası `lang="en"` ile gelir, spec'ler ise kütüphanenin `lang` yazmadığını sınar (`no-restricted-globals` için satır içi `eslint-disable-next-line`).

## CI işleri

- CI (`.github/workflows/ci.yml`, `ubuntu-24.04`): `main`'e push ve her PR'da, Node sürümü `.nvmrc`'den, sırayla `npm ci` → `npx playwright install chromium` → `npm run lint` → `format:check` → `check:md` → `build:ui` → `check:peers` (`scripts/check-dist-peers.mjs`: `dist/ui`'nin FESM ve `.d.ts` import'ları peer / dependency listesinde mi; ng-packagr bildirilmemiş import'a uyarmıyor) → `build:docs` → `test:ci` (axe testleri dahil). Paralel `browsers` işi (matris `firefox`, `webkit`, `timeout-minutes: 15`): `npm ci` → `npx playwright install <x>` → yalnız webkit'te `npx playwright install-deps webkit` → `npm run test:<x>`. Firefox imajın kütüphaneleriyle açılıyor; WebKit'in gtk4/gstreamer/libavif kütüphaneleri imajda yok, `install-deps webkit` gerekti (PR CI koşusunda ölçüldü). `--with-deps` yine kullanılmaz. Yerelde aynı komutları aynı sırayla çalıştır (Playwright kurulumu bir kez yeter); PR açmadan önce hepsi geçmeli.

## Görsel testler

- Cross-browser görsel testleri (ekran görüntüsü karşılaştırması). Birim testler üç motorda koşuyor (yukarıda).
