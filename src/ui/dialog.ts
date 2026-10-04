/** Native focus and activation stay inside a modal while the game is paused. */
export function focusDialog(root: HTMLElement): void {
  const dialog = root.querySelector<HTMLElement>('[role="dialog"]');
  (dialog?.querySelector<HTMLElement>('.primary:not(:disabled)') ?? dialog)?.focus({ preventScroll: true });
}

export function dialogKeydown(event: KeyboardEvent, root: HTMLElement, close: () => void): boolean {
  const dialog = root.querySelector<HTMLElement>('[role="dialog"]');
  if (!dialog) return false;
  if (event.code === 'Escape') {
    event.preventDefault(); event.stopPropagation(); if (!event.repeat) close(); return true;
  }
  if (event.code !== 'Tab') return false;
  const controls = [...dialog.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], summary, [tabindex="0"]')]
    .filter(element => element.getClientRects().length > 0 && !element.closest('[hidden], [inert]'));
  const first = controls[0], last = controls.at(-1);
  if (!first) { event.preventDefault(); dialog.focus(); return true; }
  const focused = document.activeElement;
  if (!dialog.contains(focused) || focused === dialog || event.shiftKey && focused === first || !event.shiftKey && focused === last) {
    event.preventDefault(); (event.shiftKey ? last! : first).focus();
  }
  event.stopPropagation(); return true;
}
