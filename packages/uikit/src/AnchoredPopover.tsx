import { DismissableLayerBranch } from '@radix-ui/react-dismissable-layer'
import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { attachPortaledElementScroll } from './attachPortaledElementScroll'
import { MODAL_Z_POPOVER } from './modalLayer'

/** Above transient fixed plates (timer dock z-[80]), below the modal layer. */
const DEFAULT_POPOVER_Z_INDEX = 90

export type AnchoredPopoverAlign = 'start' | 'end'

export type AnchoredPopoverProps = {
  readonly open: boolean
  readonly anchorRef: RefObject<HTMLElement | null>
  readonly children: ReactNode
  readonly matchWidth?: boolean
  readonly align?: AnchoredPopoverAlign
  readonly offsetPx?: number
  readonly zIndex?: number
  readonly className?: string
  readonly panelRef?: RefObject<HTMLElement | null>
  readonly maxHeightPx?: number
  /**
   * Treats the bottom edge of the viewport up to this height as unusable
   * (fixed plates such as a bottom nav or a timer dock): downward space is
   * measured above the keep-out, so the panel flips above before sliding under
   * the plates and never opens inside them. Defaults to 0 (no keep-out).
   */
  readonly bottomKeepOutPx?: number
}

type PanelStyle = Pick<
  CSSProperties,
  | 'position'
  | 'top'
  | 'bottom'
  | 'left'
  | 'width'
  | 'maxHeight'
  | 'zIndex'
  | 'pointerEvents'
  | 'transform'
>

type ResolvedPanel = {
  readonly style: PanelStyle
  readonly placeAbove: boolean
  /** Gap between the panel content and the trigger, bridged by the offset spacer. */
  readonly gapPx: number
}

function resolvePanelStyle(
  anchor: HTMLElement,
  options: {
    readonly matchWidth: boolean
    readonly align: AnchoredPopoverAlign
    readonly offsetPx: number
    readonly zIndex: number
    readonly maxHeightPx: number
    readonly bottomKeepOutPx: number
  },
): ResolvedPanel {
  const rect = anchor.getBoundingClientRect()
  // The bottom keep-out shrinks the measured downward space: the panel flips up
  // before sliding under fixed plates (bottom nav, timer dock) and the clamp
  // below never enters them.
  const spaceBelow = Math.max(
    0,
    window.innerHeight - options.bottomKeepOutPx - rect.bottom - options.offsetPx - 8,
  )
  const spaceAbove = Math.max(0, rect.top - options.offsetPx - 8)
  const placeAbove = spaceBelow < 160 && spaceAbove > spaceBelow
  // Flipped panels anchor by their BOTTOM edge so they hug the trigger from above
  // however tall the content is (a top anchored at `rect.top - offset - maxHeight`
  // floats maxHeight-content px above the trigger). The content edge stops at the
  // plate band top so the menu stays clear of the bottom nav / timer dock; if that
  // cap would leave almost no panel (< 48px), closeness to the trigger wins and the
  // panel may overlap the band — it scrolls, so every item stays reachable.
  const hugBottom = rect.top - options.offsetPx
  const cappedBottom = Math.min(hugBottom, window.innerHeight - options.bottomKeepOutPx)
  const panelBottom = cappedBottom - 8 < 48 ? hugBottom : cappedBottom
  const available = placeAbove ? panelBottom - 8 : spaceBelow
  const maxHeight = Math.min(options.maxHeightPx, Math.max(0, available))
  const gapPx = placeAbove ? Math.max(options.offsetPx, rect.top - panelBottom) : options.offsetPx
  const alignEnd = options.align === 'end'

  return {
    placeAbove,
    gapPx,
    style: {
      position: 'fixed',
      top: placeAbove ? undefined : rect.bottom,
      bottom: placeAbove ? window.innerHeight - rect.top : undefined,
      left: alignEnd ? rect.right : rect.left,
      transform: alignEnd ? 'translateX(-100%)' : undefined,
      width: options.matchWidth ? rect.width : undefined,
      maxHeight,
      // Radix modal sets body pointer-events:none; branch content must opt back in
      // (same as apps/behavioral-compiler BirthPlaceAutocomplete).
      pointerEvents: 'auto',
      zIndex: options.zIndex,
    },
  }
}

function resolvePopoverZIndex(anchor: HTMLElement, explicitZIndex: number | undefined): number {
  if (explicitZIndex !== undefined) return explicitZIndex
  const insideDialog = anchor.closest('[data-app-dialog-id]') !== null
  return insideDialog ? MODAL_Z_POPOVER : DEFAULT_POPOVER_Z_INDEX
}

function assignRef<T>(ref: RefObject<T | null> | undefined, value: T | null) {
  if (!ref) {
    return
  }
  ;(ref as { current: T | null }).current = value
}

export function AnchoredPopover({
  open,
  anchorRef,
  children,
  matchWidth = true,
  align = 'start',
  offsetPx = 4,
  zIndex,
  className,
  panelRef,
  maxHeightPx = 240,
  bottomKeepOutPx = 0,
}: AnchoredPopoverProps) {
  const [panel, setPanel] = useState<ResolvedPanel | null>(null)
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const ownerId =
    anchorRef.current?.closest<HTMLElement>('[data-app-dialog-id]')?.dataset.appDialogId

  useLayoutEffect(() => {
    if (!open) {
      setPanel(null)
      return
    }

    const updatePosition = (event?: Event) => {
      const anchor = anchorRef.current
      if (!anchor) return
      const scroller = scrollRef.current
      if (event && scroller && event.target instanceof Node && scroller.contains(event.target)) {
        return
      }
      setPanel(
        resolvePanelStyle(anchor, {
          matchWidth,
          align,
          offsetPx,
          zIndex: resolvePopoverZIndex(anchor, zIndex),
          maxHeightPx,
          bottomKeepOutPx,
        }),
      )
    }

    updatePosition()
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [open, anchorRef, matchWidth, align, offsetPx, zIndex, maxHeightPx, bottomKeepOutPx])

  useLayoutEffect(() => {
    if (!open) {
      return
    }
    const element = scrollRef.current
    if (!element) {
      return
    }
    return attachPortaledElementScroll(element)
  }, [open, panel])

  if (!open || typeof document === 'undefined' || panel === null) {
    return null
  }

  const { style, placeAbove, gapPx } = panel
  const { maxHeight, ...shellStyle } = style
  const offsetSpacer =
    gapPx > 0 ? (
      <div
        aria-hidden="true"
        data-anchored-popover-offset=""
        style={{ height: gapPx }}
      />
    ) : null

  return createPortal(
    <DismissableLayerBranch asChild>
      <div
        ref={(node) => {
          assignRef(panelRef, node)
        }}
        style={shellStyle}
        data-anchored-popover=""
        data-anchored-popover-owner={ownerId}
      >
        {/* The offset gap must stay inside the root (the pointer target) in both
            directions: below the trigger the spacer leads the scroller, above it
            trails, so hover travel between trigger and panel never leaves the root. */}
        {!placeAbove ? offsetSpacer : null}
        <div
          ref={scrollRef}
          className={className}
          data-anchored-popover-panel=""
          style={{
            maxHeight,
            overflowY: 'auto',
            overscrollBehavior: 'contain',
          }}
        >
          {children}
        </div>
        {placeAbove ? offsetSpacer : null}
      </div>
    </DismissableLayerBranch>,
    document.body,
  )
}
