/**
 * Path Offset Module — Creates proper hollowed-out outlined versions of filled SVG paths
 * using polygon offsetting via Clipper.js.
 *
 * Approach:
 * 1. Sample SVG path curves into polygon points using getPointAtLength()
 * 2. Use Clipper's ClipperOffset to inset the polygon by a given amount
 * 3. Combine outer + inner boundaries with evenodd fill to create hollow outlines
 */

import ClipperLib from 'clipper-lib';

const SAMPLING_RESOLUTION = 1.5; // sample every N units of path length

/**
 * Create a hidden SVG workspace for path sampling.
 */
function createWorkspaceSVG() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('width', '0');
    svg.setAttribute('height', '0');
    svg.style.position = 'absolute';
    svg.style.visibility = 'hidden';
    svg.style.pointerEvents = 'none';
    document.body.appendChild(svg);
    return svg;
}

let _workspace = null;
function getWorkspace() {
    if (!_workspace) _workspace = createWorkspaceSVG();
    return _workspace;
}

/**
 * Sample an SVG path element into an array of {x, y} points.
 */
function samplePath(pathData) {
    const ns = 'http://www.w3.org/2000/svg';
    const ws = getWorkspace();
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('d', pathData);
    ws.appendChild(path);

    const totalLen = path.getTotalLength();
    if (totalLen === 0) {
        ws.removeChild(path);
        return [];
    }

    const step = Math.max(SAMPLING_RESOLUTION, totalLen / 500); // at most 500 points per subpath
    const points = [];

    for (let len = 0; len < totalLen; len += step) {
        const pt = path.getPointAtLength(len);
        points.push({ X: Math.round(pt.x * 100), Y: Math.round(pt.y * 100) }); // Clipper uses integers, scale up
    }

    // Close: add the final point
    const last = path.getPointAtLength(totalLen);
    points.push({ X: Math.round(last.x * 100), Y: Math.round(last.y * 100) });

    ws.removeChild(path);
    return points;
}

/**
 * Determine if a polygon is clockwise (positive area) or counter-clockwise.
 */
function polygonArea(pts) {
    let area = 0;
    for (let i = 0; i < pts.length; i++) {
        const j = (i + 1) % pts.length;
        area += pts[i].X * pts[j].Y;
        area -= pts[j].X * pts[i].Y;
    }
    return area / 2;
}

/**
 * Split compound path data at top-level M commands into individual subpaths.
 */
function splitPathData(d) {
    if (!d) return [];
    const parts = d.trim().split(/(?=M)/gi).filter(s => s.trim());
    return parts.length > 0 ? parts : [d];
}

/**
 * Convert a polygon (Clipper format) to SVG path data string.
 */
function polygonToPathData(polygon) {
    if (polygon.length < 2) return '';
    // Scale back down from Clipper integers
    const pts = polygon.map(p => ({
        x: p.X / 100,
        y: p.Y / 100
    }));

    let d = `M${pts[0].x.toFixed(2)},${pts[0].y.toFixed(2)}`;
    for (let i = 1; i < pts.length; i++) {
        d += `L${pts[i].x.toFixed(2)},${pts[i].y.toFixed(2)}`;
    }
    d += 'Z';
    return d;
}

/**
 * Create an inset (negative offset) of a polygon using Clipper.
 * @param {Array} polygon - Clipper-format polygon [{X, Y}, ...]
 * @param {number} insetAmount - Positive value = how far inward to inset (in SVG units, will be scaled)
 * @returns {Array} Array of offset polygons
 */
function offsetPolygon(polygon, insetAmount, sharp = false) {
    const co = new ClipperLib.ClipperOffset();
    const solution = new ClipperLib.Paths();

    const joinType = sharp ? ClipperLib.JoinType.jtMiter : ClipperLib.JoinType.jtRound;
    if (sharp) co.MiterLimit = 10; // allow very sharp points
    co.AddPath(polygon, joinType, ClipperLib.EndType.etClosedPolygon);
    co.Execute(solution, -insetAmount * 100); // negative = inset, scale to match our integer scaling

    return solution;
}

/**
 * Round the corners of a polygon using morphological opening:
 * shrink with round joins, then expand back by the same amount.
 * Sharp corners get smoothed while the overall shape is preserved.
 *
 * @param {Array} polygon - Clipper-format polygon [{X, Y}, ...]
 * @param {number} radius - Corner rounding radius in SVG units
 * @returns {Array} Rounded polygon (single polygon from the result, or original if it fails)
 */
function roundCornersPoly(polygon, radius) {
    const scaledRadius = radius * 100; // match our integer scaling

    // Step 1: Shrink inward with round joins
    const co1 = new ClipperLib.ClipperOffset();
    const shrunk = new ClipperLib.Paths();
    co1.AddPath(polygon, ClipperLib.JoinType.jtRound, ClipperLib.EndType.etClosedPolygon);
    co1.Execute(shrunk, -scaledRadius);

    if (shrunk.length === 0) return polygon; // too small to shrink, keep original

    // Step 2: Expand back out with round joins
    const co2 = new ClipperLib.ClipperOffset();
    const expanded = new ClipperLib.Paths();
    for (const path of shrunk) {
        co2.AddPath(path, ClipperLib.JoinType.jtRound, ClipperLib.EndType.etClosedPolygon);
    }
    co2.Execute(expanded, scaledRadius);

    return expanded.length > 0 ? expanded[0] : polygon;
}

/**
 * Round the corners of SVG path data.
 *
 * @param {string} pathData - Original SVG path `d` attribute
 * @param {number} radius - Corner rounding radius in SVG units
 * @returns {string} New SVG path data with rounded corners
 */
export function roundCornersPath(pathData, radius) {
    const subpaths = splitPathData(pathData);
    const resultPaths = [];

    for (const sub of subpaths) {
        const polygon = samplePath(sub);
        if (polygon.length < 3) continue;

        const rounded = roundCornersPoly(polygon, radius);
        resultPaths.push(polygonToPathData(rounded));
    }

    return resultPaths.join(' ');
}

/**
 * Apply corner rounding to all path elements in an SVG.
 *
 * @param {SVGElement} svg - SVG element (will be mutated)
 * @param {number} radius - Corner rounding radius in SVG units
 */
export function applyRoundedCorners(svg, radius) {
    const paths = Array.from(svg.querySelectorAll('path'));

    paths.forEach(path => {
        const d = path.getAttribute('d');
        if (!d) return;

        try {
            const roundedD = roundCornersPath(d, radius);
            if (roundedD) {
                path.setAttribute('d', roundedD);
            }
        } catch (e) {
            console.warn('Corner rounding failed, keeping original path:', e);
        }
    });
}


/**
 * Generate a hollowed-out (outlined) version of SVG path data.
 *
 * @param {string} pathData - The original SVG path `d` attribute
 * @param {number} wallThickness - The desired wall thickness in SVG units
 * @returns {string} New SVG path data with hollow outlines
 */
export function createOutlinedPath(pathData, wallThickness, sharp = false) {
    const subpaths = splitPathData(pathData);
    let resultPaths = [];

    for (const sub of subpaths) {
        const polygon = samplePath(sub);
        if (polygon.length < 3) continue;

        // Add the outer boundary
        resultPaths.push(polygonToPathData(polygon));

        // Create the inset (inner boundary)
        const area = polygonArea(polygon);
        const inset = offsetPolygon(polygon, wallThickness, sharp);

        for (const inner of inset) {
            if (inner.length >= 3) {
                resultPaths.push(polygonToPathData(inner));
            }
        }
    }

    return resultPaths.join(' ');
}

/**
 * Apply outlined transformation to all path elements in an SVG clone.
 *
 * @param {SVGElement} svg - Cloned SVG element
 * @param {number} wallThickness - Wall thickness in SVG units
 * @param {string} color - Fill color
 */
export function applyOutlinedPaths(svg, wallThickness, color, sharp = false) {
    const paths = Array.from(svg.querySelectorAll('path'));

    paths.forEach(path => {
        const d = path.getAttribute('d');
        const currentFill = path.getAttribute('fill');
        if (!d || currentFill === 'none') return;

        try {
            const outlinedD = createOutlinedPath(d, wallThickness, sharp);
            if (outlinedD) {
                path.setAttribute('d', outlinedD);
                path.setAttribute('fill', color);
                path.setAttribute('fill-rule', 'evenodd');
                path.setAttribute('stroke', 'none');
                path.removeAttribute('stroke-width');
            }
        } catch (e) {
            // Fallback: if offsetting fails, use simple stroke
            console.warn('Path offset failed, using stroke fallback:', e);
            path.setAttribute('fill', 'none');
            path.setAttribute('stroke', color);
            path.setAttribute('stroke-width', String(wallThickness * 2));
            path.setAttribute('stroke-linejoin', sharp ? 'miter' : 'round');
            path.setAttribute('stroke-linecap', sharp ? 'butt' : 'round');
        }
    });

    // Handle non-path shapes (rect, circle, etc.) with stroke fallback
    const otherShapes = Array.from(svg.querySelectorAll('rect, circle, ellipse, polygon, polyline, line'));
    otherShapes.forEach(el => {
        const currentFill = el.getAttribute('fill');
        if (currentFill === 'none') return;
        el.setAttribute('fill', 'none');
        el.setAttribute('stroke', color);
        el.setAttribute('stroke-width', String(wallThickness * 2));
        el.setAttribute('stroke-linejoin', sharp ? 'miter' : 'round');
        el.setAttribute('stroke-linecap', sharp ? 'butt' : 'round');
    });
}

/**
 * Weight presets: wall thickness relative to viewBox size (512-base)
 */
export const WEIGHT_PRESETS = {
    regular: 24,  // ~4.7% of 512
    light: 14,    // ~2.7% of 512
    thin: 7,      // ~1.4% of 512
};

/**
 * Get wall thickness scaled to the SVG's actual viewBox.
 */
export function getScaledThickness(svg, weight) {
    const vb = svg.getAttribute('viewBox');
    let size = 512;
    if (vb) {
        const parts = vb.split(/[\s,]+/).map(Number);
        size = Math.max(parts[2] || 512, parts[3] || 512);
    }
    const base = WEIGHT_PRESETS[weight] || WEIGHT_PRESETS.regular;
    return (base / 512) * size;
}
