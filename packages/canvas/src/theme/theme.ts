import { Color } from 'fabric';

/**
 * Every visual the canvas draws. Pass a partial version
 * ({@link CanvasThemeInput}) to `useEditCanvas` / `useViewCanvas` as
 * `theme`, or to `setCanvasTheme`.
 *
 * Colours accept any format Fabric can read: hex, rgb(a), hsl(a) or a
 * named colour. Sizes are in pixels.
 */
export interface CanvasTheme {
  /** Base colour. Keys marked "derived" follow it unless set explicitly. */
  accent: string;
  /** Rectangles and polygons created by the shape factories. */
  shape: {
    /** Derived: accent at 0.3 opacity. */
    fill: string;
    /** Derived: accent. */
    stroke: string;
    strokeWidth: number;
    /** Visual corner radius on rectangles loaded via `loadCanvas`. Never saved. */
    borderRadius: number;
  };
  /** Circles created by the circle factories. */
  circle: {
    /** Derived: accent. */
    fill: string;
    /** Derived: accent. */
    stroke: string;
    strokeWidth: number;
  };
  /** Selection handles on every object, and the drag-to-select rectangle. */
  selection: {
    /** Derived: accent. */
    borderColor: string;
    /** Derived: accent. */
    cornerColor: string;
    /** Derived: accent. */
    cornerStrokeColor: string;
    cornerSize: number;
    transparentCorners: boolean;
    /** Fill of the drag-to-select rectangle. */
    marqueeFill: string;
    /** Outline of the drag-to-select rectangle. */
    marqueeStroke: string;
  };
  /** Shapes and lines shown while creating. */
  preview: {
    /** Derived: accent at 0.1 opacity. */
    fill: string;
    /** Derived: accent at 0.5 opacity. Preview outlines and draw-mode guide lines. */
    stroke: string;
    strokeWidth: number;
    /** Dash pattern of preview outlines and draw-mode guide lines. */
    dashArray: number[];
    /** Derived: accent. Edges already placed in draw mode. */
    edgeStroke: string;
    /** Radius of the dots placed in draw mode. */
    vertexRadius: number;
    /** Derived: accent. Colour of the dots placed in draw mode. */
    vertexFill: string;
  };
  /** Alignment and snapping guide lines. */
  guides: {
    color: string;
    /** Line width in screen pixels. */
    width: number;
    /** Size of the x markers at snap points, in screen pixels. */
    markerSize: number;
    /** Dash pattern in screen pixels. Empty for solid lines. */
    dashArray: number[];
  };
  /** Draggable handles shown while editing polygon vertices. */
  vertexHandle: {
    /** Radius in screen pixels. */
    radius: number;
    fill: string;
    /** Derived: accent. */
    stroke: string;
    strokeWidth: number;
  };
}

type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends unknown[]
    ? T[K]
    : T[K] extends object
      ? DeepPartial<T[K]>
      : T[K];
};

/** A partial {@link CanvasTheme}: set only the keys you want to change, at any depth. */
export type CanvasThemeInput = DeepPartial<CanvasTheme>;

const DEFAULT_ACCENT = '#1863D3';

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === 'object') {
    for (const child of Object.values(value)) deepFreeze(child);
    Object.freeze(value);
  }
  return value;
}

/**
 * The theme used when none is set. Values match the canvas's look before
 * theming existed, character for character, so saved data is unchanged.
 * Frozen: copy it (or use {@link createCanvasTheme}) to build your own.
 */
export const defaultCanvasTheme: CanvasTheme = deepFreeze({
  accent: DEFAULT_ACCENT,
  shape: {
    fill: 'rgba(24, 99, 211, 0.3)',
    stroke: DEFAULT_ACCENT,
    strokeWidth: 2.5,
    borderRadius: 4,
  },
  circle: { fill: DEFAULT_ACCENT, stroke: DEFAULT_ACCENT, strokeWidth: 2.5 },
  selection: {
    borderColor: DEFAULT_ACCENT,
    cornerColor: DEFAULT_ACCENT,
    cornerStrokeColor: DEFAULT_ACCENT,
    cornerSize: 13,
    transparentCorners: true,
    marqueeFill: 'rgba(100, 100, 255, 0.3)',
    marqueeStroke: 'rgba(255, 255, 255, 0.3)',
  },
  preview: {
    fill: 'rgba(24, 99, 211, 0.1)',
    stroke: 'rgba(24, 99, 211, 0.5)',
    strokeWidth: 2.5,
    dashArray: [5, 5],
    edgeStroke: DEFAULT_ACCENT,
    vertexRadius: 4,
    vertexFill: DEFAULT_ACCENT,
  },
  guides: {
    color: 'rgba(255, 0, 0, 0.9)',
    width: 1,
    markerSize: 2.4,
    dashArray: [],
  },
  vertexHandle: {
    radius: 6,
    fill: '#ffffff',
    stroke: DEFAULT_ACCENT,
    strokeWidth: 2,
  },
});

const warnedAccents = new Set<string>();

/** The defaults with every accent-linked key recomputed from `accent`. */
function deriveFromAccent(accent: string): CanvasTheme {
  const withAlpha = (alpha: number) =>
    new Color(accent).setAlpha(alpha).toRgba();
  const d = defaultCanvasTheme;
  return {
    accent,
    shape: { ...d.shape, fill: withAlpha(0.3), stroke: accent },
    circle: { ...d.circle, fill: accent, stroke: accent },
    selection: {
      ...d.selection,
      borderColor: accent,
      cornerColor: accent,
      cornerStrokeColor: accent,
    },
    preview: {
      ...d.preview,
      fill: withAlpha(0.1),
      stroke: withAlpha(0.5),
      edgeStroke: accent,
      vertexFill: accent,
    },
    guides: { ...d.guides },
    vertexHandle: { ...d.vertexHandle, stroke: accent },
  };
}

/** The theme to merge user keys onto, given the user's accent (if any). */
function baseTheme(accent: string | undefined): CanvasTheme {
  if (
    accent === undefined ||
    accent.toLowerCase() === DEFAULT_ACCENT.toLowerCase()
  ) {
    return defaultCanvasTheme;
  }
  if (new Color(accent).isUnrecognised) {
    if (!warnedAccents.has(accent)) {
      warnedAccents.add(accent);
      // eslint-disable-next-line no-console
      console.warn(
        `[@bwp-web/canvas] Theme accent "${accent}" is not a colour Fabric can read ` +
          '(use hex, rgb(a), hsl(a) or a named colour). Using the default accent; ' +
          'set the derived colours explicitly to use this one.',
      );
    }
    return defaultCanvasTheme;
  }
  return deriveFromAccent(accent);
}

/** Copy `patch` onto `base`, skipping keys whose value is `undefined`. */
function merge<T extends object>(base: T, patch: Partial<T> | undefined): T {
  const out = { ...base };
  if (!patch) return out;
  for (const key of Object.keys(patch) as (keyof T)[]) {
    const value = patch[key];
    if (value !== undefined) out[key] = value as T[keyof T];
  }
  return out;
}

/**
 * Resolve a partial theme into a full {@link CanvasTheme}: start from the
 * defaults (recomputing accent-linked colours if `accent` is set), then
 * apply every key you passed. Pure: it does not touch any canvas.
 */
export function createCanvasTheme(input: CanvasThemeInput = {}): CanvasTheme {
  const base = baseTheme(input.accent);
  const preview = merge(base.preview, input.preview);
  const guides = merge(base.guides, input.guides);
  return {
    accent: base.accent,
    shape: merge(base.shape, input.shape),
    circle: merge(base.circle, input.circle),
    selection: merge(base.selection, input.selection),
    preview: { ...preview, dashArray: [...preview.dashArray] },
    guides: { ...guides, dashArray: [...guides.dashArray] },
    vertexHandle: merge(base.vertexHandle, input.vertexHandle),
  };
}
