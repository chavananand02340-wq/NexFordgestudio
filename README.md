# NexForge Studio website

Static site, no framework. All content is in `data.mjs`.

- **Add a project:** put a new line at the top of `work` in `data.mjs` (name, category, url, desc, tags). Add `featured: true` to show it large (max 3), and `shots: { mobile: "shot-name-mobile.jpg" }` with a 540x929 phone screenshot in the repo root.
- **Add an Instagram account:** add a line to `social` in `data.mjs` and put its 3-post image (`social-name.jpg`, 1096x480) in the repo root.
- **Edit services, FAQ, process:** same file.
- **Styles / scripts:** `static/styles.css`, `static/site.js`.

`npm run build` renders everything into `dist/` (Vercel does this on every push).

- **3D studio:** the scenes live in `src/3d/` (`studio.js` for the home studio, `desk.js` for the project desk, `character.js` for the guide). After editing them, run `npm install` then `npm run build:3d` and commit the regenerated `3d/` folder (Vercel only runs `npm run build`, so it never needs Three.js installed).
- **Guide character:** `models/guide.glb` is "RobotExpressive" by Tomás Laulhé (CC0 1.0, via the three.js examples), recoloured at runtime to the NexForge palette.
- **Live site screenshots:** the Work showroom loads desktop screenshots of each live project from WordPress mShots (`s0.wp.com`, allowed in the CSP). If one doesn't arrive, the card falls back to the phone screenshot.
