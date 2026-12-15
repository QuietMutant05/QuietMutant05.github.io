# Sahil Kulhari: portfolio website

A one-page, Mac-style portfolio: menu bar, frosted-glass windows with tabs, and widgets, with light and dark themes. About, Myntra and Projects each sit in one tabbed window, so visitors pick a tab instead of scrolling. Plain HTML, CSS and JavaScript, so it needs no build step.

Live at: https://quietmutant05.github.io

## Files

| File | What it is |
|---|---|
| index.html | All the page content |
| style.css | The look: glass windows, tabs, widgets, light and dark themes, phone layout |
| app.js | Tabs, project rows, skills, theme switch, clock, views counter |
| Sahil_Kulhari_Resume.pdf | Resume, opened by both resume buttons |
| assets/ | Photos (see assets/README.md) |
| demos/ | Live demos of four projects, run in the browser from results exported by the real systems |

## Updating

- **Photos:** see assets/README.md.
- **Demos:** each project's Try it button opens its folder in demos/.
- **New project tabs:** in index.html, search for `NEW PROJECT TABS`. Add a tab button there and a matching pane below it (copy the Lerno.ai pane as a starting point).
- **Smaller projects:** edit the `projects` list at the top of app.js; they show in the "More projects" tab.
- **Views counter:** sign up free at goatcounter.com, then put your site code in `GOATCOUNTER` at the top of app.js. In GoatCounter's settings, allow visitor counts on your website and make the dashboard public. The site then shows total views and links to the dashboard, which shows where visitors come from (websites, countries, devices). It never shows names.
