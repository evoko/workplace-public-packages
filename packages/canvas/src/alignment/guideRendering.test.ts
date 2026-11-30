import { describe, expect, it } from 'vitest';
import type { Canvas as FabricCanvas } from 'fabric';
import { drawGuides } from './guideRendering';
import { setCanvasTheme } from '../theme';
import { createFakeCanvas } from '../test/fakeCanvas';

interface RecordedStroke {
  style: string;
  width: number;
  dash: number[];
  path: string[];
}

/** A 2D context that records each stroke with the state it was drawn in. */
function recordingContext() {
  const strokes: RecordedStroke[] = [];
  let path: string[] = [];
  let dash: number[] = [];
  const ctx = {
    lineWidth: 0,
    strokeStyle: '',
    save() {},
    restore() {},
    transform() {},
    beginPath() {
      path = [];
    },
    moveTo(x: number, y: number) {
      path.push(`M${x},${y}`);
    },
    lineTo(x: number, y: number) {
      path.push(`L${x},${y}`);
    },
    setLineDash(next: number[]) {
      dash = next;
    },
    stroke() {
      strokes.push({
        style: ctx.strokeStyle,
        width: ctx.lineWidth,
        dash,
        path,
      });
    },
  };
  return { ctx, strokes };
}

function guideCanvas(zoom: number) {
  const { ctx, strokes } = recordingContext();
  const canvas = Object.assign(createFakeCanvas(), {
    viewportTransform: [zoom, 0, 0, zoom, 0, 0],
    getZoom: () => zoom,
    getTopContext: () => ctx,
  }) as unknown as FabricCanvas;
  return { canvas, strokes };
}

describe('drawGuides', () => {
  it('styles guides from the canvas theme, sized in screen pixels', () => {
    const { canvas, strokes } = guideCanvas(2);
    setCanvasTheme(canvas, {
      guides: { color: 'magenta', width: 2, markerSize: 4, dashArray: [6, 2] },
    });

    drawGuides(canvas, (paint) => {
      paint.segment({ x: 0, y: 0 }, { x: 10, y: 0 });
      paint.marker({ x: 10, y: 0 });
    });

    expect(strokes[0]).toEqual({
      style: 'magenta',
      width: 1,
      dash: [3, 1],
      path: ['M0,0', 'L10,0'],
    });
    expect(strokes[1]).toEqual({
      style: 'magenta',
      width: 1,
      dash: [],
      path: ['M8,-2', 'L12,2', 'M12,-2', 'L8,2'],
    });
  });

  it('draws solid red guides with the default theme', () => {
    const { canvas, strokes } = guideCanvas(1);
    drawGuides(canvas, (paint) =>
      paint.segment({ x: 0, y: 0 }, { x: 0, y: 5 }),
    );
    expect(strokes[0]).toMatchObject({
      style: 'rgba(255, 0, 0, 0.9)',
      width: 1,
      dash: [],
    });
  });
});
