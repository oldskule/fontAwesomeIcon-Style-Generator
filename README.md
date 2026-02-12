# 🎨 FontAwesome Icon Style Generator

Upload or paste any SVG icon and instantly generate all **FontAwesome-inspired style variations**: Solid, Regular, Light, Thin, Duotone, and Sharp variants.

For best results, upload a sharp/solid SVG.

---

## Quick Start

```bash
npm install
npm run dev
```

Then open **http://127.0.0.1:5173/** in your browser.

---

## Features

| Feature | Description |
|---------|-------------|
| **Drag & Drop** | Drop any `.svg` file onto the upload zone |
| **Paste SVG** | Paste raw SVG code into the text area |
| **Global Paste** | Press `Ctrl+V` / `Cmd+V` anywhere to auto-detect SVG |
| **10 Style Variations** | Solid, Regular, Light, Thin, Duotone + all Sharp variants |
| **Live Color Pickers** | Customize primary & secondary colors in real time |
| **Download Individual** | Download any single style as `.svg` |
| **Download All** | Download all 10 styles as a `.zip` |

---

## Style Variations

### Classic Family

| Style | Description |
|-------|-------------|
| **Solid** | Fully filled paths, no strokes |
| **Regular** | Outlined with medium stroke weight |
| **Light** | Outlined with thin strokes |
| **Thin** | Outlined with very fine strokes |
| **Duotone** | Two-tone with primary/secondary colors at different opacities |

### Sharp Family

All Sharp styles mirror their Classic counterparts but use **miter joins**, **butt caps**, and **no border-radius** for crisp, angular edges:

Sharp Solid · Sharp Regular · Sharp Light · Sharp Thin · Sharp Duotone

---

## Sample Icons

The `samples/` directory includes 6 ready-to-upload SVG icons for testing:

| File | Icon | Best For |
|------|------|----------|
| `lock.svg` | 🔒 Lock | Multi-path icon — great for duotone |
| `heart.svg` | ❤️ Heart | Single curved path |
| `home.svg` | 🏠 Home | Complex path with cutout |
| `user.svg` | 👤 User | Two distinct shapes |
| `star.svg` | ⭐ Star | Angular polygon shape |
| `gear.svg` | ⚙️ Gear | Intricate path with inner circle |

To test, click the upload zone and browse to `samples/`, or open any `.svg` file and copy-paste the code.

---

## Project Structure

```
fontAwesomeIcon-Style-Generator/
├── index.html              # App shell
├── package.json            # Dependencies & scripts
├── src/
│   ├── main.js             # App logic, events, downloads
│   ├── svg-engine.js       # SVG parsing & style transforms
│   └── style.css           # Dark theme UI styles
└── samples/
    ├── lock.svg
    ├── heart.svg
    ├── home.svg
    ├── user.svg
    ├── star.svg
    └── gear.svg
```

---

## How It Works

1. **Parse** — The uploaded/pasted SVG is parsed into a DOM element and its viewBox is normalized
2. **Transform** — Each of the 10 styles clones the SVG and modifies shape attributes:
   - `fill` and `stroke` for solid vs outlined
   - `stroke-width` for weight variations (regular → light → thin)
   - `opacity` for duotone layering
   - `stroke-linejoin` / `stroke-linecap` for sharp corners
   - `rx` / `ry` removal for sharp rects
3. **Render** — Transformed SVGs are displayed in a responsive card grid
4. **Export** — Individual SVGs or a ZIP of all styles via JSZip + FileSaver

---

## Tech Stack

- **[Vite](https://vitejs.dev/)** — Dev server & production build
- **Vanilla JS** — No framework dependencies
- **[JSZip](https://stuk.github.io/jszip/)** — Client-side ZIP generation
- **[FileSaver.js](https://github.com/nicpottier/FileSaver.js/)** — Browser file downloads
- **[Inter](https://rsms.me/inter/) + [Outfit](https://fonts.google.com/specimen/Outfit)** — Typography

---

## Building for Production

```bash
npm run build
```

Output goes to `dist/`. Serve with any static file server.

---

## License

MIT
