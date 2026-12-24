# Sürümleme ve kalite (eski §15)

Builder, motor, CI işi, fare ve setup ayrıntısı: [testing-infra.md](testing-infra.md).

- Semver. Her değişiklik changelog'a yazılır. Kırıcı değişiklik major'a gider (1.0.0'dan sonra).
- Sürüm ve changelog: Changesets. Sürümün tek kaynağı `projects/ui/package.json`; kök `package.json` sürümü ilgisizdir. Akış: `npm run changeset` (değişikliği tarif et) → sürüm çıkarırken `npm run version-packages` (sürümü artırır, `projects/ui/CHANGELOG.md`'yi yazar) → `npm run build:ui` (sürüm ve changelog `dist/ui`'ye geçer). Durum: `npx changeset status`.
- 0.x kuralı: kırıcı değişiklik ve yeni özellik `minor`, düzeltme `patch`. `major` changeset YAZILMAZ (0.x'i doğrudan 1.0.0 yapar); 1.0.0 ayrı karardır. 0.1.0'a kadar changeset yazılmaz, ilk sürüm tek changeset'le çıkar.
- Dependabot PR'ları changeset istemez. İstisna: PR `projects/ui/package.json`'daki `dependencies`/`peerDependencies`'e dokunuyorsa changeset elle eklenir.
- Yayın `dist/ui`'den yapılır. `changeset publish` KULLANILMAZ (kaynak klasörü yayınlar).
- Yerel paket testi: Verdaccio ile, adımlar ve güvenlik kuralları [local-package-test.md](../local-package-test.md)'de. `exports`, entry point veya `projects/ui/package.json` değişince ve her yayından önce çalıştırılır. Gerçek registry'ye asla deneme yayını yapılmaz.
- Node: `.nvmrc` `22`, `package.json` `engines.node` `^22.22.3`. `engine-strict` kapalı.
- Lint: `npm run lint` = ESLint (flat config, `eslint.config.mjs`: angular-eslint + typescript-eslint `strictTypeChecked`, şablon a11y kuralları) + Stylelint (`.stylelintrc.json`: `::ng-deep`, `!important` ve yön-bağımlı CSS yasak, ui'da token adı `--arn-*`). [angular.md](angular.md) ve [styling.md](styling.md) kurallarının çoğu burada hata olarak zorlanır.
- Kural kapatmak veya `eslint-disable` yazmak karar günlüğüne gerekçe ister.
- Format: Prettier (`npm run format`, `npm run format:check`). Markdown ve `.claude/` kapsam dışı. Satır sonu LF (`.gitattributes`).
- Markdown sınırları: `npm run check:md` (bağlantı, anchor, boyut, satır uzunluğu; [SKILL.md](../SKILL.md#boyut-sınırları)).
- Lint ile zorlanamayan, incelemede elle bakılan kurallar: `subscribe` temizliği, `innerHTML`, entry point'ler arası döngüsel bağımlılık, sabit renk/px.
- Komutlar: `npm test` (ui, izleme modu), `npm run test:docs`, `npm run test:ci` (tüm projeler, coverage), `npm run test:firefox`, `npm run test:webkit` (yalnız ui). Kurulum bir kez: `npx playwright install chromium firefox webkit`.
- Bir motorda ölçülemeyen test sessizce düşürülmez; `skip(koşul, 'neden')` kullanılır, adı raporda kalır.
- Bir motorda çalıştığı ölçülmüş davranış, o koşuda ölçülemedi diye skip edilemez; test düşer. Motorun bir özelliği destekleyip desteklemediğine bakan çalışma zamanı skip'i serbesttir.
- Belgede ve kodda "Safari" değil "WebKit (Playwright)" yazılır.
- Paylaşılan test sayfasında CDP ile pointer veya touch emülasyonu yapan test yazılmaz. Gerçek fare yardımcıları (`testing/pointer.ts`) serbesttir.
- Orta tık testi `testing/pointer.ts` `middleClickLink` ile yazılır.
- Her testten önce `parkPointer()` çağrılır (`test-setup.ts` yapar); fare viewport dışına park edilmez.
- Konum farkları (`getBoundingClientRect`) `px()` ile karşılaştırılır.
- **Her bileşen spec'inde axe testi zorunlu:** `await expectNoA11yViolations(fixture.nativeElement)` (`projects/ui/testing/a11y.ts`). Yardımcı public API'nin parçası değildir, entry point'lerden export edilmez; spec'ler göreli yolla import eder.
- Test API'si: `describe/it/beforeEach/afterEach/expect` ve Vitest'in `vi` yardımcıları (`vi.fn`, `vi.spyOn`, `vi.useFakeTimers`) serbesttir. Jasmine global'leri (`jasmine.*`, `spyOn`, `expectAsync`, `fail`, `fit/fdescribe/xit/xdescribe`…) ESLint'te hatadır. `fakeAsync/waitForAsync/tick/flush/flushMicrotasks` ESLint'te yasaktır: zone.js gerektirirler, testler zoneless koşar.
- Spec dosyaları kaynağın yanında durur (`*.spec.ts`); `projects/ui` altındaki her klasör taranır (`sourceRoot`: [architecture.md](architecture.md)).
- CI (`.github/workflows/ci.yml`): `main`'e push ve her PR'da sırayla `npm ci` → `npx playwright install chromium` → `npm run lint` → `format:check` → `check:md` → `build:ui` → `check:peers` → `check:select-types` → `build:docs` → `test:ci`; paralel `browsers` işi Firefox ve WebKit'i koşar. `--with-deps` kullanılmaz.
- Yerelde aynı komutları aynı sırayla çalıştır; PR açmadan önce hepsi geçmeli.
- Dependabot (`.github/dependabot.yml`) haftalık (npm ve GitHub Actions). Majör yükseltmeler bilinçli faz işidir (ör. Angular 22 geçişi), Dependabot'ta kapalıdır: `@angular/*`, `@angular-devkit/*`, `ng-packagr`, `typescript` (minor dahil), `rxjs`, `eslint`, `@eslint/js`, `angular-eslint`, `vitest`, `@vitest/*`, `@types/node`. Minor/patch tek PR'da gruplanır.
- En güncel Angular'da derleme kontrolü tüketici uyumluluk testiyle gelecek (ROADMAP Faz 4).
- Yayın: npm trusted publishing (OIDC). Saklı npm token KULLANILMAZ. Workflow Faz 5'te yazılacak.
- **Çok parçalı bileşenin Bitti tanımına ek** (select, dialog, menu gibi; [karar](../decisions/2026-12.md) "Faz 4 sırası ve 0.1.0 kapsamı"):
  - (a) şablon ya da slot override edildiğinde klavye çalışmaya devam eder (testle);
  - (b) her kapanma yolu (düğme, Esc, dışarı tıklama, navigasyon, açanın yok olması) tek olay ve neden üretir;
  - (c) model referansı değişince DOM yeniden kurulmaz (aynı öğeler yerinde kalır; testle).
