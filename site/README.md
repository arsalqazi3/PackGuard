# PackGuard website

The project website, built with Next.js (App Router) and exported as static files.

Two versions of the landing page live side by side:

| Route | Version |
|---|---|
| `/` | Light version |
| `/dark` | Dark AI + security version |

Each route has its own root layout, fonts and stylesheet, under `app/(light)` and `app/(dark)`.
The page markup is in `components/LightPage.tsx` and `components/DarkPage.tsx`.
The small scripts for the live log, layer switches, demo and clock are in `lib/`.

## Run locally

Needs Node 20 or newer.

```bash
cd site
npm install
npm run dev
```

Then open http://localhost:3000 and http://localhost:3000/dark.

## Build

```bash
npm run build
```

This writes static files to `site/out/`. Preview them with `npm start`.

## Deploy

- **Vercel:** import the repo and set the root directory to `site`.
- **GitHub Pages:** set `basePath: "/PackGuard"` in `next.config.ts`, build, and publish `site/out/`.

## Content rules

- Do not invent statistics, users, testimonials or benchmarks. Figures come from Spracklen et al., USENIX Security 2025, with a link.
- Example package names and scores are marked as examples on the page.
- PackGuard is a Final Year Project in active development. Do not describe it as finished or in production.
