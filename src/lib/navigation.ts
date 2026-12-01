const DEBOUNCE_MS = 600;
let lastNavigationAt = 0;

/**
 * Runs a navigation unless another one ran in the last 600 ms, so a double
 * tap (or two quick taps on different buttons) can't push the same screen
 * twice and build a nested stack. One shared timer on purpose: call sites pass
 * a fresh arrow function every render, so a per-function timer never matched.
 */
export function guardNavigation(action: () => void) {
  const now = Date.now();
  if (now - lastNavigationAt < DEBOUNCE_MS) return;
  lastNavigationAt = now;
  action();
}
