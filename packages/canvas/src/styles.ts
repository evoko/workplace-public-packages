import { defaultCanvasTheme, type CanvasTheme } from './theme/theme';

/** Selection-handle props for one object. */
export function getControlStyle(theme: CanvasTheme) {
  const { selection } = theme;
  return {
    borderColor: selection.borderColor,
    cornerColor: selection.cornerColor,
    cornerStrokeColor: selection.cornerStrokeColor,
    cornerSize: selection.cornerSize,
    transparentCorners: selection.transparentCorners,
  };
}

/** Fill, stroke and selection-handle props for a new rectangle or polygon. */
export function getShapeStyle(theme: CanvasTheme) {
  return {
    fill: theme.shape.fill,
    stroke: theme.shape.stroke,
    strokeWidth: theme.shape.strokeWidth,
    strokeUniform: true,
    ...getControlStyle(theme),
  };
}

/** Fill, stroke and selection-handle props for a new circle. */
export function getCircleStyle(theme: CanvasTheme) {
  return {
    fill: theme.circle.fill,
    stroke: theme.circle.stroke,
    strokeWidth: theme.circle.strokeWidth,
    strokeUniform: true,
    ...getControlStyle(theme),
  };
}

/** Props for the dashed, semi-transparent shapes shown while creating. */
export function getPreviewStyle(theme: CanvasTheme) {
  const { preview } = theme;
  return {
    fill: preview.fill,
    stroke: preview.stroke,
    strokeWidth: preview.strokeWidth,
    strokeUniform: true,
    strokeDashArray: [...preview.dashArray],
  };
}

// --- Deprecated constants: values unchanged, built from the default theme ---

const d = defaultCanvasTheme;

/** @deprecated Use `defaultCanvasTheme.selection`, or a `theme` to change it. */
export const DEFAULT_CONTROL_STYLE = {
  borderColor: d.selection.borderColor,
  cornerColor: d.selection.cornerColor,
  cornerStrokeColor: d.selection.cornerStrokeColor,
  transparentCorners: d.selection.transparentCorners,
};

/** @deprecated Use `defaultCanvasTheme.shape`, or a `theme` to change it. */
export const DEFAULT_SHAPE_STYLE = {
  fill: d.shape.fill,
  stroke: d.shape.stroke,
  strokeWidth: d.shape.strokeWidth,
  strokeUniform: true,
  ...DEFAULT_CONTROL_STYLE,
};

/** @deprecated Use `defaultCanvasTheme.circle`, or a `theme` to change it. */
export const DEFAULT_CIRCLE_STYLE = {
  fill: d.circle.fill,
  stroke: d.circle.stroke,
  strokeWidth: d.circle.strokeWidth,
  strokeUniform: true,
  ...DEFAULT_CONTROL_STYLE,
};

/** @deprecated Use `defaultCanvasTheme.preview`, or a `theme` to change it. */
export const DEFAULT_DRAG_SHAPE_STYLE = {
  fill: d.preview.fill,
  stroke: d.preview.edgeStroke,
  strokeWidth: d.preview.strokeWidth,
  strokeUniform: true,
  strokeDashArray: [...d.preview.dashArray],
};

/** @deprecated Use `defaultCanvasTheme.preview`, or a `theme` to change it. */
export const DEFAULT_GUIDELINE_SHAPE_STYLE = {
  fill: d.preview.fill,
  stroke: d.preview.stroke,
  strokeWidth: d.preview.strokeWidth,
  strokeUniform: true,
  strokeDashArray: [...d.preview.dashArray],
};

/** @deprecated Use `defaultCanvasTheme.guides`, or a `theme` to change it. */
export const DEFAULT_ALIGNMENT_STYLE = {
  color: d.guides.color,
  width: d.guides.width,
  xSize: d.guides.markerSize,
};
