# Hooks & Context

The primary hooks (`useEditCanvas`, `useViewCanvas`) are the entry points for using the canvas. Both return an `onReady` callback that must be passed to the `<Canvas>` component.

For apps where multiple sibling components need access to canvas state, **context providers** (`EditCanvasProvider`, `ViewCanvasProvider`) wrap the hooks and expose the full API via React context — no bridge context or prop drilling needed.

Additional utility hooks (`useCanvasEvents`, `useCanvasTooltip`, `useCanvasClick`, `useObjectOverlay`) handle common patterns that would otherwise require manual event wiring.

## `useEditCanvas(options?)`

Full-featured editing hook with shape creation, selection, pan/zoom, alignment, vertex editing, keyboard shortcuts, and serialization.

```tsx
const canvas = useEditCanvas({
  theme: { accent: '#1863D3' }, // colours and sizes (see theming.md)
  canvasData: savedJson, // auto-load canvas data (objects available via canvas.objects)
  filter: (obj) => ids.includes(obj.data?.id), // filter loaded objects
  invertBackground: isDarkMode, // reactive background inversion
  enableAlignment: true, // master toggle for all alignment/snapping
  scaledStrokes: true, // zoom-independent stroke widths
  keyboardShortcuts: true, // Delete/Backspace to remove selected
  vertexEdit: true, // double-click polygon to edit vertices
  panAndZoom: true, // scroll to zoom, Cmd/Ctrl+drag to pan
  rotationSnap: { interval: 15 }, // Shift+rotate snaps to 15 degrees
  autoFitToBackground: true, // auto-fit viewport to background image
  backgroundResize: true, // auto-downscale large uploaded images
  trackChanges: true, // expose isDirty / resetDirty
  onReady: (canvas) => {}, // called after canvasData load + features init
});
```

### Return value

| Property               | Type                                   | Description                                                                                                                 |
| ---------------------- | -------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `onReady`              | `(canvas) => void`                     | Pass to `<Canvas onReady={...}>`                                                                                            |
| `canvasRef`            | `RefObject<FabricCanvas>`              | Direct access to the Fabric canvas                                                                                          |
| `zoom`                 | `number`                               | Current zoom level (reactive)                                                                                               |
| `objects`              | `FabricObject[]`                       | Canvas objects (reactive). Populated from `canvasData` on load, and kept in sync as objects are added or removed at runtime |
| `isLoading`            | `boolean`                              | Whether canvas data is currently being loaded                                                                               |
| `selected`             | `FabricObject[]`                       | Currently selected objects (reactive)                                                                                       |
| `isEditingVertices`    | `boolean`                              | Whether vertex edit mode is active (reactive)                                                                               |
| `viewport.mode`        | `ViewportMode`                         | Current viewport mode (`'select'` or `'pan'`)                                                                               |
| `viewport.setMode`     | `(mode) => void`                       | Switch viewport mode                                                                                                        |
| `viewport.reset`       | `() => void`                           | Reset viewport (fits to background if present)                                                                              |
| `viewport.zoomIn`      | `(step?) => void`                      | Zoom in toward center                                                                                                       |
| `viewport.zoomOut`     | `(step?) => void`                      | Zoom out from center                                                                                                        |
| `viewport.panToObject` | `(object, options?) => void`           | Pan viewport to center on an object                                                                                         |
| `viewport.zoomToFit`   | `(object, options?) => void`           | Zoom and pan to fit a specific object                                                                                       |
| `setMode`              | `(setup \| null) => void`              | Activate an interaction mode or deactivate                                                                                  |
| `setBackground`        | `(url, opts?) => Promise<FabricImage>` | Load a background image (see below)                                                                                         |
| `isDirty`              | `boolean`                              | Whether canvas has been modified since last `resetDirty()`. Enabled by default (disable via `trackChanges: false`)          |
| `resetDirty`           | `() => void`                           | Reset the dirty flag (e.g. after a successful save)                                                                         |
| `markDirty`            | `() => void`                           | Manually mark the canvas as dirty (e.g. after a custom operation)                                                           |
| `undo`                 | `() => Promise<void>`                  | Undo last change (requires `history: true`)                                                                                 |
| `redo`                 | `() => Promise<void>`                  | Redo previously undone change (requires `history: true`)                                                                    |
| `canUndo`              | `boolean`                              | Whether undo is available (reactive, requires `history: true`)                                                              |
| `canRedo`              | `boolean`                              | Whether redo is available (reactive, requires `history: true`)                                                              |
| `lockLightMode`        | `boolean \| undefined`                 | Whether the canvas is locked to light mode. Read from loaded canvas data                                                    |
| `setLockLightMode`     | `(value: boolean) => void`             | Update lockLightMode on both the canvas instance and React state                                                            |

### Options

| Option            | Type                                | Default | Description                                                                                                           |
| ----------------- | ----------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------- |
| `theme`           | `CanvasThemeInput`                  | —       | Colours and sizes for everything the canvas draws. Partial; reactive (compared by value). See [Theming](./theming.md) |
| `enableAlignment` | `boolean`                           | `true`  | Master toggle for all alignment guides and cursor snapping                                                            |
| `alignment`       | `boolean \| ObjectAlignmentOptions` | `true`  | Object alignment guides on move/scale                                                                                 |
| `rotationSnap`    | `boolean \| RotationSnapOptions`    | `true`  | Shift+rotate angle snapping                                                                                           |
| `scaledStrokes`   | `boolean`                           | `true`  | Keep stroke widths constant at any zoom level                                                                         |

> **Border radius scaling** is automatically enabled in both `useEditCanvas` and `useViewCanvas`. Objects loaded via `loadCanvas` get a visual border radius that stays uniform regardless of non-uniform scaling. See [Serialization — `enableScaledBorderRadius`](./serialization.md#enablescaledborderradiuscanvas---void).
> | `keyboardShortcuts` | `boolean` | `true` | Delete/Backspace to remove selected objects |
> | `vertexEdit` | `boolean` | `true` | Double-click polygon to edit vertices |
> | `panAndZoom` | `boolean \| PanAndZoomOptions` | `true` | Pan and zoom controls |
> | `autoFitToBackground` | `boolean` | `true` | Auto-fit viewport to background image after `onReady` |
> | `backgroundResize` | `boolean \| ResizeImageOptions` | `true` | Auto-downscale large images on upload |
> | `trackChanges` | `boolean` | `true` | Track canvas mutations (object + background changes) and expose `isDirty` / `resetDirty` / `markDirty` |
> | `borderRadius` | `boolean` | `true` | Apply the theme's visual border radius (`theme.shape.borderRadius`) to loaded Rects. Pass `false` to disable |
> | `history` | `boolean \| HistoryOptions` | `false` | Enable snapshot-based undo/redo |
> | `canvasData` | `CanvasJSON \| object` | — | Canvas data to load automatically. Objects available via `objects` return value |
> | `filter` | `(obj: FabricObject) => boolean` | — | Filter function for loaded objects. Only relevant when `canvasData` is provided |
> | `invertBackground` | `boolean` | — | Whether background should be inverted. Reactive — changes apply automatically |
> | `onReady` | `(canvas) => void \| Promise<void>` | — | Called after canvasData load + features init |

### `setMode` — interaction mode lifecycle

```tsx
// Activate drag-to-create mode
canvas.setMode((c, viewport) =>
  enableDragToCreate(c, factory, {
    viewport,
    onCreated: () => canvas.setMode(null),
  }),
);

// Deactivate — automatically calls cleanup from the previous mode
canvas.setMode(null);
```

The `setMode` function accepts a `ModeSetup` — a function that receives `(canvas, viewport?)` and optionally returns a cleanup function. When a new mode is set, the previous mode's cleanup is called automatically.

> `setMode` now saves per-object selectability before disabling it, and restores it when returning to select mode. Objects added during the mode default to selectable.

### `setBackground` — background image replacement

```tsx
// Basic usage
await canvas.setBackground(url);

// Preserve the current contrast when replacing the image
await canvas.setBackground(url, { preserveContrast: true });
```

When `preserveContrast` is set, the current background contrast is saved before loading the new image and re-applied afterwards.

### Dirty tracking

Enabled by default. The hook listens to `object:added`, `object:removed`, `object:modified`, and `background:modified` events and sets `isDirty` to `true` on any change. This covers object create/edit/delete as well as background image, contrast, and invert changes. Pass `trackChanges: false` to disable.

```tsx
const canvas = useEditCanvas();

// After any object or background mutation:
canvas.isDirty; // true

// After saving:
canvas.resetDirty();
canvas.isDirty; // false

// For custom operations not tracked automatically:
canvas.markDirty();
canvas.isDirty; // true
```

### Undo/redo

Enable with `history: true` (or pass `{ maxSize: 50 }` to customize). The hook listens to object mutations and captures serialized snapshots (debounced at 300ms).

```tsx
const canvas = useEditCanvas({ history: true });

canvas.undo(); // restore previous state
canvas.redo(); // restore next state
canvas.canUndo; // boolean (reactive)
canvas.canRedo; // boolean (reactive)
```

An initial snapshot is captured after `onReady` resolves, so loaded data is included as the baseline state.

---

## `useViewCanvas(options?)`

Read-only hook. Objects cannot be selected, created, edited, or deleted. The canvas is always in pan mode.

```tsx
const canvas = useViewCanvas({
  canvasData: savedJson, // auto-load canvas data
  filter: (obj) => objectIds.includes(obj.data?.id),
  invertBackground: isDarkMode, // reactive background inversion
  scaledStrokes: true,
  panAndZoom: true,
  autoFitToBackground: true,
  theme: { shape: { borderRadius: 4 } },
});

// objects and loading state available from the hook:
canvas.objects; // FabricObject[]
canvas.isLoading; // boolean
```

### Options

| Option             | Type                                | Default | Description                                                                                                           |
| ------------------ | ----------------------------------- | ------- | --------------------------------------------------------------------------------------------------------------------- |
| `theme`            | `CanvasThemeInput`                  | —       | Colours and sizes for everything the canvas draws. Partial; reactive (compared by value). See [Theming](./theming.md) |
| `borderRadius`     | `boolean`                           | `true`  | Apply the theme's visual border radius (`theme.shape.borderRadius`) to loaded Rects. Pass `false` to disable          |
| `canvasData`       | `CanvasJSON \| object`              | —       | Canvas data to load automatically. Objects available via `objects` return value                                       |
| `filter`           | `(obj: FabricObject) => boolean`    | —       | Filter function for loaded objects. Only relevant when `canvasData` is provided                                       |
| `invertBackground` | `boolean`                           | —       | Whether background should be inverted. Reactive — changes apply automatically                                         |
| `onReady`          | `(canvas) => void \| Promise<void>` | —       | Called after canvasData load + features init                                                                          |

### Return value

| Property               | Type                          | Description                                                              |
| ---------------------- | ----------------------------- | ------------------------------------------------------------------------ |
| `onReady`              | `(canvas) => void`            | Pass to `<Canvas onReady={...}>`                                         |
| `canvasRef`            | `RefObject<FabricCanvas>`     | Direct access to the Fabric canvas                                       |
| `zoom`                 | `number`                      | Current zoom level (reactive)                                            |
| `objects`              | `FabricObject[]`              | Loaded objects (reactive). Populated when `canvasData` is provided       |
| `isLoading`            | `boolean`                     | Whether canvas data is currently being loaded                            |
| `viewport.reset`       | `() => void`                  | Reset viewport                                                           |
| `viewport.zoomIn`      | `(step?) => void`             | Zoom in                                                                  |
| `viewport.zoomOut`     | `(step?) => void`             | Zoom out                                                                 |
| `viewport.panToObject` | `(object, options?) => void`  | Pan viewport to center on an object                                      |
| `viewport.zoomToFit`   | `(object, options?) => void`  | Zoom and pan to fit a specific object                                    |
| `setObjectStyle`       | `(id, style) => void`         | Update one object by `data.id`                                           |
| `setObjectStyles`      | `(Record<id, style>) => void` | Batch-update multiple objects by `data.id`                               |
| `setObjectStyleByType` | `(type, style) => void`       | Update all objects matching `data.type`                                  |
| `lockLightMode`        | `boolean \| undefined`        | Whether the canvas is locked to light mode. Read from loaded canvas data |

### `ViewObjectStyle`

The style object accepted by the `setObjectStyle*` methods:

```typescript
interface ViewObjectStyle {
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
  opacity?: number;
  visible?: boolean;
}
```

### Styling objects

```tsx
// Single object by ID
canvas.setObjectStyle('room-42', { fill: '#ff0000' });

// Multiple objects by ID in one render pass
canvas.setObjectStyles({
  'room-42': { fill: '#ff0000' },
  'room-43': { fill: '#00ff00', opacity: 0.5 },
});

// All objects of a type
canvas.setObjectStyleByType('DESK', { fill: '#cccccc' });
```

---

## Context providers

When multiple sibling components need access to canvas state (dirty flag, viewport controls, selected objects, etc.), use the context providers instead of calling `useEditCanvas` / `useViewCanvas` directly. The providers call the hooks internally and expose the full return value via React context.

### Internal context split

Each provider internally splits state into **three React contexts** for performance:

| Context                  | Contains                                              | Changes when                      |
| ------------------------ | ----------------------------------------------------- | --------------------------------- |
| **Ref context** (shared) | `canvasRef`                                           | Never (stable ref)                |
| **Viewport context**     | `zoom`, `viewport`                                    | Every scroll/zoom                 |
| **State context**        | Everything else (`selected`, `isDirty`, `objects`, …) | Selection, dirty, undo/redo, etc. |

This means `ObjectOverlay`, `useCanvasEvents`, `useCanvasTooltip`, and `useCanvasClick` — which only need `canvasRef` — do **not** re-render when zoom, selection, or other state changes. Consumers can use fine-grained hooks to subscribe to only the slice they need.

### `EditCanvasProvider`

```tsx
import {
  EditCanvasProvider,
  useEditCanvasContext,
  useEditCanvasState,
  useEditCanvasViewport,
  Canvas,
} from '@bwp-web/canvas';

function App() {
  return (
    <EditCanvasProvider
      options={{
        canvasData: savedJson,
        invertBackground: isDarkMode,
        history: true,
      }}
    >
      <MyCanvas />
      <BottomAppBar />
      <ZoomDisplay />
    </EditCanvasProvider>
  );
}

function MyCanvas() {
  // Full context — subscribes to all state changes
  const { onReady } = useEditCanvasContext();
  return <Canvas onReady={onReady} />;
}

function BottomAppBar() {
  // State only — does NOT re-render on zoom/scroll
  const { isDirty, resetDirty } = useEditCanvasState();
  return (
    <SaveButton
      disabled={!isDirty}
      onClick={() => {
        save();
        resetDirty();
      }}
    />
  );
}

function ZoomDisplay() {
  // Viewport only — does NOT re-render on selection/dirty changes
  const { zoom } = useEditCanvasViewport();
  return <span>{Math.round(zoom * 100)}%</span>;
}
```

### Context hooks

| Hook                      | Subscribes to         | Use for                                      |
| ------------------------- | --------------------- | -------------------------------------------- |
| `useEditCanvasContext()`  | All three contexts    | Full API access (backward compatible)        |
| `useEditCanvasViewport()` | Viewport context only | Zoom displays, viewport toolbars             |
| `useEditCanvasState()`    | State context only    | Save buttons, selection panels, undo/redo UI |

`useEditCanvasContext()` returns the same shape as `useEditCanvas()` — all properties listed in the [return value table](#return-value) are available. Throws if called outside of an `EditCanvasProvider`.

A non-throwing variant `useEditCanvasContextSafe()` returns `null` when called outside a provider — useful for components that work with or without context.

### `ViewCanvasProvider`

```tsx
import {
  ViewCanvasProvider,
  useViewCanvasContext,
  useViewCanvasViewport,
  Canvas,
} from '@bwp-web/canvas';

function App() {
  return (
    <ViewCanvasProvider
      options={{
        canvasData: savedJson,
        invertBackground: isDarkMode,
        scaledStrokes: true,
      }}
    >
      <MyCanvas />
      <MyToolbar />
    </ViewCanvasProvider>
  );
}

function MyCanvas() {
  const { onReady, objects, isLoading } = useViewCanvasContext();
  return <Canvas onReady={onReady} />;
}

function MyToolbar() {
  // Viewport only — does NOT re-render on objects/loading changes
  const { viewport } = useViewCanvasViewport();
  return (
    <ZoomControls onZoomIn={viewport.zoomIn} onZoomOut={viewport.zoomOut} />
  );
}
```

| Hook                      | Subscribes to         | Use for                               |
| ------------------------- | --------------------- | ------------------------------------- |
| `useViewCanvasContext()`  | All three contexts    | Full API access (backward compatible) |
| `useViewCanvasViewport()` | Viewport context only | Zoom displays, viewport toolbars      |
| `useViewCanvasState()`    | State context only    | Object lists, loading indicators      |

A non-throwing variant `useViewCanvasContextSafe()` returns `null` when called outside a provider.

### Using utility hooks and overlay components with context

When used inside a context provider, utility hooks and overlay components **read `canvasRef` from the shared ref context automatically** — no need to destructure or pass it explicitly. Because the ref context holds a stable `RefObject` that never changes identity, these components do not re-render when canvas state changes:

```tsx
function MyTooltipLayer() {
  // No canvasRef needed — reads from nearest provider
  const tooltip = useCanvasTooltip({
    getContent: (obj) => obj.data,
  });
  // ...
}

function MyOverlays({ objects }) {
  // ObjectOverlay reads canvasRef from context automatically
  return objects.map((obj) => (
    <ObjectOverlay key={obj.data?.id} object={obj}>
      <OverlayContent>...</OverlayContent>
    </ObjectOverlay>
  ));
}
```

The explicit `canvasRef` prop/argument is still supported for use outside of a provider:

```tsx
// Without context — pass canvasRef explicitly
const tooltip = useCanvasTooltip(canvasRef, { getContent: (obj) => obj.data });
<ObjectOverlay canvasRef={canvasRef} object={obj}>
  ...
</ObjectOverlay>;
```

### When to use hooks vs context

| Pattern                                           | Use when                                                                              |
| ------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `useEditCanvas()` directly                        | Single component owns the canvas, no sibling access needed                            |
| `<EditCanvasProvider>` + `useEditCanvasContext()` | Multiple siblings need canvas state; simple code, re-renders on any change            |
| `<EditCanvasProvider>` + fine-grained hooks       | Multiple siblings need canvas state; optimal performance with selective subscriptions |

The hooks and providers are interchangeable — the provider simply wraps the hook in React context. Both support the same options.

---

## `<Canvas>` component

A thin React wrapper around a Fabric.js canvas element. By default, the canvas fills its parent container and resizes automatically.

```tsx
{
  /* Auto-fill mode (default) — fills 100% of parent width and height */
}
<div style={{ width: 800, height: 600 }}>
  <Canvas onReady={canvas.onReady} />
</div>;

{
  /* Fixed-size mode — pass both width and height */
}
<Canvas onReady={canvas.onReady} width={800} height={600} />;
```

### Sizing behavior

- **Auto-fill** (default): When `width` and `height` are omitted, the canvas wrapper gets `width: 100%; height: 100%` and a `ResizeObserver` keeps the Fabric canvas in sync with the container. The viewport transform (pan/zoom) is preserved across resize.
- **Fixed-size**: When both `width` and `height` are provided, the canvas uses those exact dimensions with no resize observer.

| Prop                | Type                             | Default | Description                                                                                               |
| ------------------- | -------------------------------- | ------- | --------------------------------------------------------------------------------------------------------- |
| `onReady`           | `(canvas: FabricCanvas) => void` | —       | Called when the Fabric canvas is initialized                                                              |
| `width`             | `number`                         | —       | Canvas width in pixels. Omit for auto-fill                                                                |
| `height`            | `number`                         | —       | Canvas height in pixels. Omit for auto-fill                                                               |
| `className`         | `string`                         | —       | CSS class for the container div                                                                           |
| `style`             | `CSSProperties`                  | —       | Inline styles for the container div                                                                       |
| `keyboardShortcuts` | `boolean`                        | `false` | Enable Delete/Backspace shortcuts. Set to `true` when using `<Canvas>` standalone without `useEditCanvas` |
| `fabricOptions`     | `Record<string, unknown>`        | —       | Additional options passed to the Fabric.js Canvas constructor                                             |

---

## `useCanvasEvents(events)` / `useCanvasEvents(canvasRef, events)`

Subscribe to Fabric canvas events with automatic cleanup. Handlers are stored in a ref so the latest version is always called without re-subscribing.

When called inside an `EditCanvasProvider` or `ViewCanvasProvider`, `canvasRef` is read from context automatically:

```tsx
import { useCanvasEvents } from '@bwp-web/canvas';

// Inside a provider — canvasRef is implicit
useCanvasEvents({
  'object:added': (e) => updateList(),
  'object:modified': () => setDirty(true),
  'object:removed': () => updateList(),
});

// Outside a provider — pass canvasRef explicitly
useCanvasEvents(editor.canvasRef, {
  'object:added': (e) => updateList(),
  'object:modified': () => setDirty(true),
});
```

### `CanvasEventHandlers`

A mapped type over Fabric's `CanvasEvents` — each key is a valid event name and each handler receives the correctly-typed event payload.

```typescript
type CanvasEventHandlers = {
  [K in keyof CanvasEvents]?: (event: CanvasEvents[K]) => void;
};
```

---

## `useCanvasTooltip<T>(options)` / `useCanvasTooltip<T>(canvasRef, options)`

Track mouse hover over canvas objects and return tooltip state. Handles `mouse:over`/`mouse:out`, viewport-aware position calculation, and position updates during pan/zoom.

When called inside a provider, `canvasRef` is read from context automatically:

```tsx
import { useCanvasTooltip } from '@bwp-web/canvas';

// Inside a provider — canvasRef is implicit
const tooltip = useCanvasTooltip({
  getContent: (obj) =>
    obj.data ? { id: obj.data.id, type: obj.data.type } : null,
});

// Outside a provider — pass canvasRef explicitly
const tooltip = useCanvasTooltip(view.canvasRef, {
  getContent: (obj) =>
    obj.data ? { id: obj.data.id, type: obj.data.type } : null,
});

return (
  <>
    <Canvas onReady={view.onReady} />
    {tooltip.visible && (
      <div
        ref={tooltip.ref}
        style={{
          position: 'absolute',
          left: tooltip.position.x,
          top: tooltip.position.y,
        }}
      >
        {tooltip.content?.id}
      </div>
    )}
  </>
);
```

### Return value (`CanvasTooltipState<T>`)

| Property   | Type                                | Description                                                                                                                                       |
| ---------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `visible`  | `boolean`                           | Whether the tooltip is currently visible                                                                                                          |
| `content`  | `T \| null`                         | Content extracted from the hovered object                                                                                                         |
| `position` | `{ x: number; y: number }`          | Screen-space position relative to the canvas container. Set on initial hover                                                                      |
| `ref`      | `RefObject<HTMLDivElement \| null>` | Attach to the tooltip container element. When attached, position updates during pan/zoom are applied directly to the DOM with no React re-renders |

> **Performance:** Attach `tooltip.ref` to the tooltip container for smooth pan/zoom. Without it, `position` is only set on initial hover (when the tooltip first appears). With the ref attached, the element's `style.left` and `style.top` are updated directly on every `after:render` and `mouse:wheel` event — matching the same direct-DOM pattern used by `ObjectOverlay`.

### Options (`UseCanvasTooltipOptions<T>`)

| Option       | Type                               | Description                                                          |
| ------------ | ---------------------------------- | -------------------------------------------------------------------- |
| `getContent` | `(obj: FabricObject) => T \| null` | Extract tooltip content from a hovered object. Return `null` to skip |

---

## `useCanvasClick(onClick, options?)` / `useCanvasClick(canvasRef, onClick, options?)`

Distinguish clicks from pan gestures on a canvas. On view-mode canvases where pan is always active, Fabric's `mouse:up` fires for both clicks and drag-to-pan. This hook tracks pointer movement and timing to determine whether the user intended a click.

When called inside a provider, `canvasRef` is read from context automatically:

```tsx
import { useCanvasClick } from '@bwp-web/canvas';

// Inside a provider — canvasRef is implicit
useCanvasClick((target) => {
  if (target?.data?.id) {
    navigate(`/locations/${target.data.id}`);
  }
});

// Outside a provider — pass canvasRef explicitly
useCanvasClick(view.canvasRef, (target) => {
  if (target?.data?.id) {
    navigate(`/locations/${target.data.id}`);
  }
});
```

### Options (`UseCanvasClickOptions`)

| Option        | Type     | Default | Description                                                   |
| ------------- | -------- | ------- | ------------------------------------------------------------- |
| `threshold`   | `number` | `5`     | Max movement in pixels before the gesture is treated as a pan |
| `maxDuration` | `number` | `300`   | Max time in milliseconds for the gesture to count as a click  |

---

## `useCanvasRef()`

Returns the `canvasRef` from the nearest `EditCanvasProvider` or `ViewCanvasProvider`, or `null` if no provider is present. This is the hook used internally by `ObjectOverlay`, `useCanvasEvents`, `useCanvasTooltip`, and `useCanvasClick` to read `canvasRef` from context.

This hook reads from the shared ref context, which holds a stable `RefObject` that never changes identity. Components using `useCanvasRef()` will **not** re-render when canvas state (zoom, selection, etc.) changes — only when the provider mounts or unmounts.

```tsx
import { useCanvasRef } from '@bwp-web/canvas';

function MyComponent() {
  const canvasRef = useCanvasRef(); // RefObject<FabricCanvas | null> | null
  // ...
}
```

You typically don't need to call this directly — the components and hooks above handle it automatically. It's exported for advanced use cases where you need direct canvas access inside a provider without using `useEditCanvasContext` or `useViewCanvasContext`.

---

## `useObjectOverlay(canvasRef, object, options?)`

Position a DOM element over a Fabric canvas object, kept in sync with pan, zoom, move, scale, and rotate transforms. Returns a ref to attach to the overlay container element.

The container must be positioned absolutely within a relative-positioned parent that wraps the `<Canvas>` component.

```tsx
import { useObjectOverlay } from '@bwp-web/canvas';

const overlayRef = useObjectOverlay(canvasRef, object, {
  textSelector: '.desk-text',
});

return (
  <div ref={overlayRef} style={{ position: 'absolute', pointerEvents: 'none' }}>
    <CanvasDeskIcon />
    <span className="desk-text">{name}</span>
  </div>
);
```

### Options (`UseObjectOverlayOptions`)

| Option             | Type      | Default | Description                                                                                                                                                                                                                                                                                              |
| ------------------ | --------- | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `autoScaleContent` | `boolean` | `true`  | Scale the overlay container to the object's actual dimensions (canvas units) and apply a CSS `scale(zoom)` transform so content inside lays out relative to the real object size. Pass `false` to opt out and receive screen-space pixel dimensions instead. Also sets a `--overlay-scale` CSS variable. |
| `textSelector`     | `string`  | —       | CSS selector for text elements to hide when the scale drops below `textMinScale`                                                                                                                                                                                                                         |
| `textMinScale`     | `number`  | `0.5`   | Minimum content scale at which `textSelector` elements remain visible                                                                                                                                                                                                                                    |

### How it works

The hook subscribes to `after:render` and per-object `moving`/`scaling`/`rotating` events. On each update it:

1. Computes the object's screen-space position via `util.transformPoint`
2. When `autoScaleContent` is enabled (default): sizes the container to the object's actual canvas-unit dimensions and applies a CSS `scale(zoom)` transform (with rotation folded in). Content inside the container lays out relative to the real object size.
3. When `autoScaleContent` is `false`: sizes the container to screen-space pixel dimensions with no CSS scale transform.
4. Sets a `--overlay-scale` CSS custom property with the current zoom level.
5. If `textSelector` is provided, hides matched elements when the zoom drops below `textMinScale`.
