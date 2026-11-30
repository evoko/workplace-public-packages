# Theming

Every colour and size the canvas draws comes from one theme: shapes created by the factories,
selection handles, the drag-to-select rectangle, previews shown while creating, alignment
guides and vertex-edit handles. The theme is plain values; canvas has no dependency on MUI or
any styling library.

## Setting a theme

Pass `theme` to `useEditCanvas`, `useViewCanvas`, or a provider's `options`. Set only the keys
you want to change; everything else keeps its default.

```tsx
// One colour recolours shapes, previews, selection handles and vertex handles.
const canvas = useEditCanvas({ theme: { accent: '#E0002D' } });

// Or change individual parts.
const canvas = useEditCanvas({
  theme: {
    shape: { strokeWidth: 2, borderRadius: 8 },
    guides: { color: 'magenta', dashArray: [4, 4] },
    vertexHandle: { radius: 8, fill: '#000000' },
  },
});
```

The theme is compared by value, so passing a new object literal on every render is fine. When
its values change, the canvas restyles without remounting.

### Without the hooks

```tsx
import { Canvas, setCanvasTheme } from '@bwp-web/canvas';

<Canvas onReady={(canvas) => setCanvasTheme(canvas, { accent: '#E0002D' })} />;
```

- `getCanvasTheme(canvas)` returns the theme a canvas is using.
- `createCanvasTheme(input)` resolves a partial theme into a full one without applying it.
- `defaultCanvasTheme` holds every default (frozen).

## Reference

Colours accept any format Fabric can read: hex, `rgb()`/`rgba()`, `hsl()`/`hsla()` or a named
colour. Sizes are in pixels. "Follows accent" means the key is derived from `accent` unless
you set it yourself.

| Key                            | Default                    | Follows accent | Styles                                                                    |
| ------------------------------ | -------------------------- | -------------- | ------------------------------------------------------------------------- |
| `accent`                       | `#1863D3`                  | —              | Base colour for the keys that follow it                                   |
| `shape.fill`                   | `rgba(24, 99, 211, 0.3)`   | at 0.3 opacity | Fill of new rectangles and polygons                                       |
| `shape.stroke`                 | `#1863D3`                  | yes            | Outline of new rectangles and polygons                                    |
| `shape.strokeWidth`            | `2.5`                      | —              | Outline width of new rectangles and polygons                              |
| `shape.borderRadius`           | `4`                        | —              | Visual corner radius on rectangles loaded with `loadCanvas` (never saved) |
| `circle.fill`                  | `#1863D3`                  | yes            | Fill of new circles                                                       |
| `circle.stroke`                | `#1863D3`                  | yes            | Outline of new circles                                                    |
| `circle.strokeWidth`           | `2.5`                      | —              | Outline width of new circles                                              |
| `selection.borderColor`        | `#1863D3`                  | yes            | Border around a selected object                                           |
| `selection.cornerColor`        | `#1863D3`                  | yes            | Resize and rotate handles                                                 |
| `selection.cornerStrokeColor`  | `#1863D3`                  | yes            | Handle outlines                                                           |
| `selection.cornerSize`         | `13`                       | —              | Handle size                                                               |
| `selection.transparentCorners` | `true`                     | —              | Draw handles as outlines only                                             |
| `selection.marqueeFill`        | `rgba(100, 100, 255, 0.3)` | —              | Fill of the drag-to-select rectangle                                      |
| `selection.marqueeStroke`      | `rgba(255, 255, 255, 0.3)` | —              | Outline of the drag-to-select rectangle                                   |
| `preview.fill`                 | `rgba(24, 99, 211, 0.1)`   | at 0.1 opacity | Fill of the preview shape while dragging                                  |
| `preview.stroke`               | `rgba(24, 99, 211, 0.5)`   | at 0.5 opacity | Preview outline, and the dashed lines that follow the cursor in draw mode |
| `preview.strokeWidth`          | `2.5`                      | —              | Width of preview outlines and draw-mode lines                             |
| `preview.dashArray`            | `[5, 5]`                   | —              | Dash pattern of preview outlines and draw-mode guide lines                |
| `preview.edgeStroke`           | `#1863D3`                  | yes            | Edges already placed in draw mode                                         |
| `preview.vertexRadius`         | `4`                        | —              | Dots placed in draw mode                                                  |
| `preview.vertexFill`           | `#1863D3`                  | yes            | Colour of the dots placed in draw mode                                    |
| `guides.color`                 | `rgba(255, 0, 0, 0.9)`     | —              | Alignment and snapping guide lines                                        |
| `guides.width`                 | `1`                        | —              | Guide line width, in screen pixels                                        |
| `guides.markerSize`            | `2.4`                      | —              | Size of the x markers at snap points, in screen pixels                    |
| `guides.dashArray`             | `[]`                       | —              | Guide dash pattern in screen pixels; empty for solid                      |
| `vertexHandle.radius`          | `6`                        | —              | Vertex-edit handle radius, in screen pixels                               |
| `vertexHandle.fill`            | `#ffffff`                  | —              | Vertex-edit handle fill                                                   |
| `vertexHandle.stroke`          | `#1863D3`                  | yes            | Vertex-edit handle outline                                                |
| `vertexHandle.strokeWidth`     | `2`                        | —              | Vertex-edit handle outline width                                          |

Derived colours need an accent Fabric can read. Other formats, such as `oklch()`, log a
warning and fall back to the default accent; set the derived keys yourself to use them.
Setting the accent replaces the opacity of an accent like `#1863D3CC` with 0.3 / 0.1 / 0.5 for
the derived fills.

## What a theme changes, and when

- **New shapes and previews** use the theme at the moment they are created.
- **Selection handles and the drag-to-select rectangle** update on every object as soon as the
  theme changes.
- **Guides, vertex-edit handles and the visual corner radius** update on the next render.
- **Shapes already on the canvas keep their fill, stroke and stroke width.** Those are saved
  canvas data. To restyle loaded shapes, use `setObjectStyle` / `setObjectStyleByType` on a
  view canvas, or `obj.set()`.
- A theme change does not mark the canvas dirty or add an undo step.

Per-call options still beat the theme: `fill` / `stroke` / `strokeWidth` on the shape
factories, `previewStyle` on `enableDragToCreate`, and `style` on `enableDrawToCreate`.

## Examples

### Dark mode

```tsx
const canvas = useEditCanvas({
  theme: isDarkMode
    ? {
        accent: '#5B9BFF',
        vertexHandle: { fill: '#1E1E1E' },
        selection: { marqueeFill: 'rgba(255, 255, 255, 0.1)' },
      }
    : undefined,
});
```

### Following an MUI theme

```tsx
const muiTheme = useTheme();
const canvas = useEditCanvas({
  theme: { accent: muiTheme.palette.primary.main },
});
```

## Overlays

Overlay components (`ObjectOverlay`, `OverlayContent`, …) are not part of the theme. They are
plain `<div>`s: style them with `style` and `className`. See [Overlay](./overlay.md).
