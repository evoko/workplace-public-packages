import { afterEach, describe, expect, it, vi } from 'vitest';
import { createCanvasTheme, defaultCanvasTheme } from './theme';

describe('defaultCanvasTheme', () => {
  it('matches the pre-theming look exactly', () => {
    expect(defaultCanvasTheme).toEqual({
      accent: '#1863D3',
      shape: {
        fill: 'rgba(24, 99, 211, 0.3)',
        stroke: '#1863D3',
        strokeWidth: 2.5,
        borderRadius: 4,
      },
      circle: { fill: '#1863D3', stroke: '#1863D3', strokeWidth: 2.5 },
      selection: {
        borderColor: '#1863D3',
        cornerColor: '#1863D3',
        cornerStrokeColor: '#1863D3',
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
        edgeStroke: '#1863D3',
        vertexRadius: 4,
        vertexFill: '#1863D3',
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
        stroke: '#1863D3',
        strokeWidth: 2,
      },
    });
  });

  it('is frozen so consumers cannot change the defaults', () => {
    expect(Object.isFrozen(defaultCanvasTheme)).toBe(true);
    expect(Object.isFrozen(defaultCanvasTheme.shape)).toBe(true);
    expect(Object.isFrozen(defaultCanvasTheme.preview.dashArray)).toBe(true);
  });
});

describe('createCanvasTheme', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns the defaults when given nothing', () => {
    expect(createCanvasTheme()).toEqual(defaultCanvasTheme);
  });

  it('returns a mutable copy, never the frozen defaults', () => {
    const theme = createCanvasTheme();
    expect(Object.isFrozen(theme.shape)).toBe(false);
    theme.preview.dashArray.push(1);
    expect(defaultCanvasTheme.preview.dashArray).toEqual([5, 5]);
  });

  it('derives every accent-linked colour from the accent', () => {
    const theme = createCanvasTheme({ accent: '#E0002D' });
    expect(theme.accent).toBe('#E0002D');
    expect(theme.shape.fill).toBe('rgba(224,0,45,0.3)');
    expect(theme.shape.stroke).toBe('#E0002D');
    expect(theme.circle.fill).toBe('#E0002D');
    expect(theme.circle.stroke).toBe('#E0002D');
    expect(theme.selection.borderColor).toBe('#E0002D');
    expect(theme.selection.cornerColor).toBe('#E0002D');
    expect(theme.selection.cornerStrokeColor).toBe('#E0002D');
    expect(theme.preview.fill).toBe('rgba(224,0,45,0.1)');
    expect(theme.preview.stroke).toBe('rgba(224,0,45,0.5)');
    expect(theme.preview.edgeStroke).toBe('#E0002D');
    expect(theme.preview.vertexFill).toBe('#E0002D');
    expect(theme.vertexHandle.stroke).toBe('#E0002D');
  });

  it('leaves values that do not follow the accent alone', () => {
    const theme = createCanvasTheme({ accent: '#E0002D' });
    expect(theme.guides).toEqual(defaultCanvasTheme.guides);
    expect(theme.selection.marqueeFill).toBe('rgba(100, 100, 255, 0.3)');
    expect(theme.selection.marqueeStroke).toBe('rgba(255, 255, 255, 0.3)');
    expect(theme.vertexHandle.fill).toBe('#ffffff');
    expect(theme.shape.strokeWidth).toBe(2.5);
  });

  it('lets explicit keys beat derived ones', () => {
    const theme = createCanvasTheme({
      accent: '#E0002D',
      shape: { fill: 'pink' },
    });
    expect(theme.shape.fill).toBe('pink');
    expect(theme.shape.stroke).toBe('#E0002D');
  });

  it('merges partial input at any depth', () => {
    const theme = createCanvasTheme({
      guides: { color: 'magenta' },
      vertexHandle: { radius: 8 },
    });
    expect(theme.guides).toEqual({
      ...defaultCanvasTheme.guides,
      color: 'magenta',
    });
    expect(theme.vertexHandle).toEqual({
      ...defaultCanvasTheme.vertexHandle,
      radius: 8,
    });
    expect(theme.shape).toEqual(defaultCanvasTheme.shape);
  });

  it('ignores keys explicitly set to undefined', () => {
    const theme = createCanvasTheme({ shape: { fill: undefined } });
    expect(theme.shape.fill).toBe(defaultCanvasTheme.shape.fill);
  });

  it('keeps the exact default strings when the accent is the default', () => {
    expect(createCanvasTheme({ accent: '#1863d3' })).toEqual(
      defaultCanvasTheme,
    );
  });

  it('warns once and falls back to the defaults for an unreadable accent', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const theme = createCanvasTheme({ accent: 'oklch(0.5 0.2 260)' });
    createCanvasTheme({ accent: 'oklch(0.5 0.2 260)' });
    expect(theme).toEqual(defaultCanvasTheme);
    expect(warn).toHaveBeenCalledTimes(1);
  });
});
