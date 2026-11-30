import type { Canvas as FabricCanvas } from 'fabric';
import {
  createCircle,
  createPolygon,
  createRectangle,
  loadCanvas,
} from '@bwp-web/canvas';

/** Saved data with one rectangle. Loading it applies the visual border radius. */
export const SEED_SCENE = {
  version: '7.2.0',
  objects: [
    {
      type: 'Rect',
      version: '7.2.0',
      originX: 'center',
      originY: 'center',
      left: 120,
      top: 100,
      width: 160,
      height: 100,
      fill: 'rgba(24, 99, 211, 0.3)',
      stroke: '#1863D3',
      strokeWidth: 2.5,
      strokeUniform: true,
      data: { type: 'PLACE', id: 'loaded-rect' },
    },
  ],
};

/**
 * Build the fixed scene used by the theming stories and the visual-parity
 * check: one loaded rectangle, plus a rectangle, circle and polygon created
 * with the default factories.
 */
export async function buildThemingScene(canvas: FabricCanvas): Promise<void> {
  await loadCanvas(canvas, SEED_SCENE);
  createRectangle(canvas, {
    left: 360,
    top: 100,
    width: 140,
    height: 90,
    data: { type: 'DESK', id: 'created-rect' },
  });
  createCircle(canvas, {
    left: 560,
    top: 100,
    size: 80,
    data: { type: 'DEVICE', id: 'created-circle' },
  });
  createPolygon(canvas, {
    points: [
      { x: 0, y: 0 },
      { x: 120, y: 0 },
      { x: 60, y: 100 },
    ],
    left: 360,
    top: 320,
    data: { type: 'PLACE', id: 'created-polygon' },
  });
}
