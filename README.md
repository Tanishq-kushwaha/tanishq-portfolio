# Tanishq Kushwaha — Developer Portfolio

Live: https://tanishq-kushwaha.github.io/tanishq-portfolio/

React 19 + Framer Motion 12, bundled with esbuild into a static site.

## Commands
```bash
npm install
npm run build      # creates Asset/dist/app.js and app.css
npx serve .        # local preview
```

## Where to edit
- Text, certificates, journey, contact links: `src/app.jsx`
- Projects: `src/data/projects.json` (featured three: `featured` in `src/app.jsx`)
- Tool logos: `src/data/brands.json` and `Asset/svg/brand/`
- ZenDoc cover is a title card: replace `Asset/img/projects/zendoc.jpg` with a real screenshot.

## Deploy (GitHub Pages)
Commit `index.html`, `Asset/` (including `Asset/dist/`) and the root files. Run the build before committing.

Technology icons: Devicon (MIT), see `Asset/svg/DEVICON-LICENSE.txt`.
