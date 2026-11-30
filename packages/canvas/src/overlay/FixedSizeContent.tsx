import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  useEffect,
  useLayoutEffect,
  useRef,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from 'react';

export interface FixedSizeContentProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
  /**
   * When `true` (default), content is collapsed (`display: none`) if showing
   * it would cause `OverlayContent` to shrink below its natural size
   * vertically. Horizontal overflow is always handled by truncation (ellipsis).
   * When `false`, no automatic hiding is applied.
   */
  hideOnOverflow?: boolean;
  /**
   * Horizontal padding in pixels subtracted from the available width when
   * calculating the truncation `maxWidth`. Default: 4
   */
  truncationPadding?: number;
  /**
   * When `true` (default), each child element gets
   * `max-width: 100%; overflow: hidden; text-overflow: ellipsis` as inline
   * styles so wide text truncates. The child's own `style` still wins, but
   * `sx` and `className` cannot override inline styles. Pass `false` to leave
   * children untouched and style truncation yourself (e.g. with `sx`).
   */
  truncateChildren?: boolean;
}

/** Defaults; `style` is merged on top. */
const baseStyle: CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  transform: 'scale(calc(1 / var(--overlay-scale, 1)))',
  transformOrigin: 'center center',
  flexShrink: 0,
  width: 'max-content',
  overflow: 'hidden',
  alignItems: 'center',
};

/**
 * Applied to every child element so wide text truncates with an ellipsis.
 * Merged under the child's own `style`, so the child wins.
 */
const childTruncationStyle: CSSProperties = {
  maxWidth: '100%',
  overflow: 'hidden',
  textOverflow: 'ellipsis',
};

/**
 * Give each child element the truncation styles. Text nodes and fragments
 * are left alone (a CSS `> *` rule never matched them either). Components
 * must pass `style` through to their DOM element to be truncated.
 */
function withTruncation(children: ReactNode): ReactNode {
  return Children.map(children, (child) => {
    if (
      !isValidElement<{ style?: CSSProperties }>(child) ||
      child.type === Fragment
    ) {
      return child;
    }
    return cloneElement(child, {
      style: { ...childTruncationStyle, ...child.props.style },
    });
  });
}

/**
 * Keeps children at their natural CSS pixel size inside an `OverlayContent`,
 * counter-scaling against `OverlayContent`'s fit-to-container transform.
 * Icons and other siblings still scale to fill the object bounds as usual,
 * while text wrapped in `FixedSizeContent` stays at a constant screen size.
 *
 * Text that overflows horizontally is truncated with an ellipsis: each child
 * element gets `max-width: 100%; overflow: hidden; text-overflow: ellipsis`
 * (its own `style` wins), and needs `white-space: nowrap` to show the "…".
 * Pass `truncateChildren={false}` to style children with `sx` / `className`
 * instead.
 * When `hideOnOverflow` is `true` (default), the element is fully collapsed
 * (`display: none`) as soon as the overlay container is too short to fit
 * both the fixed-size content and its siblings at natural size, so
 * `OverlayContent` recalculates its scale using only the remaining siblings.
 * Once there is enough room again (e.g. zooming in), the element reappears.
 *
 * Uses the `--overlay-scale` CSS custom property set by `OverlayContent`.
 * When used outside `OverlayContent` (e.g. directly inside `ObjectOverlay`),
 * the fallback of 1 means no counter-scaling is applied and children render
 * at their natural size.
 *
 * @example
 * ```tsx
 * <ObjectOverlay object={obj}>
 *   <OverlayContent>
 *     <MyIcon />                      {// scales to fit}
 *     <FixedSizeContent>
 *       <span style={{ whiteSpace: 'nowrap' }}>Always 14px, truncates</span>
 *     </FixedSizeContent>
 *   </OverlayContent>
 * </ObjectOverlay>
 * ```
 */
export function FixedSizeContent({
  children,
  hideOnOverflow = true,
  truncationPadding = 4,
  truncateChildren = true,
  style,
  ...rest
}: FixedSizeContentProps) {
  const ref = useRef<HTMLDivElement>(null);
  // The display to restore when un-hiding: the consumer's `style.display`,
  // or the default flex.
  const visibleDisplayRef = useRef(style?.display ?? baseStyle.display);
  useLayoutEffect(() => {
    visibleDisplayRef.current = style?.display ?? baseStyle.display;
  });
  // Total parent content height (siblings + this text) measured while visible.
  // Used to decide whether showing the text would cause OverlayContent to
  // shrink below scale 1.  Stable across show/hide cycles because it is only
  // updated while the element is visible.
  const totalContentHeightRef = useRef(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Find the nearest ancestor with overflow:hidden (OverlayContent outer
    // element) to use as the clipping boundary.  Its size is set via
    // ObjectOverlay based on zoom and object dimensions, independent of
    // content, so there is no feedback loop.
    let clipAncestor: HTMLElement | null = el.parentElement;
    while (clipAncestor) {
      if (getComputedStyle(clipAncestor).overflow === 'hidden') break;
      clipAncestor = clipAncestor.parentElement;
    }
    if (!clipAncestor) return;

    const ancestor = clipAncestor;

    // Measure total content height while the element is visible on mount.
    totalContentHeightRef.current = el.parentElement?.scrollHeight ?? 0;

    let rafId = 0;

    function doCheck() {
      if (!el) return;
      // Use clientWidth/clientHeight instead of getBoundingClientRect —
      // cheaper (no transform computation) and gives CSS-pixel dimensions
      // which are correct for text truncation and overflow checks.
      const containerW = ancestor.clientWidth;
      const containerH = ancestor.clientHeight;

      // Constrain width to the container (minus padding) so text truncates
      // with ellipsis before reaching the edge.
      el.style.maxWidth = `${Math.max(0, containerW - truncationPadding * 2)}px`;

      if (!hideOnOverflow) return;

      // Check whether the total content (siblings + this text) fits
      // vertically at natural size.  This comparison is stable because
      // totalContentHeightRef is only updated while the element is visible,
      // so the cached value does not change when the element hides.
      const fits = containerH >= totalContentHeightRef.current;

      if (fits && el.style.display === 'none') {
        // Show (restoring the consumer's display, or the default flex), then
        // re-measure in case content changed while hidden.
        el.style.display = visibleDisplayRef.current ?? 'flex';
        totalContentHeightRef.current = el.parentElement?.scrollHeight ?? 0;
        // Re-check with the updated measurement to prevent showing
        // when the content barely doesn't fit.
        if (containerH < totalContentHeightRef.current) {
          el.style.display = 'none';
        }
      } else if (!fits && el.style.display !== 'none') {
        el.style.display = 'none';
      }

      // Keep the cache fresh while visible.
      if (el.style.display !== 'none') {
        totalContentHeightRef.current = el.parentElement?.scrollHeight ?? 0;
      }
    }

    // Defer to the next frame so OverlayContent's ResizeObserver has
    // already updated --overlay-scale. Coalesce multiple notifications
    // into a single rAF callback.
    function scheduleCheck() {
      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          doCheck();
        });
      }
    }

    const observer = new ResizeObserver(scheduleCheck);
    observer.observe(ancestor);
    scheduleCheck();

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, [hideOnOverflow, truncationPadding]);

  return (
    <div {...rest} ref={ref} style={{ ...baseStyle, ...style }}>
      {truncateChildren ? withTruncation(children) : children}
    </div>
  );
}
