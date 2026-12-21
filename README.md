# STACK TOWER 3D

A polished, minimalist 3D block-stacking arcade game built with HTML5, CSS3, JavaScript (ES6), Three.js, WebGL, Web Audio API, and LocalStorage.

## Features

- **3D Orthographic View**: Smooth isometric Three.js rendering with soft shadows and dynamic color progression.
- **Accurate Stacking & Slicing**: Real-time overlap detection trims overhangs into physics-driven falling fragments.
- **Scoring & Combo System**:
  - Normal placement: `+1` point
  - Perfect placement: `+5` bonus points with consecutive combo multiplier (`1 + 5 * combo`)
  - High score persisted via `localStorage`
- **Audio & Controls**:
  - Procedural Web Audio API sound effects and ambient background music toggle
  - Desktop: `Spacebar` or Mouse Click (`Esc`/`P` to pause)
  - Mobile: Touch / Tap with responsive viewport scaling

## Project Structure

```text
stack-tower-3d/
├── index.html
├── style.css
├── main.js
├── game.js
├── audio.js
├── ui.js
├── assets/
└── README.md
```

## Run Locally

Serve the directory with any static HTTP server (required for ES modules):

```bash
cd stack-tower-3d
python -m http.server 8080
```

Then open `http://localhost:8080` in your browser.

## Deployment

Ready for static hosting on **GitHub Pages**, Netlify, or Vercel—just upload the `stack-tower-3d/` contents as the site root.
