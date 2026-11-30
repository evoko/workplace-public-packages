import { describe, expect, it } from 'vitest';
import {
  DEFAULT_ALIGNMENT_STYLE,
  DEFAULT_CIRCLE_STYLE,
  DEFAULT_CONTROL_STYLE,
  DEFAULT_DRAG_SHAPE_STYLE,
  DEFAULT_GUIDELINE_SHAPE_STYLE,
  DEFAULT_SHAPE_STYLE,
} from './styles';

const ACCENT = '#1863D3';
const CONTROLS = {
  borderColor: ACCENT,
  cornerColor: ACCENT,
  cornerStrokeColor: ACCENT,
  transparentCorners: true,
};

describe('deprecated DEFAULT_* constants', () => {
  it('keep their pre-theming values', () => {
    expect(DEFAULT_CONTROL_STYLE).toEqual(CONTROLS);
    expect(DEFAULT_SHAPE_STYLE).toEqual({
      fill: 'rgba(24, 99, 211, 0.3)',
      stroke: ACCENT,
      strokeWidth: 2.5,
      strokeUniform: true,
      ...CONTROLS,
    });
    expect(DEFAULT_CIRCLE_STYLE).toEqual({
      fill: ACCENT,
      stroke: ACCENT,
      strokeWidth: 2.5,
      strokeUniform: true,
      ...CONTROLS,
    });
    expect(DEFAULT_DRAG_SHAPE_STYLE).toEqual({
      fill: 'rgba(24, 99, 211, 0.1)',
      stroke: ACCENT,
      strokeWidth: 2.5,
      strokeUniform: true,
      strokeDashArray: [5, 5],
    });
    expect(DEFAULT_GUIDELINE_SHAPE_STYLE).toEqual({
      fill: 'rgba(24, 99, 211, 0.1)',
      stroke: 'rgba(24, 99, 211, 0.5)',
      strokeWidth: 2.5,
      strokeUniform: true,
      strokeDashArray: [5, 5],
    });
    expect(DEFAULT_ALIGNMENT_STYLE).toEqual({
      color: 'rgba(255, 0, 0, 0.9)',
      width: 1,
      xSize: 2.4,
    });
  });
});
