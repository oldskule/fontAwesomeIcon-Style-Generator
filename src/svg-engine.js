/**
 * SVG Engine — Parse, transform, and export SVGs in FontAwesome-inspired styles
 */

import { applyOutlinedPaths, createOutlinedPath, getScaledThickness, applyRoundedCorners } from './path-offset.js';

const SHAPE_TAGS = ['path', 'rect', 'circle', 'ellipse', 'polygon', 'polyline', 'line'];

/**
 * Parse an SVG string into a DOM element, normalizing the viewBox.
 */
export function parseSVG(svgString) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgString.trim(), 'image/svg+xml');
  const errorNode = doc.querySelector('parsererror');
  if (errorNode) {
    throw new Error('Invalid SVG: ' + errorNode.textContent);
  }
  const svg = doc.documentElement;

  // Ensure viewBox exists
  if (!svg.getAttribute('viewBox')) {
    const w = svg.getAttribute('width') || '512';
    const h = svg.getAttribute('height') || '512';
    svg.setAttribute('viewBox', `0 0 ${parseFloat(w)} ${parseFloat(h)}`);
  }

  return svg;
}

/**
 * Get all shape elements within an SVG, including those inside <g> groups.
 */
function getShapes(svg) {
  return Array.from(svg.querySelectorAll(SHAPE_TAGS.join(',')));
}

/**
 * Deep-clone an SVG element into a new document so it's self-contained.
 */
function cloneSVG(svg) {
  const clone = svg.cloneNode(true);
  // Normalize dimensions for display
  clone.removeAttribute('width');
  clone.removeAttribute('height');
  clone.setAttribute('width', '100%');
  clone.setAttribute('height', '100%');
  return clone;
}

/**
 * Remove inline styles that might conflict with our attribute-based transforms.
 */
function clearInlineStyles(el) {
  el.style.removeProperty('fill');
  el.style.removeProperty('stroke');
  el.style.removeProperty('stroke-width');
  el.style.removeProperty('stroke-linejoin');
  el.style.removeProperty('stroke-linecap');
  el.style.removeProperty('opacity');
}

/**
 * Compute a reference stroke width based on the SVG's viewBox.
 */
function getBaseStroke(svg) {
  const vb = svg.getAttribute('viewBox');
  if (!vb) return 1;
  const parts = vb.split(/[\s,]+/).map(Number);
  const size = Math.max(parts[2] || 512, parts[3] || 512);
  return size / 32; // ~16px for a 512-wide icon
}

/* ─── Style Generators ─────────────────────────────────────────── */

function applySolid(svg, color) {
  const clone = cloneSVG(svg);
  getShapes(clone).forEach(el => {
    clearInlineStyles(el);
    const currentFill = el.getAttribute('fill');
    // Respect "none" fills (cutouts)
    if (currentFill !== 'none') {
      el.setAttribute('fill', color);
    }
    el.setAttribute('stroke', 'none');
    el.removeAttribute('stroke-width');
  });
  return clone;
}

function applyOutlined(svg, color, strokeMultiplier = 1) {
  const clone = cloneSVG(svg);
  const base = getBaseStroke(svg);
  const sw = base * strokeMultiplier;

  getShapes(clone).forEach(el => {
    clearInlineStyles(el);
    const currentFill = el.getAttribute('fill');
    if (currentFill === 'none') {
      el.setAttribute('stroke', color);
      el.setAttribute('stroke-width', String(sw));
    } else {
      el.setAttribute('fill', 'none');
      el.setAttribute('stroke', color);
      el.setAttribute('stroke-width', String(sw));
    }
    el.setAttribute('stroke-linejoin', 'round');
    el.setAttribute('stroke-linecap', 'round');
  });
  return clone;
}

/**
 * Apply proper vector-based outlined style using path offsetting.
 * Creates hollow paths with real interior detail.
 * @param {'regular'|'light'|'thin'} weight
 * @param {boolean} sharp - If true, use miter (pointed) joins instead of round
 */
function applyOutlinedVector(svg, color, weight, sharp = false) {
  const clone = cloneSVG(svg);
  const thickness = getScaledThickness(svg, weight);

  // Clear any inline styles first
  getShapes(clone).forEach(el => clearInlineStyles(el));

  try {
    applyOutlinedPaths(clone, thickness, color, sharp);
  } catch (e) {
    console.warn('Vector outline failed, falling back to stroke:', e);
    // Fallback to stroke-based approach
    const multipliers = { regular: 1.0, light: 0.6, thin: 0.35 };
    const result = applyOutlined(svg, color, multipliers[weight] || 1.0);
    if (sharp) makeSharp(result);
    return result;
  }
  return clone;
}

/**
 * Split a compound path's `d` attribute into individual subpaths at each `M`/`m` command.
 * Returns an array of path data strings, each starting with an `M`.
 */
function splitSubpaths(d) {
  if (!d) return [d];
  // Split at every M/m that starts a new subpath (but keep the M with its segment)
  const parts = d.trim().split(/(?=M)/gi).filter(s => s.trim());
  return parts.length > 0 ? parts : [d];
}

/**
 * Expand single <path> elements with compound subpaths into multiple <path> elements.
 * This is needed for proper duotone coloring.
 */
function expandCompoundPaths(clone) {
  const paths = Array.from(clone.querySelectorAll('path'));
  paths.forEach(path => {
    const d = path.getAttribute('d');
    if (!d) return;
    const subpaths = splitSubpaths(d);
    if (subpaths.length <= 1) return;

    const parent = path.parentNode;
    subpaths.forEach(sub => {
      const newPath = path.cloneNode(false);
      newPath.setAttribute('d', sub);
      parent.insertBefore(newPath, path);
    });
    parent.removeChild(path);
  });
}

function applyDuotone(svg, primaryColor, secondaryColor, secondaryOpacity = 0.4) {
  const clone = cloneSVG(svg);
  const base = getBaseStroke(svg);

  // First try to expand compound paths into separate elements
  expandCompoundPaths(clone);
  const shapes = getShapes(clone);

  if (shapes.length >= 2) {
    // Multiple shapes: alternate primary/secondary colors
    shapes.forEach((el, i) => {
      clearInlineStyles(el);
      const currentFill = el.getAttribute('fill');
      if (currentFill === 'none') return;

      if (i === 0) {
        // First/largest shape = primary (outside, full opacity)
        el.setAttribute('fill', primaryColor);
        el.setAttribute('opacity', '1');
        el.setAttribute('stroke', 'none');
      } else {
        // Inner shapes = secondary (inside, reduced opacity)
        el.setAttribute('fill', secondaryColor);
        el.setAttribute('opacity', '0.8');
        // Thin white stroke where inner meets outer
        el.setAttribute('stroke', '#ffffff');
        el.setAttribute('stroke-width', '20');
      }
    });
  } else {
    // Single shape fallback: layered approach
    const shape = shapes[0];
    if (shape) {
      clearInlineStyles(shape);
      const outline = shape.cloneNode(true);

      shape.setAttribute('fill', primaryColor);
      shape.setAttribute('opacity', '1');
      shape.setAttribute('stroke', 'none');

      outline.setAttribute('fill', secondaryColor);
      outline.setAttribute('opacity', String(secondaryOpacity));
      outline.setAttribute('stroke', 'none');

      shape.parentNode.insertBefore(outline, shape.nextSibling);
    }
  }

  return clone;
}

/**
 * Duotone + weight: Matches FA Pro's approach:
 * - Layer 1 (background): Solid fill of the interior at secondary color + reduced opacity
 * - Layer 2 (foreground): Vector-outlined (hollowed) version at primary color, full opacity
 * @param {'regular'|'light'|'thin'} weight - Weight name for thickness lookup
 */
function applyDuotoneWeighted(svg, primaryColor, secondaryColor, weight = 'regular', secondaryOpacity = 0.4, sharp = false) {
  const clone = cloneSVG(svg);
  const thickness = getScaledThickness(svg, weight);

  // Clear inline styles
  getShapes(clone).forEach(el => clearInlineStyles(el));

  // Build two-layer structure like FA:
  // 1. Secondary layer: solid fill of the full shape at reduced opacity
  // 2. Primary layer: vector-outlined (hollowed) version at full opacity

  const paths = Array.from(clone.querySelectorAll('path'));

  paths.forEach(path => {
    const d = path.getAttribute('d');
    const currentFill = path.getAttribute('fill');
    if (!d || currentFill === 'none') return;

    try {
      // Create the secondary (background) layer — solid fill at reduced opacity
      const bgLayer = path.cloneNode(true);
      bgLayer.setAttribute('fill', secondaryColor);
      bgLayer.setAttribute('opacity', String(secondaryOpacity));
      bgLayer.setAttribute('stroke', 'none');
      bgLayer.removeAttribute('fill-rule');

      // Create the primary (foreground) layer — vector outlined
      const outlinedD = createOutlinedPath(d, thickness, sharp);
      path.setAttribute('d', outlinedD);
      path.setAttribute('fill', primaryColor);
      path.setAttribute('fill-rule', 'evenodd');
      path.setAttribute('opacity', '1');
      path.setAttribute('stroke', 'none');
      path.removeAttribute('stroke-width');

      // Insert secondary behind primary
      path.parentNode.insertBefore(bgLayer, path);
    } catch (e) {
      console.warn('Duotone vector outline failed, using stroke fallback:', e);
      // Fallback: simple stroke approach
      const base = getBaseStroke(svg);
      const multipliers = { regular: 1.0, light: 0.6, thin: 0.35 };
      const sw = base * (multipliers[weight] || 1.0);

      const bgLayer = path.cloneNode(true);
      bgLayer.setAttribute('fill', secondaryColor);
      bgLayer.setAttribute('opacity', String(secondaryOpacity));
      bgLayer.setAttribute('stroke', 'none');

      path.setAttribute('fill', 'none');
      path.setAttribute('stroke', primaryColor);
      path.setAttribute('stroke-width', String(sw));
      path.setAttribute('opacity', '1');
      path.setAttribute('stroke-linejoin', 'round');
      path.setAttribute('stroke-linecap', 'round');

      path.parentNode.insertBefore(bgLayer, path);
    }
  });

  return clone;
}


function makeSharp(svgEl) {
  getShapes(svgEl).forEach(el => {
    el.setAttribute('stroke-linejoin', 'miter');
    el.setAttribute('stroke-linecap', 'butt');
    // Remove border radius on rects
    if (el.tagName === 'rect') {
      el.setAttribute('rx', '0');
      el.setAttribute('ry', '0');
    }
  });
  return svgEl;
}

/* ─── Public API ───────────────────────────────────────────────── */

export const STYLES = [
  // Classic (4)
  { id: 'classic-solid', name: 'Solid', family: 'Classic', icon: 'fa-solid' },
  { id: 'classic-regular', name: 'Regular', family: 'Classic', icon: 'fa-regular' },
  { id: 'classic-light', name: 'Light', family: 'Classic', icon: 'fa-light' },
  { id: 'classic-thin', name: 'Thin', family: 'Classic', icon: 'fa-thin' },
  // Duotone (4)
  { id: 'duotone-solid', name: 'Solid', family: 'Duotone', icon: 'fa-duotone' },
  { id: 'duotone-regular', name: 'Regular', family: 'Duotone', icon: 'fa-duotone' },
  { id: 'duotone-light', name: 'Light', family: 'Duotone', icon: 'fa-duotone' },
  { id: 'duotone-thin', name: 'Thin', family: 'Duotone', icon: 'fa-duotone' },
  // Sharp (4)
  { id: 'sharp-solid', name: 'Solid', family: 'Sharp', icon: 'fa-sharp' },
  { id: 'sharp-regular', name: 'Regular', family: 'Sharp', icon: 'fa-sharp' },
  { id: 'sharp-light', name: 'Light', family: 'Sharp', icon: 'fa-sharp' },
  { id: 'sharp-thin', name: 'Thin', family: 'Sharp', icon: 'fa-sharp' },
  // Sharp Duotone (4)
  { id: 'sharp-duotone-solid', name: 'Solid', family: 'Sharp Duotone', icon: 'fa-sharp-duotone' },
  { id: 'sharp-duotone-regular', name: 'Regular', family: 'Sharp Duotone', icon: 'fa-sharp-duotone' },
  { id: 'sharp-duotone-light', name: 'Light', family: 'Sharp Duotone', icon: 'fa-sharp-duotone' },
  { id: 'sharp-duotone-thin', name: 'Thin', family: 'Sharp Duotone', icon: 'fa-sharp-duotone' },
];

/**
 * Get an appropriate corner rounding radius based on the SVG's viewBox.
 * Uses ~3% of the viewBox size for a natural-looking roundness.
 */
function getCornerRadius(svg) {
  const vb = svg.getAttribute('viewBox');
  let size = 512;
  if (vb) {
    const parts = vb.split(/[\s,]+/).map(Number);
    size = Math.max(parts[2] || 512, parts[3] || 512);
  }
  return size * 0.06; // ~30px on a 512 viewBox
}

/**
 * Generate a styled SVG element for a given style ID.
 * @param {SVGElement} svg - The parsed source SVG
 * @param {string} styleId - One of the STYLES[].id values
 * @param {object} colors - { primary, secondary }
 * @returns {SVGElement}
 */
export function generateStyle(svg, styleId, colors = {}) {
  const primary = colors.primary || '#1e293b';
  const secondary = colors.secondary || '#64748b';

  let result;

  switch (styleId) {
    // Classic — apply corner rounding first to soften sharp input paths
    case 'classic-solid': {
      const rounded = cloneSVG(svg);
      applyRoundedCorners(rounded, getCornerRadius(svg));
      result = applySolid(rounded, primary);
      break;
    }
    case 'classic-regular': {
      const rounded = cloneSVG(svg);
      applyRoundedCorners(rounded, getCornerRadius(svg));
      result = applyOutlinedVector(rounded, primary, 'regular');
      break;
    }
    case 'classic-light': {
      const rounded = cloneSVG(svg);
      applyRoundedCorners(rounded, getCornerRadius(svg));
      result = applyOutlinedVector(rounded, primary, 'light');
      break;
    }
    case 'classic-thin': {
      const rounded = cloneSVG(svg);
      applyRoundedCorners(rounded, getCornerRadius(svg));
      result = applyOutlinedVector(rounded, primary, 'thin');
      break;
    }

    // Duotone — also rounded corners
    case 'duotone-solid': {
      const rounded = cloneSVG(svg);
      applyRoundedCorners(rounded, getCornerRadius(svg));
      result = applyDuotone(rounded, primary, secondary, 0.4);
      break;
    }
    case 'duotone-regular': {
      const rounded = cloneSVG(svg);
      applyRoundedCorners(rounded, getCornerRadius(svg));
      result = applyDuotoneWeighted(rounded, primary, secondary, 'regular', 0.4);
      break;
    }
    case 'duotone-light': {
      const rounded = cloneSVG(svg);
      applyRoundedCorners(rounded, getCornerRadius(svg));
      result = applyDuotoneWeighted(rounded, primary, secondary, 'light', 0.4);
      break;
    }
    case 'duotone-thin': {
      const rounded = cloneSVG(svg);
      applyRoundedCorners(rounded, getCornerRadius(svg));
      result = applyDuotoneWeighted(rounded, primary, secondary, 'thin', 0.4);
      break;
    }

    // Sharp
    case 'sharp-solid':
      result = makeSharp(applySolid(svg, primary));
      break;
    case 'sharp-regular':
      result = applyOutlinedVector(svg, primary, 'regular', true);
      break;
    case 'sharp-light':
      result = applyOutlinedVector(svg, primary, 'light', true);
      break;
    case 'sharp-thin':
      result = applyOutlinedVector(svg, primary, 'thin', true);
      break;

    // Sharp Duotone
    case 'sharp-duotone-solid':
      result = makeSharp(applyDuotone(svg, primary, secondary, 0.4));
      break;
    case 'sharp-duotone-regular':
      result = applyDuotoneWeighted(svg, primary, secondary, 'regular', 0.4, true);
      break;
    case 'sharp-duotone-light':
      result = applyDuotoneWeighted(svg, primary, secondary, 'light', 0.4, true);
      break;
    case 'sharp-duotone-thin':
      result = applyDuotoneWeighted(svg, primary, secondary, 'thin', 0.4, true);
      break;

    default:
      result = cloneSVG(svg);
  }

  return result;
}

/**
 * Serialize an SVG element to a string for download.
 */
export function exportSVG(svgElement) {
  const serializer = new XMLSerializer();
  let svgString = serializer.serializeToString(svgElement);
  // Ensure XML declaration
  if (!svgString.startsWith('<?xml')) {
    svgString = '<?xml version="1.0" encoding="UTF-8"?>\n' + svgString;
  }
  return svgString;
}

