let installed = false;

/**
 * LUN-11.5: the focus ring shows for the keyboard only, never after a click or tap. React Aria's parts know this, but the browser
 * draws its own ring on a clicked text field, on focus a script moves, and on whatever has focus once any key is pressed, a
 * shortcut such as Space included. This marks on `<html>` how the person moves: a pointer press sets `data-focus-modality` to
 * `pointer`, Tab sets `keyboard` (keyboard navigation starts with Tab; a shortcut is not navigation). `base.css` draws no ring while
 * it is `pointer`; before either happens rings show as usual. Installed once, by `ShellFrame`.
 */
export function installFocusModality() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  const root = document.documentElement;
  document.addEventListener('pointerdown', () => (root.dataset.focusModality = 'pointer'), true);
  document.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Tab') root.dataset.focusModality = 'keyboard';
    },
    true,
  );
}
