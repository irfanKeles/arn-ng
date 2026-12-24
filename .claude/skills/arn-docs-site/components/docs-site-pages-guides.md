# docs-site-pages-guides (3c sayfaları: Ripple, Installation, Configuration, Theming, Accessibility)

<!-- En fazla 150 satır. Kütüphane parçası değil: `projects/docs` uygulaması. Spec yardımcıları: docs-site-pages.md. Ana dosya: docs-site.md. Kurallar: ../SKILL.md, ../../arn-ui-library/rules/docs-page.md, ../../arn-ui-library/rules/component-files.md; kararlar: ../../arn-ui-library/decisions/. -->

## 1. Özet

| Alan | Değer |
|---|---|
| Selector | `docs-ripple-page`, `docs-installation-page`, `docs-configuration-page`, `docs-theming-page`, `docs-accessibility-page`; örnekler `docs-ripple-{basic,config,color,centered}-example`, `docs-configuration-{locale,sections}-example`, `docs-theming-{dark-mode,sizes,density,override,preset}-example` |
| Entry point | Yok (uygulama) |
| Tür | ortak yapı (sayfalar) |
| Sınıf adları | `RipplePageComponent`, `InstallationPageComponent`, `ConfigurationPageComponent`, `ThemingPageComponent`, `AccessibilityPageComponent`, örnek bileşenleri; veri `RIPPLE_INPUTS`, `RIPPLE_TOKENS`, `LIBRARY_PEERS`, `CONFIG_PROPERTIES`, `CONFIG_SERVICE_METHODS`, `THEMING_TOKEN_GROUPS` |
| Dosya yolları | `projects/docs/src/app/pages/{ripple,installation,configuration,theming,accessibility}/` (sayfa + `examples/` + `*.api.ts` / `*.data.ts` / `*.tokens.ts`), `pages/token-coverage.spec.ts` |

Gezinti: Getting started → Overview, Installation; Guides → Configuration, Theming, Accessibility; Components → Button, Badge, Input, Input group, Field, Checkbox, Select; Directives → Ripple. Button sayfası: `pages/button/` (on bir örnek; "Severity" ve "Variants" ayrı, `looks.example` severity × variant tablosu, sonuncusu "Custom colors": tek sınıfta `--arn-button-color` ve solid için `-fg`; `button.api.ts` Size / Color / severity / variant tabloları; bileşen tarafı [button.md](../../arn-ui-library/components/button.md)). Badge sayfası: `pages/badge/` (on bir kendi örneği, `indicator.example` dahil, + "On a button" bölümünde Button'ın rozet örneği yeniden kullanılır; "Your own class" `own-class.example`: yalnız renk, yalnız yazı, ikisi birden, altında `BADGE_WAYS` tablosu (`:root` / class / preset); `badge.api.ts` Size / Color / severity / variant / Motion tabloları; spec belgelenen her varsayılanın `badge.css`'teki yedekle birebir aynı olduğunu ve boyut yedeklerinin tabloda geçtiğini sınar; bileşen tarafı [badge.md](../../arn-ui-library/components/badge.md)). Input sayfası: `pages/input/` (altı örnek: variants, sizes, states, types, field, forms; spec'leri tek dosyada `examples/input-examples.spec.ts`; `input.api.ts` Inputs / Native attributes / Keyboard / Size / Color; spec Forms bölümünün ölçülmüş cümlelerini, yedeklerin `input.css`'te birebir yazıldığını ve site odak kuralının input'u atladığını sınar; bileşen tarafı [input.md](../../arn-ui-library/components/input.md)). Field sayfası: `pages/field/` (beş örnek: basic, errors, forms, states, group; spec'leri `examples/field-examples.spec.ts`, Errors örneğinin OnPush'ta kodla değişiklik testi dahil; `field.api.ts` Inputs / Parts ("Exported as") / What the field writes / Part classes and state attributes / Keyboard / token'lar; `FORMS_CODE` export edilir ve `examples/forms-code.spec.ts` üç snippet'i aynen render edip `aria-invalid`'i sınar; sayfa spec'i karar cümlelerini (`facts`) ve örnek şablonlarında `#ref` olmadığını sınar; bileşen tarafı [field.md](../../arn-ui-library/components/field.md)). Checkbox sayfası: `pages/checkbox/` (beş örnek: basic, states, select-all, field, forms; spec'leri `examples/checkbox-examples.spec.ts`, OnPush yenilemesi dahil; `checkbox.api.ts` Inputs / Outputs / Methods / Keyboard / Part classes / token'lar; `REQUIRED_CODE` iki zorunlu-kutu tarifi; sayfa spec'i ölçülmüş sınır cümlelerini (`facts`) sınar; bileşen tarafı [checkbox.md](../../arn-ui-library/components/checkbox.md)). ESLint `label-has-associated-control` `controlComponents: ['arn-checkbox']` ile sarmalayan `<label>`'ı bağlı sayar. Her sayfa spec'i 320px'te belge taşmasını sınar (`expectNoPageOverflow`, [docs-site-pages.md](docs-site-pages.md)). Örnek kalıbı `pages/<sayfa>/examples/<ad>.example.{ts,html,css}` + `?source` ([docs-site-examples.md](docs-site-examples.md)); her örneğin kendi spec'i ve axe testi var.

## 2. Mimari ve CDK

### Ripple (`/ripple`)

Bölümler: `import`, `basic`, `turning-it-on`, `color`, `centered`, `accessibility`, `api`, `styling`. Kaynak [ripple.md](../../arn-ui-library/components/ripple.md) §1-5.

| Konu | Karar |
|---|---|
| Örnekler | Dört örnek, yerel `<button>`; her CSS `position: relative` taşır ve CSS sekmesinde görünür (spec dört kaynakta arar). Düğme stili her dosyada tekrarlanır: tek başına kopyalanabilsin |
| Tuzak | "An empty attribute is always on": boş attribute `true`'dur ve config'i ezer; yalnız `undefined` izler. `config` örneği: `[arnRipple]="followConfig"`, `arnRipple`, `[arnRipple]="false"`, bölüm onay kutusuyla |
| Ad / renk | İkon düğmesi `aria-label="Add item"`, SVG `aria-hidden`; `arnRippleColor` `--arn-primary`'den `color-mix` |
| Tablolar | Inputs `expectApiMatchesComponent(ArnRippleDirective, …)`; CSS tokens `tokenMismatches(… '--arn-ripple-')` + varsayılanlar `theme.css` metninde |
| Bağlantı | "Turning it on" → `/configuration`; "Accessibility" bölümü → `/accessibility` (spec bölüme bağlı arar) |

### Installation (`/installation`)

Bölümler: `requirements`, `browsers`, `install`, `theme`, `first-component`, `frameworks`, `global-styles`, `configuration`, `imports`. Örnek yok, 19 kod bloğu (shell `shellscript`; `angular.json` parçaları `typescript`: Shiki'de JSON dili yüklü değil). "Browser support" (`browsers`): `BROWSER_SUPPORT` (`installation.data.ts`) listesi, `light-dark()` (Chrome, Edge, Safari) ve `:has()` (Firefox 121, input-group) gerekçesi ve "fallback yok" cümlesi; spec sürümleri karar maddelerindekilere sabitler (arn-ui-library decisions 2026-11 "Tarayıcı tabanı", 2026-12 "Firefox 121").

| Konu | Karar |
|---|---|
| Durum notu | `h1`'in ardından `<p class="docs-note" role="note">` "Not on npm yet … 0.1.0"; Overview'a dokunulmadı; ikisi 0.1.0'da (ROADMAP Faz 5, iki madde). `.docs-note` global: kenar + ton |
| Gereksinimler | `installation.data.ts` `projects/ui/package.json`'ı `?source` ile alır, `peerDependencies` derleme anında okunur; elle yazılmış sürüm yok |
| Adımlar | Yalnız Verdaccio çalıştırmalarında denenenler (`local-package-test.md` 2.-7.); `angular.json` `styles` ve başka paket yöneticileri yazılmadı |
| Entry point'ler | `IMPORT_CODE`'daki on yol (`@arn-ng/ui/theme` dahil) + `theme.css`; kök boş, iç yollar çözülmez. `projects/ui/README.md` tablosu aynı liste (`readme.spec.ts`) |
| İlk bileşen | `first-component` (theme'den sonra, frameworks'ten önce): `first-component/greeting.{ts,html}` gerçek dosyalar, `?source` → `GREETING_TS` / `GREETING_HTML`; App değişikliği iki parça (`APP_TS_IMPORT`, `APP_TS_IMPORTS`; tam dosya değil: yapıştırılırsa `title` gider) + `APP_HTML_CHANGE`. Cümleler: framework / reset kullanana "Do the next section first" (`/installation#frameworks`), `provideArn()` gerekmez (`/configuration#component-defaults`), `ng new` başlangıç sayfası koyu temada `class="light"`. `greeting.ts` `app-` önekli: `eslint.config.mjs`'te yalnız o dosyaya override. `#ref` `ArnInput` örneğini verir, değer `(input)` olayından okunur (decisions 2026-12 "Başlangıç dokümanı") |
| README kilidi | `projects/ui/README.md` (npm sayfası) kod blokları `readme.spec.ts` ile Installation sabitlerine kilitli: install, `PLAIN_RECIPE`, `GREETING_*`, `APP_*`, peer'ler, tarayıcılar, entry point'ler, framework uyarısı, yalnız `github.com/irfanKeles/arn-ng/` URL'leri |
| Bağlantı | "Provide the configuration" → `/configuration`; aynı bölümde CSP notu (preset `<style>`'ı `CSP_NONCE` / `ngCspNonce` alır) → `/theming#preset` |
| Cascade katmanları | Tarifler tek kaynak `css-layers.data.ts` (`CSS_RECIPES`: plain, Tailwind v3 / v4, Bootstrap 5, kendi reset'i; `PANE_CODE`, `ANGULAR_JSON_*`, `LAYERS_CODE`, `HOOKS_CODE`); "Add the theme" plain tarifi gösterir ve `cdk-overlay`'in nedenini, kapatma seçeneği olmadığını yazar; `frameworks` diğer dört tarif, TW notları (`@layer properties`, token'ı `base`'e yazma), ölçülmeyenler, overlay pane (TS bloğu `!block` / `block!`, CSS bloğu iki sınıflı kural), font / cursor farkı; `global-styles` `angular.json` taşıma ve 9 özellik. `css-layers.data.spec.ts` sırayı (reset → `cdk-overlay` → `arn` → utility'ler) ve `theme.css` bildirimini kilitler. Her tarif lab'da birebir derlenip ölçüldü (decisions 2026-12 "Cascade katmanları") |

### Configuration (`/configuration`)

Bölümler: `precedence`, `global`, `sections`, `runtime`, `component-defaults`, `own-code`, `locale-and-messages`, `direction`. Kaynak kod (`config.types.ts`, `config.defaults.ts`, `config.directive.ts`, `config.service.ts`) ve [config.md](../../arn-ui-library/components/config.md), [config-defaults.md](../../arn-ui-library/components/config-defaults.md), [config-messages.md](../../arn-ui-library/components/config-messages.md), [config-direction.md](../../arn-ui-library/components/config-direction.md), [locales.md](../../arn-ui-library/components/locales.md). Site yapısındaki ([../SKILL.md](../SKILL.md)) "RTL ve i18n" başlığı bu sayfanın iki bölümüdür.

| Konu | Karar |
|---|---|
| Alan tablosu | `configuration.api.ts`: `Record<keyof ArnConfig, Omit<DocsApiInput, 'name'>>` → `CONFIG_PROPERTIES`, `properties` tablosu. Alan eklenince derleme kırılır. Spec: `apiMismatches(ArnConfigDirective, …)` (dokuz girdi = dokuz alan); sabit varsayılanlar taze servisten okunanla aynı. `applyToDocument` kök seçeneğidir, tabloda değil metinde ve kodda |
| Servis tablosu | `CONFIG_SERVICE_METHODS` (`methods`). Spec prototipi karşılaştırır: fazlalık yalnız bilinen `private` (`writeToDocument`); yeni public metot belgelenene kadar düşer |
| Tuzak | Density / colorScheme / direction CSS ile çalışır: `applyToDocument` ya da bölüm olmadan görsel etki yok; `<html lang>` yazılmaz |
| Dil örneği | `locale.example`: `injectArnConfig()` → `locale()`, `messages().common` (ok, cancel, confirm), `datePicker.monthNames` / `dayNamesShort`. Başlıktaki Language Türkçe'ye geçince anında değişir (docs-site.md §7'deki boşluk kapandı) |
| Bölüm örneği | `sections.example` önceki örneğin bileşenini üç yerde kullanır (bölümün içinde okumak için bileşen gerekir; TS sekmesi bunu söyler): uygulama, yalnız `locale="de-DE"` (adlar Almanca, metinler UYGULAMANINKİ), `locale="tr-TR"` + `ARN_MESSAGES_TR` (her zaman Türkçe) |
| Bileşen varsayılanları | `component-defaults`: öncelik tablosu `DEFAULTS_PRECEDENCE`; `defaults.example` ("Without defaults" / bölüm `[defaults]`), input'ta `size` ve `variant` birlikte; kök kodu `DEFAULTS_CODE` örneğin `EXAMPLE_DEFAULTS` sabitinden üretilir (tek kaynak); iç içe risk, input-group, geri alma yok, kapsam dışı girdiler paragrafları. `round` yerine token: canlı örnek yalnız container'da (`pill.example`, `.pills { --arn-button-radius: var(--arn-radius-full) }`); `:root` tarifi yalnız kod bloğu (`PILL_ROOT_CODE`), spec `:root`'a token yazılmadığını ve kabuk düğmelerinin yarıçapının değişmediğini sınar |
| Tema | `provideArnTheme` burada anlatılmaz, `/theming#preset`'e bağlanır: Precedence'ta "CSS ya da TypeScript" cümlesi; `global`'da `.docs-config-theme` paragrafı + `THEME_CODE` (`provideArn` davranış, `provideArnTheme` görünüm, yan yana); "Round buttons" yanında `PILL_PRESET` kodu, spec preset'i uygulayıp `--arn-button-radius` = `--arn-radius-full`'u ve kaldırılınca boşalmasını sınar |
| Bağlantılar | `/installation`, `/ripple`, `/theming`, `/theming#preset`; `/accessibility`'ye bağlantı yok (sayfa sonradan geldi, eklenmedi) |

### Theming (`/theming`)

Bölümler: `theme-file`, `color-tokens`, `dark-mode`, `sizes`, `density`, `overriding`, `preset`, `layers`, `hooks`. Kaynak `theme.css`, [tokens.md](../../arn-ui-library/components/tokens.md), [tokens-sizes.md](../../arn-ui-library/components/tokens-sizes.md). Site yapısındaki ([../SKILL.md](../SKILL.md)) "Yoğunluk" başlığı bu sayfanın bölümüdür.

| Konu | Karar |
|---|---|
| Tablolar | `theming.tokens.ts`: yedi grup (palet, anlamlı renk, radius, tipografi, boşluk ve çizgi, kontrol boyutları, density), her biri kendi başlığıyla (`docs-token-table`'a `caption` girdisi; varsayılan "CSS tokens", Ripple değişmedi). Palet / radius / tipografi / boşluk "The theme file"da: altı bölümde yerleri yoktu, belgesiz bırakılmadı |
| Doğrulama | Her grup `tokenMismatches(rows, scan, inScope)`; kapsamlar `:root`'u böler (renk = başka grubun ve sayfanın kapsamadığı her şey). Varsayılanlar boşluğu sadeleştirilmiş `theme.css` metninde `<ad>: <değer>;` (font yığınları çok satırlı) |
| Dark mode örneği | İki bölüm, `colorScheme="light"` ve `"dark"`; her biri kendini token'larla boyar (tema boyamaz), anlamlı renk kutucukları |
| Sizes örneği | Sahte bileşen YOK: her boyut için host formülüyle boyutlanan kesik kenarlı kutu ve `ResizeObserver` ile ölçülen gerçek yükseklik (`ngAfterViewInit` + `DestroyRef`; `afterNextRender` yok). `box-sizing: border-box` (yoksa kenarlık 2px ekliyordu; host kod örneğinde de var: Faz 4 kenarlıklı bileşen notu) |
| Density örneği | Önceki örneğin bileşeni `density="comfortable"` ve `"compact"` bölümlerinde; ölçü canlı, başlıktaki Density de anında yansır |
| Preset örneği | "TypeScript preset" bölümü: `PRESET_CODE` (`app.config.ts`) + alan listesi + denetim cümlesi + `/installation#configuration`. `preset.example`: marka (`semantic.primary` çifti), extend (`brand.accent` + `{brand.accent}` ile badge) ve `zIndex.overlay: 1200` üç parça; `aria-pressed` düğmesi `createEnvironmentInjector([provideArnTheme(PRESET)])` kurar / yok eder, `DestroyRef` sayfadan çıkınca da yok eder; `--arn-z-overlay` okunup gösterilir ([theme-preset.md](../../arn-ui-library/components/theme-preset.md)) |
| Override örneği | `.brand` `--arn-primary` ve `--arn-radius`'ı ezer (`!important` / `::ng-deep` yok; spec CSS metninde arar). Tuzak görünür: `calc(var(--arn-radius) * 0.8)` izler, `--arn-radius-md` izlemez |
| Katmanlar | Import kodu Installation'ın plain tarifiyle başlar (`PLAIN_RECIPE`); "Cascade layers" katman adları, katman dışı üç kural ve nedeni (`LAYERS_CODE`), `/installation#frameworks` bağlantısı; Dark mode ve Density katman dışı notu; "Overriding tokens" katmansız override'ın sıradan bağımsız kazandığını yazar |
| Stil kancaları | `data-severity` / `data-variant` / `data-size` sözleşmesi; grup boyutu içteki input / düğmeye geçmez (spec: grup `lg`, içteki `md`), gruptaki input `.arn-input-group[data-size='lg'] > .arn-input` ile seçilir; `HOOKS_CODE` spec'te gerçek button / input / grup üzerinde uygulanıp ölçülür |
| Bağlantılar | `/configuration`, `/installation`; "Sizes" → `/accessibility` (spec bölüme bağlı arar); Configuration ve Installation'dan Theming'e |

### Accessibility (`/accessibility`)

Bölümler: `must-meet`, `target-size`, `focus-ring`, `reduced-motion`, `rtl`, `testing`, `known-limits`. Kaynak [rules/forms-a11y.md](../../arn-ui-library/rules/forms-a11y.md) ve [rules/quality.md](../../arn-ui-library/rules/quality.md), [tokens-sizes.md](../../arn-ui-library/components/tokens-sizes.md) (SC 2.5.8), [ripple.md](../../arn-ui-library/components/ripple.md) §5, `projects/ui/testing/a11y.ts`. Örnek yok, beş kod bloğu.

| Konu | Karar |
|---|---|
| Dil | "Garanti" değil kural: başta `role="note"` "No components yet … These are rules"; başlık "What every component must meet". Henüz olmayan bileşenler "must" / "will" ile anlatılır, şimdiki zamanla değil; bugün olan yalnız doğrulananla ("What exists today already does"). Testing metni gerçek kapsamı söyler (kütüphanede axe: config, overlay, ripple; docs: 17 sayfa/örnek spec'i + kabuk dört modda; klavye/odak testleri: overlay, kod sekmeleri, çekmece). Kontrast başka kütüphaneyle değil WCAG'le kıyaslanır. Spec metinde "guarantee" ve "shadcn" geçmediğini sınar |
| Sayılar | Yalnız doğrulananlar: 24px (`--arn-control-min-size: 1.5rem`), 3px (`--arn-ring-width`), halka ≈4.7:1 açık / ≈4.2:1 koyu. `RING_CONTRAST` sayfa bileşeninde; spec çözülmüş token'lardan (`projects/ui/testing/contrast.ts`) yeniden hesaplar ve metinde arar |
| Token'lar | Tablo YOK (kapsam değişmezi iki sayfada belgelemeyi yasaklar); `/theming`'e bağlanır. Spec `docs-token-table` / `docs-api-table` olmadığını sınar |
| axe örneği | Kütüphanenin iç test yardımcısı; kod yorumu paketin parçası olmadığını söyler |
| Known limits | axe sorunların yalnız bir kısmı; gerçek ekran okuyucu testi yok (aramanın sonuç duyurusu dahil, 3d); test çalıştırıcısı gerçek tuşla kaydırmayı sınayamaz (sayfa metni çalıştırıcıyı adlandırmaz); ripple klavyede dalga çizmez (karar) |
| Bağlantılar | `/ripple`, `/configuration`, `/theming`; Theming (Sizes) ve Ripple (Accessibility) buraya bağlanır |

**Token kapsamı değişmezi** (`pages/token-coverage.spec.ts`): `:root`'taki her `--arn-*` bir sayfanın Styling tablosunda ya da açık izin listesinde (nerede belgelendiği notuyla) olmalı; token tek sayfada belgelenir; listedeki her ad temada var ve hiçbir sayfada yok. Bugün listede yalnız `--arn-z-*` (Overlay sayfası gelene kadar, tokens.md §3). Yeni sayfanın tabloları `DOCUMENTED`'a eklenir.

### axe ile bulunan kusur (Ripple)

`.docs-lead` içindeki satır içi kod rozeti açık temada `--arn-muted` üstünde ≈4.3:1 idi; rozet artık `--arn-foreground` taşır ([docs-site.md](docs-site.md) §3).

## 3. Token'lar

Yok. Örnek CSS'leri yalnız `--arn-*` kullanır.

## 4. Override rehberi

Yok (uygulama).

## 5. Davranış ve a11y

Her sayfa: tek `h1`, bölümler `docs-section` (`h2`), iç bağlantılar `routerLink`. Örnek içi başlıklar `h3` ve bölümler `aria-labelledby` (sections örneği). Tablolar ve örnek bloğu kendi a11y'lerini taşır ([docs-site-toc-api.md](docs-site-toc-api.md), [docs-site-examples.md](docs-site-examples.md)).

## 6. Form uyumu

Yok. Ripple `config` örneğinde yerel onay kutusu (etiketli).

## 7. Kısıtlar ve kararlar

- Sayfa metni yalnız koddan doğrulanan iddiaları taşır (ör. "kök entry point boş": `public-api.ts`; "provideArn'sız varsayılan": `ARN_ROOT_CONFIG` `optional`).
- **Bundle (prod, Angular 19 ile ölçüldü; yeniden ölçülmedi):** Ripple ile initial 252.54 → 259.19 kB (ortak bağımlılıklar initial parçalara ayrıldı; sayfa kodu, örnek metni, Shiki initial'da yok). Installation +0.37 kB (`main` nav, `styles` `.docs-note`). Configuration ile 259.56 → 259.90 kB ham (73.23 → 72.96 kB aktarım): esbuild ortak parçaları yeniden böldü (iki parça birleşti, 294 B yeni parça, `main` −0.11); tembelde örnek bloğu ve tablolar Ripple ile Configuration'ın ortak parçasına çıktı (9.85 kB; Ripple 31.11 → 21.69 kB), Configuration 17.99 kB. Theming ile 259.90 → 260.09 kB ham (72.96 → 73.02 kB aktarım; `main` +0.11 nav, ortak parça +0.08); Theming parçası 32.83 kB ham / 7.56 kB aktarım. Accessibility ile 260.09 → 260.40 kB ham (73.02 → 73.08 kB aktarım; `main` +0.14 nav, ortak parça +0.17); Accessibility parçası 8.49 kB. `docs-highlight` ilk "Show code"da (677.55 kB ham / 87.69 kB aktarım); örnek kartıyla birlikte ilk kod seçeneği basılınca yüklenir (2026-11, Angular 22 ile 678.33 kB ham / 87.64 kB aktarım).

## 8. Testler

| Spec | Kapsam |
|---|---|
| `pages/ripple/ripple-page.component.spec.ts` | `h1`, sayfa sınıfı, bölüm sırası, iç bağlantılar + `/configuration` + Accessibility bölümünde `/accessibility`, tuzak metni, dört örnek × HTML / TS / CSS, `position: relative`, API / token / varsayılan eşleşmesi, tablo başlıkları, axe dört mod |
| `pages/ripple/examples/*.example.spec.ts` | basic: ad, konum, basışta dalga, klavyede yok; config: bölüm açık / kapalı; color: verilen renk; centered: `aria-label`, merkez, compact ≥24px; axe dört mod |
| `pages/installation/installation-page.component.spec.ts` | `h1`, durum notu, bölüm sırası, iç bağlantılar + `/configuration`, 19 kod bloğu, peer'lar `package.json`'la, diller, Verdaccio adımları, entry point'ler, ilk bileşen (bloklar, App parçaları greeting'le tutarlı, üç cümle ve bağlantılar), axe |
| `pages/installation/first-component/greeting.spec.ts`, `readme.spec.ts` | greeting: `?source` metinleri, `provideArn` olmadan render (`arn-input` / `arn-button`, `md`, `default`), yaz + tıkla → status, etiket, axe dört mod; readme: yukarıdaki "README kilidi" |
| `pages/configuration/configuration-page.component.spec.ts` | `h1`, bölüm sırası, bağlantılar (`/installation`, `/ripple`), dört öncelik seviyesi, CSS tuzağı; alanlar = `ArnConfigDirective` girdileri, varsayılanlar, servis metotları; Properties + Methods; örnekler; bileşen varsayılanları (öncelik tablosu, kod bloğu örnekle aynı, kabuk testi); axe dört mod |
| `pages/configuration/examples/{defaults,pill}.example.spec.ts` | defaults: üç parça başlıkla adlı (uygulama, varsayılanlı bölüm, içinde `size="lg"`), değerler kütüphane varsayılanından farklı, uygulama parçası uygulama boyutunu izler, bölümler varsayılanı tutar; pill: içteki her düğme tam yuvarlak, token container'da, `:root`'ta değil; axe dört mod |
| `pages/configuration/examples/locale.example.spec.ts` | İngilizce varsayılan; Türkçe'ye anında geçiş (Tamam · Vazgeç · Onayla, Ocak, Paz); yalnız `de-DE` adları değiştirir; axe |
| `pages/configuration/examples/sections.example.spec.ts` | Bölüm başlıkla adlı; üç sütun; uygulama Türkçe olunca `de-DE` metinleri miras alır, `tr-TR` sabit; axe |
| `pages/theming/theming-page.component.spec.ts` | `h1`, bölüm sırası, bağlantılar + `/configuration` + Sizes'ta `/accessibility`, beş örnek, preset bölümünün katman / entry point / CSP bağlantısı, katman metni (`arn.preset`, container kuralı), tuzak metni; yedi grup × (`tokenMismatches` + temadaki varsayılan); yedi ayrı başlık; 320px; axe dört mod |
| `pages/theming/examples/*.example.spec.ts` | sizes: beş kutu, yükseklik token'a eşit ve gösterilen, density canlı (compact md ve xs); density: iki bölüm, beş yükseklik, yazı aynı. Beklenen yükseklikler `controlHeight` (`sizes.example.testing.ts`) ile `max(1.5rem, yükseklik × density) × kök font-size`'tan hesaplanır, 16px'e bağlı sabit yok; dark-mode: `.light` / `.dark`, bölüm ve primary kutucuğu kendi şemasında, sayfa koyuyken de; override: sınıf, `!important` / `::ng-deep` yok, primary yalnız `.brand`'de, `calc` köşesi izler, `-md` izlemez; preset: uygulanmadan değişiklik yok, uygula / kaldır (renk, badge, 1000 → 1200), uygula-kaldır-uygula tek eleman, fixture destroy ve route değişiminde (`RouterTestingHarness`) kalkar, axe preset açıkken; hepsinde axe |
| `pages/token-coverage.spec.ts` | `:root`'taki her `--arn-*` bir tabloda ya da izin listesinde; tek sayfada; liste dürüst |
| `pages/accessibility/accessibility-page.component.spec.ts` | `h1`, bölüm sırası, bağlantılar (`/theming`, `/configuration`, `/ripple`); örnek ve tablo yok, beş kod bloğu; "No components yet", "guarantee" yok; halka "at least 3:1", "shadcn" yok; dört sınır; halka kontrastı temadan hesaplanır (4.7 / 4.2), 24px ve 3px temada; 320px; axe dört mod |
| Sayfa spec'leri (yedisi: bu beşi + Overview, 404) | 320px'te belge taşmaz (`expectNoPageOverflow`, varsayılan modda ayrı `it`: yardımcı yalnız LTR); axe dört mod (`A11Y_MODES`, `ArnConfigService.update`) |
| `app.component.spec.ts` (3c sonu) | Altı sayfa, 12 hedef. Düzen testi özellik tabanlı (ayrı test commit'i): sidebar `align-self: start` + `position: sticky`; `main` gövdeye, gövde kabuğun altına eşit. Yükseklik karşılaştırması kaldırıldı: uzun listede `main` sidebar'a esniyor, sonuç pencereye bağlıydı (CI #25) |
| `src/styles.spec.ts` | Rozet silik metinde `--arn-foreground`; `.docs-note` kenar + ton |
| `app.component.spec.ts` | Açık çekmece özellik tabanlı: gövde `position: relative`, sidebar `position: absolute` + `min-block-size: 100%` (computed değer `100%`); yükseklik karşılaştırması yok |

Boşluklar: gerçek `prefers-reduced-motion`, dokunmatik basış ve başlıktaki Language seçicisinin tarayıcıda örneği değiştirmesi elle sınanır (spec `ArnConfigService`'i doğrudan çağırır).

## 9. Bağlantılar

- Kod: `projects/docs/src/app/pages/`
- İlgili: [docs-site-pages.md](docs-site-pages.md), [docs-site.md](docs-site.md), [ripple.md](../../arn-ui-library/components/ripple.md), [config.md](../../arn-ui-library/components/config.md), [locales.md](../../arn-ui-library/components/locales.md)
