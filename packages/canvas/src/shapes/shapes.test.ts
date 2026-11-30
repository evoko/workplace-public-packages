import { describe, expect, it } from 'vitest';
import {
  createCircle,
  createCircleAtPoint,
  createPolygon,
  createPolygonFromDrag,
  createRectangle,
  createRectangleAtPoint,
} from '.';
import { setCanvasTheme } from '../theme';
import { createFakeCanvas } from '../test/fakeCanvas';

describe('shape factories', () => {
  it('use the default theme when none is set', () => {
    const canvas = createFakeCanvas();
    const rect = createRectangle(canvas, {
      left: 0,
      top: 0,
      width: 10,
      height: 10,
    });
    expect(rect.fill).toBe('rgba(24, 99, 211, 0.3)');
    expect(rect.stroke).toBe('#1863D3');
    expect(rect.strokeWidth).toBe(2.5);
    expect(rect.borderColor).toBe('#1863D3');
    expect(rect.cornerSize).toBe(13);
  });

  it('use the canvas theme', () => {
    const canvas = createFakeCanvas();
    setCanvasTheme(canvas, {
      accent: '#E0002D',
      shape: { strokeWidth: 4 },
      circle: { strokeWidth: 1 },
      selection: { cornerSize: 20 },
    });

    const rect = createRectangleAtPoint(
      canvas,
      { x: 0, y: 0 },
      { width: 10, height: 10 },
    );
    const circle = createCircleAtPoint(canvas, { x: 0, y: 0 }, { size: 10 });
    const polygon = createPolygonFromDrag(
      canvas,
      { x: 0, y: 0 },
      { x: 10, y: 10 },
    );

    expect(rect.fill).toBe('rgba(224,0,45,0.3)');
    expect(rect.strokeWidth).toBe(4);
    expect(rect.cornerSize).toBe(20);
    expect(circle.fill).toBe('#E0002D');
    expect(circle.strokeWidth).toBe(1);
    expect(circle.borderColor).toBe('#E0002D');
    expect(polygon.stroke).toBe('#E0002D');
  });

  it('let per-call styles beat the theme', () => {
    const canvas = createFakeCanvas();
    setCanvasTheme(canvas, { accent: '#E0002D' });

    const polygon = createPolygon(canvas, {
      points: [
        { x: 0, y: 0 },
        { x: 10, y: 0 },
        { x: 5, y: 8 },
      ],
      fill: 'pink',
      strokeWidth: 1,
    });
    const circle = createCircle(canvas, {
      left: 0,
      top: 0,
      size: 10,
      stroke: 'black',
    });

    expect(polygon.fill).toBe('pink');
    expect(polygon.strokeWidth).toBe(1);
    expect(circle.stroke).toBe('black');
  });
});
