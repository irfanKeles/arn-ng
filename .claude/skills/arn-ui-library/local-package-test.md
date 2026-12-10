# Yerel paket testi (Verdaccio)

`@arn-ng/ui`'yi gerçek npm'e dokunmadan yerel bir registry'ye yayınlayıp repo dışındaki bir Angular uygulamasında kurup derler. Ne zaman: `exports`, entry point veya `projects/ui/package.json` değişince ve her yayından önce. Komutlar PowerShell içindir.

## Güvenlik kuralları (pazarlıksız)

- Gerçek registry'ye ASLA yayın yapılmaz. `npm login` / `npm adduser` çalıştırılmaz.
- Kullanıcı `~/.npmrc`'sine ve repoya `.npmrc` yazılmaz. npm ayarı yalnızca geçici dosyadan, `$env:npm_config_userconfig` ile verilir (ortam değişkeni o oturumda yaşar).
- Geçici `npmrc` scope'u yerel adrese bağlar: `@arn-ng:registry=http://127.0.0.1:4873/`. Scoped pakette bu ayar `--registry` bayrağından ÖNCELİKLİDİR; yayından önce `npm config get "@arn-ng:registry"` yerel adresi göstermiyorsa dur.
- Sürüm yalnızca `dist/ui` kopyasında değiştirilir (`0.0.0-local.<n>`, `--tag local`). `projects/ui/package.json` sürümüne dokunulmaz.
- Verdaccio'da uplink/proxy tanımlanmaz, yalnızca `127.0.0.1` dinler.

## Adımlar

Her yeni PowerShell oturumunda önce:

```powershell
$root = Join-Path $env:TEMP 'arn-ng-pkgtest'      # repo dışı; hepsi burada, sonda silinir
$reg  = 'http://127.0.0.1:4873/'
$env:npm_config_userconfig = "$root\npmrc"
$env:npm_config_cache      = "$root\npm-cache"
```

1. **Geçici dosyalar**
   - `$root\npmrc`: iki satır → `@arn-ng:registry=http://127.0.0.1:4873/` ve `//127.0.0.1:4873/:_authToken=local-dummy-token` (npm yayın için bir token ister; sahte token Verdaccio'da anonim sayılır).
   - `$root\verdaccio\config.yaml`: `storage: ./storage`; `auth.htpasswd` → `file: ./htpasswd`, `max_users: -1`; `packages` → `'@arn-ng/*'` için `access: $all`, `publish: $anonymous`, `unpublish: $anonymous`. Başka paket kuralı ve uplink yok.
2. **Verdaccio** (repoya bağımlılık eklenmez; ayrı terminalde açık kalır)
   ```powershell
   npm install --prefix "$root\verdaccio" verdaccio@6
   Set-Location "$root\verdaccio"
   node .\node_modules\verdaccio\bin\verdaccio --config .\config.yaml --listen 127.0.0.1:4873
   ```
3. **Paketle ve yayınla** (repo kökünden)
   ```powershell
   npm run build:ui
   Copy-Item -Recurse dist/ui "$root\pkg"; Set-Location "$root\pkg"
   npm pkg set version=0.0.0-local.1
   npm pack --dry-run                      # dosya listesi: LICENSE, README.md, package.json, theme.css, fesm2022/, types/arn-ng-ui-*.d.ts (iç package.json'lar girmez)
   npm config get "@arn-ng:registry"       # $reg olmalı, değilse DUR
   npm publish --registry $reg --tag local
   ```
4. **Tüketici**
   ```powershell
   Set-Location $root
   npx -y @angular/cli@22 new consumer --skip-git --skip-tests --style=css --ssr=false --package-manager=npm   # peer aralığındaki majör (şu an 22; @angular/core ^22.2.5)
   Set-Location consumer
   npm install @arn-ng/ui@0.0.0-local.1    # CDK peer olarak kendiliğinden kurulur; elle verme
   npm ls @angular/cdk                      # peer'ın kurulduğunu gör (tuzaklara bak)
   ```
   Kök bileşen dosyasında (`src/app/` altında) sınanacak entry point'leri import et, bileşenleri `imports`'a ekleyip şablonda kullan, `src/styles.css`'e `@import '@arn-ng/ui/theme.css';` ekle, sonra `npx ng build` (çıktıdaki `styles-*.css` içinde `--arn-background` olmalı). Tiplerin gerçekten denetlendiğini görmek için bir input'a bilerek yanlış tip ver; build düşmeli.
5. **Temizlik**
   - Verdaccio'yu durdur (Ctrl+C veya `Stop-Process -Id (Get-NetTCPConnection -LocalPort 4873 -State Listen).OwningProcess`).
   - `Remove-Item -Recurse -Force $root` (önce `$root`'un doğru klasör olduğuna bak).
   - Doğrula: `git status` temiz, `Test-Path ~\.npmrc` ve repo `.npmrc` beklenen durumda, `npm config get "@arn-ng:registry"` → `undefined`.

## Bilinen tuzaklar

- Geçici `npmrc` etkinken `npm view @arn-ng/ui --registry https://registry.npmjs.org/` de Verdaccio'ya gider. Gerçek npm'i kontrol etmek için: `Invoke-WebRequest https://registry.npmjs.org/@arn-ng%2fui` (yayından önce 404 beklenir).
- Boş registry'de ilk yayın `--tag local` verilse bile `latest` etiketini de alır; yalnızca yerelde olduğu için önemsiz.
- Kurulum `ERESOLVE` verirse peer aralığı tüketicinin Angular majörünü kapsamıyordur ya da üstten açık bırakılmıştır (`>=19.0.0` iken npm CDK 22'yi seçmişti; dördüncü çalıştırma). Aralık yalnız test edilmiş majörleri taşır ([rules/architecture.md](rules/architecture.md)).
- `dist/ui` içindeki iç `package.json`'lar (`core/package.json`, `locales/tr/package.json`) tarball'a GİRMEZ (ng-packagr `.npmignore`); yalnız workspace içi çözümleme içindir. Tüketici `exports`'tan çözer. Tipler ng-packagr 22'de `types/arn-ng-ui-*.d.ts` altında toplanır.
- Tüketici projede `npm ls`'e `--depth=0` verme: CDK peer olarak kendiliğinden kurulur ama tüketicinin `package.json`'ında olmadığı için üst düzeyde listelenmez. Görmek için `npm ls @angular/cdk`.
- Henüz export'u olmayan entry point yalnızca "import çözülüyor"u kanıtlar. Bileşen derlemesi/linklemesi gerçek bir bileşenle sınanır.

## İlk çalıştırma (2026-10)

`core` ve `button` boşken, geçici bir `probe-tmp` entry point'i (tek standalone bileşen) ile yapıldı; sonra silindi. Kanıtlanan: tarball kurulumu, Angular 19.2 ile peer çözümü, `@arn-ng/ui`, `/core`, `/button` import çözümlemesi (tip + bundler), partial-Ivy bileşenin tüketicide linklenip derlenmesi, input tip denetimi, `LICENSE` ve metadata'nın tarball'da olması. Kanıtlanmayan: gerçek bileşen davranışı, `@angular/cdk` peer'ı, en güncel Angular, SSR, çalışma zamanı.

## İkinci çalıştırma (2026-10, tema)

`exports`'a `./theme.css` eklenince yapıldı. Kanıtlanan: `theme.css` tarball'da (16 dosya), tüketicide CSS `@import '@arn-ng/ui/theme.css'` çözülüyor ve `ng build` çıktısına `light-dark()` bozulmadan giriyor. Denenmeyen: `angular.json` `styles` dizisinden ekleme.

## Üçüncü çalıştırma (2026-10, `provideArn` ve ayar sistemi)

`@arn-ng/ui/core` ilk gerçek export'larını alınca yapıldı (27 dosya). Kanıtlanan: tüketicide `provideArn`, `ArnConfigService`, `ArnConfigDirective`, `injectArnConfig`, `ArnConfig`, `ArnSize` `@arn-ng/ui/core`'dan çözülüyor; partial-Ivy direktif (`<div arnConfig density="compact" [size]="'lg'">`) linklenip derleniyor ve koda giriyor; tipler denetleniyor (`provideArn({ size: 'huge' })` → TS2322, şablonda `density="dense"` → NG2, ikisinde de build düştü). Kanıtlanmayan: çalışma zamanı davranışı (tarayıcıda açılmadı), SSR, en güncel Angular.

## Dördüncü çalıştırma (2026-10, `locales/tr`, CDK peer'ı, RTL)

Yeni entry point (`@arn-ng/ui/locales/tr`) ve `@angular/cdk` peer'ı eklenince yapıldı (34 dosya, sürüm `0.0.0-local.4`). Kanıtlanan: `exports["./locales/tr"]` tarball'da; tüketicide (Angular 19.2.25 + CDK 19.2.19) `import { ARN_MESSAGES_TR } from '@arn-ng/ui/locales/tr'` ve `provideArn({ locale: 'tr-TR', messages: ARN_MESSAGES_TR })` ile `ng build` geçiyor, çıktı JS'inde "Vazgeç" var; `<div arnConfig direction="rtl">` derleniyor, `inject(Directionality)` `@angular/cdk/bidi`'den çözülüyor; çıktı CSS'inde `.arn-rtl-mirror:dir(rtl){scale:-1 1}` var. Build'i düşürenler (üçü de denendi): `@arn-ng/ui/locales/xx` ve `@arn-ng/ui/locales` (TS2307 + "Could not resolve"), `messages: { common: { okay: 'x' } }` (TS2353). Bulgu: CDK sürümü verilmeden kurulum `ERESOLVE` (tuzaklara ve ROADMAP açık kararlarına yazıldı). Kanıtlanmayan: çalışma zamanı davranışı (tarayıcıda açılmadı), SSR, en güncel Angular / CDK 20+.

## Beşinci çalıştırma (2026-10, daraltılmış peer aralığı)

Peer'lar `>=19.0.0` → `^19.0.0` olunca yapıldı (sürüm `0.0.0-local.5`). Kanıtlanan: Angular 19.2.25 tüketicide CDK elle kurulmadan yalnız `npm install @arn-ng/ui@0.0.0-local.5` `ERESOLVE` vermeden bitiyor ve `@angular/cdk@19.2.19`'u kendiliğinden kuruyor; dördüncü çalıştırmadaki aynı tüketici koduyla `ng build` geçiyor (JS'te "Vazgeç", CSS'te `.arn-rtl-mirror`). Kanıtlanmayan: Angular 20+ tüketici (aralık dışında, kurulum reddedilmeli; Faz 4 uyumluluk testinde bakılacak), çalışma zamanı, SSR.

## Altıncı çalıştırma (2026-10, overlay altyapısı)

`@arn-ng/ui/core` public API'sine `ArnOverlayService`, `ArnOverlayRef` ve overlay tipleri eklenince yapıldı (40 dosya, sürüm `0.0.0-local.6`). Kanıtlanan: Angular 19.2.25 tüketicide yalnız `npm install @arn-ng/ui@0.0.0-local.6` kurulumu bitiriyor (CDK 19.2.19 kendiliğinden); bir bileşende `ArnOverlayService.open()` ile şablondan popover açıp `ArnOverlayRef.close('done')` ve `await`'lenen `closed` kullanan kodla `ng build` geçiyor (`@angular/cdk/overlay`, `/portal`, `/a11y` tüketicide çözülüyor); çıktı CSS'inde `--arn-z-modal` ve `.arn-overlay-host.arn-overlay-host-modal`, çıktı JS'inde `arn-overlay-host` var; `layer: 'nope'` → TS2322, build düştü. Temizlik doğrulandı (geçici klasör yok, `.npmrc` yok, scope registry `undefined`, gerçek npm'de paket 404). Kanıtlanmayan: çalışma zamanı davranışı (tarayıcıda açılmadı; davranış Karma spec'lerinde), SSR, en güncel Angular / CDK 20+.

## Yedinci çalıştırma (2026-10, `@arn-ng/ui/ripple`)

Yeni entry point (`@arn-ng/ui/ripple`) eklenince yapıldı (46 dosya, sürüm `0.0.0-local.7`). `exports["./ripple"]` ng-packagr tarafından kendiliğinden üretildi, elle düzenleme gerekmedi. Kanıtlanan: Angular 19.2.25 tüketicide yalnız `npm install @arn-ng/ui@0.0.0-local.7` kurulumu bitiriyor (CDK 19.2.19 kendiliğinden); `import { ArnRippleDirective } from '@arn-ng/ui/ripple'` ve şablonda `<button arnRipple [arnRippleCentered]="true">` ile `[arnRipple]="on" arnRippleColor="…"` kullanan kodla `ng build` geçiyor (ripple'ın `@arn-ng/ui/core` import'u tüketicide çözülüyor); çıktı CSS'inde `--arn-ripple-color`, `.arn-ripple-container`, `.arn-ripple-wave`, çıktı JS'inde `arn-ripple-container` var. Build'i düşürenler (dördü de denendi): `ArnRippleDirective`'i `@arn-ng/ui/core`'dan import (TS2305), `@arn-ng/ui/ripple`'da olmayan ad (TS2305), `@arn-ng/ui/ripple/src/ripple.motion` derin import'u (TS2307 + "Could not resolve"), `[arnRippleColor]="5"` (NG2). Bulgu: tüketicinin CSS küçültücüsü `--arn-ripple-duration: 450ms`'yi `.45s` yapıyor; directive `ms` ve `s`'yi (baştaki sıfırsız da) ayrıştırdığı için sorun değil, spec bunu sabitler. Temizlik doğrulandı (geçici klasör yok, `.npmrc` yok, scope registry `undefined`, gerçek npm'de paket 404). Kanıtlanmayan: çalışma zamanı davranışı (tarayıcıda açılmadı; davranış Karma spec'lerinde), SSR, en güncel Angular / CDK 20+.

## Sekizinci çalıştırma (2026-11, Angular 22)

Peer'lar `^19.0.0` → `^22.0.0` olunca yapıldı (Verdaccio 6.11.2, sürüm `0.0.0-local.8`). Tarball 17 dosya: ng-packagr 22 tipleri `types/` altında topluyor, entry point klasörleri (iç `package.json`'lar) girmiyor, `exports` beş entry point'i doğru gösteriyor. Kanıtlanan: Angular 22.2.6 tüketicide yalnız `npm install @arn-ng/ui@0.0.0-local.8` `ERESOLVE` vermeden bitiyor ve `@angular/cdk@22.2.7`'yi peer olarak kendiliğinden kuruyor; `provideArn` + `ARN_MESSAGES_TR`, RTL `[arnConfig]`, `arnRipple` ve `ArnOverlayService.open()` / `close()` kullanan kodla `ng build` geçiyor; çıktıda `usePopover:!1` var. Build'i düşürenler (beşi de denendi): `layer: 'nope'`, `size: 'huge'` ve `density="dense"` (TS2322), derin import (TS2307), ripple'ı `@arn-ng/ui/core`'dan import (TS2305). Temizlik doğrulandı, gerçek npm'de paket 404. Çalışma zamanı davranışı ve SSR bu çalıştırmada raporlanmadı.

## Dokuzuncu çalıştırma (2026-11, `@arn-ng/ui/button`)

İlk bileşen (`ArnButton`) ve `@arn-ng/ui/core`'un `ɵdevWarn` export'u gelince yapıldı (Verdaccio 6.11.3, sürüm `0.0.0-local.9`, 18 dosya; `fesm2022/arn-ng-ui-button.mjs` ve `types/arn-ng-ui-button.d.ts` var, test yardımcıları (`testing/pointer.ts`, `contrast.ts`, `a11y.ts`) yok). Kanıtlanan: Angular 22.3.0 tüketicide yalnız `npm install @arn-ng/ui@0.0.0-local.9` `ERESOLVE` vermeden bitiyor ve `@angular/cdk@22.3.0`'ı peer olarak kendiliğinden kuruyor; `<button arnButton variant="destructive">`, `[variant]` signal'i (`ArnButtonVariant` tipi), `size` + `ripple`, `iconOnly round`, `<a arnButton [disabled]>`, `routerLink` ile link varyantı ve `[arnButtonBadge]` kullanan kodla `ng build` geçiyor; çıktı CSS'inde `--arn-destructive-foreground` ve `--arn-background`, çıktı JS'inde `.arn-button` kuralları (bileşen stili `ViewEncapsulation.None` ile JS'e gömülü) ve `arn-ripple-container` var. Build'i düşürenler (beşi de denendi): `variant="nope"` ve `size="huge"` (TS2322; şablon tip denetimi NG kodu yerine TS2322 verdi), `ArnButton`'ı `@arn-ng/ui/core`'dan import (TS2305), derin import `@arn-ng/ui/button/src/button` (TS2307), olmayan ad `ArnButtonDirective` (TS2305). Temizlik doğrulandı (Verdaccio durdu, geçici klasör yok, `~/.npmrc` ve repo `.npmrc` yok, scope registry `undefined`, gerçek npm'de paket 404, `projects/ui/package.json` sürümü `0.0.0`). Kanıtlanmayan: tüketicide çalışma zamanı (tarayıcıda açılmadı; davranış Vitest spec'lerinde), SSR, en güncel Angular dışındaki majörler.
## Onuncu çalıştırma (2026-11, `@arn-ng/ui/badge`)

Yeni entry point (`ArnBadge`) ve `@arn-ng/ui/core`'un `ɵdisabledLink` export'u gelince yapıldı (Verdaccio 6, sürüm `0.0.0-local.10`, 21 dosya; `fesm2022/arn-ng-ui-badge.mjs` ve `types/arn-ng-ui-badge.d.ts` var, test yardımcıları yok; `exports`: `.`, `./badge`, `./button`, `./core`, `./locales/tr`, `./ripple`, `./theme.css`, `./package.json`). Kanıtlanan: Angular 22.3.0 tüketicide yalnız `npm install @arn-ng/ui@0.0.0-local.10` `ERESOLVE` vermeden bitiyor ve `@angular/cdk@22.3.0`'ı peer olarak kuruyor. Şu kodla `ng build` geçiyor: `<arn-badge>`, `[variant]` signal'i (`ArnBadgeVariant`), `[count]` + `[max]`, `showZero`, `dot label`, `[loading]`, `<a arnBadge routerLink [disabled]>`, `href`'li link rozeti, `<button arnButton iconOnly>` içinde `<arn-badge arnButtonBadge [count]>`. Çıktıda `--arn-background` (CSS), `arn-badge-spin` ve `arn-badge-spinner-duration` (rozet stili JS'te) ve `stopImmediatePropagation` (devre dışı link yardımcısı) var. Build'i düşürenler (dördü de denendi): `variant="link"` (TS2322), `[size]` bağlama (NG8002), `ArnBadge`'i `@arn-ng/ui/core`'dan import (TS2305), derin import `@arn-ng/ui/badge/src/badge` (TS2307); import hatalarında ayrıca NG1010. Temizlik doğrulandı (Verdaccio durdu, port 4873 boş, geçici klasör yok, `~/.npmrc` ve repo `.npmrc` yok, scope registry `undefined`, gerçek npm'de paket 404, `projects/ui/package.json` sürümü `0.0.0`). Kanıtlanmayan: tüketicide çalışma zamanı (davranış Vitest spec'lerinde ve docs'ta), SSR, en güncel Angular dışındaki majörler.

## On birinci çalıştırma (2026-11, `@arn-ng/ui/input`)

Yeni entry point (`ArnInput`) ve `@angular/forms` peer'ı gelince yapıldı (Verdaccio 6.11.3, sürüm `0.0.0-local.11`, 24 dosya; `fesm2022/arn-ng-ui-input.mjs` ve `types/arn-ng-ui-input.d.ts` var, test yardımcıları yok; `exports`: `.`, `./badge`, `./button`, `./core`, `./input`, `./locales/tr`, `./ripple`, `./theme.css`, `./package.json`; peer'lar `@angular/cdk ^22.0.0`, `@angular/common` / `@angular/core` / `@angular/forms ^22.2.5`). Kanıtlanan: Angular 22.3.0 tüketicide (`ng new` `@angular/forms@22.3.0`'ı zaten kurar) yalnız `npm install @arn-ng/ui@0.0.0-local.11` `ERESOLVE` vermeden bitiyor ve `@angular/cdk@22.3.0`'ı peer olarak kuruyor. Şu kodla `ng build` geçiyor: `inputSize="sm"`, `[inputSize]` signal'i (`ArnSize`), yerel `size="20"` yanında, `type` text / email / password / search, `readonly`, `disabled`, statik içerikli `<textarea arnInput>`, dört form yolu (`[formField]` + şemada `required`, `[formControl]` + `required` + `[attr.aria-invalid]`, `formControlName`, `[(ngModel)]`), aynı şablonda `arnButton` + `<arn-badge>`. Çıktıda `--arn-input` (CSS), `.arn-input`, `arn-input-border-color-hover`, `:user-invalid` ve `field-sizing` (girdi stili JS'te) var. Build'i düşürenler (üçü de denendi): `inputSize="huge"` (TS2322), derin import `@arn-ng/ui/input/src/input` (TS2307 + NG1010), `ArnInput`'u `@arn-ng/ui/core`'dan import (TS2305 + NG1010). Düşmeyen (kütüphane dışı bulgu): `[size]="'xs'"` derleniyor; Angular varsayılan ayarda yerel DOM özelliği bağlamasının tipini denetlemiyor (spike'taki `size="20"` `TS2322`'si direktifte `size` girdisi varken ölçülmüştü). `ng new` çıkışında PowerShell stderr sarmalaması yüzünden kod 255 göründü; paketler kurulmuştu. Temizlik doğrulandı (Verdaccio durdu, port 4873 boş, geçici klasör yok, `~/.npmrc` ve repo `.npmrc` yok, scope registry `undefined`, gerçek npm'de paket 404, `projects/ui/package.json` sürümü `0.0.0`). Kanıtlanmayan: tüketicide çalışma zamanı (davranış Vitest spec'lerinde ve docs'ta), SSR, en güncel Angular dışındaki majörler.

## On ikinci çalıştırma (2026-12, `@arn-ng/ui/input-group`)

Yeni entry point (`ArnInputGroup`) gelince yapıldı (Verdaccio 6.11.4, yalnız `127.0.0.1:4873`, sürüm `0.0.0-local.12`, 27 dosya; `fesm2022/arn-ng-ui-input-group.mjs` ve `types/arn-ng-ui-input-group.d.ts` var, test yardımcıları yok; `exports`: `.`, `./badge`, `./button`, `./core`, `./input`, `./input-group`, `./locales/tr`, `./ripple`, `./theme.css`, `./package.json`; peer'lar değişmedi). Kanıtlanan: Angular 22.3.2 tüketicide yalnız `npm install @arn-ng/ui@0.0.0-local.12` `ERESOLVE` vermeden bitiyor ve `@angular/cdk@22.3.2`'yi peer olarak kuruyor. Şu kodla `ng build` geçiyor: `[size]` signal'i (`ArnSize`), `size="lg"`, baş `<svg>`, son metin addon'u (`aria-describedby`), `arnButton` ghost xs iconOnly parola düğmesi (`aria-pressed`), `@if` ile `.arn-input-group-spinner` + `aria-busy`, `[formControl]` + `required` + `[attr.aria-invalid]` `'true'` / `'false'`. Çıktı JS'inde `.arn-input-group`, `arn-input-group-spin`, `:has(>.arn-input:focus-visible)`, `background-clip:padding-box`, `.arn-input:has(+.arn-button:last-child)`, `.arn-button:first-child+.arn-input`, `setSelectionRange` ve `DOCUMENT_POSITION_FOLLOWING`; CSS'inde `--arn-background` var. Build'i düşürenler (beşi de denendi): `size="huge"` (TS2322), `[variant]` bağlama (NG8002), derin import `@arn-ng/ui/input-group/src/input-group` (TS2307 + NG1010), `ArnInputGroup`'u `@arn-ng/ui/core`'dan ve `@arn-ng/ui/input`'tan import (TS2305 + NG1010). Temizlik doğrulandı (Verdaccio durdu, port 4873 boş, geçici klasör yok, `~/.npmrc` ve repo `.npmrc` yok, scope registry `undefined`, gerçek npm'de paket 404, `projects/ui/package.json` sürümü `0.0.0`). Kanıtlanmayan: tüketicide çalışma zamanı (davranış Vitest spec'lerinde ve docs'ta), SSR, en güncel Angular dışındaki majörler.

## On üçüncü çalıştırma (2026-12, README, ilk bileşen, bildirim)

`projects/ui/README.md`, `THIRD_PARTY_NOTICES.md` (`ng-package.json` `assets`) ve `package.json` alanları değişince yapıldı (dal `docs/getting-started`; Verdaccio 6.11.4, yalnız `127.0.0.1:4873`, sürüm `0.0.0-local.13`, 28 dosya; `exports` ve peer'lar değişmedi). Tüketici `npx -y @angular/cli@22 new` → CLI 22.3.0, Angular 22.3.2; README harfiyen izlendi: `npm install @arn-ng/ui` (`latest` → `0.0.0-local.13`, `@angular/cdk@22.3.2` peer olarak geldi), kod blokları bir betikle kurulu README'den alındı (elle kopya yok): `src/styles.css:2-4` tema, `src/app/greeting.{ts,html}` (docs dosyalarıyla `cmp` aynı), `app.ts:3` import, `app.ts:6` `imports: [RouterOutlet, Greeting],`, `app.html:237` `<app-greeting />` (236. satırdaki paragrafın altına; `title` yerinde). Kanıtlanan: production `ng build` geçti (CSS'te ilk `@layer` ifadesi `@layer cdk-overlay,arn;`, ilk katmanlı bloktan önce; `--arn-background` var; JS'te `app-greeting`, `arn-input`, `arn-button`); kurulu README / LICENSE / THIRD_PARTY_NOTICES.md SHA-256'sı kaynakla aynı (`CC7A2E62…`, `17B14D4D…`, `2DE2D512…`); kurulu `package.json` ve `npm view` (description, homepage `…/tree/main/projects/ui#readme`, 12 keyword, MIT, repository + `directory`) ve registry'nin `readme`'si kaynakla aynı. Çalışma zamanı (ilk kez, Playwright Chromium, build `127.0.0.1`'de sunuldu, açık ve koyu): input `md` 36px, button `md` `default`, "Ada" + Greet → status "Hello, Ada!", sayfa hatası yok; ekran görüntüsü alındı (repoya girmedi). Zoneless: status bir sonraki karede yazılır, ilk okuma erken yapılınca boş görüldü (ölçüm hatası). Build'i düşürenler (ikisi birlikte, beklenen hata önceden yazıldı): `<button arnButton variant="huge">` ve `<input arnInput inputSize="huge">` → `TS2322` (`'ArnButtonVariant | undefined'`, `'ArnSize | undefined'`); mesajlar beklenenle aynı, kod değil: üçüncü çalıştırmada şablon tip hatası `NG2` idi, Angular 22.3 `TS2322` yazıyor. Bulgu: tema `color-scheme: light dark` yazdığı için koyu sistem temasında `ng new` başlangıç sayfasının kendi başlığı koyu zeminde okunmuyor; README ve Installation'a `class="light"` notu eklendi. `class="light"`'ın başlangıç sayfasını düzelttiği tüketicide ÖLÇÜLMEDİ; `.light` davranışı ui testlerinde kilitli. Temizlik doğrulandı (Verdaccio durdu, port 4873 boş, geçici klasör yok, `~/.npmrc` ve repo `.npmrc` yok, scope registry `undefined`, gerçek npm'de paket 404, `projects/ui/package.json` sürümü `0.0.0`). Kanıtlanmayan: npm sitesinde README'nin görünümü, Firefox / WebKit'te tüketici, SSR, pnpm / yarn, peer aralığındaki diğer Angular sürümleri.

## On dördüncü çalıştırma (2026-12, `@arn-ng/ui/field`)

Yeni entry point (`ArnField`, `ArnFieldLabel`, `ArnFieldHint`, `ArnFieldError`) ve `@arn-ng/ui/core`'un `ɵARN_FIELD` export'u gelince yapıldı (dal `feat/field`; Verdaccio 6, yalnız `127.0.0.1:4873`, sürüm `0.0.0-local.14`, 31 dosya; `fesm2022/arn-ng-ui-field.mjs` ve `types/arn-ng-ui-field.d.ts` var, test yardımcıları yok; `exports`: `.`, `./badge`, `./button`, `./core`, `./field`, `./input`, `./input-group`, `./locales/tr`, `./ripple`, `./theme.css`, `./package.json`; `exports["./field"]` ng-packagr'dan kendiliğinden, peer'lar değişmedi). Tüketici `npx -y @angular/cli@22 new` → CLI 22.3.1, Angular 22.3.3; `npm install @arn-ng/ui` `ERESOLVE` vermedi, `@angular/cdk@22.3.2` peer olarak geldi. Kanıtlanan: `ArnField` + parçalar + `ArnInput` + `ArnInputGroup` + `[formControl]` (`Validators.required`, statik `required`) + `[invalid]` + `@if` ile error / hint, OnPush bileşende production `ng build` geçti (CSS'te `@layer arn.theme,arn.components;` ve `--arn-background`; JS'te `.arn-field` kuralları, `arn-field-required`, `aria-describedby`, `MutationObserver`). Çalışma zamanı (Playwright Chromium, build `127.0.0.1`'de sunuldu, açık ve koyu): kontrol id'si `arn-field-control-1`, label `for` aynı, describedby hint; Tab ile alandan çıkınca `aria-invalid="true"`, `data-invalid`, describedby error'a geçti; Reset (`email.reset()`) → `'false'`, hint geri geldi; `*` `aria-hidden="true"`; grup içindeki input'a `for` ve hint bağlandı; gap 8px; sayfa hatası yok; ekran görüntüsü alındı (repoya girmedi). Build'i düşürenler (üçü de denendi): parçaları `@arn-ng/ui/core`'dan import (`TS2724` "Did you mean 'ɵARN_FIELD'?" + `TS2305` + `NG1010`; ɵ adı öneri olarak görünüyor), `invalid="yes"` (`TS2322`, `'boolean | undefined'`), derin import `@arn-ng/ui/field/src/field` (`TS2307` + `NG1010`). Temizlik doğrulandı (Verdaccio durdu, port 4873 boş, geçici klasör yok, `~/.npmrc` ve repo `.npmrc` yok, scope registry `undefined`, gerçek npm'de paket 404, `projects/ui/package.json` sürümü `0.0.0`). Kanıtlanmayan: Firefox / WebKit'te tüketici, SSR, ekran okuyucu, peer aralığındaki diğer Angular sürümleri.
