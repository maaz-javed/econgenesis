# EconGenesis website

The files for **econgenesis.org**. Every time you save a change here on GitHub, Cloudflare rebuilds and publishes the site within about two minutes.

## Where things are

| To change… | Edit this |
|---|---|
| Site name, tagline, menu, contact email, social links | `content/site.json` |
| About page | `content/pages/about.md` |
| Advisory page | `content/pages/advisory.md` |
| Learning modules | `content/learn/` (one `.md` file per module) |
| Research papers and reports | `content/research/` (one `.md` file each) and PDFs in `assets/reports/` |
| News posts | `content/news/` (one `.md` file each) |
| Live models | `models/` (one `.js` file per model) |
| Pictures | `assets/images/` |
| Colours and fonts | top of `assets/css/style.css` |
| Home page text | `index.html` |

## Adding something new

Each folder has a `_template` file. Copy it, rename it, fill it in, and delete the line `draft: true`. Files whose names start with `_` never appear on the site.

- **News post:** copy `content/news/_template.md`, name it like `2027-01-15-workshop.md`.
- **Paper or report:** upload the PDF to `assets/reports/`, then copy `content/research/_template.md`.
- **Learning module:** copy `content/learn/_template.md`; `order:` sets its position on the Learn page.
- **Model:** copy `models/_template.js`; the instructions are at the top of that file.

New items appear on the Learn, Models, Research and News pages automatically.

## Writing tips

- Text files use **Markdown**: `**bold**`, `*italic*`, `## Heading`, `- list item`, `[link text](page.html)`.
- Maths: `$x^2$` inside a sentence, `$$S = \sum_k (v_k - c_k)$$` on its own line.
- The block between the two `---` lines at the top of each file is its information card (title, date, summary). Keep the `---` lines.

## Publishing settings (Cloudflare Pages)

- Build command: `node build.js`
- Build output directory: `/` (leave empty or put a single slash)

`build.js` creates `content/index.json`, the list of all modules, papers, news and models. You never need to edit either file.

## Adding Arabic later

The layout already supports right-to-left text. An Arabic version would add Arabic copies of the content files and set `"language": "ar"` and `"direction": "rtl"` in its settings.
