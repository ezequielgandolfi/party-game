const SIZES = [1, 0.92, 0.85, 0.78, 0.71, 0.64];

function overflows(el: Element) {
  if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) return true;
  // scrollHeight doesn't count content that only runs into the bottom padding.
  const last = el.lastElementChild as HTMLElement | null;
  if (last?.offsetParent !== el) return false;
  return last.offsetTop + last.offsetHeight + parseFloat(getComputedStyle(el).paddingBottom) > el.clientHeight + 1;
}

/**
 * Shrinks text and gaps (through --fit in phone.css) until none of the given parts is cut off. Returns a function that
 * does it again, for when the content changes. With a `target`, only that part shrinks.
 */
export function fitScreen(root: HTMLElement, parts: string, target = root) {
  const fit = () => {
    if (!root.isConnected) {
      removeEventListener('resize', fit);
      return;
    }
    for (const size of SIZES) {
      target.style.setProperty('--fit', String(size));
      if (![...root.querySelectorAll(parts)].some(overflows)) return;
    }
  };
  addEventListener('resize', fit);
  document.fonts?.ready.then(fit);
  fit();
  return fit;
}
