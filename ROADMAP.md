# @arn-ng/ui — Yol Haritası

Kurallar için `.claude/skills/arn-ui-library/SKILL.md` (doküman sitesi: `.claude/skills/arn-docs-site/SKILL.md`) dosyasına bak. Bu dosya fazları ve ilerlemeyi takip eder. Bir faz bitmeden sonrakine geçme. Yeni karar çıkarsa `.claude/skills/arn-ui-library/decisions/` altında ilgili ayın dosyasına yeni madde olarak yaz. Biten maddelerin ayrıntısı `decisions/` ve git geçmişindedir.

Teknik borç, docs backlog, doğrulama bekleyenler ve uzun maddelerin ayrıntısı: [backlog-notes.md](.claude/skills/arn-ui-library/backlog-notes.md).

## Faz 0 — Hazırlık (bitti)
- [x] npm kapsamı `@arn-ng` (`@arn` doluydu), GitHub repo + MIT `LICENSE`, kural ve yol haritası dosyaları repoda, npm 2FA ve yayın politikası duyurusu okundu

## Faz 1 — Altyapı (bitti)
- [x] Angular workspace (npm), `projects/ui` + `projects/docs`, secondary entry point yapısı, lint / format / strict TypeScript, birim test + axe yardımcısı, CI ve Dependabot, Changesets, Verdaccio ile yerel paket testi ve yayın metadata'sı

## Faz 2 — Çekirdek (`@arn-ng/ui/core`) (bitti)
- [x] Token ve tema (`theme.css`, `light-dark()`), boyut ve density, `provideArn` / `[arnConfig]` / `ArnConfigService` / `injectArnConfig`, i18n mesaj sistemi + `locales/tr` + RTL, overlay altyapısı (`ArnOverlayService`, `--arn-z-*`), `arnRipple`, token kataloğu referans dosyaları

## Faz 3 — Doküman sitesi iskeleti (bitti)
- [x] Kabuk, sidebar, "On this page", arama, örnek bloğu, API / Styling tabloları, giriş sayfaları: decisions 2026-10 (3a–3c), 2026-11 "Sidebar araması", "Zoneless provider". Kalan cila: [Docs backlog](.claude/skills/arn-ui-library/backlog-notes.md#docs-backlog)

## Faz 3.5 — Platform yükseltmesi (bitti)
- [x] Angular 19 → 22, TypeScript 6, Node `^22.22.3`: decisions 2026-11 "Platform yükseltmesi"
- [x] Builder'lar `@angular/build`, Karma + Jasmine → Vitest: decisions 2026-11 "Araç zinciri"
- [x] Angular 22.3.x ve peer `^22.3.0`: decisions 2026-12 "Angular 22.3 ve peer ^22.3.0"

## Faz 4 — İlk bileşenler (her biri "Bitti" tanımıyla)

### Ön kararlar
Her karar, yanında yazan bileşenlere başlamadan ÖNCE verilir. button bu kararların hiçbirine bağlı DEĞİL; kararlar beklerken button yapılabilir.

- [x] `--arn-input` kontrastı: decisions 2026-11 "`--arn-input` kontrastı"
- [x] Signal forms stratejisi: decisions 2026-11 "Signal Forms stratejisi"
- [x] `forms.showErrorsOn: 'submitted'` kaldırıldı: decisions 2026-11 "Signal Forms stratejisi" (3), `rules/forms-a11y.md`
- [x] Container z-index'i token, top layer yalnız açan oradaysa: decisions 2026-12 "Overlay container z-index", "Overlay top layer koşullu"
- [x] Native direktif yolu (`required` özniteliği birincil): decisions 2026-11 "arnInput ölçüm spike'ı" (3)
- [ ] Karar: formsuz bileşen-içi doğrulama ([not](.claude/skills/arn-ui-library/backlog-notes.md#not-formsuz-bileşen-içi-doğrulama))
- [x] Bileşen docs sayfası şablonu: decisions 2026-11 "Bileşen docs sayfası şablonu"
- [x] Örnek kartı: decisions 2026-11 "Örnek kartı uygulaması"
- [x] Bileşen başına varsayılan: decisions 2026-12 "Bileşen varsayılanları"
- [x] Sıra: decisions 2026-12 "Faz 4 sırası ve 0.1.0 kapsamı" (field → overlay kapanış nedeni → checkbox → Aria spike → select)

### Bileşenler ve doğrulama
- [x] button: decisions 2026-11 "ArnButton uygulaması" (element ertelendi, bkz. Ertelenenler)
- [x] badge: decisions 2026-11 "ArnBadge uygulaması", "Devre dışı link yardımcısı", "Badge docs sayfası"
- [x] input: decisions 2026-11 "ArnInput uygulaması", "Input docs sayfası"
- [x] input-group: decisions 2026-12 "ArnInputGroup uygulaması"
- [x] Docs yerleşimi: decisions 2026-12 "Docs yerleşimi"
- [x] Cascade katmanları: decisions 2026-12 "Cascade katmanları"
- [x] field: decisions 2026-12 "ArnField uygulaması"
- [x] TypeScript tema preset (`@arn-ng/ui/theme`): decisions 2026-12 "TypeScript tema preset"
- [ ] field etiket modları B (yüzen), C (çentik), D (alan içinde küçük sabit) ve gerçek autofill ölçümü (`:autofill` / `:-webkit-autofill` ayrı kural; B ve C `placeholder=" "` ister). Ayrıntı eski field maddesinde (git geçmişi) ve `components/field.md` §1
- [x] NgControl + `forms.showErrorsOn`: decisions 2026-12 "ArnField form durumu"
- [ ] `showErrorsOn: 'submitted'` tetikleyicisi: klasikte yalnız `NgForm` / `FormGroupDirective` altında ve public `submitted` getter'ı tracked değil, Signal Forms'ta karşılığı yok (ölçüm raporu §2.3, §5); ayrı karar
- [ ] `updateOn: 'blur'` / `'submit'`: `'blur'` ölçüldü (iki tetikleyici blur'da açılır, `field.form-state.spec.ts`); `'submit'` ve kullanıcıya sunulacak metin (docs) açık
- [x] select ve checkbox'ta form durumunun reaktif okunması: dört yolda field `aria-invalid`'i reaktif (`select.forms.spec.ts`, `checkbox.forms.spec.ts`)
- [x] `ɵARN_FIELD` select ve checkbox'ta yeni export gerektirmedi: kayıt `ngAfterViewInit`'te (ɵ allowlist tavanı 4/4)
- [ ] Field'da iki kontrol: ikinci kontrolü reddetmek mi, durumu kayıtlı kontrolün direktifinden okumak mı ([not](.claude/skills/arn-ui-library/backlog-notes.md#not-fieldda-iki-kontrol))
- [x] Overlay kapanış nedeni: decisions 2026-12 "Overlay kapanış nedeni"
- [ ] Overlay ve router ile ileri navigasyon: açan kabuktaysa overlay açık kalır; kapatılmalı mı ([not](.claude/skills/arn-ui-library/backlog-notes.md#not-overlay-ve-router-ile-ileri-navigasyon))
- [ ] Overlay SSR koşusu: `ArnOverlayService` ve `Location` aboneliği sunucuda hiç çalıştırılmadı (`overlay.md` "Boşluklar"). `provideArnTheme` de yalnız sahte sunucu belgesinde denendi (`@angular/platform-server` kurulu değil; `theme-preset.md` §7)
- [ ] number / date / file, Katman 1: `type`'a özel CSS aynı `arnInput`'ta ([not](.claude/skills/arn-ui-library/backlog-notes.md#not-number--date--file-katman-1))
- [ ] number, Katman 2: `arn-number-input` (önce spike) ([not](.claude/skills/arn-ui-library/backlog-notes.md#not-number-katman-2))
- [ ] Telefon / maske: 0.1.0 sonrası, ertelenmiş; şimdilik `type="tel"` + `autocomplete="tel"` ile `arnInput`
- [ ] Docs: Forms rehber sayfası (0.1.0 ÖNCESİ ZORUNLU) ([not](.claude/skills/arn-ui-library/backlog-notes.md#not-forms-rehber-sayfası))
- [x] checkbox: decisions 2026-12 "ArnCheckbox uygulaması", "Field'da satır içi kontrol"
- [x] Durum renkleri (`success` / `warning` / `info`; yalnız badge varyantı) ve bütün karışımlar `in oklab`: decisions 2026-12 "Durum renkleri", "Renk karışımı oklab"
- [x] button ve badge: renk (`severity`) ile stil (`variant`) ayrı, badge `soft`, renk token'ları iki eksende: decisions 2026-12 "Severity ve variant", "Renk token'ları iki eksende", "Sınıf girdisi yok"
- [x] input ve input-group `variant` (`outline`, `filled`), badge `indicator`: decisions 2026-12 "Input variant", "Badge indicator"
- [ ] Geliştirme modunda `arnInput`'un checkbox / radio / range / color / hidden / submit türlerinde kullanılmasına uyarı (ArnButton'daki dev-mode uyarı deseni) değerlendirilecek
- [x] Select tabanı ölçümü (Angular Aria ve CDK): decisions 2026-12 "Select tabanı: CDK"
- [x] select'ten önce, Material dialog ve native `<dialog>` içinde arn overlay: decisions 2026-12 "Overlay top layer koşullu"
- [x] select'ten önce, iç kaydırmada (tablo, kart, dialog gövdesi) panel origin'i izler: decisions 2026-12 "Overlay iç kaydırma"
- [x] dialog bileşeninden önce, popover içinden açılan modal / tooltip'e tıklamak popover'ı kapatmaz: decisions 2026-12 "İç içe overlay"
- [x] select 1a, tek seçim: decisions 2026-12 "ArnSelect API", "ArnSelect davranışı"
- [ ] select 1a için NVDA elle denemesi, birleştirmeden önce ([not](.claude/skills/arn-ui-library/backlog-notes.md#not-select))
- [ ] select 1b (`arn-input-group` içinde); input + select yan yana ayrı iş ([not](.claude/skills/arn-ui-library/backlog-notes.md#not-select))
- [ ] Select 2. PR: panelde arama (sunucuda aramaya uygun), header, footer, ok ikonu ve grup şablonu ([not](.claude/skills/arn-ui-library/backlog-notes.md#not-select))
- [ ] `arn-multi-select`: checkbox'lı, chip'li, "+N", tümünü seç ([not](.claude/skills/arn-ui-library/backlog-notes.md#not-select))
- [ ] `arn-autocomplete`: serbest metin burada, select'te yok
- [ ] Select'te virtual ve lazy virtual scroll: 0.2.0 sonrası ([not](.claude/skills/arn-ui-library/backlog-notes.md#not-select))
- [ ] dialog ([not](.claude/skills/arn-ui-library/backlog-notes.md#not-dialog))
- [ ] tooltip. Not: Esc ile kapanma, üzerine gelince içerik hover'da kalabilmeli (WCAG 1.4.13), `role="tooltip"` ve tetikleyicide `aria-describedby`. Overlay katmanı bunları bilerek yapmaz, bileşenin işidir
- [ ] Tüketici uyumluluk testi: en güncel Angular ve peer aralığındaki diğer majörler ([not](.claude/skills/arn-ui-library/backlog-notes.md#not-tüketici-uyumluluk-testi))
- [x] Çoklu tarayıcı testi (Chromium, Firefox, WebKit): decisions 2026-11 "Çok tarayıcılı test"; CI doğrulaması [Teknik backlog](.claude/skills/arn-ui-library/backlog-notes.md#teknik-backlog)

## Faz 5 — İlk yayın
- [ ] 0.1.0 kapsamı: button, badge, input, input-group, field, checkbox, select, dialog. Hız değil sağlamlık hedef; ilk kullanıcı sahibi, sonra az sayıda tester.
- [x] README, kurulum rehberi: decisions 2026-12 "Başlangıç dokümanı"
- [ ] `projects/ui/README.md` Tailwind / Bootstrap / reset tarifi npm sayfasında okunabilir olsun: bugün repo içi yol (`css-layers.data.ts`) ve `npm run serve:docs`'a gönderiyor, npm okuyucusu repo açmadan tarifi göremiyor
- [ ] README durum satırı 0.1.0'da: "Not published yet" ifadesi `projects/ui/README.md`, kök `README.md` ve Overview'dan yayında kaldırılacak (`readme.spec.ts` ve Overview spec'i birlikte güncellenir)
- [ ] 0.1.0 öncesi zorunlu: `color-mix()` içinde `light-dark()` Chrome 123 ve Safari 17.5'te ([doğrulama bekleyenler](.claude/skills/arn-ui-library/backlog-notes.md#doğrulama-bekleyenler))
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
Maddeler: [backlog-notes.md "Docs backlog"](.claude/skills/arn-ui-library/backlog-notes.md#docs-backlog).

## Teknik backlog
Maddeler: [backlog-notes.md "Teknik backlog"](.claude/skills/arn-ui-library/backlog-notes.md#teknik-backlog).

## Doğrulama bekleyenler
Maddeler: [backlog-notes.md "Doğrulama bekleyenler"](.claude/skills/arn-ui-library/backlog-notes.md#doğrulama-bekleyenler).

## Ertelenenler
- `<arn-button>` elemanı (0.1.0'da yok; yalnız `button[arnButton]`, `a[arnButton]`). Gerekçe: decisions 2026-11 "ArnButton yalnız attribute yüzü" (2). Yeniden değerlendirme koşulu: somut tüketici ihtiyacı ve iletilen öznitelik listesinin testle kilitlenmesi. Gelirse sınıf adı ayrı karar
- `ArnBadge` sonda spinner (`loading` yalnız başta spinner gösterir; sonda konum 0.1.0 sonrasına ertelendi). Yeniden değerlendirme koşulu: somut ihtiyaç; konum girdisi ve "başlangıç ikonu" sınırıyla birlikte ele alınır (decisions 2026-11 "ArnBadge uygulaması" (10))

## Açık kararlar
- `chart-*` ve `sidebar-*` token'ları: şimdilik yok, ihtiyaç duyan ilk bileşenle karar verilecek
- `ArnConfigService` ile verilen bir alanı "varsayılana dön" diye silme yolu (reset) yok; ilk ihtiyaçta karar ver. `setDefaults` da yalnız birleştirir (decisions 2026-12 "Bileşen varsayılanları" (9); docs Configuration "Component defaults").
