export const RESULTS_REVEAL_OVERLAY = 'results-reveal';

const open = new Set<string>();

export function setOverlayOpen(name: string, isOpen: boolean): void {
  if (isOpen) {
    open.add(name);
  } else {
    open.delete(name);
  }
}

export function isOverlayOpen(name: string): boolean {
  return open.has(name);
}
