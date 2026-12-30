const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Line icons on a 24 by 24 grid, drawn for this app. They mark a topic. None of them shows how
 * to do a first-aid technique, because a small picture of that could be copied wrongly.
 */
const PATHS: Readonly<Record<string, string>> = {
  bleeding: 'M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z',
  burns: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-4 3-5 0 2 1 3 2 3 2-2 0-5 1-9z',
  choking: 'M4 8h9a3 3 0 1 0-3-3M4 16h6M14 12l6 6M20 12l-6 6',
  unconscious: 'M20 14A8 8 0 1 1 10 4a7 7 0 0 0 10 10z',
  'not-breathing': 'M2 12h5l2-6 4 12 3-8 1 2h5',
  'head-injury': 'M9 21v-4H7v-3l-2-1 2-4a6 6 0 1 1 11 4l-1 8M12 7v5M9.500 9.500h5',
  fracture: 'M4 8l5 5 1-3 3 1M20 16l-5-5-1 3-3-1M3 7l2-3 3 1M21 17l-2 3-3-1',
  snakebite: 'M5 19h9a3 3 0 0 0 0-6h-4a4 4 0 0 1 0-8h6l3 2-3 2M16 5v4',
  'heat-illness':
    'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500 19 19M5 19l1.500-1.500M17.500 6.500 19 5',
  flood: 'M2 9c3-3 5-3 7 0s4 3 6 0 4-3 7 0M2 16c3-3 5-3 7 0s4 3 6 0 4-3 7 0',
  call: 'M5 3h4l2 5-3 2a12 12 0 0 0 6 6l2-3 5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z',
  link: 'M12 21c5-6 7-9 7-12a7 7 0 0 0-14 0c0 3 2 6 7 12zM12 6v6M9 9h6',
  copy: 'M9 9h11v12H9zM15 9V3H4v12h5',
  info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v6M12 7v.500',
};

/**
 * A decorative icon. It is hidden from screen readers because the text beside it says the same.
 * @param name - topic id or card kind
 */
export function icon(name: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('focusable', 'false');
  svg.classList.add('icon');
  const path = document.createElementNS(SVG_NS, 'path');
  path.setAttribute('d', PATHS[name] ?? PATHS.info ?? '');
  svg.append(path);
  return svg;
}
