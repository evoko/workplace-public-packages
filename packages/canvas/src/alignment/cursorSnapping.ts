import { Canvas as FabricCanvas, type FabricObject, Point } from 'fabric';
import { getSnapPoints } from './snapPoints';
import { computeSnapMargin, DEFAULT_SNAP_MARGIN } from '../constants';
import { drawGuides } from './guideRendering';

export interface CursorSnapResult {
  /** The snapped point (or original if no snap occurred). */
  point: Point;
  /** Whether a snap occurred on either axis. */
  snapped: boolean;
  /** Whether the X coordinate was snapped. */
  snapX: boolean;
  /** Whether the Y coordinate was snapped. */
  snapY: boolean;
  /** All target points that triggered the X-axis snap (for drawing guidelines). */
  alignTargetsX?: Point[];
  /** All target points that triggered the Y-axis snap (for drawing guidelines). */
  alignTargetsY?: Point[];
}

export interface CursorSnapOptions {
  /**
   * Base snap margin in screen-pixel-equivalent units. Default: 6.
   * The effective scene-space margin is `margin * sizeScale / zoom`, where
   * `sizeScale` grows proportionally with canvas size so that snapping feels
   * consistent regardless of how large the canvas coordinate space is.
   */
  margin?: number;
  /** Objects to exclude from snap targets (e.g., preview elements). */
  exclude?: Set<FabricObject>;
  /** Pre-computed target points. If provided, skips object iteration. */
  targetPoints?: Point[];
  /**
   * Scale the snap margin proportionally with canvas size.
   * Uses `max(width, height) / 1000` as a multiplier so large canvases
   * (e.g. floor plans) get proportionally larger snap zones.
   * Default: `true`. Pass `false` to use a fixed margin regardless of size.
   */
  scaleWithCanvasSize?: boolean;
}

/**
 * Compute a snapped cursor position given a raw scene-space point.
 * Finds the closest X and closest Y alignment independently,
 * snapping each axis if within margin.
 */
export function snapCursorPoint(
  canvas: FabricCanvas,
  rawPoint: Point,
  options?: CursorSnapOptions,
): CursorSnapResult {
  const margin = computeSnapMargin(
    canvas.width ?? 800,
    canvas.height ?? 600,
    canvas.getZoom(),
    options?.margin ?? DEFAULT_SNAP_MARGIN,
    options?.scaleWithCanvasSize !== false,
  );
  const exclude = options?.exclude ?? new Set();

  let targetPoints: Point[];
  if (options?.targetPoints) {
    targetPoints = options.targetPoints;
  } else {
    targetPoints = [];
    canvas.forEachObject((obj) => {
      if (!obj.visible || !obj.isOnScreen()) return;
      if (exclude.has(obj)) return;
      targetPoints.push(...getSnapPoints(obj));
    });
  }

  let bestDx = Infinity;
  let bestDy = Infinity;
  let snapTargetsX: Point[] = [];
  let snapTargetsY: Point[] = [];

  for (const tp of targetPoints) {
    const dx = Math.abs(rawPoint.x - tp.x);
    const dy = Math.abs(rawPoint.y - tp.y);
    if (dx < bestDx) {
      bestDx = dx;
      snapTargetsX = [];
    }
    if (dx === bestDx) {
      snapTargetsX.push(tp);
    }
    if (dy < bestDy) {
      bestDy = dy;
      snapTargetsY = [];
    }
    if (dy === bestDy) {
      snapTargetsY.push(tp);
    }
  }

  const snapX = bestDx <= margin && snapTargetsX.length > 0;
  const snapY = bestDy <= margin && snapTargetsY.length > 0;

  return {
    point: new Point(
      snapX ? snapTargetsX[0].x : rawPoint.x,
      snapY ? snapTargetsY[0].y : rawPoint.y,
    ),
    snapped: snapX || snapY,
    snapX,
    snapY,
    alignTargetsX: snapX ? snapTargetsX : undefined,
    alignTargetsY: snapY ? snapTargetsY : undefined,
  };
}

/**
 * Draw guides for a snap result on the canvas top layer: a line from each
 * alignment target to the snapped point, with x markers at both ends.
 * Styled by the canvas theme's `guides` values.
 */
export function drawCursorGuidelines(
  canvas: FabricCanvas,
  snapResult: CursorSnapResult,
): void {
  if (!snapResult.snapped) return;
  const to = snapResult.point;

  drawGuides(canvas, (paint) => {
    const axes = [
      snapResult.snapX ? snapResult.alignTargetsX : undefined,
      snapResult.snapY ? snapResult.alignTargetsY : undefined,
    ];
    for (const targets of axes) {
      if (!targets) continue;
      for (const from of targets) {
        paint.segment(from, to);
        paint.marker(from);
      }
      paint.marker(to);
    }
  });
}

/** Clear the canvas top context to remove previous guidelines. */
export function clearCursorGuidelines(canvas: FabricCanvas): void {
  canvas.clearContext(canvas.getTopContext());
}
