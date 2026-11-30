import { describe, expect, it } from 'vitest';
import { Rect } from 'fabric';
import { getCanvasTheme, setCanvasTheme } from './canvasTheme';
import { defaultCanvasTheme } from './theme';
import { createFakeCanvas } from '../test/fakeCanvas';

describe('getCanvasTheme', () => {
  it('returns the defaults for a canvas with no theme', () => {
    expect(getCanvasTheme(createFakeCanvas())).toBe(defaultCanvasTheme);
  });
});

describe('setCanvasTheme', () => {
  it('stores a resolved theme per canvas', () => {
    const a = createFakeCanvas();
    const b = createFakeCanvas();
    setCanvasTheme(a, { accent: '#E0002D' });
    expect(getCanvasTheme(a).shape.stroke).toBe('#E0002D');
    expect(getCanvasTheme(b)).toBe(defaultCanvasTheme);
  });

  it('restyles selection handles on existing objects, not their fill or stroke', () => {
    const canvas = createFakeCanvas();
    const rect = new Rect({
      fill: 'green',
      stroke: 'black',
      borderColor: 'blue',
    });
    canvas.add(rect);
    setCanvasTheme(canvas, {
      accent: '#E0002D',
      selection: { cornerSize: 20 },
    });
    expect(rect.borderColor).toBe('#E0002D');
    expect(rect.cornerColor).toBe('#E0002D');
    expect(rect.cornerStrokeColor).toBe('#E0002D');
    expect(rect.cornerSize).toBe(20);
    expect(rect.transparentCorners).toBe(true);
    expect(rect.fill).toBe('green');
    expect(rect.stroke).toBe('black');
  });

  it('sets the drag-to-select colours and requests a redraw', () => {
    const canvas = createFakeCanvas();
    setCanvasTheme(canvas, {
      selection: { marqueeFill: 'rgba(0, 0, 0, 0.1)', marqueeStroke: 'black' },
    });
    expect(canvas.selectionColor).toBe('rgba(0, 0, 0, 0.1)');
    expect(canvas.selectionBorderColor).toBe('black');
    expect(canvas.renderRequests).toBe(1);
  });

  it('returns to the defaults when called without input', () => {
    const canvas = createFakeCanvas();
    setCanvasTheme(canvas, { accent: '#E0002D' });
    setCanvasTheme(canvas);
    expect(getCanvasTheme(canvas)).toEqual(defaultCanvasTheme);
  });
});
