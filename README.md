# suryanshsh.github.io

Personal website — résumé, projects, and random musings.

**Design language:** deep teal, mint, and raster type. The homepage uses Geist
for reading, Geist Mono for labels, and DotGothic16 for display lettering.
Select a result marker or click the neural field in the skyline. Scroll in
either direction through Work, or use Data / Train / Judge / Ship to jump
between chapters. Project covers open illustrative simulations; the links
below them go to the actual projects.

The sticky header combines section links, a CV download and a reading progress
ring around the S monogram. Use the notebook icon for section notes or
Cmd/Ctrl + K to search sections, demos and articles. Sound is off until enabled. Reduced motion
disables ambient animation and puts all four chapters in reading order.
The hero has a 2D fallback when WebGL2 is unavailable.

## Stack
Plain HTML, CSS, and vanilla JS — no frameworks, no build step.

```
index.html    → structure & content
styles.css    → design tokens, layout, responsive + print styles
city.js       → canvas skyline, WebGL2 particle formations and scroll camera
main.js       → chapter controls, navigation, palette, sound, research
                previews, career timeline, project covers and text motion
projects.js   → agent race, slide builder, discovery network and reward grid
contact.js    → particle headline and pointer-reactive wireframe landscape
favicon.svg   → pixel monogram mark
.nojekyll     → tells GitHub Pages to serve files as-is
musings/robotsevolved-failures/ → interactive Robots Evolved failure atlas and public evidence
```

The Robots Evolved article is self-contained and links to the public Harbor Hub
task collection. Its evidence viewers retain original game screenshots and
canonical action/state metadata. Public JSON exports omit provider-response
summaries and local host paths; no raw run logs or credentials are published.
The source/export hash catalog documents those privacy-scoped derivatives.

## Editing content
Search `index.html` for `EDIT ME` comments to update the résumé entries,
projects, musings, and contact links. Colours and fonts live at the top of
`styles.css` under `:root`. The hero markers and Work chapters are HTML.
Keep the section notes in `main.js` in sync with the content. Project visuals
are drawn by the pattern functions in `main.js` (`data-pattern` on each
`canvas.pixels`). The same pattern name selects the corresponding experiment
in the project dialog. Keep project fixtures illustrative,
separate from the real metrics in the résumé.

## Run locally
Open `index.html` directly, or serve it:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

## Deploy (GitHub Pages)
This repo is meant to be published as a **user site** at
`https://suryanshsh.github.io`.

```bash
git init && git add . && git commit -m "Personal website"
gh repo create suryanshsh.github.io --public --source=. --remote=origin --push
```

Then enable Pages: **Settings → Pages → Build and deployment → Deploy from a
branch → `main` / root**. The site goes live at
`https://suryanshsh.github.io` within a minute or two.
