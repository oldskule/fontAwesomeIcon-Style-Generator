import './style.css';
import { parseSVG, generateStyle, exportSVG, STYLES } from './svg-engine.js';
import JSZip from 'jszip';
import { saveAs } from 'file-saver';

/* ─── State ────────────────────────────────────────────────────── */
let sourceSVG = null;
let iconName = 'icon';
let colors = {
    primary: '#1e293b',
    secondary: '#64748b',
};

/* ─── DOM References ───────────────────────────────────────────── */
const dropZone = document.getElementById('drop-zone');
const fileInput = document.getElementById('file-input');
const pasteArea = document.getElementById('paste-area');
const pasteBtn = document.getElementById('paste-btn');
const stylesGrid = document.getElementById('styles-grid');
const stylesEmpty = document.getElementById('styles-empty');
const controlsBar = document.getElementById('controls-bar');
const sourcePreview = document.getElementById('source-preview');
const sourceIcon = document.getElementById('source-icon');
const sourceInfo = document.getElementById('source-info');
const clearBtn = document.getElementById('clear-btn');
const primaryColor = document.getElementById('primary-color');
const secondaryColor = document.getElementById('secondary-color');
const downloadAllBtn = document.getElementById('download-all-btn');
const toast = document.getElementById('toast');

/* ─── Toast Helper ─────────────────────────────────────────────── */
let toastTimer;
function showToast(msg, isError = false) {
    clearTimeout(toastTimer);
    toast.textContent = msg;
    toast.classList.toggle('error', isError);
    toast.classList.add('show');
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}

/* ─── SVG Processing ───────────────────────────────────────────── */
function loadSVG(svgString, name = 'icon') {
    try {
        sourceSVG = parseSVG(svgString);
        iconName = name.replace(/\.svg$/i, '');
        renderAll();
        showSourcePreview();
        showToast(`✓ Loaded "${iconName}" — ${STYLES.length} styles generated`);
    } catch (e) {
        showToast('Invalid SVG file: ' + e.message, true);
        console.error(e);
    }
}

function renderAll() {
    if (!sourceSVG) return;

    stylesEmpty.classList.add('hidden');
    controlsBar.classList.remove('hidden');
    stylesGrid.innerHTML = '';

    let currentFamily = '';

    STYLES.forEach((style, idx) => {
        // Family header
        if (style.family !== currentFamily) {
            currentFamily = style.family;
            const header = document.createElement('div');
            header.className = 'family-header';
            header.innerHTML = `
        <h2>
          ${currentFamily}
          <span class="family-badge">4 styles</span>
        </h2>
      `;
            stylesGrid.appendChild(header);
        }

        const styledSVG = generateStyle(sourceSVG, style.id, colors);
        const card = createCard(style, styledSVG, idx);
        stylesGrid.appendChild(card);
    });
}

function createCard(style, svgElement, index) {
    const card = document.createElement('div');
    card.className = 'style-card';
    card.style.animationDelay = `${index * 0.04}s`;

    const preview = document.createElement('div');
    preview.className = 'preview';
    preview.appendChild(svgElement);

    const name = document.createElement('div');
    name.className = 'style-name';
    name.textContent = style.name;

    const family = document.createElement('div');
    family.className = 'style-family';
    family.textContent = style.family;

    const dlBtn = document.createElement('button');
    dlBtn.className = 'download-btn';
    dlBtn.innerHTML = `
    <svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
    Download SVG
  `;
    dlBtn.addEventListener('click', () => downloadSingle(style, svgElement));

    card.appendChild(preview);
    card.appendChild(name);
    card.appendChild(family);
    card.appendChild(dlBtn);

    return card;
}

function showSourcePreview() {
    sourcePreview.classList.remove('hidden');
    sourceIcon.innerHTML = '';
    const clone = sourceSVG.cloneNode(true);
    clone.removeAttribute('width');
    clone.removeAttribute('height');
    clone.setAttribute('width', '100%');
    clone.setAttribute('height', '100%');
    sourceIcon.appendChild(clone);
    sourceInfo.innerHTML = `
    <h3>${iconName}</h3>
    <p>Source SVG · ${STYLES.length} style variations generated</p>
  `;
}

function clearAll() {
    sourceSVG = null;
    iconName = 'icon';
    stylesGrid.innerHTML = '';
    stylesEmpty.classList.remove('hidden');
    controlsBar.classList.add('hidden');
    sourcePreview.classList.add('hidden');
    pasteArea.value = '';
}

/* ─── Downloads ────────────────────────────────────────────────── */
function downloadSingle(style, svgElement) {
    const svgString = exportSVG(svgElement);
    const blob = new Blob([svgString], { type: 'image/svg+xml' });
    saveAs(blob, `${iconName}-${style.id}.svg`);
    showToast(`Downloaded ${iconName}-${style.id}.svg`);
}

async function downloadAll() {
    if (!sourceSVG) return;
    const zip = new JSZip();

    STYLES.forEach(style => {
        const svgEl = generateStyle(sourceSVG, style.id, colors);
        const svgStr = exportSVG(svgEl);
        zip.file(`${iconName}-${style.id}.svg`, svgStr);
    });

    const blob = await zip.generateAsync({ type: 'blob' });
    saveAs(blob, `${iconName}-all-styles.zip`);
    showToast(`Downloaded ${iconName}-all-styles.zip`);
}

/* ─── Event Handlers ───────────────────────────────────────────── */

// File input
fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => loadSVG(ev.target.result, file.name);
    reader.readAsText(file);
    fileInput.value = '';
});

// Drop zone click
dropZone.addEventListener('click', () => fileInput.click());

// Drag & Drop
dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('drag-over');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('drag-over');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('drag-over');
    const file = e.dataTransfer.files[0];
    if (file && file.type === 'image/svg+xml') {
        const reader = new FileReader();
        reader.onload = (ev) => loadSVG(ev.target.result, file.name);
        reader.readAsText(file);
    } else if (file) {
        showToast('Please drop an SVG file', true);
    }
});

// Paste button
pasteBtn.addEventListener('click', () => {
    const svg = pasteArea.value.trim();
    if (!svg) {
        showToast('Please paste SVG code first', true);
        return;
    }
    loadSVG(svg, 'pasted-icon');
});

// Color pickers
primaryColor.addEventListener('input', (e) => {
    colors.primary = e.target.value;
    renderAll();
});

secondaryColor.addEventListener('input', (e) => {
    colors.secondary = e.target.value;
    renderAll();
});

// Clear
clearBtn.addEventListener('click', clearAll);

// Download All
downloadAllBtn.addEventListener('click', downloadAll);

// Also allow paste with Ctrl+V anywhere
document.addEventListener('paste', (e) => {
    // Only if paste area is not focused
    if (document.activeElement === pasteArea) return;
    const text = e.clipboardData.getData('text');
    if (text && text.trim().startsWith('<svg')) {
        loadSVG(text.trim(), 'pasted-icon');
    }
});
