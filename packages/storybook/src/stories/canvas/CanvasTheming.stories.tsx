import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Circle,
  Line,
  Point,
  type Canvas as FabricCanvas,
  type FabricObject,
  type Rect,
} from 'fabric';
import {
  Canvas,
  FixedSizeContent,
  ObjectOverlay,
  OverlayContainer,
  OverlayContent,
  createPolygon,
  createRectangle,
  enableDragToCreate,
  enableDrawToCreate,
  enableVertexEdit,
  serializeCanvas,
  useEditCanvas,
  type CanvasThemeInput,
} from '@bwp-web/canvas';
import { expect, userEvent, waitFor, within } from 'storybook/test';
import { buildThemingScene } from './themingScene';
import defaultSceneFixture from './fixtures/default-theme-scene.json';

const meta: Meta = {
  title: 'Canvas/Theming',
  parameters: { layout: 'fullscreen', noPadding: true },
};

export default meta;
type Story = StoryObj;

/** Fabric canvases by story, so play functions can reach them. */
const canvases = new Map<string, FabricCanvas>();

function DefaultSceneDemo() {
  const [sceneJson, setSceneJson] = useState('');
  const canvas = useEditCanvas({
    onReady: async (c) => {
      await buildThemingScene(c);
      canvases.set('default-scene', c);
      setSceneJson(JSON.stringify(serializeCanvas(c)));
    },
  });

  return (
    <div>
      <Canvas onReady={canvas.onReady} width={800} height={500} />
      <pre data-testid="scene-json" style={{ display: 'none' }}>
        {sceneJson}
      </pre>
    </div>
  );
}

/** The fixed scene with the default theme. Its JSON must never change. */
export const DefaultScene: Story = {
  render: () => <DefaultSceneDemo />,
  play: async ({ canvasElement }) => {
    const scene = within(canvasElement).getByTestId('scene-json');
    await waitFor(() => expect(scene.textContent).not.toBe(''));
    // Byte for byte: the default theme must save exactly what the
    // pre-theming code saved.
    await expect(scene.textContent).toBe(JSON.stringify(defaultSceneFixture));
  },
};

/** Wait until a story's canvas is ready, then return it. */
async function readyCanvas(id: string): Promise<FabricCanvas> {
  await waitFor(() => expect(canvases.get(id)).toBeDefined());
  return canvases.get(id)!;
}

function objectById(canvas: FabricCanvas, id: string): FabricObject {
  const obj = canvas.getObjects().find((o) => o.data?.id === id);
  if (!obj) throw new Error(`No object with data.id "${id}"`);
  return obj;
}

// --- RuntimeTheme: changing `theme` restyles the editor, not saved shapes ---

const RED_THEME: CanvasThemeInput = {
  accent: '#E0002D',
  shape: { borderRadius: 10 },
  selection: { marqueeFill: 'rgba(0, 0, 0, 0.2)' },
};

function RuntimeThemeDemo() {
  const [theme, setTheme] = useState<CanvasThemeInput | undefined>();
  const canvas = useEditCanvas({
    theme,
    onReady: async (c) => {
      await buildThemingScene(c);
      canvases.set('runtime-theme', c);
    },
  });

  return (
    <div>
      <button type="button" onClick={() => canvas.resetDirty()}>
        Mark clean
      </button>
      <button type="button" onClick={() => setTheme(RED_THEME)}>
        Apply red theme
      </button>
      <span data-testid="dirty">{String(canvas.isDirty)}</span>
      <Canvas onReady={canvas.onReady} width={800} height={500} />
    </div>
  );
}

export const RuntimeTheme: Story = {
  render: () => <RuntimeThemeDemo />,
  play: async ({ canvasElement }) => {
    const ui = within(canvasElement);
    const c = await readyCanvas('runtime-theme');

    await userEvent.click(ui.getByRole('button', { name: 'Mark clean' }));
    await waitFor(() =>
      expect(ui.getByTestId('dirty').textContent).toBe('false'),
    );

    await userEvent.click(ui.getByRole('button', { name: 'Apply red theme' }));

    // Selection handles and the marquee follow the theme...
    const created = objectById(c, 'created-rect');
    await waitFor(() => expect(created.borderColor).toBe('#E0002D'));
    await expect(objectById(c, 'loaded-rect').cornerColor).toBe('#E0002D');
    await expect(c.selectionColor).toBe('rgba(0, 0, 0, 0.2)');

    // ...saved colours do not, and nothing was marked dirty...
    await expect(created.fill).toBe('rgba(24, 99, 211, 0.3)');
    await expect(ui.getByTestId('dirty').textContent).toBe('false');

    // ...the visual corner radius updates on render...
    c.renderAll();
    const loaded = objectById(c, 'loaded-rect') as Rect;
    await expect(loaded.rx).toBeCloseTo(10 / loaded.scaleX);

    // ...and new shapes use the new theme.
    const fresh = createRectangle(c, {
      left: 650,
      top: 380,
      width: 50,
      height: 50,
    });
    await expect(fresh.fill).toBe('rgba(224,0,45,0.3)');
    await expect(fresh.stroke).toBe('#E0002D');
  },
};

// --- CreationPreviews: drag and draw previews use theme.preview ---

const PREVIEW_THEME: CanvasThemeInput = {
  preview: {
    fill: 'rgba(0, 128, 0, 0.1)',
    stroke: 'green',
    strokeWidth: 3,
    dashArray: [2, 2],
    edgeStroke: 'darkgreen',
    vertexRadius: 7,
    vertexFill: 'lime',
  },
};

function CreationPreviewsDemo() {
  const canvas = useEditCanvas({
    theme: PREVIEW_THEME,
    onReady: (c) => {
      canvases.set('creation-previews', c);
    },
  });
  return <Canvas onReady={canvas.onReady} width={800} height={500} />;
}

export const CreationPreviews: Story = {
  render: () => <CreationPreviewsDemo />,
  play: async () => {
    const c = await readyCanvas('creation-previews');
    // The modes only read `scenePoint`, so a minimal event is enough.
    const fire = (
      name: 'mouse:down' | 'mouse:move' | 'mouse:up',
      x: number,
      y: number,
    ) => c.fire(name, { scenePoint: new Point(x, y) } as never);

    // Drag-to-create: the preview rectangle appears on mouse down.
    const stopDrag = enableDragToCreate(c, (canvas, b) =>
      createRectangle(canvas, {
        left: b.startX,
        top: b.startY,
        width: b.width,
        height: b.height,
      }),
    );
    fire('mouse:down', 100, 100);
    const dragPreview = c.getObjects().at(-1) as Rect;
    await expect(dragPreview.fill).toBe('rgba(0, 128, 0, 0.1)');
    await expect(dragPreview.stroke).toBe('green');
    await expect(dragPreview.strokeWidth).toBe(3);
    await expect(dragPreview.strokeDashArray).toEqual([2, 2]);
    stopDrag();

    // Draw-to-create: dots, placed edges and the cursor-tracking line.
    const stopDraw = enableDrawToCreate(c, {
      dragOnHold: false,
      snapping: false,
    });
    fire('mouse:down', 300, 100);
    fire('mouse:down', 400, 100);
    fire('mouse:move', 400, 200);

    const objects = c.getObjects();
    const dot = objects.find((o) => o instanceof Circle) as Circle;
    const lines = objects.filter((o) => o instanceof Line) as Line[];
    const edge = lines.find((l) => !l.strokeDashArray);
    const tracking = lines.find((l) => l.strokeDashArray);

    await expect(dot.radius).toBe(7);
    await expect(dot.fill).toBe('lime');
    await expect(edge?.stroke).toBe('darkgreen');
    await expect(tracking?.stroke).toBe('green');
    await expect(tracking?.strokeDashArray).toEqual([2, 2]);
    stopDraw();
  },
};

// --- VertexHandles: handles use theme.vertexHandle and restyle live ---

function VertexHandlesDemo() {
  const [theme, setTheme] = useState<CanvasThemeInput>({
    vertexHandle: {
      radius: 8,
      fill: 'yellow',
      stroke: 'purple',
      strokeWidth: 3,
    },
  });
  const canvas = useEditCanvas({
    theme,
    onReady: (c) => {
      canvases.set('vertex-handles', c);
    },
  });

  return (
    <div>
      <button
        type="button"
        onClick={() =>
          setTheme({ vertexHandle: { radius: 5, stroke: 'orange' } })
        }
      >
        Change handles
      </button>
      <Canvas onReady={canvas.onReady} width={800} height={500} />
    </div>
  );
}

export const VertexHandles: Story = {
  render: () => <VertexHandlesDemo />,
  play: async ({ canvasElement }) => {
    const ui = within(canvasElement);
    const c = await readyCanvas('vertex-handles');
    const polygon = createPolygon(c, {
      points: [
        { x: 0, y: 0 },
        { x: 120, y: 0 },
        { x: 60, y: 100 },
      ],
      left: 300,
      top: 200,
    });

    const stop = enableVertexEdit(c, polygon);
    // The handle container is the last element added to Fabric's wrapper.
    const container = c.wrapperEl.lastElementChild as HTMLElement;
    const handles = Array.from(container.children) as HTMLDivElement[];

    await expect(handles).toHaveLength(3);
    await expect(handles[0].style.width).toBe('16px');
    await expect(handles[0].style.background).toBe('yellow');
    await expect(handles[0].style.border).toBe('3px solid purple');

    await userEvent.click(ui.getByRole('button', { name: 'Change handles' }));
    await waitFor(() => expect(handles[0].style.width).toBe('10px'));
    await expect(handles[0].style.border).toBe('2px solid orange');
    await expect(handles[0].style.background).toBe('rgb(255, 255, 255)');

    stop();
  },
};

// --- OverlayStyle: overlays take style/className; truncation reaches children ---

function OverlayStyleDemo() {
  const [objects, setObjects] = useState<FabricObject[]>([]);
  const canvas = useEditCanvas({
    onReady: async (c) => {
      await buildThemingScene(c);
      setObjects([...c.getObjects()]);
    },
  });

  return (
    <div style={{ position: 'relative', width: 800, height: 500 }}>
      <Canvas onReady={canvas.onReady} width={800} height={500} />
      <OverlayContainer canvasRef={canvas.canvasRef}>
        {objects.map((obj) => (
          <ObjectOverlay
            key={obj.data?.id}
            canvasRef={canvas.canvasRef}
            object={obj}
            className="custom-overlay"
            style={{ zIndex: 5 }}
            data-testid={`overlay-${obj.data?.id}`}
          >
            <OverlayContent>
              <FixedSizeContent>
                <span
                  data-testid={`label-${obj.data?.id}`}
                  style={{ whiteSpace: 'nowrap' }}
                >
                  {obj.data?.id}
                </span>
              </FixedSizeContent>
              <FixedSizeContent truncateChildren={false}>
                <span data-testid={`untouched-${obj.data?.id}`}>
                  {obj.data?.type}
                </span>
              </FixedSizeContent>
            </OverlayContent>
          </ObjectOverlay>
        ))}
      </OverlayContainer>
    </div>
  );
}

export const OverlayStyle: Story = {
  render: () => <OverlayStyleDemo />,
  play: async ({ canvasElement }) => {
    const ui = within(canvasElement);
    const overlay = await ui.findByTestId('overlay-created-rect');

    // Consumer style wins; defaults still apply; className passes through.
    await expect(overlay.style.zIndex).toBe('5');
    await expect(overlay.style.position).toBe('absolute');
    await expect(overlay.className).toBe('custom-overlay');

    // FixedSizeContent's truncation reaches the child; the child's own style is kept.
    const label = ui.getByTestId('label-created-rect');
    await expect(label.style.textOverflow).toBe('ellipsis');
    await expect(label.style.maxWidth).toBe('100%');
    await expect(label.style.whiteSpace).toBe('nowrap');

    // With truncateChildren={false} the child is left alone, so sx/className
    // can style it.
    const untouched = ui.getByTestId('untouched-created-rect');
    await expect(untouched.style.textOverflow).toBe('');
    await expect(untouched.style.maxWidth).toBe('');
    await expect(untouched.style.overflow).toBe('');
  },
};

// --- FixedSizeContentDisplay: un-hiding restores the consumer's display ---

function FixedSizeContentDisplayDemo() {
  const [objects, setObjects] = useState<FabricObject[]>([]);
  const canvas = useEditCanvas({
    onReady: (c) => {
      // Too short at zoom 1 for the icon + label, so the label starts hidden.
      createRectangle(c, {
        left: 400,
        top: 250,
        width: 40,
        height: 12,
        data: { type: 'DESK', id: 'tiny' },
      });
      canvases.set('fixed-size-display', c);
      setObjects([...c.getObjects()]);
    },
  });

  return (
    <div style={{ position: 'relative', width: 800, height: 500 }}>
      <Canvas onReady={canvas.onReady} width={800} height={500} />
      <OverlayContainer canvasRef={canvas.canvasRef}>
        {objects.map((obj) => (
          <ObjectOverlay
            key={obj.data?.id}
            canvasRef={canvas.canvasRef}
            object={obj}
          >
            <OverlayContent>
              <div style={{ width: 24, height: 24 }} />
              <FixedSizeContent
                data-testid="fixed-size"
                style={{ display: 'grid' }}
              >
                <span style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                  label
                </span>
              </FixedSizeContent>
            </OverlayContent>
          </ObjectOverlay>
        ))}
      </OverlayContainer>
    </div>
  );
}

export const FixedSizeContentDisplay: Story = {
  render: () => <FixedSizeContentDisplayDemo />,
  play: async ({ canvasElement }) => {
    const ui = within(canvasElement);
    const c = await readyCanvas('fixed-size-display');
    const fixed = await ui.findByTestId('fixed-size');

    // Hidden while the object is too small...
    await waitFor(() => expect(fixed.style.display).toBe('none'));

    // ...and shown again with the consumer's display, not the default flex.
    c.setZoom(8);
    c.renderAll();
    await waitFor(() => expect(fixed.style.display).toBe('grid'));
  },
};
