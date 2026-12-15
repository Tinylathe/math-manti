# Math Manti

The code of [Math Manti](https://math-manti.pages.dev/), a maths website in French for Moroccan students in *1ère and 2ème Bac Sciences Mathématiques*.

[**Open the live site**](https://math-manti.pages.dev/)

![Search and chapters on the home page](docs/pictures/home.png)

## What it does

- Search for a word, a formula or an exercise ID. Filter by chapter and difficulty.
- Pick exercises in **Ma feuille**, reorder them and make a PDF in your browser.
- Follow a revision path, try the weekly challenge or look up a term in the French–Arabic dictionary.
- Read the methods and illustrated Atlas, or use the 46 maths tools.
- Download the site or just the tools for offline use.

This version is a static site. It has no accounts or database.

| An exercise | On a phone |
|---|---|
| ![An exercise as an image and as selectable text](docs/pictures/exercise.png) | <img src="docs/pictures/phone.png" width="240" alt="The exercise list on a phone"> |

![Interactive unit circle](docs/pictures/tool.png)

## The exercises are not in this repository

The teachers gave permission to use their exercises on the live site only.
This repository has 24 examples written for it in [sample/exercises.md](sample/exercises.md). All are for *1ère Bac SM*.
The pictures above show these examples. The dictionary, methods and Atlas cover both years.

## Run it

Use [Node.js](https://nodejs.org/) 22.12 or newer. On Linux, install `zip` for the offline archive.

Astro 4 has known security issues. Run the development server only on your own PC and build only trusted files.

```
npm ci
npm run dev
npm test
npm run build         # static files in dist/
npm run build:deploy  # build and check file sizes locally
npm run preview       # serve dist/ and try the offline downloads
npm run offline       # make dist-offline/ and a ZIP file
```

Open `dist-offline/index.html` without a server. The folder includes the exercises and PDF export.
For offline calculators, use the download button on **Outils** over HTTPS or localhost.

The settings are in [site.config.json](site.config.json). The default build asks search engines to stay out.
A public build needs a `PERMISSION_NOTE` explaining who allowed you to publish the exercises.

## Use your own exercises

Edit [sample/exercises.md](sample/exercises.md) in Markdown and LaTeX. Rebuild the text and pictures with Playwright.

```
npx playwright install chromium
npm run sample
```

IDs follow the order in the file. If you change the order or chapters, update the exercise links in
`src/lib/catalogue.ts`, `techniques.ts`, `concepts.ts`, `challenges.ts` and `paths.ts`.

## How it is built

The homepage now loads a small `home.json` instead of the full catalogue. In a local test with the
live site's 3,768 exercises, compressed homepage data fell from **106.6 kB to 11.9 kB**. On a simulated
4G phone connection, the daily exercise appeared in **1.50 s**, down from **2.45 s** (median of three
visits with an empty cache).

[Astro](https://astro.build/) and TypeScript build the pages. [KaTeX](https://katex.org/) displays formulas,
MathLive handles maths input, JSXGraph draws graphs and [pdf-lib](https://pdf-lib.js.org/) makes PDFs.
Made with Claude Code and Codex.

## Licence

The code and example exercises use the [MIT licence](LICENSE). The live exercises belong to their authors.

- [MathLive](public/tools-assets/mathlive/LICENSE.txt), [KaTeX and its fonts](public/tools-assets/katex/LICENSE) and
  [JSXGraph](public/tools-assets/jsxgraph/LICENSE.MIT) use MIT here. JSXGraph offers a choice of MIT or LGPL.
- [Inter, Instrument Serif and IBM Plex Mono](src/assets/fonts/) use the SIL Open Font License 1.1.
