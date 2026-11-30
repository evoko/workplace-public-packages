import type { Canvas as FabricCanvas } from 'fabric';
import type { Point2D } from '../types';
import { getCanvasTheme } from '../theme';

/** Draw an x marker centred on `point`. `size` is in scene units. */
function drawXMarker(
  ctx: CanvasRenderingContext2D,
  point: Point2D,
  size: number,
): void {
  ctx.beginPath();
  ctx.moveTo(point.x - size, point.y - size);
  ctx.lineTo(point.x + size, point.y + size);
  ctx.moveTo(point.x + size, point.y - size);
  ctx.lineTo(point.x - size, point.y + size);
  ctx.stroke();
}

/** Drawing operations passed to a {@link drawGuides} callback. Points are in scene coordinates. */
export interface GuidePainter {
  /** Stroke a guide line from `from` to `to`, dashed per `theme.guides.dashArray`. */
  segment(from: Point2D, to: Point2D): void;
  /** Draw an x marker at `point`. Always solid. */
  marker(point: Point2D): void;
}

/**
 * Draw guides on the canvas's top layer in scene coordinates, styled by the
 * canvas theme's `guides` values. Width, marker size and dash lengths are
 * screen pixels, so guides look the same at every zoom level.
 */
export function drawGuides(
  canvas: FabricCanvas,
  draw: (paint: GuidePainter) => void,
): void {
  const { guides } = getCanvasTheme(canvas);
  const ctx = canvas.getTopContext();
  const vt = canvas.viewportTransform;
  const zoom = canvas.getZoom();
  const markerSize = guides.markerSize / zoom;
  const dash = guides.dashArray.map((length) => length / zoom);

  ctx.save();
  ctx.transform(vt[0], vt[1], vt[2], vt[3], vt[4], vt[5]);
  ctx.lineWidth = guides.width / zoom;
  ctx.strokeStyle = guides.color;
  ctx.setLineDash([]);

  draw({
    segment(from, to) {
      ctx.setLineDash(dash);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
      ctx.setLineDash([]);
    },
    marker(point) {
      drawXMarker(ctx, point, markerSize);
    },
  });

  ctx.restore();
}
