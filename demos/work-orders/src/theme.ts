// White-label theming. Geometric SVG logo (no real brand). Sets CSS custom props. No innerHTML.

import type { TenantConfig } from './types';

const SVG_NS = 'http://www.w3.org/2000/svg';

export function applyTheme(
  tenant: TenantConfig,
  root: HTMLElement = document.documentElement,
): void {
  root.style.setProperty('--brand-accent', tenant.brandAccent);
  root.style.setProperty('--brand-soft', tenant.brandSoft);
  root.style.setProperty('--brand-border', tenant.brandBorder);
}

function svgEl(tag: string, attrs: Record<string, string>): SVGElement {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  return node;
}

export function logoSvg(tenant: TenantConfig): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 32 32');
  svg.setAttribute('width', '28');
  svg.setAttribute('height', '28');
  svg.setAttribute('aria-hidden', 'true');
  const accent = tenant.brandAccent;

  if (tenant.id === 'voltaris') {
    svg.append(
      svgEl('circle', {
        cx: '16',
        cy: '16',
        r: '12',
        fill: 'none',
        stroke: accent,
        'stroke-width': '3',
      }),
    );
    svg.append(svgEl('path', { d: 'M16 4 L16 28', stroke: accent, 'stroke-width': '3' }));
  } else {
    svg.append(
      svgEl('rect', {
        x: '5',
        y: '5',
        width: '22',
        height: '22',
        rx: '5',
        fill: 'none',
        stroke: accent,
        'stroke-width': '3',
      }),
    );
    svg.append(
      svgEl('path', { d: 'M10 16 L22 16 M16 10 L16 22', stroke: accent, 'stroke-width': '3' }),
    );
  }
  return svg;
}
