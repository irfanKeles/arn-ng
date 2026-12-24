# Backlog notları

Teknik borç, docs backlog, doğrulama bekleyenler ve ROADMAP maddelerinin ayrıntısı. Fazlar ve sıra: [ROADMAP.md](../../../ROADMAP.md).

- Kapanan madde ve notu aynı PR'da silinir. Kalıcı bir sonuç varsa karar günlüğüne yazılır ([decisions/README.md](decisions/README.md)).
- Her `##` / `###` başlığına ROADMAP'ten ya da bu dosyadaki bir maddeden bağlantı verilir; yoksa `npm run check:md` hata verir.
- Dosya boyut ve satır sınırından muaf; bağlantı ve başlık kontrolüne tabidir.

## Docs backlog
- [ ] `<input arnInput #x>`: `arnInput` bir `@Component` olduğu için şablon referansı input elemanını değil `ArnInput` örneğini verir, `x.value` derlenmez (TS2339). "Docs: Forms rehber sayfası" maddesine bağlı: Forms rehberi / Input sayfasında belgelenecek; çözüm tasarımı ayrı (decisions 2026-12 "Başlangıç dokümanı" (2))
- [ ] Kaynağı doğrulanamayan 32 docs çizimi (28 satır içi SVG + 4 sidebar kategori ikonu; taranan 39 çizim = paket 1 + docs 38, eşleşen 7; liste ve sayım decisions 2026-12 "Başlangıç dokümanı" (5)): kendi çizimimiz mi, bir setten mi? Kaynak bulunursa `THIRD_PARTY_NOTICES.md` repo bölümüne, bulunmazsa Lucide'den alınıp atıflanabilir. Bildirime yalnız doğrulanan girer
- [ ] Installation entry point <li> listesi IMPORT_CODE'a kilitli değil
- [ ] Çekmece açılış/kapanış animasyonu (RTL'de fiziksel translate sorunu ve prefers-reduced-motion düşünülmeli)
- [ ] Tema anahtarı / ayarlar açılır menüsü (Faz select maddesindeki gereksinim notuyla; ayarlar bugün header'da, dar ekranda çekmecede native select)
- [ ] Dar ekranda "On this page" listesi (sayfa üstünde)
- [ ] Docs Button ve Badge sayfalarında devre dışı link bölümü, tarayıcının sağ tık menüsündeki "Yeni sekmede aç" seçeneğinin engellenemediğini yazmıyor (sınır: decisions 2026-12 "Devre dışı linkte orta tık" (3); `components/button.md` §5, `components/badge.md` §5)

## Teknik backlog
- [ ] Kontrast helper'ı (`projects/ui/testing/contrast.ts`) yalnız `oklch()` okuyor; `color-mix(in oklab, …)` hesaplanan değeri `oklab()` döndüğü için ArnInput hover kenarlığı ve odak halesi 8-bit canvas pikseliyle ölçülüyor (`input.contrast.spec.ts`). `oklab()` okumak ya da karışımı oklch'de yazmak değerlendirilecek
- [ ] `ng update` 22.3.1'in opsiyonel migration'ı `use-library-builder` (`ng update @angular/cli --name use-library-builder`): kütüphane projesini `ng-packagr`'dan yeni `@angular/build:library` builder'ına taşır. Koşulmadı (dal `chore/angular-22.3`); `.d.ts` / FESM çıktısı, `check:peers`, `assets` ve Verdaccio akışı üzerindeki etkisi değerlendirilecek
- [ ] WebKit'te bir kez zaman aşımı (15 sn): `overlay.scroll.spec.ts` "popover with focus inside: scrolling a container…", tam koşuda (2026-12-24, dal `fix/overlay-scroll-top-layer`). Ardından 5 tam WebKit koşusu ve spec'in tekrarları temiz; neden bulunamadı. Tekrar ederse araştır
- [ ] Test hijyeni: `overlay.presets.spec.ts:139-149` düğme temizliği `afterEach`'e taşınmalı
- [ ] CI: Ubuntu 26 imajında `npx playwright install chromium` ve `test:ci` denemesi (24.04 imajının kaldırılma duyurusu gelirse öncelik kazanır). `--with-deps` kaldırıldı ve `timeout-minutes` 10 (`ci.yml`, 2026-12 "CI ve bağımlılık sonuçları"); apt adımı olmadığı için kalan soru yalnız Chromium'un sistem kütüphanelerinin 26 imajında bulunması.
- [ ] Kök yapılandırma yorumlarının İngilizceye çevirisi (`eslint.config.mjs`, `.github/workflows/ci.yml`, `.github/dependabot.yml`, `projects/docs/src/test-setup.ts`) ve `eslint.config.mjs` mesajlarındaki `SKILL §N` atıflarının yeni kural dosyalarına çevrilmesi (`eslint.config.mjs:25` yorumu "Vitest'e geçişi kolaylaştırmak için" dahil)
- [ ] `config-direction`: `ambientDirection`'daki CDK 19 yedek dalını kaldır (peer `^22.0.0`)
- [ ] Vitest çıktısında 9-10 (sayı koşudan koşuya değişiyor) "Pre-transform error" (`@arn-ng/ui` `./core` ve `./locales/tr` exports) uyarısı (main, 2026-11-25: `projects/ui` yolundan 3 × `./core`; `node_modules/@arn-ng/ui` yolundan 4 × `./core`, 3 × `./locales/tr`). `test:ci` çıkış kodu 0, testler geçiyor
  - 2026-12-04 ölçümü: `main` `5f3e2bc`'de de var (ui 4 × `./core`; docs 4 × `./core`, 1 × `./input`, 3 × `./locales/tr`); `feat/input-group` `ff7f043`'te ui 5 × `./core`. Yalnız `test:ci --coverage` ile çıkıyor: `--coverage` olmadan `ng test ui` / `ng test docs` koşusunda hiç yok (ölçüldü). `DEBUG=vite:*` kaydında hatalar testler bittikten sonra, test bundle'ında olmayan kaynak dosyalar yüklenirken düşüyor (ui: `*/src/public-api.ts` → `badge.ts`, `button.ts`, `input.ts`, `input-group.ts`, `ripple.directive.ts`; docs: `main.ts`'in import ettiği `app.config.ts` ve servisler). Hangi satırın hangi dosyadan geldiği mesajda yok: eşleştirme çıkarım. Nedenin `projects/ui/package.json` `exports`'unda alt girişlerin olmaması olduğu da çıkarım (aşağıdaki madde)
  - Kök neden: `node_modules/@arn-ng/ui` `projects/ui`'ya symlink (junction) ve oradaki kaynak `package.json`'un `exports`'u yalnız `./theme.css`'i açıyor; Vite ön dönüşümde `@arn-ng/ui/core` gibi alt yolları bu manifestten çözmeye çalışıp düşüyor, testler ise `dist/ui`'den (tsconfig `paths`) çözüyor. Çözüm seçenekleri (karar yok): Vite `resolve.alias` ile `dist/ui`'ye yönlendirme ya da symlink'in kaldırılması
- [ ] Gerçek SSR smoke testi (field için ayrıca: modül düzeyi id sayacı sunucuda istekler arası büyür ve hydration'da id'ler değişir; `[formField]` kaynaklı `required`'ın sunucu çıktısında olup olmadığı [Tahmin: yok]; `components/field.md` §7): bugünkü SSR testleri (badge, button, ripple spec'leri) `PLATFORM_ID`'yi `server` yapıp tarayıcıda koşuyor; `@angular/ssr` ile sunucuda gerçek render (DOM'suz Node) ve hydration denenmedi. `provideArnTheme` (`@arn-ng/ui/theme`): sunucu ayrı bir `Document` + `PLATFORM_ID: 'server'` ile, hydration serileşen HTML'in yeni belgeye parse edilmesiyle taklit edildi (`provide-arn-theme.server.spec.ts`, tarayıcıda); gerçek render'da `<style data-arn-theme nonce>`'un çıktıda olması ve tarayıcıda yeniden kullanılması doğrulanacak
- [ ] Firefox ve WebKit CI doğrulaması (`browsers` matris işi, `ci.yml`, Ubuntu 24.04): Firefox imajın kütüphaneleriyle açılıyor; WebKit için yalnız o satırda `npx playwright install-deps webkit` gerekti (PR CI koşusunda ölçüldü: libgtk-4-1, libgstreamer*, libavif16 eksikti). Açık: WebKit işinin süresi PR koşusunda ölçülecek (iş `timeout-minutes: 15`); apt adımıyla 10 dk'yı aşarsa buraya not. Yerelde (Windows) geçti
- [ ] `describePageBasics()` ortak docs test yardımcısı: tek `h1` + sayfa sınıfı, 320px yatay taşma yok ve axe (A11Y_MODES) blokları 22 sayfa spec'inde kopya
- [ ] Piksel eşitliği testleri (`toBe(22)`, `toBe(8)`, `toBe(24)` vb.): Windows'ta Firefox ve WebKit (Playwright) koşusunda düşen yok; Ubuntu CI koşusuna kadar açık. Düşerse token'dan hesaplanan beklenen değer ya da `toBeCloseTo`. PR #21 CI (WebKit, Ubuntu): `input-group.spec` ham `getBoundingClientRect` farkı `13.000015 ≠ 13`; o dosyada farklar `px()` yuvarlamasıyla karşılaştırılıyor. Tek ham değeri sabitle karşılaştıranlar (`width` → 300, 120) ve diğer spec'ler tek tek bakılmadı
- [ ] `ripple.directive.spec.ts` gerçek zamanlayıcıyla polling yapıyor (yavaş ve CI yükünde kırılgan): sahte zamanlayıcı ya da `animationend` / `transitionend` olayına bağlanma
- [ ] Firefox "page crashed (OOM)", ui ve docs: ui'de kısmi `--include` koşusunda bir kez (dal `feat/component-defaults`), tam koşularda `main` ve dal 3'er kez temiz (6/6). docs'ta `main` (1925a3a) tam koşusu bir kez 8/68 dosyada yarıda kesildi (dal `docs/getting-started` taban karşılaştırması), ikinci koşu tamamlandı (yalnız bilinen 1 CRLF hatası). Tekrar ederse araştır. 2026-12-23 (dal `test/middle-click-no-skip`): ui tam `test:firefox` koşusunda bir kez daha (11/48 dosyada kesildi, `VITEST_BROWSER_CONNECTION_CLOSED`); o koşuda `arnClick`'e geçici ölçüm kodu ekliydi (10 sn URL yoklaması, kapanmayan geç sekmeler); sonraki 10 tam koşuda çökme yok
- [ ] `badge.spec.ts` `:focus-visible` skip'i (`skip(!link.matches(':focus-visible'), …)`) testin kendi sonucuna bakıyor: `rules/quality.md`'deki kurala aykırı (decisions 2026-12 "Ölçüme bağlı skip yok"); motor koşuluna çevrilecek
- [ ] `badge.spec.ts`'teki üç `tabFocusesLinks` skip'i (biri döngüde: destructive, success, warning, info halkası; WebKit'te 6 test atlanır) sessiz atlama riski taşıyor: koşu anında yokluyor, Tab'ın link odaklaması Chromium/Firefox'ta bozulursa test düşmez, atlanır (decisions 2026-12 "Ölçüme bağlı skip yok")
- [ ] WebKit `field.form-state.spec.ts` "formControlName: false while untouched, true once left empty": `test-setup.ts` `beforeEach` 30 sn zaman aşımı, ui tam `test:webkit` koşusunda bir kez (2026-12-23, dal `test/middle-click-no-skip`, `arnClick`'e geçici ölçüm kodu ekliyken); sonraki koşular temiz. Aynı dalda, ölçüm kodu yokken bir kez `button.variant-tokens.spec.ts` (2026-12-24'ten beri `button.color-tokens.spec.ts`) "destructive: a state token wins over the derived fill" 15 sn test zaman aşımı (gerçek fare: `moveOnto` / `pressAndHold`); hemen ardından koşu temiz, 10 ek koşuda çıkmadı (10/10 temiz, düşen test yok). Tekrar ederse araştır
- [ ] docs testleri Windows'ta Firefox'ta 1, WebKit'te 9 hata veriyor (code-block, app shell, example, sidebar, toc, components-page); tabanda (543bad4) da aynı; docs kuralı gereği yalnız Chromium koşuyor; nedenleri incelenmedi.
- [ ] `check-entry-points.mjs` betiğini repoya al: README entry point tablosu = `dist/ui/package.json` `exports` = `projects/ui/**/ng-package.json` + `theme.css` (`docs/getting-started`'te repo dışında yazıldı ve geçti; decisions 2026-12 "Başlangıç dokümanı" (3)). check-md kısmı `docs/slim-skills` ile kapandı (decisions 2026-12 "Skill dosyası boyut sınırları")

## Doğrulama bekleyenler
- **0.1.0 ÖNCESİ ZORUNLU:** `color-mix()` içinde `light-dark()`. Anlamlı renkler `light-dark()` ile tanımlı; `var()` açılınca button, badge, input, input-group ve checkbox'ın `color-mix()`'li renklerine iç içe giriyor. Güncel Playwright Chromium / Firefox / WebKit'te çalışıyor; Chrome 123 ve Safari 17.5'te gerçek tarayıcıda denenecek (css-color-5 #9555; decisions 2026-12 "Varyant token'ları"). Aynı denemede button ve badge'in bilerek geçersiz bırakılan `--_arn-*` iç değişkenleri de sınanacak: Chrome 123, Firefox 121, Safari 17.5'te secondary her variant'ta nötr kalmalı, `--arn-button-color` verilince boyanmalı ([tokens-severity.md](components/tokens-severity.md) §6)
- `dev-mode.ts`'teki yerel `ngDevMode` bildiriminin kaldırılabilirliği (Angular 22 global bildiriyor)
- CDK 22 `Dir`'e `[dir]` ile bağlanan ilk değerin bölümde doğru okunması (spec ile)
- Docs dokunma geri bildirimi (-webkit-tap-highlight-color kapalı + :active) gerçek Android ve iOS cihazda doğrulandı (sorun yok). Firefox ve Opera mobilde denenmedi.
- Material 21+ overlay'leriyle etkileşim: yalnız `MatDialog` ölçüldü (içinden açılan arn paneli, modalı ve içerik kaydırması; `components/overlay-top-layer.md`). Menü, select, tooltip gibi diğer Material overlay'leri ölçülmedi
- Cascade katmanları: Bootstrap Sass kaynaklarıyla ve Angular Material ile birlikte kullanım ÖLÇÜLMEDİ; tarifler yalnız Playwright motorlarında (gerçek Safari / iOS, macOS yok) ve npm / Angular 22 ile denendi (decisions 2026-12 "Cascade katmanları")
- Vitest sayfasında `pageOverflow` tabanının gerekliliği ve gerçek tuşla kaydırmanın birim testte üretilemezliği
- Docs bundle boyutları Angular 22 ile ölçülmedi (eski ölçüm Angular 19'dandı); yeniden ölç
- `toSignal`'in `.d.ts` etiketi (yalnız `ToSignalOptions` `@publicApi 20.0` okundu)
- Docs: Firefox ve WebKit'te bölüm başlığına taşınan odak (fareyle TOC tıklamasında halka çıkıyor mu; `h2:focus` kuralı orada da kapatıyor mu) ve `::selection` vurgusunun iki temada kod bloğunda ve sayfada görünürlüğü. Yalnız Chromium, Chrome ve Edge'de ölçüldü (decisions 2026-11 "Bölüm başlığında odak halkası yok")
- `arn-field` ekran okuyucu elle kontrol listesi (NVDA + Firefox / Chrome, VoiceOver macOS / iOS, TalkBack): etiket adı, `*`'ın okunmaması, ipucunun ve hatanın describedby ile odakta okunması, hata gelince duyuru olmaması (`role="alert"` yok, karar), input-group içinde addon'un okunmaması; ARIA snapshot yalnız Playwright ağacı
- arnInput gerçek Safari / iOS kontrolü (Playwright WebKit yerine geçmez):
  - coarse'ta beş boyutun hesaplanan 16px yazısı (otomatik testte ölçülmüyor; yalnız kural metni) ve odakta yakınlaşma olmaması; xs yüksekliği 24px (`components/input.md` §5)
  - devre dışı input'ta iOS Safari'nin kendi opaklık/metin rengi ile çifte soluklaşma kontrolü
- input-group elle kontrolleri (decisions 2026-12; Playwright yerine geçmez):
  - autofill zemini: yeni düğme yerleşimiyle Windows'ta Chrome autofill ve Firefox parola autofill'i koyu ve açık temada bakıldı (düzgün); Edge autofill, macOS Safari ve iOS ÖLÇÜLMEDİ (Edge'de docs örneğinin `::-ms-reveal` kuralı elle bakıldı, çalışıyor: bekleyen değil)
  - gerçek Safari / iOS: coarse'ta grup içindeki input'un 16px yazısı ve odakta yakınlaşma olmaması, xs grup ve 24px düğme dokunmatikte; WebKit link cursor'ı (Playwright `auto` hesaplıyor, gösterilen imleç ölçülmedi)

## Not: Formsuz bileşen-içi doğrulama

Karar: formsuz bileşen-içi doğrulama (`[(value)]` + `required` + `requiredMessage` + `validityChange` output'u). Form kontrolü bağlıysa formun `invalid`'i esas; `ngModel` + `<form>` kombinasyonunda formun geçerli sayması belgelenir. Varsayılan mesaj metni / dil `ArnConfig` üzerinden ya da zorunlu `requiredMessage` (input planında değerlendir)

## Not: Field'da iki kontrol

Field'da iki kontrol (checkbox PR'ında bulundu, düzeltilmedi): ilk kaydolan kontrol id / `for` / `aria-*`'ı alır, field'ın form durumu ise `contentChild(NgControl)` ile ilk form direktifinden okunur; ikisi farklı kontrol olabilir. Karar: ikinci kontrolü reddetmek mi, durumu kayıtlı kontrolün direktifinden okumak mı

## Not: Overlay ve router ile ileri navigasyon

Overlay ve router ile ileri navigasyon: açan kabuktaysa (route dışında) `routerLink` / `router.navigate` sonrası overlay açık kalır (bugünkü davranış, `navigation` yalnız popstate). Kapatılmalı mı (`Location.onUrlChange` / Router olayı, `opener-destroyed` ile sırası `urlUpdateStrategy`'ye bağlı), karar ve ölçüm gerekir

## Not: number / date / file, Katman 1

number / date / file, Katman 1: `type="number|date|file"` görünümü aynı `arnInput` direktifinde, `type`'a özel CSS (sayı okları, tarih seçici simgesi, dosya düğmesi); form mantığı eklenmez; docs "Types" bölümüne eklenir; number ve date için dört form yolu matrisi yeniden ölçülür (`NumberValueAccessor`, değer tipi) (decisions 2026-11 "arnInput ölçüm spike'ı" (9)). Date: native `type="date"` `arnInput`'ta yalnız `type`'a özel CSS ile kalır; tarih aralığı için iki alan kalıbı (başlangıç / bitiş, iki `arnInput`) docs'ta gösterilir. `arn-date-picker` ayrı ve büyük bir bileşen (takvim ızgarası, range / multiple seçim, CDK Overlay), dialog / popover'dan sonra; değer tipi (`Date` mi ISO metin mi) spike'ta karara bağlanır

## Not: number, Katman 2

number, Katman 2: `arn-number-input` (önce spike): `type="text"` + `inputmode="decimal"`, `Intl.NumberFormat` (locale, min/max fraction digits, currency/percent), model `number | null`, sembol `arn-input-group` addon'u, step ArrowUp/Down + isteğe bağlı +/− düğmeleri (`aria-label` zorunlu), tekerlek varsayılan kapalı, spinbutton ARIA'sı, `ControlValueAccessor` + signal forms (dört yol matrisi yeniden ölçülür), `@angular/forms` gerçek import olur (`check:peers`). Sıra: input-group ve field'dan sonra. Spike iki adayı ölçer: A) `input[arnNumber]` direktifi (native input kalır; kendi `ControlValueAccessor`'ı; step düğmeleri şablonda `#n="arnNumber"` ile bağlanır), B) `arn-number-input` bileşeni (id / aria özniteliklerinin içteki input'a aktarımı sorunu). `type="text"` altında native `min` / `max` doğrulaması yok; doğrulama forms tarafında

## Not: Forms rehber sayfası

Docs: Forms rehber sayfası (0.1.0 ÖNCESİ ZORUNLU, input PR'ıyla birlikte). Kapsar: formsuz `[(value)]` kullanımı; özel kontrolde (select, checkbox vb., FVC): Angular 22.3'ten beri (peer alt sınırı) `Validators.required` ve şablon `required` / `[required]` üç klasik yolda (`ngModel`, `formControl`, `formControlName`; ölçüldü) doğrulama üretir, `[formField]`'da kaynak şemadır (örnekli tablo, `rules/forms-a11y.md`); checkbox'ta şablon `required` `false`'u geçerli sayar, zorunlu kutu `requiredTrue` ister; yerel `arnInput`'ta: statik `required` doğrulama üretir, `Validators.required` DOM'a yazmaz; `[formField]` şema yolu ve `NG8022`; reset `null` davranışı; `min` / `max` yalnız number / date; `name` / `readonly` / `hidden` / `pattern` klasik yolda otomatik gelmez; checkbox `required` farkı; `@angular/forms` peer; yerel elemanda (`arnInput`) doğrulama için `required` özniteliği önerilir (`Validators.required` DOM'a yazmaz)

## Not: Popover içinden açılan modala tıklama

Ölçüldü (2026-12-24, `main` kodu, Chromium / Firefox / WebKit, gerçek fare): `popover` içinden açılan `modal`'ın ya da `tooltip`'in içine tıklamak popover'ı `outside` ile kapatıyor. Popover'ın içeriği yok olduğu için üstteki overlay de kapanıyor. Alttaki `modal` ise ya da üstteki `dropdown` ise sorun yok.

- Neden: CDK `OverlayOutsideClickDispatcher`, `outsidePointerEvents()` abonesi olmayan overlay'i atlar (`continue`) ve tıklamayı bir alttakine "dışarı" diye verir. `modal` (backdrop'lu) ve `tooltip` abone olmuyor.
- Düzeltilmedi (kullanıcı kararı: ölç, bildir). Olası yol: dışarı tıklamada, panelden açılmış overlay'lerin içini "içeride" saymak (`overlay.focus.ts` açan zincirini zaten tutuyor).

## Not: select

select. Gereksinim notu (docs yerleşiminden): grup başlığı, ayırıcı, seçili işareti, uzun listede kaydırma ve ok göstergesi; Edge / Chrome / Firefox'ta aynı görünüm. Docs ayar select'leri (tema, density, dil, yön) bu bileşenle yeniden değerlendirilir; arama modalı dialog'dan sonra. Not: FVC kullanacak ilk özel kontrol; şunlar burada geçerli (`rules/forms-a11y.md`, decisions 2026-11 "Forms spike sonuçları"): ölçülmüş köprü sınırları (klasik yolda `readonly` / `hidden` / `name` / `min` / `max` / `minLength` / `maxLength` / `pattern` / `disabledReasons` ulaşmaz; blur'da `touch`) testle kilitlenir. PR'a dahil: `value` `null` normalizasyonu + statik validator kilit testi (22.3.3 probe'unda ölçüldü, gerçek bileşenle kilitlenecek: statik `required`, `[required]`, `ngModel` + `required` ve `Validators.required` + statik `required` doğrulama üretir, `required` input'u `true`; `rules/forms-a11y.md` tablosu). `minlength` / `maxlength` / `pattern` direktiflerinin özel kontroldeki doğrulaması (#70723) ölçülmedi

Taban CDK (decisions 2026-12 "Select tabanı: CDK"). Lab: repo dışında, `../arn-aria-lab` (git'te değil, SİLİNMEZ; sonuçlar `REPORT.md`, aday `src/select/cdk-select.ts`, ortak taban `src/select/select-base.ts`).

**Tablo hücresi:** select tablo hücresinde de test edilecek (iç kaydırma, sticky başlık ve sütun; `components/overlay-scroll.md`).

**Mobil klavye (elle denenecek):** testte ölçülemez. Aramalı select'i gerçek iOS ve Android'de aç, arama kutusuna yaz: klavye sayfayı kaydırınca panel açık kalmalı; iç kabı kaydırınca kapanmalı.

**Odak modeli:** odak tetikleyicide kalır (panelde arama varsa arama kutusunda), aktif seçenek `aria-activedescendant` ile bildirilir. `cdkListbox` kullanılmaz, odağı listeye taşır. PR'da `ActiveDescendantKeyManager`; lab onun üst sınıfı `ListKeyManager`'ı düz veri üzerinde kullandı, `ActiveDescendantKeyManager`'ın kendisi ölçülmedi (öğelerde `setActiveStyles` / `setInactiveStyles` ister).

**Lab'dan taşınacak davranış** (ilk ikisi düşen testle bulundu):

- Enter seçimi render'dan sonra yapar; yoksa aynı anda listeden kalkan seçenek seçilir:

```ts
const option = this.keys.activeItem;
afterNextRender(() => {
  if (option && this.visible().includes(option)) this.pick(option);
}, { injector: this.injector });
```

- Arama metni değişince aktif seçenek aynı olayda (senkron) yenilenir; yoksa hemen ardından basılan Enter eski seçeneği seçer.
- Harfle arama CDK'nın `withTypeAhead`'i değil kendi kodumuz (`find()`, bekleme yok): harften hemen sonra Enter eşleşeni seçmeli. Kapalıyken harf paneli açar.
- İçerik sonradan gelince ya da boyu değişince panel yeniden konumlanır (sayfa dibinde yukarı açılma buna bağlı):

```ts
afterRenderEffect(() => {
  this.visible();
  this.loading();
  this.panelRef()?.updatePosition();
});
```

- `touch` yalnız odak tetikleyici ve panelden birlikte çıkınca yayılır; kapanırken odak önce tetikleyiciye döner.

**Lab'dan taşınacak testler** (`../arn-aria-lab/src/lab/`; CDK yolunda 97 kapı testi, `forms` iki yolda koşar):

| Dosya | Kapsam |
|---|---|
| `keyboard.spec.ts` (20) | kapalıyken ok / Enter / Space / harf ile açma, Home / End, kapalı seçeneği atlama, Escape, Tab, beklemesiz art arda tuş, uzun listede kaydırma, `arn-field` etiketi |
| `aria.spec.ts` (14) | roller, `aria-expanded` / `-controls` / `-activedescendant` / `-selected` / `-multiselectable`, var olmayan id'ye başvuru yok, axe (açık ve kapalı) |
| `overlay.spec.ts` (15) | sayfa dibinde yukarı açılma, kaydırma, ekran kenarı, RTL, dışarı tıklama, arn modalı ve Material dialog içinde kullanım, Escape yalnız en üsttekini kapatır |
| `mouse.spec.ts` (3) | aç, kapat, seç, yeniden seç |
| `forms.spec.ts` (22) | `[formControl]` ve `[formField]`: değer, touched, disabled, reset, required, `updateOn: 'blur'`, listede olmayan değer, `compareWith`, çoklu |
| `content.spec.ts` (23) | çoklu seçim, grup, kapalı seçenek, özel şablon, açıkken seçenek değişimi, asenkron yükleme, panelde arama |

Rapor testleri de taşınır: `@layer` (tüketici kuralı kazanır), çıkış animasyonu, `closed` nedeni (`env.spec.ts`, `overlay.spec.ts`).

**Tek tek kırmızı görülmeyenler:** altı grubun hepsinde bilerek bozulmuş kod kırmızı verdi, ama CDK yolunda 97 testin 47'si hiçbir bozmada düşmedi. Taşınırken her biri için önce kırmızı görülmeli:

- keyboard (14): dört tuşla açma (ArrowDown, ArrowUp, Enter, Space); kapalıyken bir harf ve iki hızlı harf; seçili seçenekte açılma; açıkken harfle gezinme; harf + beklemesiz Enter; etiket içindeki boşluk; seçiliyi yeniden seçme; Escape; Tab; `arn-field` etiketi
- aria (11): `aria-multiselectable`; disabled; bütün axe testleri (9)
- overlay (4): ekran kenarı; arn modalında panelin üstte olması; arn modalında ve Material dialog'da arama kutusunun odak alması
- mouse (1): tetikleyicinin açıp kapatması
- forms (6; üçü iki yolda): ilk ve sonraki değer ile `null`; formdan disabled; reset
- content (11): grup; kapalı seçeneğe tıklama; seçili ve kapalı seçenek; özel şablon; öne seçenek eklenmesi; eşit içerikli yeni liste; kaldırılan seçenek + aynı anda Enter; seçilinin kaldırılıp dönmesi; aramada süzülen değerin kalması, fareyle seçim, Tab

**Ölçülmeyenler:** `ngModel` ve `formControlName`; ekran okuyucu; gerçek Safari / iOS / dokunmatik; kontrast; density ve 5 boyut; hydration ve panel açıkken SSR; CDK'nın peer aralığındaki eski sürümleri.

**NVDA ile elle deneme: select PR'ında ZORUNLU.** Firefox ve Chrome'da, odak kipinde. Seçenekler: Apple, Banana, Cherry, Date (kapalı), Elderberry. "Beklenen" sütunu ARIA'dan çıkarımdır, ölçülmedi. PR'dan önce lab'da da denenebilir (`npx ng serve`, sağdaki "B" sütunu).

| # | Adım | Beklenen |
|---|---|---|
| 1 | Tab ile select'e gel | Ad, açılır kutu, daraltılmış, yer tutucu |
| 2 | Aşağı ok | Genişletildi; "Apple", 1 / 5 |
| 3 | Aşağı ok × 3 | Banana, Cherry, sonra Elderberry; "Date" atlanır |
| 4 | "b" harfi | Banana |
| 5 | Enter | Daraltıldı; değer Banana |
| 6 | Yeniden aç | Banana, seçili |
| 7 | Escape | Daraltıldı; değer değişmez |
| 8 | Kapalıyken "c" | Açılır, Cherry |
| 9 | Gruplu select: aç, aşağı in | Grup adı geçişte okunur |
| 10 | Çoklu select: aç, iki seçenekte Enter | Seçildi / seçili değil duyulur, panel açık kalır |
| 11 | Aramalı select: Enter ile aç, "ch" yaz | "Search" düzenleme kutusu, sonra Cherry |
| 12 | Zorunlu select: seçmeden Tab, Shift+Tab ile dön | Gerekli; dönüşte geçersiz giriş ve hata metni |

## Not: dialog

dialog. Not: modal backdrop renk token'ı bununla gelir (bugün CDK'nın `cdk-overlay-dark-backdrop` rengi). Açık soru: `panelClass` CDK pane'i yerine içteki bir sarmalayıcıya mı verilmeli? CDK pane'in `display` / `position` / `box-sizing` / `pointer-events` / `max-width` / `max-height`'ini katmansız yazar; tüketicinin katmanlı utility'si bunları değiştiremez (bugün `!important` ya da iki sınıflı kural; decisions 2026-12 "Cascade katmanları" (6)). Sarmalayıcı overlay sözleşmesini değiştirir: dialog ile karar

## Not: Tüketici uyumluluk testi

Tüketici uyumluluk testi: `npm pack` ile paketlenen kütüphaneyi Angular 22 (peer aralığındaki majörler) ve en güncel Angular uygulamasında kurup derle (ilk bileşenle birlikte; `local-package-test.md` akışı temel alınır). Not: ilk bileşenle Verdaccio dokuzuncu çalıştırma yapıldı (Angular 22, `@arn-ng/ui/button`), badge ile onuncu (Angular 22.3.0, `@arn-ng/ui/badge`), input ile on birinci (Angular 22.3.0, `@arn-ng/ui/input`, `@angular/forms` peer'ı), checkbox ile on altıncı (Angular 22.3.3, `@arn-ng/ui/checkbox`, `[formControl]` ve `[formField]`) ve on yedinci (field'da CSS'siz yan yana); en güncel Angular ve peer aralığındaki diğer majörler kısmı açık. Geçen her Angular/CDK majörünü `projects/ui/package.json` peer aralığına ekle (şu an `@angular/core` / `@angular/common` / `@angular/forms` `^22.3.0`, `@angular/cdk` `^22.0.0`; `rules/architecture.md`)
