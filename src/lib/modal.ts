/**
 * Keyboard and screen-reader behaviour of a hand-built dialog: focus moves in,
 * Tab stays inside, Escape closes, the page behind does not scroll, and focus
 * goes back to the control that opened it.
 *
 * Goes on the element that carries role="dialog", aria-modal="true", a name and
 * tabindex="-1", inside the {#if} that shows it:
 *
 *   {#if open}<div role="dialog" aria-modal="true" aria-label="…" tabindex="-1" use:modal={close}>…</div>{/if}
 *
 * An element marked data-autofocus gets the focus instead of the panel.
 */
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Sends Tab and Shift+Tab round inside `node` instead of out of it. */
export function trapTab(node: HTMLElement, event: KeyboardEvent) {
  const items = [...node.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((el) => el.getClientRects().length > 0);
  const current = document.activeElement;
  const first = items[0] ?? node;
  const last = items[items.length - 1] ?? node;
  const leaving = event.shiftKey ? current === first || current === node : current === last;
  if (leaving || !node.contains(current)) {
    event.preventDefault();
    (event.shiftKey ? last : first).focus();
  }
}

export function modal(node: HTMLElement, onClose: () => void) {
  let close = onClose;
  const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const previousOverflow = document.body.style.overflow;

  function onKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      close();
      return;
    }
    if (event.key === 'Tab') trapTab(node, event);
  }

  document.body.style.overflow = 'hidden';
  document.addEventListener('keydown', onKeydown, true);
  (node.querySelector<HTMLElement>('[data-autofocus]') ?? node).focus();

  return {
    update(next: () => void) {
      close = next;
    },
    destroy() {
      document.removeEventListener('keydown', onKeydown, true);
      document.body.style.overflow = previousOverflow;
      opener?.focus();
    },
  };
}
