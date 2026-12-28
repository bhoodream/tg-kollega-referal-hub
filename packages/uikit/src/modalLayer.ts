export type ModalLayer = 'base' | 'confirm' | 'fullscreen'

export const MODAL_Z_POPOVER = 130

export const MODAL_Z_TOAST = 140

export function modalOverlayZClass(layer: ModalLayer = 'base'): string {
  switch (layer) {
    case 'confirm':
      return 'z-[110]'
    case 'fullscreen':
      return 'z-[120]'
    default:
      return 'z-[100]'
  }
}

export function modalContentZClass(layer: ModalLayer = 'base'): string {
  switch (layer) {
    case 'confirm':
      return 'z-[111]'
    case 'fullscreen':
      return 'z-[121]'
    default:
      return 'z-[101]'
  }
}

export function modalPopoverZClass(): string {
  return 'z-[130]'
}
