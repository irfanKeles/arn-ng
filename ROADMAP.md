# @arn-ng/ui — Yol Haritası

Kurallar için `.claude/skills/arn-ui-library/SKILL.md` (doküman sitesi: `.claude/skills/arn-docs-site/SKILL.md`) dosyasına bak. Bu dosya fazları ve ilerlemeyi takip eder. Bir faz bitmeden sonrakine geçme. Yeni karar çıkarsa `.claude/skills/arn-ui-library/decisions/` altında ilgili ayın dosyasına yeni madde olarak yaz (SKILL.md'de karar günlüğü yok). Biten fazların ayrıntısı `decisions/` ve git geçmişindedir.

## Faz 0 — Hazırlık (bitti)
- [x] npm kapsamı `@arn-ng` (`@arn` doluydu), GitHub repo + MIT `LICENSE`, kural ve yol haritası dosyaları repoda, npm 2FA ve yayın politikası duyurusu okundu

## Faz 1 — Altyapı (bitti)
- [x] Angular workspace (npm), `projects/ui` + `projects/docs`, secondary entry point yapısı, lint / format / strict TypeScript, birim test + axe yardımcısı, CI ve Dependabot, Changesets, Verdaccio ile yerel paket testi ve yayın metadata'sı

## Faz 2 — Çekirdek (`@arn-ng/ui/core`) (bitti)
- [x] Token ve tema (`theme.css`, `light-dark()`), boyut ve density, `provideArn` / `[arnConfig]` / `ArnConfigService` / `injectArnConfig`, i18n mesaj sistemi + `locales/tr` + RTL, overlay altyapısı (`ArnOverlayService`, `--arn-z-*`), `arnRipple`, token kataloğu referans dosyaları

## Faz 3 — Doküman sitesi iskeleti (bitti)
- [x] Kabuk ve kategorili sidebar, "On this page", sidebar araması, değiştiriciler, örnek bloğu, API ve Styling tabloları, Ripple sayfası, giriş sayfaları (Installation, Configuration, Theming, Accessibility), CI `ubuntu-24.04`, axe yardımcısında `expect`. Zoneless değerlendirmesi (3e) kapatıldı: provider kararlı, docs zoneless çalışıyor. Kalan cila: "Docs backlog"

## Faz 3.5 — Platform yükseltmesi (bitti)
- [x] Angular 19 → 22 (birer majör), TypeScript 6, Node `^22.22.3`, peer `^22.0.0` (PR #1)
- [x] Builder'lar `@angular/build`, Karma + Jasmine → Vitest browser mode (Playwright Chromium) (PR #2)

## Faz 4 — İlk bileşenler (her biri "Bitti" tanımıyla)

### Ön kararlar
Her karar, yanında yazan bileşenlere başlamadan ÖNCE verilir. button bu kararların hiçbirine bağlı DEĞİL; kararlar beklerken button yapılabilir.

- [x] Karar: `--arn-input` kontrastı (eski ölçüm açık temada 1.26:1; WCAG 1.4.11 3:1 ister). Verildi: input, checkbox ve select kenarlığı için `--arn-input` artık iki temada ≥3:1 (açık `oklch(65% 0 0deg)`, koyu beyaz %40; decisions 2026-11)
- [x] Karar: Signal forms stratejisi. Verildi: kontroller yalnız `FormValueControl` / `FormCheckboxControl` uygular, CVA yok; peer `^22.2.5` (decisions 2026-11)
- [x] `ArnConfig` `forms.showErrorsOn: 'submitted'` kaldırma (ayrı kod PR'ı, input'tan önce; Signal Forms'ta karşılığı yok, decisions 2026-11 "Signal Forms stratejisi" (3))
- [ ] Karar: top layer yeniden değerlendirme (dialog, tooltip ile). Önce gelir: dialog, tooltip
- [x] Karar: klasik formlar için native direktif yolunu (`arnInput` / `arnCheckbox`) birincil yapma. Verildi: yerel `required` özniteliği birincil yol (decisions 2026-11 "arnInput ölçüm spike'ı" (3))
- [ ] Karar: formsuz bileşen-içi doğrulama (`[(value)]` + `required` + `requiredMessage` + `validityChange` output'u). Form kontrolü bağlıysa formun `invalid`'i esas; `ngModel` + `<form>` kombinasyonunda formun geçerli sayması belgelenir. Varsayılan mesaj metni / dil `ArnConfig` üzerinden ya da zorunlu `requiredMessage` (input planında değerlendir)
- [x] Karar: bileşen docs sayfası şablonu (bölüm sırası, "Components" kategorisi, örnek kartı, iki temada ≥4.5:1 kod renkleri; decisions 2026-11)
- [x] Örnek kartı yenilemesi, mevcut 10 örneğin geçişi ve renkli kod paleti (dal `docs/example-card`; decisions 2026-11 "Örnek kartı uygulaması")

### Bileşenler ve doğrulama
- [x] button (yalnız attribute: `button[arnButton]`, `a[arnButton]`, sınıf `ArnButton`; element ertelendi, bkz. Ertelenenler). Bitti (dal `feat/button`): docs "Components > Button", bileşen token'ları yedekle okunur, `[ripple]` `hostDirectives` ile, `components/button.md`, decisions 2026-11 "ArnButton uygulaması"
- [x] badge (`arn-badge` + `a[arnBadge]`, `ArnBadge`). Bitti (dal `feat/badge`: `@arn-ng/ui/badge`, sayaç / dot / ikon / loading / link / devre dışı link, devre dışı link mantığı core'da `ɵdisabledLink`, `components/badge.md`, decisions 2026-11 "ArnBadge uygulaması" ve "Devre dışı link yardımcısı"). Docs "Components > Badge" ve Button sayfasının gerçek rozete geçişi bitti (decisions 2026-11 "Badge docs sayfası"); Verdaccio onuncu çalıştırma geçti (`local-package-test.md`)
- [x] input (`input[arnInput]`, `textarea[arnInput]`, `ArnInput`). Bitti (dal `feat/input`: `@arn-ng/ui/input`, şablon `<ng-content />` (textarea statik içeriği, satır sonu ve interpolasyon yalın textarea gibi; üç motorda ölçüldü), tek girdi `inputSize`, `required` / `aria-invalid` / `NgControl` yok, tam genişlik, hata birleşimi üç motorda ölçüldü, form matrisi dört yol, peer `@angular/forms ^22.2.5` + `npm run check:peers` kilidi (CI), docs "Components > Input" ve docs araması `arnInput`'a geçti; `components/input.md`, decisions 2026-11 "ArnInput uygulaması" ve "Input docs sayfası"). Yeni bulgular: salt okunur kenarlık kendi `--arn-muted` dolgusuna açıkta 2.97:1 (sayfaya 3.23; kabul edildi, Teknik backlog); `color-mix(in oklab)` paylaşımlı kontrast helper'ında okunmuyor (canvas ile ölçüldü, Teknik backlog); coarse 16px ölçülmüyor (yalnız kural metni test edilir; Chromium CDP dokunma emülasyonu testi CI'da `(hover: hover)`'ı sonraki testlere sızdırdığı için kaldırıldı), iOS ölçülmedi; Verdaccio on birinci çalıştırma geçti (`local-package-test.md`)
- [x] input-group (`arn-input-group`, `ArnInputGroup`). Bitti (dal `feat/input-group`: `@arn-ng/ui/input-group`, yalnız element, tek girdi `size`; taraf DOM sırasından, taraf girdisi yok; görünüm gruba taşındı, içteki input çıplak, durumlar `:has(> .arn-input…)` (doğrudan çocuk) ile okunur; odak halkası `:has(> .arn-input:focus-visible)` üç motorda yeniden ölçüldü; içteki input / xs düğme kuralları (0,1,0); token'lar input token'larına zincirli; tıklayınca odak, input odaktayken odağı koruma, imleç kuralı; input kutusu boşluğu kaplar (autofill), uçtaki düğmenin iki yanında gap; loading sözleşmesi `aria-busy` + `.arn-input-group-spinner` + `role="status"`; Firefox tabanı 121; docs `/input-group` (10 örnek); Verdaccio on ikinci çalıştırma). Ayrıntı: decisions 2026-12 "ArnInputGroup uygulaması", `components/input-group.md`
- [ ] field (`arn-field`): etiket, ipucu, hata, zorunlu `*`; id'yi otomatik üretir ve `label for` / `aria-describedby` ile bağlar. Etiket modları sırayla: A üstte sabit (varsayılan) → B yüzen (etiket içeride başlar, odakta girdinin üstüne çıkar; üstte 24px yer hep ayrılır) → C çentik (üst kenarlığa oturur, girdi 36px kalır; etiketin arkası yüzey token'ıyla boyanır, kartta yüzey token'ı ayarlanmazsa bant görünür) → D alan içinde üstte sabit küçük etiket (etiket hep girdinin içinde, üst kısımda küçük; animasyon ve autofill riski taşımıyor, B'den ucuz). B ve C `placeholder=" "` ister, gerçek placeholder metni kullanılamaz (hem etiket hem placeholder isteyen A'yı seçer). Zorunlu `*` etiketin parçası, dekoratif (`aria-hidden`); zorunluluğu native `required` bildirir. Hata metni ipucunun yerine geçer, `aria-describedby` ile bağlanır. Autofill'de etiket yüzmezse değerin üstüne biner: `:-webkit-autofill` ve `:autofill` ayrı kural; gerçek autofill davranışı ÖLÇÜLMEDİ. Karara bağlanacak: `aria-invalid` sahibi (kodla reset sonrası `:user-invalid`; aria-invalid sahibi karara bağlanırken çöz: `FormControl.reset()`, signal form modeli `''`, `ngModel` `''` sonrası alan kırmızı kalıyor, yalnız native `<form>.reset()` temizliyor; şimdilik docs `[attr.aria-invalid]`'i `'true'` / `'false'` bağlıyor; decisions 2026-12 (11)), `NgControl` okuma (ölçümde dört yolda okunabiliyor), `*` tespiti (DOM `required`), gerçek autofill ölçümü
- [ ] number / date / file, Katman 1: `type="number|date|file"` görünümü aynı `arnInput` direktifinde, `type`'a özel CSS (sayı okları, tarih seçici simgesi, dosya düğmesi); form mantığı eklenmez; docs "Types" bölümüne eklenir; number ve date için dört form yolu matrisi yeniden ölçülür (`NumberValueAccessor`, değer tipi) (decisions 2026-11 "arnInput ölçüm spike'ı" (9)). Date: native `type="date"` `arnInput`'ta yalnız `type`'a özel CSS ile kalır; tarih aralığı için iki alan kalıbı (başlangıç / bitiş, iki `arnInput`) docs'ta gösterilir. `arn-date-picker` ayrı ve büyük bir bileşen (takvim ızgarası, range / multiple seçim, CDK Overlay), dialog / popover'dan sonra; değer tipi (`Date` mi ISO metin mi) spike'ta karara bağlanır
- [ ] number, Katman 2: `arn-number-input` (önce spike): `type="text"` + `inputmode="decimal"`, `Intl.NumberFormat` (locale, min/max fraction digits, currency/percent), model `number | null`, sembol `arn-input-group` addon'u, step ArrowUp/Down + isteğe bağlı +/− düğmeleri (`aria-label` zorunlu), tekerlek varsayılan kapalı, spinbutton ARIA'sı, `ControlValueAccessor` + signal forms (dört yol matrisi yeniden ölçülür), `@angular/forms` gerçek import olur (`check:peers`). Sıra: input-group ve field'dan sonra. Spike iki adayı ölçer: A) `input[arnNumber]` direktifi (native input kalır; kendi `ControlValueAccessor`'ı; step düğmeleri şablonda `#n="arnNumber"` ile bağlanır), B) `arn-number-input` bileşeni (id / aria özniteliklerinin içteki input'a aktarımı sorunu). `type="text"` altında native `min` / `max` doğrulaması yok; doğrulama forms tarafında
- [ ] Telefon / maske: 0.1.0 sonrası, ertelenmiş; şimdilik `type="tel"` + `autocomplete="tel"` ile `arnInput`
- [ ] Docs: Forms rehber sayfası (0.1.0 ÖNCESİ ZORUNLU, input PR'ıyla birlikte). Kapsar: formsuz `[(value)]` kullanımı; özel kontrolde (select, checkbox vb., FVC): reaktif form + `Validators.required` çalışır, statik `required` işlemez (örnekli tablo); yerel `arnInput`'ta: statik `required` doğrulama üretir, `Validators.required` DOM'a yazmaz; `ngModel`'de doğrulama yok; `[formField]` şema yolu ve `NG8022`; reset `null` davranışı; `min` / `max` yalnız number / date; `name` / `readonly` / `hidden` / `pattern` klasik yolda otomatik gelmez; checkbox `required` farkı; `@angular/forms` peer; yerel elemanda (`arnInput`) doğrulama için `required` özniteliği önerilir (`Validators.required` DOM'a yazmaz)
- [ ] checkbox. Geliştirme modunda `arnInput`'un checkbox / radio / range / color / hidden / submit türlerinde kullanılmasına uyarı (ArnButton'daki dev-mode uyarı deseni) değerlendirilecek
- [ ] select. Not: FVC kullanacak ilk özel kontrol; şunlar burada geçerli (`rules/forms-a11y.md`, decisions 2026-11 "Forms spike sonuçları"): ölçülmüş köprü sınırları (klasik yolda `readonly` / `hidden` / `name` / `min` / `max` / `minLength` / `maxLength` / `pattern` / `disabledReasons` ulaşmaz; `ngModel`'de ve yalnız statik `required`'da doğrulama yok; blur'da `touch`) testle kilitlenir. PR'a dahil: `value` `null` normalizasyonu + statik validator kilit testi (yalnız statik `required`: doğrulama yok, `required` input'u `false`'a ezilir; `Validators.required` + statik `required` birlikte: doğrulama çalışır, `required` input'u `true`; ölçülmedi, testle doğrulanacak)
- [ ] dialog. Not: modal backdrop renk token'ı bununla gelir (bugün CDK'nın `cdk-overlay-dark-backdrop` rengi)
- [ ] tooltip. Not: Esc ile kapanma, üzerine gelince içerik hover'da kalabilmeli (WCAG 1.4.13), `role="tooltip"` ve tetikleyicide `aria-describedby`. Overlay katmanı bunları bilerek yapmaz, bileşenin işidir
- [ ] Tüketici uyumluluk testi: `npm pack` ile paketlenen kütüphaneyi Angular 22 (peer aralığındaki majörler) ve en güncel Angular uygulamasında kurup derle (ilk bileşenle birlikte; `local-package-test.md` akışı temel alınır). Not: ilk bileşenle Verdaccio dokuzuncu çalıştırma yapıldı (Angular 22, `@arn-ng/ui/button`), badge ile onuncu (Angular 22.3.0, `@arn-ng/ui/badge`), input ile on birinci (Angular 22.3.0, `@arn-ng/ui/input`, `@angular/forms` peer'ı); en güncel Angular ve peer aralığındaki diğer majörler kısmı açık. Geçen her Angular/CDK majörünü `projects/ui/package.json` peer aralığına ekle (şu an `@angular/core` / `@angular/common` / `@angular/forms` `^22.2.5`, `@angular/cdk` `^22.0.0`; `rules/architecture.md`)
- [x] Playwright ile çoklu tarayıcı testi (Chromium, Firefox, WebKit): ui birim testleri üç motorda (dal `ci/multi-browser`, decisions 2026-11 "Çok tarayıcılı test"); docs yalnız Chromium. CI matrisi PR'da doğrulanacak

## Faz 5 — İlk yayın
- [ ] README, kurulum rehberi (`projects/ui/README.md` hâlâ CLI'ın jenerik metni ve pakete giriyor)
- [ ] `0.1.0` npm'e yayın
  - Yayın "trusted publishing (OIDC)" ile yapılacak, saklı npm token kullanılmayacak. Gerekçe: npm 31 Temmuz 2026'dan itibaren hassas işlemlerde etkileşimli 2FA istiyor, Ocak 2027'de 2FA-bypass token'lar doğrudan yayın yetkisini kaybedecek.
- [ ] Docs Installation sayfasının başındaki "Not on npm yet … 0.1.0" durum notunu 0.1.0 yayınıyla kaldır ya da güncelle (`projects/docs/src/app/pages/installation/`)
- [ ] Docs Overview sayfasındaki yayın durumu ifadesini güncelle ("has not been published to npm yet" 0.1.0 yayınıyla yanlış olur; `projects/docs/src/app/pages/overview/`)
- [ ] PR'larda changeset kontrolünü CI'a ekle (0.1.0'dan sonra)
- [ ] Gerçek bir projede npm'den kurup kullanma
- [ ] Geri bildirim ve düzeltmeler

## Faz 6 — Genişleme
- [ ] mask input, date picker, table, toast (overlay'e toast preset'i bununla gelir) ve diğerleri (önceliği ihtiyaçla belirle)

## Docs backlog
- [ ] Çekmece açılış/kapanış animasyonu (RTL'de fiziksel translate sorunu ve prefers-reduced-motion düşünülmeli)
- [ ] Tema anahtarı / ayarlar açılır menüsü
- [ ] Dar ekranda "On this page" listesi (sayfa üstünde)
- [x] Installation sayfasında `@arn-ng/ui/badge` ve `@arn-ng/ui/input` entry point listesinde ve import örneğinde (dal `feat/input`)
- [x] "On this page" scrollspy (`aria-current="location"`) ve listeden tıklayınca yumuşak kaydırma (yalnız `prefers-reduced-motion: no-preference`; yalnız liste tıklaması, sayfa değişimi ve sidebar bölüm bağlantısı anında kalır). Bitti (dal `docs/page-polish`; decisions 2026-11 "On this page scrollspy ve tıklayınca kaydırma")
- [x] Tek başına duran kod bloklarında yüzey ve kopyala düğmesi; `pre` yalnız taşarken Tab durağı; bölüm başlığında odak halkası yok. Bitti (dal `docs/page-polish`; decisions 2026-11 "Tek başına duran kod bloğu: yüzey ve kopyala düğmesi" ve "Bölüm başlığında odak halkası yok")
- [x] Renkli sözdizimi paleti. Bitti: örnek kartı dalıyla (`docs/example-card`), iki temada ≥4.5:1 spec'te (decisions 2026-11 "Örnek kartı uygulaması" (6))

## Teknik backlog
- [ ] Kontrast helper'ı (`projects/ui/testing/contrast.ts`) yalnız `oklch()` okuyor; `color-mix(in oklab, …)` hesaplanan değeri `oklab()` döndüğü için ArnInput hover kenarlığı ve odak halesi 8-bit canvas pikseliyle ölçülüyor (`input.contrast.spec.ts`). `oklab()` okumak ya da karışımı oklch'de yazmak değerlendirilecek
- [x] Karar: ArnInput salt okunur kenarlığı kendi `--arn-muted` dolgusuna açık temada 2.97:1. Karar: kabul; kenarlık sayfa zeminine 3.23:1, dolgu bileşenin içi (decisions 2026-11 "ArnInput uygulaması" (8))
- [ ] `main` için branch protection: CI kontrolleri zorunlu (required status checks). PR #19'da kontrol kırmızıyken Merge düğmesi açıktı
- [ ] Test hijyeni: `overlay.presets.spec.ts:139-149` düğme temizliği `afterEach`'e taşınmalı
- [ ] CI: Ubuntu 26 imajında `npx playwright install chromium` ve `test:ci` denemesi (24.04 imajının kaldırılma duyurusu gelirse öncelik kazanır). `--with-deps` kaldırıldı ve `timeout-minutes` 10 (`ci.yml`, aşağıdaki madde); apt adımı olmadığı için kalan soru yalnız Chromium'un sistem kütüphanelerinin 26 imajında bulunması.
- [x] CI süresi izleme: PR koşusu bir kez 10m23s'ye çıktı, main 1m46s; 5 dakikanın üstü tekrar ederse adım sürelerini ölç. Bitti: çözüm `ci.yml`'de uygulandı (`--with-deps` yok, `timeout-minutes: 10`). Kök neden apt mirror hızıydı. "Playwright Chromium" adımı 12 dakikaya çıkabiliyor; `--with-deps` apt ile 32.1 MB font/mesa paketini (fonts-ipafont-gothic, fonts-freefont-ttf, fonts-wqy-zenhei, fonts-unifont, xfonts-*, mesa güncellemeleri) yavaş bir Ubuntu mirror'ından çekiyor (bir koşuda 9m55s, 54 kB/s). Chromium'un asıl kütüphaneleri (libasound2, libnss3, libx11, libgbm1, libcairo2, libpango…) ubuntu-24.04 imajında zaten kurulu, tarayıcı indirmesi ~7 sn. Çözüm: `ci/playwright-no-deps` PR'ı (`npx playwright install chromium`, `timeout-minutes` 15 → 10). PR CI'ında doğrulanacak: toplam süre, Playwright adımının süresi, 755 test, Chromium başlıyor mu. Yeşil ve hızlı çıkarsa iki madde de kapatılır; Chromium eksik kütüphane hatasıyla düşerse yalnız eksik paket `apt-get install` ile tek tek kurulur.
- [ ] Kök yapılandırma yorumlarının İngilizceye çevirisi (`eslint.config.mjs`, `.github/workflows/ci.yml`, `.github/dependabot.yml`, `projects/docs/src/test-setup.ts`) ve `eslint.config.mjs` mesajlarındaki `SKILL §N` atıflarının yeni kural dosyalarına çevrilmesi (`eslint.config.mjs:25` yorumu "Vitest'e geçişi kolaylaştırmak için" dahil)
- [ ] Bayat yorumlar: `projects/ui/README.md` (CLI 19.2.0 jenerik metni; Faz 5 README maddesiyle birlikte). `.github/dependabot.yml` ("Angular 19") ve `installation.data.ts` ("Angular 19.2") bitti (dal `chore/hardening`)
- [ ] `config-direction`: `ambientDirection`'daki CDK 19 yedek dalını kaldır (peer `^22.0.0`)
- [x] Kök `dependencies`'teki kullanılmayan `zone.js`'i kaldır. Bitti (dal `chore/hardening`): testler ve docs zoneless, `test-setup.spec.ts` Zone'un yüklenmediğini sınar; `@angular/core`'un opsiyonel peer'i. Dependabot'taki `zone.js` kuralı da kalktı
- [ ] Vitest çıktısında 9-10 (sayı koşudan koşuya değişiyor) "Pre-transform error" (`@arn-ng/ui` `./core` ve `./locales/tr` exports) uyarısı (main, 2026-11-25: `projects/ui` yolundan 3 × `./core`; `node_modules/@arn-ng/ui` yolundan 4 × `./core`, 3 × `./locales/tr`). `test:ci` çıkış kodu 0, testler geçiyor
  - Kök neden: `node_modules/@arn-ng/ui` `projects/ui`'ya symlink (junction) ve oradaki kaynak `package.json`'un `exports`'u yalnız `./theme.css`'i açıyor; Vite ön dönüşümde `@arn-ng/ui/core` gibi alt yolları bu manifestten çözmeye çalışıp düşüyor, testler ise `dist/ui`'den (tsconfig `paths`) çözüyor. Çözüm seçenekleri (karar yok): Vite `resolve.alias` ile `dist/ui`'ye yönlendirme ya da symlink'in kaldırılması
- [ ] Gerçek SSR smoke testi: bugünkü SSR testleri (badge, button, ripple spec'leri) `PLATFORM_ID`'yi `server` yapıp tarayıcıda koşuyor; `@angular/ssr` ile sunucuda gerçek render (DOM'suz Node) ve hydration denenmedi
- [ ] Firefox ve WebKit CI doğrulaması (`browsers` matris işi, `ci.yml`, Ubuntu 24.04): Firefox imajın kütüphaneleriyle açılıyor; WebKit için yalnız o satırda `npx playwright install-deps webkit` gerekti (PR CI koşusunda ölçüldü: libgtk-4-1, libgstreamer*, libavif16 eksikti). Açık: WebKit işinin süresi PR koşusunda ölçülecek (iş `timeout-minutes: 15`); apt adımıyla 10 dk'yı aşarsa buraya not. Yerelde (Windows) geçti
- [ ] `describePageBasics()` ortak docs test yardımcısı: tek `h1` + sayfa sınıfı, 320px yatay taşma yok ve axe (A11Y_MODES) blokları 22 sayfa spec'inde kopya
- [ ] Piksel eşitliği testleri (`toBe(22)`, `toBe(8)`, `toBe(24)` vb.): Windows'ta Firefox ve WebKit (Playwright) koşusunda düşen yok; Ubuntu CI koşusuna kadar açık. Düşerse token'dan hesaplanan beklenen değer ya da `toBeCloseTo`
- [ ] `ripple.directive.spec.ts` gerçek zamanlayıcıyla polling yapıyor (yavaş ve CI yükünde kırılgan): sahte zamanlayıcı ya da `animationend` / `transitionend` olayına bağlanma
- [ ] check-md betiğini repoya al (`tools/check-md.mjs`, bağımlılıksız: bağlantı + 150 satır limiti), npm script + CI adımı
- [x] Yinelenen kontrast helper'larını tek paylaşımlı helper'da birleştir. Bitti (dal `test/shared-contrast-helper`): `projects/ui/testing/contrast.ts`, kromatik ve alfalı oklch, gamut dışı kanal kırpılır; docs `testing/contrast.ts` kaldırıldı (decisions 2026-11 "Paylaşımlı kontrast helper'ı")
- [x] button bileşeninde `-webkit-tap-highlight-color` + `:active` geri bildirimi kararı. Bitti: tap highlight kapalı, `:active` token tabanlı (decisions 2026-11 "ArnButton uygulaması" (5))
- [ ] Ham nötr palet oklch hue'sunu `none` yazma (`oklch(L 0 none)`); etkisi ve kapsamı değerlendirilecek. Neden: Chromium `oklch(… 0 0deg)` nötrlerde `color-mix(in oklch, …)` karışımında hue'yu 0° alır, kromatik renkle karışım 0°'ye kayar (button destructive oranları; decisions 2026-11 "ArnButton uygulaması" (4)). Bakılacak: Stylelint `hue-degree-notation`, `theme.spec.ts` / docs Theming varsayılanları, button kontrast spec'indeki kilitli değerler

## Doğrulama bekleyenler
- `@ts-expect-error`'un Vitest `test-build` derlemesinde kullanılmayan direktifte derlemeyi düşürmesi (`config.types.spec.ts`)
- `dev-mode.ts`'teki yerel `ngDevMode` bildiriminin kaldırılabilirliği (Angular 22 global bildiriyor)
- CDK 22 `Dir`'e `[dir]` ile bağlanan ilk değerin bölümde doğru okunması (spec ile)
- Docs dokunma geri bildirimi (-webkit-tap-highlight-color kapalı + :active) gerçek Android ve iOS cihazda doğrulandı (sorun yok). Firefox ve Opera mobilde denenmedi.
- Material 21+ overlay'leriyle etkileşim (top layer'da üstte kalmaları)
- Vitest sayfasında `pageOverflow` tabanının gerekliliği ve gerçek tuşla kaydırmanın birim testte üretilemezliği
- Docs bundle boyutları Angular 22 ile ölçülmedi (eski ölçüm Angular 19'dandı); yeniden ölç
- `@angular/aria`'nın Angular 22'deki durumu
- `toSignal`'in `.d.ts` etiketi (yalnız `ToSignalOptions` `@publicApi 20.0` okundu)
- Docs: Firefox ve WebKit'te bölüm başlığına taşınan odak (fareyle TOC tıklamasında halka çıkıyor mu; `h2:focus` kuralı orada da kapatıyor mu) ve `::selection` vurgusunun iki temada kod bloğunda ve sayfada görünürlüğü. Yalnız Chromium, Chrome ve Edge'de ölçüldü (decisions 2026-11 "Bölüm başlığında odak halkası yok")
- arnInput gerçek Safari / iOS kontrolü (Playwright WebKit yerine geçmez):
  - coarse'ta beş boyutun hesaplanan 16px yazısı (otomatik testte ölçülmüyor; yalnız kural metni) ve odakta yakınlaşma olmaması; xs yüksekliği 24px (`components/input.md` §5)
  - devre dışı input'ta iOS Safari'nin kendi opaklık/metin rengi ile çifte soluklaşma kontrolü
- input-group elle kontrolleri (decisions 2026-12; Playwright yerine geçmez):
  - autofill zemini: yeni düğme yerleşimiyle Windows'ta Chrome autofill ve Firefox parola autofill'i koyu ve açık temada bakıldı (düzgün); Edge autofill, macOS Safari ve iOS ÖLÇÜLMEDİ (Edge'de docs örneğinin `::-ms-reveal` kuralı elle bakıldı, çalışıyor: bekleyen değil)
  - gerçek Safari / iOS: coarse'ta grup içindeki input'un 16px yazısı ve odakta yakınlaşma olmaması, xs grup ve 24px düğme dokunmatikte; WebKit link cursor'ı (Playwright `auto` hesaplıyor, gösterilen imleç ölçülmedi)

## Ertelenenler
- `<arn-button>` elemanı (0.1.0'da yok; yalnız `button[arnButton]`, `a[arnButton]`). Gerekçe: sarmalayıcı `type` / `form` / `name` / `value` / `aria-*` / `href` / `disabled`'ı iç elemana iletmek zorunda kalır, bu da erişilebilirlik ve form riski taşır (decisions 2026-11). Yeniden değerlendirme koşulu: somut tüketici ihtiyacı, ayrıca iletilen öznitelik listesinin testle kilitlenmesi. Gelirse sınıf adı ayrı karar (directive `ArnButton` adını aldı)
- `ArnBadge` sonda spinner (`loading` yalnız başta spinner gösterir; sonda konum 0.1.0 sonrasına ertelendi). Yeniden değerlendirme koşulu: somut ihtiyaç; konum girdisi ve "başlangıç ikonu" sınırıyla birlikte ele alınır (decisions 2026-11 "ArnBadge uygulaması" (10))

## Açık kararlar
- Angular Aria'ya geçiş değerlendirmesi (kararlı olunca, min. sürüm şartı 22'yi aşmıyorsa). `@angular/aria` repoda kurulu değil; 22'deki durumu doğrulanmadı.
- `chart-*`, `sidebar-*` ve `success` / `warning` / `info` token'ları: şimdilik yok, ihtiyaç duyan ilk bileşenle karar verilecek
- `ArnConfigService` ile verilen bir alanı "varsayılana dön" diye silme yolu (reset) yok; ilk ihtiyaçta karar ver.
