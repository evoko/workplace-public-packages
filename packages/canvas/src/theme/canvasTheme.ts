import type { Canvas as FabricCanvas } from 'fabric';
import {
  createCanvasTheme,
  defaultCanvasTheme,
  type CanvasTheme,
  type CanvasThemeInput,
} from './theme';
import { getControlStyle } from '../styles';

const canvasThemes = new WeakMap<FabricCanvas, CanvasTheme>();

/** The theme active on `canvas`, or {@link defaultCanvasTheme} if none was set. */
export function getCanvasTheme(canvas: FabricCanvas): CanvasTheme {
  return canvasThemes.get(canvas) ?? defaultCanvasTheme;
}

/**
 * Set the theme for one canvas and restyle what is already on it.
 *
 * Resolves `input` with {@link createCanvasTheme}, updates the
 * drag-to-select rectangle and every object's selection handles, and
 * requests a redraw so guides, previews, vertex handles and the visual
 * corner radius pick up the new values. Shape fills, strokes and stroke
 * widths are saved data and are left alone. Uses `set()`, which fires no
 * events, so the change does not mark the canvas dirty or add an undo step.
 *
 * `useEditCanvas` / `useViewCanvas` call this from their `theme` option.
 * Call it yourself when using `<Canvas>` without those hooks.
 */
export function setCanvasTheme(
  canvas: FabricCanvas,
  input?: CanvasThemeInput,
): CanvasTheme {
  const theme = createCanvasTheme(input);
  canvasThemes.set(canvas, theme);

  canvas.selectionColor = theme.selection.marqueeFill;
  canvas.selectionBorderColor = theme.selection.marqueeStroke;

  const controls = getControlStyle(theme);
  canvas.forEachObject((obj) => {
    obj.set(controls);
  });

  canvas.requestRenderAll();
  return theme;
}
