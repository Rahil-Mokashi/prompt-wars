import type { Lang, UiText } from '../i18n';

/** Creates an element with optional text and class. Text is always set with textContent. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  text?: string,
  className?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

/**
 * Marks text that is not in the page language, so a screen reader pronounces it correctly.
 * @param node - element holding the text
 * @param lang - language of the text
 * @param ui - current text pack
 * @returns the same element
 */
export function inLang<T extends HTMLElement>(node: T, lang: Lang, ui: UiText): T {
  if (lang !== ui.lang) node.lang = lang;
  return node;
}

/** Marks text taken from the safety strings, which stay English until translations are on. */
export function safely<T extends HTMLElement>(node: T, ui: UiText): T {
  return inLang(node, ui.safetyLang, ui);
}

/**
 * A button that does not submit the form.
 * @param label - visible text
 * @param className - style classes
 * @param onClick - click handler
 */
export function button(label: string, className: string, onClick: () => void): HTMLButtonElement {
  const node = el('button', label, className);
  node.type = 'button';
  node.addEventListener('click', onClick);
  return node;
}

/** Removes the empty entries from a list of optional elements. */
export function present(nodes: (HTMLElement | null)[]): HTMLElement[] {
  return nodes.filter((node) => node !== null);
}
