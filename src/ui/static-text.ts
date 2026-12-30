import type { Labels, SafetyText, UiText } from '../i18n';

type TextKey<T> = { [K in keyof T]: T[K] extends string ? K : never }[keyof T];

const isKeyOf = <T extends object>(pack: T, key: string | undefined): key is string & TextKey<T> =>
  key !== undefined && typeof pack[key as keyof T] === 'string';

function setSafetyText(node: HTMLElement, ui: UiText): void {
  const key = node.dataset.safety;
  if (!isKeyOf<SafetyText>(ui.safety, key)) return;
  node.textContent = ui.safety[key];
  if (ui.safetyLang === ui.lang) node.removeAttribute('lang');
  else node.lang = ui.safetyLang;
}

/**
 * Puts the text of the current language into the fixed parts of the page.
 * @param root - document or part of it
 * @param ui - current text pack
 */
export function applyStaticText(root: ParentNode, ui: UiText): void {
  for (const node of root.querySelectorAll<HTMLElement>('[data-label]')) {
    const key = node.dataset.label;
    if (isKeyOf<Labels>(ui.labels, key)) node.textContent = ui.labels[key];
  }
  for (const node of root.querySelectorAll<HTMLElement>('[data-label-aria]')) {
    const key = node.dataset.labelAria;
    if (isKeyOf<Labels>(ui.labels, key)) node.setAttribute('aria-label', ui.labels[key]);
  }
  for (const node of root.querySelectorAll<HTMLElement>('[data-safety]')) setSafetyText(node, ui);
}
