# docs-site-layout (kabuğun yerleşimi, sidebar görünümü, Components sayfası)

<!-- En fazla 150 satır. Kütüphane parçası değil: `projects/docs` uygulaması. Ana dosya: docs-site.md. Kurallar: ../SKILL.md, ../../arn-ui-library/rules/component-files.md; kararlar: ../../arn-ui-library/decisions/2026-12.md "Docs yerleşimi". -->

## 1. Özet

| Alan | Değer |
|---|---|
| Selector | `docs-root` (kabuk), `docs-sidebar`, `docs-settings`, `docs-components-page` |
| Entry point | Yok (uygulama) |
| Tür | ortak yapı (uygulama) |
| Sınıf adları | `ComponentsPageComponent`, `*PreviewComponent` (`component-previews.ts`); `DOCS_ROUTER_SCROLLING`, `scrollOffset()`, `DOCS_MAIN_ID`; `routedPages()`; tipler `DocsNavIcon`, `DocsNavCategory.landing`, `DocsNavPage.description` |
| Dosya yolları | `app.component.*`, `app.config.ts`, `toc/scroll-offset.ts`, `shell/viewport.ts`, `shell/sidebar/`, `shell/settings/`, `pages/components/`, `src/styles.css` |

Dal `docs/layout` (CP1, CP1b, CP2). Kabuğun geri kalanı: [docs-site.md](docs-site.md).

## 2. Mimari

### Genişlik ve header

| Parça | Karar |
|---|---|
| `--docs-layout-width` (88rem) | `.docs-header-inner` ve `.docs-body` en çok bu kadar, ortada (`margin-inline: auto`). Header'ın alt çizgisi ve zemini pencere boyu |
| `--docs-header-height` (`--arn-spacing` × 14, 56px) | Header `position: sticky`, `block-size` bu token (kenarlık dahil, `border-box`), iki density'de aynı. İçerik tek satır (`flex-wrap: nowrap`) |
| İçerik sütunu | `.docs-page` 48rem (`--docs-content-width`); istisna `.docs-page.docs-page-wide` (yalnız Components) |
| Sidebar ve TOC | Sticky, `inset-block-start: var(--docs-header-height)`, `max-block-size: calc(100dvb - var(--docs-header-height))`, kendi içinde kayar |
| Skip link | `position: fixed`, header'ın üstünde (`z-index`); kaydırılmış sayfada odak sayfayı başa atmaz |

### Kaydırma payı: tek kaynak

- `--docs-scroll-margin` = header + `--arn-spacing` × 4. `styles.css`: `.docs-main, .docs-main * { scroll-margin-block-start }`. Başlığa kaydırma, Shift+Tab ile gelen kontrol ve TOC çizgisi bunu okur.
- `html` `scroll-padding` YOK: header'daki bir kontrole odak sayfayı kaydırıyordu (1500 → 1150, ölçüldü).
- Router (`BrowserViewportScroller`) `window.scrollTo` ile kaydırır, `scroll-margin`'i bilmez. `AppComponent` `ViewportScroller.setOffset(() => [0, scrollOffset(document)])` verir; `scrollOffset` `#docs-main`'in hesaplanmış `scroll-margin-block-start`'ını okur (density değişince güncel). Fragment'lı açılış, aynı sayfa ve başka sayfa sidebar bölüm bağlantısı TOC tıklamasıyla aynı yerde durur.
- `DOCS_ROUTER_SCROLLING` (`app.config.ts`) router seçenekleri; spec aynısını kullanır.

### Dar mod ve çekmece

- `DOCS_NARROW_QUERY = '(width < 56rem)'` (`shell/viewport.ts`). Tek satır ≈45rem ister (ölçüldü); 56rem kaydırma çubuğu ve font payı bırakır. İkinci sorgu yok.
- Ayarlar tek yerde render edilir: geniş `@if (!narrow())` header'da, dar `@if (narrow())` çekmecede (`<docs-sidebar>`'ın `<ng-content />`'i, aramanın üstünde, `docs-settings-stacked`). Yinelenen `id` yok.
- Çekmece `position: fixed`, header'ın altından pencerenin altına; `overflow: auto`, `overscroll-behavior: contain`. `align-self: stretch` zorunlu: sticky sidebar'ın `start`'ı, konumlandırılmış grid çocuğunda inset'leri yok saydırıyordu (Chromium, ölçüldü).
- Backdrop `fixed`, header'ın altından; `color-mix(in oklch, var(--arn-black) 50%, transparent)`: iki temada karartır (`--arn-foreground` koyu temada açıyordu).
- Çekmecedeki select'ler (`docs-settings-stacked`): host iki sütunlu grid (`minmax(0, 1fr) auto`), satırlar `subgrid`; dört select en uzun seçeneğin genişliğinde, inline-end'de. Sabit px yok. Header'daki select'ler kendi genişliğinde.

### Sidebar görünümü

- Kategori ikonu: `docs-nav.ts` `icon` (`start`, `guides`, `components`, `directives`), satır içi SVG (`ICON_PATHS`), `aria-hidden`, `focusable="false"`, `currentColor`. 1.625rem kare kutuda (`--docs-nav-icon-box`): `--arn-muted` zemin, `--arn-border` kenarlık, radius `--arn-radius` × 0.7.
- Sayfa listesi girintili, `border-inline-start` 1px `--arn-border`; çizgi ikon kutusunun ortasında (`margin-inline-start` = başlık dolgusu + kutu / 2 − kenarlık / 2). RTL'de aynalanır.
- Başlık bağlantısı: `landing`'i olan kategoride (`components`) ikon kutusu ve başlık tek `<a>` (`routerLinkActive`, `ariaCurrentWhenActive="page"`, exact). Bağlantı başlığın dolgusunu alır: kutu ve çizgi yerinde kalır; hover, aktif sayfa ve halka ikisini birlikte kaplar; aktifken başlığın kalınlığı korunur. Arama sırasında düz metin (sonuç sayısı yalnız sayfa ve bölüm bağlantıları).
- Uzun sözcük `overflow-wrap: anywhere` (bağlantı ve etiket); 224px sidebar'da ve 320px çekmecede taşma yok.

### Components sayfası (`/components`)

- `DOCS_NAV` `components` kategorisinin `landing`'i; `routedPages(nav)` landing'i sayfalardan önce verir; `buildRoutes`, `docsPaths` ve `docs-nav-sections.spec` onu kapsar. Aramaya girmez.
- Kartlar `components` ve `directives` kategorilerinin sayfalarından: ad, `description` (tek cümle) ve canlı önizleme (`pages/components/component-previews.ts`; şablonda slug'a göre `@switch`; yalnız bu sayfa import eder, lazy chunk'ta, stats ile doğrulandı). Eksik açıklama ya da eksik `@case` (boş önizleme kutusu) spec'i kırmızı yapar; case'i silip import'u bırakmayı derleyici de yakalar (NG8113).
- Bundle (`--stats-json`, CP1b → CP2, initial ham): `NgComponentOutlet` ile +7.06 kB; `@angular/common` `_common_module-chunk` +4399 B'ın 2861'i outlet'ti (sidebar'ın `NgTemplateOutlet`'i modülü initial'a çekiyor, outlet onunla geliyordu). `@switch` ile 330.02 → 327.58 kB (−2.44 kB; transfer 88.89 → 88.53). Kalan +4.62 kB: `docs-nav.ts` +2343 (açıklamalar, `landing`), `_common_module-chunk` +1538 (`NgTemplateOutlet`), `@angular/core` `_debug_node-chunk` +1419 (nedeni ayrıştırılmadı), `sidebar.component.ts` +1243 (başlık bağlantısı), diğer girdiler −1059, chunk bağlayıcısı −913, CSS +47.
- Başlıklar: `h1` Components → görsel gizli `h2` "All components" (düz `h2`, `docs-section` değil, TOC'ta yok) → kartlar `h3` → `docs-section` Directives (`h2`) → Ripple `h3`. Tek bölüm olduğu için TOC görünmez.
- Kart `li` (position relative): önizleme kutusu `inert` + `aria-hidden`, `h3 > a` (`::after { inset: 0 }` tüm kartı tıklanır yapar), açıklama. Halka `.docs-component-card:has(.docs-component-link:focus-visible)`, bağlantının kendi halkası kapalı. Hover `@media (hover: hover)` kenarlık `--arn-ring` + başlık altı çizgisi; `:active`.
- Grid `repeat(auto-fill, minmax(min(100%, 15rem), 1fr))`: 1600px'te dört kart bir satır, 320px'te tek sütun. Önizleme kutusu tek `minmax(0, 1fr)` sütun: örtük `auto` sütunda input-group içeriği kutuyu taşırıyordu (1100px'te 256 > 235); spec 1100 ve 320px'te her önizlemeyi kutusunun içinde arar.
- Renkler: kart `light-dark(var(--arn-muted), var(--arn-card))`, önizleme `--arn-background`, açıklama `light-dark(var(--arn-neutral-600), var(--arn-muted-foreground))` (iki temada ≥4.5:1).

## 3. Token'lar

Kütüphane token'ı açılmadı. Site ölçüleri `styles.css` `:root`: `--docs-layout-width`, `--docs-header-height`, `--docs-scroll-margin` (+ eski üç). Sidebar host'unda `--docs-nav-icon-box`.

## 5. Davranış ve a11y

| Konu | Davranış |
|---|---|
| Header odağı | Kaydırılmış sayfada skip link, site adı, select'ler ve çekmece düğmesine odak (Tab, Shift+Tab, fare) `scrollY`'yi değiştirmez |
| Main odağı | Shift+Tab ile header'ın altına giren kontrol header'ın altına gelir (2.4.11) |
| Skip link | Odaklıyken header'ın üstünde görünür. Dar ekranda çekmece düğmesini örter (önceki `absolute` hali de; değiştirilmedi) |
| Esc | Açık select'te ilk Esc yalnız popup'ı kapatır, belgeye ulaşmaz; ikinci Esc çekmeceyi kapatır (Chromium'da ölçüldü; Edge ve Firefox'ta elle denendi). Kod yok |

## 7. Kısıtlar ve kararlar

Karar: [decisions/2026-12.md](../../arn-ui-library/decisions/2026-12.md) "Docs yerleşimi". Kapsam dışı: Copy Page, önceki / sonraki okları, Ask AI, sürüm bağlantıları, select'in özel görünümü (select bileşeniyle yeniden değerlendirilir), arama modalı (dialog'dan sonra).

## 8. Testler

| Spec | Kapsam |
|---|---|
| `app.component.spec.ts` | Header tek satır ve token yüksekliğinde (iki density), sticky; 1600px'te ortalı 88rem, çizgi tam boy; eşikte (`56rem − 20px`) density × dil × yön tek satır, `matchMedia` 896/895; ayarlar tek kez; router kaydırması dört yol × iki density (`ApplicationRef.bootstrap`, gerçek `scrollY`); header odağında `scrollY` sabit; sticky sidebar / TOC kısa pencerede; skip link `elementFromPoint`; çekmece fixed, RTL, 320px, select'ler eşit, arama taşmaz; backdrop iki temada karartır; `/components` 1600px dört kart, başlıktan gelinir |
| `toc/docs-toc.component.spec.ts` | Host'lar `.docs-main` içinde; başlık payı = header + gap (sonda elemanla; pay 0 iken kırmızı) |
| `shell/sidebar/…spec.ts` | İkon kutusu, ≥3:1 kutuya karşı, çizgi hizası LTR/RTL, 224px arama; başlık bağlantısı (kutu + metin tek bağlantı, aktif, hover, halka, aramada metin, hiza, axe) |
| `shell/settings/…spec.ts` | Çekmecede bir satır bir ayar; select'ler en genişin genişliğinde ve sonda (iki density), header'da kendi genişliğinde |
| `pages/components/…spec.ts` | Açıklama ve önizleme her sayfada; kart sırası, Ripple Directives altında; inert önizleme, tek durak; tüm kart bağlantı (`elementFromPoint`); kartta halka; hover; renkler ve ≥4.5:1; başlık sırası, gizli `h2` TOC'ta yok; geniş sayfa, 320px tek sütun; axe dört mod |

Mutasyonla gösterildi: `setOffset` kalkınca 6 router testi, `.docs-main *` kuralı kalkınca toc testi, sticky ofsetleri geri alınınca sticky testi, üç sütun, geniş sayfa, başlık dolgusu, açıklama rengi ve `::after` bozulunca ilgili testler düştü.

Elle (kullanıcı, Windows, CP1b'den önce): Edge ve Firefox'ta fragment'lı açılış, kaydırılmış sayfada header select'i, eşik civarında yeniden boyutlandırma, çekmece ve açık select'te Esc; sorun yok. PR #22 merge'inden önce kullanıcı Windows'ta Edge ve Firefox'ta son hali elle kontrol etti, sorun görmedi (decisions 2026-12 "Docs yerleşimi elle kontrolü"). Ölçülmedi: macOS, Safari, iOS; gerçek kaydırma çubuğu genişliği (headless 0px, spec 20px pay verir); Ubuntu fontuyla header genişliği.
