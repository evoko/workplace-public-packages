import type { Canvas as FabricCanvas, FabricObject } from 'fabric';

/** The parts of a Fabric canvas that theme code touches, recorded for assertions. */
export interface FakeCanvasState {
  objects: FabricObject[];
  selectionColor: string;
  selectionBorderColor: string;
  renderRequests: number;
}

/**
 * A minimal stand-in for a Fabric canvas, for Node unit tests. Supports
 * `add`, `forEachObject`, `requestRenderAll` and the selection colours.
 * Extend it with `Object.assign` when a test needs more.
 */
export function createFakeCanvas(): FabricCanvas & FakeCanvasState {
  const fake = {
    objects: [] as FabricObject[],
    selectionColor: 'rgba(100, 100, 255, 0.3)',
    selectionBorderColor: 'rgba(255, 255, 255, 0.3)',
    renderRequests: 0,
    add(...objects: FabricObject[]) {
      fake.objects.push(...objects);
      return fake.objects.length;
    },
    forEachObject(fn: (obj: FabricObject) => void) {
      fake.objects.forEach(fn);
    },
    requestRenderAll() {
      fake.renderRequests += 1;
    },
  };
  return fake as unknown as FabricCanvas & FakeCanvasState;
}
