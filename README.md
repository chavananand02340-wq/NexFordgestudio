# NexForge Studio website

Static site, no framework. All content is in `data.mjs`.

- **Add a project:** put a new line at the top of `work` in `data.mjs` (name, category, url, desc, tags). Add `featured: true` to show it large (max 3), and `shots: { mobile: "shot-name-mobile.jpg" }` with a 540x929 phone screenshot in the repo root.
- **Add an Instagram account:** add a line to `social` in `data.mjs` and put its 3-post image (`social-name.jpg`, 1096x480) in the repo root.
- **Edit services, FAQ, process:** same file.
- **Styles / scripts:** `static/styles.css`, `static/site.js`.

`npm run build` renders everything into `dist/` (Vercel does this on every push).

- **3D studio:** the scenes live in `src/3d/`: `studio.js` (composition, intro, input, portal transitions), `env.js` (architecture, lighting, the media wall and its screen), `portals.js` (the four experience portals and their opening animations), `character.js` (the host), `tex.js` (procedural textures) and `desk.js` (the project desk page). After editing them, run `npm install` then `npm run build:3d` and commit the regenerated `3d/` folder (Vercel only runs `npm run build`, so it never needs Three.js installed).
- **Host character (the Creative Director):** `models/host.glb` is built from the Ready Player Me sample avatar shipped in the three.js examples, restyled for NexForge (beard removed; olive jacket, charcoal waistcoat and hat, ivory shirt and sneakers, orange lapel pin; textures recoloured and compressed to WebP). Its clips are Mixamo motions (idle, walk, agree, head shake from the three.js "Xbot" file) retargeted onto the avatar's skeleton, plus authored gestures (wave, welcome, present, point), all baked into the file. Breathing, blinking, eye movement, head tracking and smiling are layered on at runtime in `character.js`.
- **Live site screenshots:** the Work showroom loads desktop screenshots of each live project from WordPress mShots (`s0.wp.com`, allowed in the CSP). If one doesn't arrive, the card falls back to the phone screenshot.
