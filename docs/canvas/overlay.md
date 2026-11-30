# Overlay

React components for positioning DOM content over Fabric canvas objects. Overlays stay in sync with pan, zoom, move, scale, and rotate transforms, letting you render rich UI (icons, labels, badges) on top of canvas shapes.

The five components compose together:

1. **`OverlayContainer`** — optional wrapper that optimises panning performance for many overlays
2. **`ObjectOverlay`** — positions a container over a specific canvas object
3. **`OverlayContent`** — scales its children to fit within the overlay bounds
4. **`FixedSizeContent`** — keeps children at a constant screen size inside `OverlayContent`
5. **`OverlayBadge`** — an absolutely-positioned badge with zoom-based scaling

---

## `OverlayContainer`

An optional wrapper for `ObjectOverlay` elements that optimises panning performance. During pan, every overlay moves by the same pixel delta (the viewport translation changes, but object positions and zoom stay the same). `OverlayContainer` applies the viewport translation on a single wrapper element, so panning requires **one DOM write** instead of one per overlay.

```tsx
import {
  OverlayContainer,
  ObjectOverlay,
  OverlayContent,
} from '@bwp-web/canvas';

<OverlayContainer canvasRef={canvasRef}>
  {objects.map((obj) => (
    <ObjectOverlay key={obj.data?.id} object={obj}>
      <OverlayContent>
        <MyLabel>{obj.data?.name}</MyLabel>
      </OverlayContent>
    </ObjectOverlay>
  ))}
</OverlayContainer>;
```

### Props (`OverlayContainerProps`)

| Prop        | Type                              | Required | Description                                                                                               |
| ----------- | --------------------------------- | -------- | --------------------------------------------------------------------------------------------------------- |
| `canvasRef` | `RefObject<FabricCanvas \| null>` | No       | Ref to the Fabric canvas instance. Optional when used inside a provider — read from context automatically |
| `children`  | `ReactNode`                       | No       | `ObjectOverlay` elements to wrap                                                                          |

Also accepts `HTMLAttributes<HTMLDivElement>` (`className`, `style`, …), merged over the defaults.

### How it works

The container renders a `position: absolute` wrapper that applies `transform: translate(vt[4], vt[5])` — the viewport translation — on every `after:render` event. `ObjectOverlay` instances inside the container detect it via React context and position themselves relative to the canvas origin (without viewport translation). During pan, only the container's transform changes (1 DOM write); individual overlays cache their position and skip redundant writes since their base coordinates haven't changed.

Without `OverlayContainer`, `ObjectOverlay` works standalone — it includes the full viewport transform in its own position, which is correct but requires a DOM write per overlay per pan frame.

---

## `ObjectOverlay`

A `<div>` positioned absolutely over a Fabric canvas object, sized to the object's screen-space dimensions.

```tsx
import { ObjectOverlay } from '@bwp-web/canvas';

// Inside a ViewCanvasProvider or EditCanvasProvider — canvasRef is read from context:
<ObjectOverlay object={deskObj}>
  <OverlayContent>
    <MyLabel>{desk.name}</MyLabel>
  </OverlayContent>
</ObjectOverlay>

// Or pass canvasRef explicitly (e.g. when used outside a provider):
<ObjectOverlay canvasRef={canvasRef} object={deskObj}>
  <OverlayContent>
    <MyLabel>{desk.name}</MyLabel>
  </OverlayContent>
</ObjectOverlay>
```

Must be rendered inside a container that is `position: relative` and wraps the `<Canvas>` component.

### Props (`ObjectOverlayProps`)

Extends `HTMLAttributes<HTMLDivElement>`: `className`, `style`, `data-*` and event handlers are passed to the element. `style` is merged over the defaults.

| Prop        | Type                                | Required | Description                                                                                                                                                                                          |
| ----------- | ----------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `canvasRef` | `RefObject<FabricCanvas \| null>`   | No       | Ref to the Fabric canvas instance. Optional when used inside a `ViewCanvasProvider` or `EditCanvasProvider` — the ref is read from context automatically. If provided, takes precedence over context |
| `object`    | `FabricObject \| null \| undefined` | Yes      | The Fabric object to overlay. Nothing renders when `null`/`undefined`                                                                                                                                |
| `children`  | `ReactNode`                         | No       | Content to render inside the overlay                                                                                                                                                                 |

### Default styles

Flex column, `position: absolute`, `pointerEvents: none`, `alignItems: center`, `justifyContent: center`, `zIndex: 1`. All overridable via `style`. Do not set `transform`, `width` or `height`: the overlay writes them every frame.

### How it works

The component subscribes to `after:render` and per-object `moving`/`scaling`/`rotating` events. On each update it computes the object's screen-space position, size, and rotation and applies them as inline styles using `transform: translate()` (GPU-composited, no layout recalculation). Width and height are only written when they actually change, preventing unnecessary `ResizeObserver` notifications during pan.

When inside an `OverlayContainer`, positioning excludes the viewport translation (the container handles it) and the previous transform is cached — during pan, all individual overlay writes are skipped entirely.

---

## `OverlayContent`

Scales its children to fit within the parent's bounds (typically an `ObjectOverlay`). Content is measured at its natural size, then scaled down or up (capped at `maxScale`) to fill the available space while maintaining aspect ratio.

```tsx
import { OverlayContent } from '@bwp-web/canvas';

<ObjectOverlay object={obj}>
  <OverlayContent padding={6} maxScale={2}>
    <MyBadge>{label}</MyBadge>
  </OverlayContent>
</ObjectOverlay>;
```

### Props (`OverlayContentProps`)

Extends `HTMLAttributes<HTMLDivElement>`: `className`, `style`, `data-*` and event handlers are passed to the element. `style` is merged over the defaults.

| Prop       | Type        | Default | Description                                                 |
| ---------- | ----------- | ------- | ----------------------------------------------------------- |
| `children` | `ReactNode` | —       | Content to render                                           |
| `padding`  | `number`    | `6`     | Padding in pixels between the content and the parent bounds |
| `maxScale` | `number`    | `2`     | Maximum scale factor applied to the content                 |

### CSS custom property: `--overlay-scale`

`OverlayContent` sets a `--overlay-scale` CSS custom property on its inner element with the current computed scale value. This allows child components (like `FixedSizeContent`) to counter-scale and maintain constant screen size.

### How it works

A `ResizeObserver` watches both the outer container and the inner content wrapper. When either changes size:

1. The inner content's natural size is measured via `scrollWidth`/`scrollHeight` (unaffected by CSS transforms)
2. The scale is calculated as `min(containerW / (natW + padding*2), containerH / (natH + padding*2), maxScale)`
3. A CSS `transform: scale(...)` is applied to the inner wrapper
4. The `--overlay-scale` property is updated

The observer watches the inner wrapper too, so it recalculates when children toggle visibility (e.g. `FixedSizeContent` collapsing via `display: none`).

---

## `FixedSizeContent`

Keeps children at their natural CSS pixel size inside an `OverlayContent`, counter-scaling against `OverlayContent`'s fit-to-container transform. Icons and other siblings still scale to fill the object bounds as usual, while content wrapped in `FixedSizeContent` stays at a constant screen size.

```tsx
import {
  ObjectOverlay,
  OverlayContent,
  FixedSizeContent,
} from '@bwp-web/canvas';

<ObjectOverlay object={obj}>
  <OverlayContent>
    <div
      style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}
    >
      <MyIcon /> {/* scales to fit */}
      <FixedSizeContent>
        <Typography noWrap>Always 14px, truncates</Typography>
      </FixedSizeContent>
    </div>
  </OverlayContent>
</ObjectOverlay>;
```

### Props (`FixedSizeContentProps`)

Extends `HTMLAttributes<HTMLDivElement>`: `className`, `style`, `data-*` and event handlers are passed to the element. `style` is merged over the defaults.

| Prop                | Type        | Default | Description                                                                                                                 |
| ------------------- | ----------- | ------- | --------------------------------------------------------------------------------------------------------------------------- |
| `children`          | `ReactNode` | —       | Content to render at fixed size                                                                                             |
| `hideOnOverflow`    | `boolean`   | `true`  | Collapse element (`display: none`) when showing it would cause `OverlayContent` to shrink below its natural size vertically |
| `truncationPadding` | `number`    | `4`     | Horizontal padding in pixels subtracted from the available width when calculating the truncation `maxWidth`                 |
| `truncateChildren`  | `boolean`   | `true`  | Give each child element inline truncation styles. Pass `false` to style children yourself with `sx` or `className`          |

### Behavior

- **Counter-scaling**: Uses `transform: scale(calc(1 / var(--overlay-scale, 1)))` to cancel out `OverlayContent`'s scaling, so children render at their native CSS size regardless of zoom.
- **Horizontal truncation**: Text that overflows horizontally is truncated with an ellipsis. The available width is the overlay container width minus `truncationPadding * 2`. Each child element gets `max-width: 100%; overflow: hidden; text-overflow: ellipsis`, merged under its own `style`; it also needs `white-space: nowrap` (for example `<Typography noWrap>`) to show the "…". A child component must pass `style` through to its DOM element. These are inline styles, so a child's `sx` or `className` cannot override them; use the child's `style`, or pass `truncateChildren={false}` and handle truncation yourself.
- **Display**: When the element is shown again after being hidden, it gets back your `style.display` if you set one (default `flex`).
- **Vertical overflow hiding**: When `hideOnOverflow` is `true` (default), the element is collapsed (`display: none`) as soon as the overlay container is too short to fit both the fixed-size content and its siblings at their natural size. Once there is enough room again (e.g. zooming in), the element reappears. This frees layout space for siblings so `OverlayContent` recalculates its scale using only the remaining content.
- **Fallback**: When used outside `OverlayContent` (e.g. directly inside `ObjectOverlay`), the `--overlay-scale` fallback of `1` means no counter-scaling is applied and children render at their natural size.

### How the vertical hide/show works

1. On mount, the total parent content height (siblings + this element) is cached
2. A `ResizeObserver` on the nearest overflow-hidden ancestor (OverlayContent outer Stack) triggers a check on each resize
3. The check compares the container height to the cached total content height
4. If the container is too short, the element is hidden (`display: none`) — the cached height remains stable so the decision is deterministic
5. If the container grows large enough, the element is shown, re-measured, and verified to ensure it actually fits
6. The cache is kept fresh while the element is visible

This avoids feedback loops: hiding the element changes `OverlayContent`'s scale, but the cached height from the last visible state prevents oscillation.

---

## `OverlayBadge`

An absolutely-positioned element (icon, status dot, badge) anchored to a specific position within an `ObjectOverlay`. Unlike `OverlayContent` which scales content to fit, `OverlayBadge` uses **zoom-based scaling** — it reads the current zoom level from the `--overlay-zoom` CSS variable set by `ObjectOverlay` and scales to `clamp(zoom, minScale, maxScale)`, giving deterministic sizing regardless of the initial zoom level.

```tsx
import { ObjectOverlay, OverlayContent, OverlayBadge } from '@bwp-web/canvas';

<ObjectOverlay object={obj}>
  <OverlayContent>
    <MyIcon />
    <FixedSizeContent>
      <Typography>Label</Typography>
    </FixedSizeContent>
  </OverlayContent>
  <OverlayBadge top={-5} right={-5}>
    <StatusDot />
  </OverlayBadge>
</ObjectOverlay>;
```

### Props (`OverlayBadgeProps`)

Extends `HTMLAttributes<HTMLDivElement>`: `className`, `style`, `data-*` and event handlers are passed to the element. `style` is merged over the defaults.

| Prop       | Type               | Default | Description                                                     |
| ---------- | ------------------ | ------- | --------------------------------------------------------------- |
| `children` | `ReactNode`        | —       | Content to render                                               |
| `maxScale` | `number`           | `1.5`   | Maximum scale factor                                            |
| `minScale` | `number`           | `0.5`   | Minimum scale factor                                            |
| `top`      | `number \| string` | —       | Top offset (number → px, string → CSS value)                    |
| `right`    | `number \| string` | —       | Right offset                                                    |
| `bottom`   | `number \| string` | —       | Bottom offset                                                   |
| `left`     | `number \| string` | —       | Left offset                                                     |
| `circular` | `boolean`          | `false` | Position on the inscribed ellipse instead of the rectangle edge |

### Behavior

- **Zoom-based scaling**: The badge reads the `--overlay-zoom` CSS variable from `ObjectOverlay` and scales to `clamp(zoom, minScale, maxScale)`. Scaling is deterministic — the same zoom level always produces the same badge size, regardless of the initial zoom when the overlay was mounted.
- **Center-origin scaling**: The badge always scales from its center, so it stays visually centered at its anchor point regardless of scale.
- **Circular positioning**: When `circular` is `true`, the badge is placed on the inscribed ellipse of the overlay bounds rather than at the rectangle edge. The angle is derived from which anchor props are specified (`top` + `right` → 45°, `top` alone → 90°, etc.) and the anchor values are applied as pixel offsets from the ellipse point. This is useful for circular or elliptical canvas objects where the rectangle corner would be far from the visible shape edge.
- **Counter-scaling inside `OverlayContent`**: When placed inside `OverlayContent`, the badge automatically reads `--overlay-scale` and counter-scales to maintain its own independent size.
- **Pointer events**: Defaults to `pointerEvents: 'auto'`, re-enabling interaction since `ObjectOverlay` sets `pointerEvents: 'none'`. Override via `style` if needed.
- **Overflow**: The badge can visually overflow outside the `ObjectOverlay` bounds (e.g. negative offsets for corner badges). `ObjectOverlay` does not clip its children.

### How it works

1. A `ResizeObserver` watches the parent element (typically `ObjectOverlay`'s element)
2. On each resize, the `--overlay-zoom` CSS variable (set by `ObjectOverlay`) is read via inline style walk (no `getComputedStyle`)
3. The scale is computed as `clamp(zoom, minScale, maxScale)` and applied via `transform: scale(...)`
4. If `--overlay-scale` is present (inside `OverlayContent`), the badge divides by it to counter-scale

---

## Composing overlays

A typical setup wraps all overlays in an `OverlayContainer` for pan performance, then renders `ObjectOverlay` for each canvas object with `OverlayContent` handling scaling, `FixedSizeContent` for labels, and `OverlayBadge` for status indicators:

```tsx
<OverlayContainer>
  {objects.map((obj) => (
    <ObjectOverlay key={obj.data?.id} object={obj}>
      <OverlayContent>
        <StatusIcon status={obj.data?.status} />
        <FixedSizeContent>
          <Typography noWrap sx={{ fontSize: 12, fontWeight: 600 }}>
            {obj.data?.name}
          </Typography>
          <Typography noWrap sx={{ fontSize: 10, color: 'text.secondary' }}>
            {obj.data?.subtitle}
          </Typography>
        </FixedSizeContent>
      </OverlayContent>
      <OverlayBadge top={-5} right={-5}>
        <Box
          sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: 'green' }}
        />
      </OverlayBadge>
    </ObjectOverlay>
  ))}
</OverlayContainer>
```

In this pattern:

- `OverlayContainer` handles viewport translation during pan — one DOM write instead of one per overlay
- `StatusIcon` scales up/down with the object size
- The `Typography` labels stay at constant font sizes (12px / 10px), truncate with ellipsis when too wide, and hide entirely when the object is too small to fit them vertically
- The `OverlayBadge` dot stays anchored at the top-right corner and scales proportionally with zoom
