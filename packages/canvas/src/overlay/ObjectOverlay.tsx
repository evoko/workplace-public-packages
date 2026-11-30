import {
  useEffect,
  useRef,
  type CSSProperties,
  type HTMLAttributes,
  type RefObject,
  type ReactNode,
} from 'react';
import type { Canvas as FabricCanvas, FabricObject } from 'fabric';
import { util } from 'fabric';
import { useCanvasRef } from '../context/useCanvasRef';
import { useIsInsideOverlayContainer } from './OverlayContainer';

export interface ObjectOverlayProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * Ref to the Fabric canvas instance.
   * Optional when rendered inside a {@link ViewCanvasProvider} or
   * {@link EditCanvasProvider} — the ref is read from context automatically.
   * If provided, takes precedence over the context value.
   */
  canvasRef?: RefObject<FabricCanvas | null>;
  /** The Fabric object to overlay. When `null`/`undefined`, nothing renders. */
  object: FabricObject | null | undefined;
  children?: ReactNode;
}

/** Defaults; `style` is merged on top. */
const baseStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  position: 'absolute',
  left: 0,
  top: 0,
  pointerEvents: 'none',
  alignItems: 'center',
  justifyContent: 'center',
  zIndex: 1,
  willChange: 'transform',
};

/**
 * A `<div>` positioned absolutely over a Fabric canvas object, sized to the
 * object's screen-space dimensions and kept in sync with pan, zoom, move,
 * scale, and rotate transforms.
 *
 * When rendered inside an {@link OverlayContainer}, positioning excludes the
 * viewport translation (the container handles it), and position is cached so
 * that pan-only frames require **zero DOM writes** on individual overlays.
 *
 * Default styles: flex column, `position: absolute`, `pointerEvents: none`,
 * centred content, `zIndex: 1`. Override any of them with `style`; add
 * styles with `className`. `transform`, `width` and `height` are written by
 * the overlay on every frame, so do not set them.
 *
 * Must be rendered inside a container that is `position: relative` and wraps
 * the `<Canvas>` component.
 *
 * @example
 * ```tsx
 * // Inside a ViewCanvasProvider or EditCanvasProvider — canvasRef is read from context:
 * <ObjectOverlay object={deskObj}>
 *   <OverlayContent>
 *     <MyLabel>{desk.name}</MyLabel>
 *   </OverlayContent>
 * </ObjectOverlay>
 *
 * // Or pass canvasRef explicitly:
 * <ObjectOverlay canvasRef={canvasRef} object={deskObj}>
 *   <OverlayContent>
 *     <MyLabel>{desk.name}</MyLabel>
 *   </OverlayContent>
 * </ObjectOverlay>
 * ```
 */
export function ObjectOverlay({
  canvasRef: canvasRefProp,
  object,
  style,
  children,
  ...rest
}: ObjectOverlayProps) {
  const contextCanvasRef = useCanvasRef();
  const canvasRef = canvasRefProp ?? contextCanvasRef;
  const insideContainer = useIsInsideOverlayContainer();

  const elementRef = useRef<HTMLDivElement>(null);
  // Cache previous transform and size to skip redundant DOM writes.
  // During pan inside an OverlayContainer, position is unchanged
  // (container handles the translation) so all writes are skipped.
  const prev = useRef({ transform: '', w: '', h: '', z: '' });

  useEffect(() => {
    const canvas = canvasRef?.current;
    if (!canvas || !object) return;

    function update() {
      const el = elementRef.current;
      if (!el || !canvas || !object) return;

      const zoom = canvas.getZoom();
      const vt = canvas.viewportTransform;
      if (!vt) return;

      const center = object.getCenterPoint();
      const actualWidth = (object.width ?? 0) * (object.scaleX ?? 1);
      const actualHeight = (object.height ?? 0) * (object.scaleY ?? 1);
      const screenWidth = actualWidth * zoom;
      const screenHeight = actualHeight * zoom;
      const angle = object.angle ?? 0;

      // When inside an OverlayContainer, the container applies the viewport
      // translation (vt[4], vt[5]). Position relative to canvas origin only.
      // Otherwise, include the full viewport transform for standalone usage.
      let tx: number;
      let ty: number;
      if (insideContainer) {
        tx = center.x * zoom - screenWidth / 2;
        ty = center.y * zoom - screenHeight / 2;
      } else {
        const screenCoords = util.transformPoint(center, vt);
        tx = screenCoords.x - screenWidth / 2;
        ty = screenCoords.y - screenHeight / 2;
      }

      const transform =
        angle !== 0
          ? `translate(${tx}px, ${ty}px) rotate(${angle}deg)`
          : `translate(${tx}px, ${ty}px)`;

      // Skip DOM writes when nothing changed — critical for pan performance
      // inside OverlayContainer where position is stable across pan frames.
      if (transform !== prev.current.transform) {
        el.style.transform = transform;
        prev.current.transform = transform;
      }

      // Expose zoom level for OverlayBadge to use for deterministic scaling.
      const z = String(zoom);
      if (prev.current.z !== z) {
        el.style.setProperty('--overlay-zoom', z);
        prev.current.z = z;
      }

      const w = `${screenWidth}px`;
      const h = `${screenHeight}px`;
      if (prev.current.w !== w || prev.current.h !== h) {
        el.style.width = w;
        el.style.height = h;
        prev.current.w = w;
        prev.current.h = h;
      }
    }

    update();

    canvas.on('after:render', update);
    object.on('moving', update);
    object.on('scaling', update);
    object.on('rotating', update);

    return () => {
      canvas.off('after:render', update);
      object.off('moving', update);
      object.off('scaling', update);
      object.off('rotating', update);
      prev.current = { transform: '', w: '', h: '', z: '' };
    };
  }, [canvasRef, object, insideContainer]);

  if (!object) return null;

  return (
    <div {...rest} ref={elementRef} style={{ ...baseStyle, ...style }}>
      {children}
    </div>
  );
}
