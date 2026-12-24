# overlay-close (kapanış nedeni: `ArnOverlayClosed`, `ArnOverlayCloseReason`)

<!-- En fazla 150 satır. overlay.md'nin devamıdır: servis, katmanlar, preset'ler ve animasyon orada. -->

## 1. Özet

| Alan | Değer |
|---|---|
| Selector | Yok (servisin döndürdüğü `ArnOverlayRef.closed`) |
| Entry point | `@arn-ng/ui/core` |
| Tür | ortak yapı |
| Sınıf adları | Tipler `ArnOverlayClosed<R>`, `ArnOverlayCloseReason`; iç: `OverlayRefImpl.closeWith(neden, sonuç?)`, `OverlayRefImpl.destroy(neden)` |
| Dosya yolları | `projects/ui/core/src/overlay/overlay.types.ts`, `overlay-ref.ts`, `overlay.service.ts`; test yardımcıları `projects/ui/testing/overlay.ts` (`goBack`, `changeHash`, `restoreUrl`) |

```ts
const { reason, result } = await ref.closed;
// ArnOverlayClosed<R> =
//   | { reason: 'close'; result?: R }
//   | { reason: 'escape' | 'outside' | 'navigation' | 'opener-destroyed' | 'origin-hidden'; result?: undefined }
```

`closed` bir kez çözülür, reject edilmez. `result` yalnız `close(result)` ile ve sonuç verildiyse nesnede bulunur; diğer nedenlerde `result` anahtarı hiç yoktur (`toStrictEqual` ile sınanır). Public `close()` her zaman `'close'` verir, dışarıdan neden verilemez.

## 2. Yollar ve nedenler

| Yol | Neden | Nerede | Animasyon |
|---|---|---|---|
| `ref.close(x)` (kod ya da içerik) | `close` | `OverlayRefImpl.close` → `closeWith('close', x)` | beklenir |
| Değiştiricisiz Esc | `escape` | `listenForDismissal`, `keydownEvents()` | beklenir |
| Dışa tıklama (origin hariç); modal'da backdrop | `outside` | `listenForDismissal`, `outsidePointerEvents()` / `backdropClick()` | beklenir |
| Tarayıcı geçmişi gezintisi (geri/ileri) ve fragment değişimi (`location.hash`) | `navigation` | servisteki `location.subscribe` (`tracking` içinde) | yok, hemen |
| Açanın `DestroyRef`'i | `opener-destroyed` | `config.injector.get(DestroyRef).onDestroy` | yok, hemen |
| İçerik view'ı dışarıdan yok oldu (başka bileşenin VCR'ı) | `opener-destroyed` | CDK `detachments()` | yok, hemen |
| Origin görünmez oldu (kaydırma, sticky altı, `display: none`, DOM'dan çıkma) | `origin-hidden` | `FollowOriginStrategy` ([overlay-scroll.md](overlay-scroll.md)) | yok, hemen |

- **Neden, kapanışı başlatan yoldan gelir.** Olay yayılırken DOM'a ya da sınıflara bakılmaz.
- **İlk gelen kazanır:** neden ve sonuç yalnız `state === 'open'` iken yazılır. `closing` sırasında gelen `destroy()` overlay'i hemen kaldırır ama ilk nedeni ve sonucu korur (`close('late')` + açan yok olur → `{ reason: 'close', result: 'late' }`).
- **Navigasyon:** CDK `disposeOnNavigation` kapalı (`false`), yerine kendi `Location` aboneliğimiz var. Bunun sebebi: CDK'nın yolu `dispose()` → `detachments()` üzerinden gelir ve "içerik view'ı yok oldu" durumundan ayırt edilemez. Abonelik `disposing` hook'unda bırakılır; bu kapanışın her yoluyla, root ortamın yok olmasıyla da olur.
- **Sıra (ölçüldü):** template içerik açanın kendi VCR'ındaysa açan yok olunca `DestroyRef` senkron çalışır, CDK'nın detach'i bir microtask sonra gelir. Overlay `detectChanges()` dönmeden `closed` durumuna geçer ve `closed` tek kez çözülür. Kırmızı-önce: `DestroyRef` nedenini değiştirmek bu testi düşürdü.

### İç içe overlay'ler

- **Escape** yalnız en üsttekini kapatır; basılı tutulan tuş (`event.repeat`) tek basıştır. `closeOnEscape: false` olan overlay tuşu yutar, alttaki kapanmaz. Tooltip abone değildir, alttakine geçirir.
- **Dışa tıklama:** panelden açılmış overlay'in içi ve backdrop'u içeridedir (açan zinciri, `overlay.focus.ts`). Origin'siz overlay'de hem açan bileşen hem açılış anındaki odaklı eleman açan sayılır. Basışı içeride başlayan sürükleme de içeridedir.
- **Odak**, kaybolacaksa açılış anındaki elemana döner. O eleman da kapandıysa (onay kutusunda "Evet" hepsini kapatır) zincirde bir öncekine gider. Açık kalan üst overlay'in odağı alınmaz.
- **Kaydırma kilidi** bütün modallarda ortaktır (`overlay.lock.ts`): ilki kilitler, sonuncusu açar.

### Sınırlar (bilerek)

| Durum | Sonuç |
|---|---|
| Router ile ileri navigasyon (`routerLink`, `router.navigate`), açan route içinde | Açan yok olur → `opener-destroyed` (`navigation` değil) |
| Router ile ileri navigasyon, açan kabukta (route dışında) | Overlay açık kalır. Bugünkü CDK davranışı korunur (ROADMAP'te ayrı karar maddesi) |
| İçerik, açanın dışında bir bileşenin VCR'ıyla açıldı ve o yok oldu | `opener-destroyed` (ayrı neden verilmedi; decisions 2026-12) |
| WebKit / Safari'de fareyle açıldı | Tıklanan düğme odak almaz; odak düğmeye değil, o an odaklı olana döner (alttaki panel ya da `body`). Native `showModal()` da aynı (ölçüldü, Playwright WebKit). Klavyeyle açılınca düğmeye döner |
| Escape basılı tutuldu, son arn overlay kapandı ve altında başka kütüphanenin dialog'u var | Tuş tekrarları o dialog'a ulaşır (koddan çıkarım) |
| Panelden açılan başka kütüphane overlay'ine tıklama | Dışarı sayılabilir; ölçülmedi |
| SSR | Koşu yok. `Location.subscribe` yalnız bir Subject'e abone olur; sunucu `PlatformLocation`'ının olay üretmemesi çıkarım |

## 3. Testler

| Spec | Kapsam |
|---|---|
| `overlay.reason.spec.ts` | `close` (sonuçlu, sonuçsuz, içerikten), Esc, dışa tıklama, backdrop, popstate (`goBack`: `history.pushState` + `back()`), fragment (`changeHash`), açan yok olur, açanın kendi VCR'ında template (senkron, tek yayın), başka VCR (detachments), ilk gelen kazanır (close + açan, Esc + popstate, çift close), `Location` aboneliğinin her yolda ve root ortam yok olunca bırakılması |
| `overlay.types.spec.ts` | `close` dalında `result: R`, diğer dallarda `undefined`; her dalda destructuring; `close` dışında `result` ve bilinmeyen neden derlenmez (`@ts-expect-error`); tipler `public-api`'den |
| `overlay.nested.spec.ts` | Sayfada, top layer dialog'da ve native `<dialog>`'da: modal → modal → onay kutusu, select, popover → modal / tooltip; Escape, backdrop, odak, kilit |

Gerçek tarayıcı geçmişi kullanılır, mock ve `dispatchEvent` kullanılmaz; URL `afterEach`'te `restoreUrl` ile geri yüklenir. Üç motorda üçer koşuda kararlı (2026-12-10). Kırmızı-önce: her neden için ayrı mutasyon, sha256 ile geri alma (decisions 2026-12 "Overlay kapanış nedeni").

## 4. Bağlantılar

- Ana dosya: [overlay.md](overlay.md)
- Kural: [../rules/quality.md](../rules/quality.md) (çok parçalı bileşenin Bitti tanımı (b))
- CDK kaynağı (22.2.7, `fesm2022/_overlay-module-chunk.mjs`): `disposeOnNavigation` → `_location.subscribe(() => this.dispose())`; içerik view'ı yok olunca `attachResult.onDestroy` → microtask `detach()`. Angular `Location` (`@angular/common`, `_location-chunk.mjs`): `subscribe` tarayıcının geçmiş olaylarını verir
