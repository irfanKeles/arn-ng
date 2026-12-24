# Karar dizini

Karar başına bir satır: `YYYY-MM "Ad": <sonuç>; durum`. Ayrıntı ayın dosyasında; nasıl tutulduğu: [README.md](README.md#index-nasıl-tutulur). Adsız 2026-10 maddeleri `2026-10 #N` ile anılır: `#N` ad değil, [2026-10.md](2026-10.md)'deki sıradır.

## 2026-10

- 2026-10 #1: Angular 19+, CDK, shadcn…: temel yığın, prefix `arn`, boyut ve density adları; güncellendi (2026-11 "Platform yükseltmesi", "ArnButton yalnız attribute yüzü")
- 2026-10 #2: `@arn` npm kapsamı…: paket `@arn-ng/ui`, prefix `arn`, token öneki `--arn-*`; geçerli
- 2026-10 #3: Kütüphane açık kaynak…: MIT, public npm, monorepo, ripple isteğe bağlı directive; geçerli
- 2026-10 #4: Monorepo aracı…: Angular workspace, npm, `projects/ui` + `projects/docs`; güncellendi (2026-11 "Platform yükseltmesi")
- 2026-10 #5: Secondary entry point yapısı…: `projects/ui/<ad>/`, kök entry point bileşen export etmez; geçerli
- 2026-10 #6: Kalite araçları…: ESLint, Stylelint, Prettier, Node 22, LF; güncellendi (2026-11 "Platform yükseltmesi")
- 2026-10 #7: ui projesinde `component-class-suffix` kapalı…: inline `styles` yasak; geçerli
- 2026-10 #8: tsconfig'e `noUncheckedIndexedAccess`…: sıkı derleyici bayrakları; geçerli
- 2026-10 #9: Test altyapısı…: Karma + Jasmine, zoneless test, axe yardımcısı; güncellendi (2026-11 "Araç zinciri", "Zoneless provider")
- 2026-10 #10: `no-autofocus` ve `no-input-rename`…: iki ESLint kuralı açık kalır; geçerli
- 2026-10 #11: Bileşen referans dosyaları…: `components/<ad>.md`, INDEX, şablon, satır limitleri; güncellendi (2026-11 "Skill yapısı", 2026-12 "Skill dosyası boyut sınırları")
- 2026-10 #12: CI…: GitHub Actions, Dependabot, trusted publishing; güncellendi (2026-10 #27, 2026-11 "Araç zinciri", 2026-12 "CI ve bağımlılık sonuçları")
- 2026-10 #13: Sürümleme…: Changesets, npm `workspaces`, ilk yayın 0.1.0; geçerli
- 2026-10 #14: Yerel paket testi Verdaccio ile…: geçici klasörde, yayın metadata'sı; geçerli
- 2026-10 #15: shadcn uyumu genişletildi…: katalog, varyant / boyut adları ve ölçüler; güncellendi (2026-12 "Severity ve variant")
- 2026-10 #16: Tema…: tek `theme.css`, neutral, `light-dark()`, `.light`; güncellendi (2026-11 "`--arn-input` kontrastı", "ArnButton uygulaması")
- 2026-10 #17: Boyut ve density…: `--arn-control-*`, `--arn-density`, 24px tabanı; güncellendi (2026-11 "ArnButton uygulaması")
- 2026-10 #18: Ayar sistemi…: tek `ArnConfig`, `[arnConfig]`, `injectArnConfig`; güncellendi (2026-11 "Kararlılık kuralı", "Signal Forms stratejisi")
- 2026-10 #19: Kaynak kod dili İngilizce…: `projects/ui` JSDoc ve yorumları; güncellendi (2026-11 "İngilizce yorum kuralının kapsamı")
- 2026-10 #20: Çeviri paketleri ve RTL…: `locales/<dil>`, `<html lang>` yazılmaz, `Directionality`; güncellendi (2026-11 "Kararlılık kuralı", 2026-12 "Directionality valueSignal")
- 2026-10 #21: Peer aralıkları daraltıldı…: üstten açık aralık yok; güncellendi (2026-11 "Platform yükseltmesi")
- 2026-10 #22: Overlay altyapısı…: `ArnOverlayService`, z-index token'ları, `closed` Promise; güncellendi (2026-11 "Overlay ve top layer", 2026-12 "Overlay kapanış nedeni", "Overlay container z-index", "Overlay iç kaydırma", "İç içe overlay")
- 2026-10 #23: Ripple…: `@arn-ng/ui/ripple`, klavyede yok, en fazla 5 dalga; güncellendi (2026-11 "Kararlılık kuralı", "Platform yükseltmesi")
- 2026-10 #24: Doküman sitesi kabuğu…: özel Angular uygulaması, `docs-` öneki, `docs-nav.ts`; güncellendi (2026-11 "Zoneless provider")
- 2026-10 #25: Kod renklendirme: Shiki…: yalnız docs, tembel parça, JS regex motoru; geçerli
- 2026-10 #26: Örnek bloğu ve kod renklendirme…: `?source` import, token dizisi; güncellendi (2026-11 "Araç zinciri", "Bileşen docs sayfası şablonu", "Örnek kartı uygulaması")
- 2026-10 #27: CI runner…: `ubuntu-24.04` sabit; güncellendi (2026-11 "Araç zinciri")
- 2026-10 #28: "On this page"…: bildirimsel bölümler, `DOCS_TOC_VIEWPORT`; güncellendi (2026-12 "Docs yerleşimi")
- 2026-10 #29: API ve Styling tabloları…: elle yazılan tipli veri, `apiMismatches`; geçerli
- 2026-10 #30: Odak halkası shadcn'den sapıyor…: `--arn-ring` açıkta neutral-500; geçerli
- 2026-10 #31: Doküman doğrulama yardımcıları…: `ɵdir` yalnız docs spec'te, `tokenMismatches`; geçerli
- 2026-10 #32: Giriş sayfaları…: Installation, Configuration, Theming, Accessibility; geçerli
- 2026-10 #33: Doküman sayfası değişmezleri…: 320px taşma testi, token kapsamı; geçerli
- 2026-10 #34: İlk sürüm (v0.1) önerilen bileşenler…: öneri, kesinleşmedi; geçersiz (2026-12 "Faz 4 sırası ve 0.1.0 kapsamı")

## 2026-11

- 2026-11 "Sidebar araması": filtre, yerelden bağımsız normalizasyon, `role="status"`; güncellendi (2026-11 "`--arn-input` kontrastı", "ArnInput uygulaması")
- 2026-11 "Platform yükseltmesi": Angular 22, TS 6, Node `^22.22.3`; güncellendi (2026-11 "Signal Forms stratejisi", 2026-12 "Angular 22.3 ve peer ^22.3.0")
- 2026-11 "Kararlılık kuralı": minimum sürümde `@publicApi` olan API serbest; güncellendi (2026-11 "Signal Forms stratejisi")
- 2026-11 "Overlay ve top layer": `usePopover: false` yalnız kendi overlay'lerimizde; güncellendi (2026-12 "Overlay container z-index", "Overlay top layer koşullu")
- 2026-11 "Araç zinciri": `@angular/build`, Vitest browser mode, ayrı `test-build`; güncellendi (2026-12 "CI ve bağımlılık sonuçları")
- 2026-11 "Test setup'ta `<html lang>` kaldırma": setup `lang`'ı kaldırır; geçerli
- 2026-11 "Zoneless provider": `provideZonelessChangeDetection`, docs 3e kapandı; geçerli
- 2026-11 "İngilizce yorum kuralının kapsamı": kod ve yapılandırma yorumları İngilizce; geçerli
- 2026-11 "Skill yapısı": iki skill, `rules/`, aylık `decisions/`; güncellendi (2026-12 "Skill dosyası boyut sınırları")
- 2026-11 "`--arn-input` kontrastı": kenarlık iki temada ≥3:1; geçerli
- 2026-11 "Signal Forms stratejisi": yalnız FVC / FCC, CVA yok; güncellendi (2026-11 "Forms spike sonuçları", 2026-12 "Angular 22.3 ve peer ^22.3.0", "ArnField form durumu")
- 2026-11 "`@angular/common` peer'ı core ile hizalandı": common core ile aynı alt sınır; güncellendi (2026-12 "Angular 22.3 ve peer ^22.3.0")
- 2026-11 "ArnButton yalnız attribute yüzü": `<arn-button>` ertelendi, sınıf `ArnButton`; geçerli
- 2026-11 "Bileşen docs sayfası şablonu": bölüm sırası, örnek kartı, ≥4.5:1 kod renkleri; güncellendi (2026-11 "Badge docs sayfası")
- 2026-11 "Örnek kartının açık soruları": koşullu CSS seçeneği, TS gerçek dosya; geçerli
- 2026-11 "Paylaşımlı kontrast helper'ı": tek `testing/contrast.ts`, gamut kırpması; geçerli
- 2026-11 "Örnek kartı uygulaması": satır numarası, kopya sonucu, renkli palet; güncellendi (2026-11 "Tek başına duran kod bloğu: yüzey ve kopyala düğmesi", 2026-12 "Docs yerleşimi")
- 2026-11 "ArnButton uygulaması": yedekli token; güncellendi (2026-11 "Devre dışı link yardımcısı", 2026-12 "Bileşen varsayılanları", "Renk karışımı oklab", "Renk token'ları iki eksende")
- 2026-11 "Tek başına duran kod bloğu: yüzey ve kopyala düğmesi": `--arn-muted` yüzey, `docs-copy-button`; geçerli
- 2026-11 "Bölüm başlığında odak halkası yok": `h2:focus { outline: none }`; geçerli
- 2026-11 "On this page scrollspy ve tıklayınca kaydırma": `aria-current="location"`, IntersectionObserver, tıklama kilidi; geçerli
- 2026-11 "Devre dışı link yardımcısı": `ɵdisabledLink` core'da; güncellendi (2026-11 "Core `ɵ` export allowlist'i", 2026-12 "Devre dışı linkte orta tık")
- 2026-11 "ArnBadge uygulaması": tek sınıf iki yüz, tek boyut, sayaç / dot / loading; güncellendi (2026-12 "Bileşen varsayılanları", "Varyant token'ları", "Durum renkleri", "Badge indicator")
- 2026-11 "Badge docs sayfası": bölümler, Size / Color / Motion tabloları; geçerli
- 2026-11 "Core `ɵ` export allowlist'i": `ɵ` listesi spec'te, tavan 4; güncellendi (2026-12 "Bileşen varsayılanları", "ArnField uygulaması")
- 2026-11 "Public API daraltma: bileşen mesaj tipleri": yalnız `ArnMessages`, `ArnCommonMessages` export; geçerli
- 2026-11 "Tarayıcı tabanı": Chrome / Edge 123, Safari 17.5, fallback yok; güncellendi (2026-12 "Firefox 121")
- 2026-11 "Forms spike sonuçları": klasik yol köprü sınırları, CVA yok; güncellendi (2026-11 "arnInput ölçüm spike'ı", 2026-12 "Angular 22.3 ve peer ^22.3.0", "ArnField form durumu")
- 2026-11 "Çok tarayıcılı test": ui Firefox ve WebKit'te, `runnerConfig` command'ları; geçerli
- 2026-11 "arnInput ölçüm spike'ı": `inputSize`, `required` input'u yok, yerel `required` birincil; güncellendi (2026-11 "ArnInput uygulaması", 2026-12 "ArnField uygulaması")
- 2026-11 "ArnInput uygulaması": `input[arnInput]`, `<ng-content />`, hata birleşimi, `check:peers`; güncellendi (2026-12 "ArnInputGroup uygulaması", "Input variant")
- 2026-11 "Input docs sayfası": bölümler, "Native attributes" tablosu; geçerli

## 2026-12

- 2026-12 "ArnInputGroup uygulaması": yalnız element sarmalayıcı, `:has()`, (0,1,0) istisnası; güncellendi (2026-12 "Cascade katmanları", "ArnField uygulaması", "Input variant")
- 2026-12 "Firefox 121": `:has()` için Firefox tabanı 121; geçerli
- 2026-12 "Docs yerleşimi": 88rem kabuk, sticky header, `setOffset`, dar mod 56rem; güncellendi (2026-12 "Docs yerleşimi elle kontrolü", "Renk karışımı oklab")
- 2026-12 "Docs yerleşimi elle kontrolü": Edge ve Firefox'ta son hal sorunsuz; geçerli
- 2026-12 "Cascade katmanları": `arn.theme` / `arn.components` zorunlu, istisnalar katman dışı; güncellendi (2026-12 "TypeScript tema preset")
- 2026-12 "Bileşen varsayılanları": `ArnConfig.defaults`, girdi > bileşen varsayılanı > `size`; güncellendi (2026-12 "Severity ve variant", "Input variant")
- 2026-12 "Faz 4 sırası ve 0.1.0 kapsamı": field → overlay kapanış nedeni → checkbox → Aria spike → select; güncellendi (2026-12 "Select tabanı: CDK")
- 2026-12 "Başlangıç dokümanı": ilk bileşen bölümü, README kilidi, `THIRD_PARTY_NOTICES.md`; geçerli
- 2026-12 "ArnField uygulaması": tek sahip field, DI kaydı, parça sözleşmesi v1; güncellendi (2026-12 "ArnField form durumu", "Field'da satır içi kontrol", "ArnSelect davranışı")
- 2026-12 "Overlay kapanış nedeni": `closed` ayrık birleşim, beş neden, ilk gelen kazanır; güncellendi (2026-12 "Overlay iç kaydırma")
- 2026-12 "ArnField form durumu": `[invalid]` yoksa form direktifinden türetilir (kırıcı); geçerli
- 2026-12 "Angular 22.3 ve peer ^22.3.0": peer `^22.3.0`, #70723 ile doğrulama tablosu; geçerli
- 2026-12 "ArnCheckbox uygulaması": yalnız FCC, touch sözleşmesi, tek boyut; güncellendi (2026-12 "Field'da satır içi kontrol")
- 2026-12 "Field'da satır içi kontrol": `data-orientation`, yalnız `grid-column` istisnası; geçerli
- 2026-12 "Devre dışı linkte orta tık": `auxclick` button 1 iptal, sağ tık iptal edilmez; güncellendi (2026-12 "Ölçüme bağlı skip yok")
- 2026-12 "CI ve bağımlılık sonuçları": `--with-deps` yok, `main` ruleset'i, `zone.js` kaldırıldı; geçerli
- 2026-12 "Skill dosyası boyut sınırları": KB sınırları, check-md, ölçüm ve backlog dosyaları, INDEX; geçerli
- 2026-12 "Varyant token'ları": genel > varyant > kütüphane, dolguda durum dolgudan türer; güncellendi (2026-12 "Renk token'ları iki eksende")
- 2026-12 "Ölçüme bağlı skip yok": ölçülmüş davranış ölçülemedi diye skip edilmez, test düşer; motor koşullu skip serbest; güncellendi (2026-12 "Orta tık testleri Linux'ta")
- 2026-12 "TypeScript tema preset": `@arn-ng/ui/theme`, `@layer arn.preset`, head sonunda tek `<style>`, nonce, denetim, döngü; güncellendi (2026-12 "Renk token'ları iki eksende", "Input variant")
- 2026-12 "Overlay container z-index": `--arn-z-overlay` (1000), katmansız `:where()` kuralı, top layer yok; güncellendi (2026-12 "Overlay top layer koşullu")
- 2026-12 "Orta tık testleri Linux'ta": PR #34 CI'ında Linux'ta üç motorda geçti; geçerli
- 2026-12 "Renk karışımı oklab": bütün `color-mix()` `in oklab`, `in oklch` Stylelint'te yasak, fark yalnız destructive'de; geçerli
- 2026-12 "Durum renkleri": `--arn-success` / `-warning` / `-info`, beyaz foreground, yalnız badge, koyu %60 kalıbı; güncellendi (2026-12 "Severity ve variant", "Badge indicator")
- 2026-12 "Severity ve variant": button ve badge'de renk ve stil ayrı girdi, varsayılan `primary` + `solid`, takma ad yok; güncellendi (2026-12 "Input variant")
- 2026-12 "Renk token'ları iki eksende": severity ve variant token'ları, `-color`, `--_arn-*` iç değişkenleri; geçerli
- 2026-12 "Sınıf girdisi yok": `styleClass` / `customClass` yok, host class'ı; overlay parçasında `panelClass`; geçerli
- 2026-12 "Input variant": `outline` / `filled`, `ArnInputVariant`, grupta grubunki geçerli, `filled` + readonly kesikli; geçerli
- 2026-12 "Badge indicator": metnin başında `::before` nokta, `dot` / `count` ile yok sayılır; geçerli
- 2026-12 "Select tabanı: CDK": `@angular/aria` kullanılmaz, kod kısalmadı (407 / 393 satır); select'ten önce Material dialog işi; geçerli
- 2026-12 "Directionality valueSignal": CDK tipiyle uyumlu `WritableSignal`, dışarıdan yazma yok sayılır ve uyarır; geçerli
- 2026-12 "Overlay iç kaydırma": panel her kapta origin'i izler, görünmez olunca `origin-hidden`; güncellendi (2026-12 "Popover kaydırmada: değişiklik")
- 2026-12 "Overlay top layer koşullu": yalnız açan top layer'daysa; native `<dialog>` destekli; `appendTo` yok; geçerli
- 2026-12 "Popover kaydırmada: değişiklik": odak değil, `input` / `change` popover'ı açık tutar; açık kalan panel yerinde donar; geçerli
- 2026-12 "İç içe overlay": üstteki içeride sayılır, Escape yalnız en üste, ortak kaydırma kilidi, odak zinciri; geçerli
- 2026-12 "ArnSelect API": seçenekler veri, `optionValue` yoksa değer seçeneğin kendisi, boş `null`, tipler CI'da denetlenir; geçerli
- 2026-12 "ArnSelect davranışı": odak tetikleyicide, çerçeve yalnız klavyede, dile göre arama, `aria-required` field'da; güncellendi (2026-12 "Select yükleme göstergesi")
- 2026-12 "Select yükleme göstergesi": `loading` iken ok yerine ve panelde spinner, düğmede gizli metin, `aria-busy` yok; geçerli
