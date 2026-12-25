# Bhavya Jindal, portfolio

Live at https://bhavya0801.vercel.app

Plain HTML, CSS and JavaScript, built with Vite. The only runtime dependency is three.js, for the gallery.

- `index.html` holds all the content. A main project is an `<a class="tile">` in the grid plus a matching `<dialog class="sheet">`. A smaller one is a `<li>` in `.builds`. `data-kind` sets which filters show it.
- `src/style.css` holds the colours (at the top, in `:root`) and layout.
- `src/tour.js` is the 3D scrolling gallery. `STOPS` lists the exhibits, `ROOMS` the rooms. It is skipped for visitors without WebGL or with reduced motion turned on.
- `src/arm.js` draws the interactive robot arm. Its limits, mapping and smoothing come from [Hand-Gesture-Robo-Arm](https://github.com/Bhavya-0801/Hand-Gesture-Robo-Arm).
- `src/main.js` runs the filters, project panels, contact form (Web3Forms) and copy button.
- `src/fonts` holds Archivo, under the SIL Open Font License.

```bash
npm install
npm run dev
npm run build
```
