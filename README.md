# ellengpowell.github.io

Source for Ellen Powell's academic website, served by GitHub Pages at
<https://ellengpowell.github.io/>. Anything committed to the `main` branch is live
within a minute or two.

## What's where

| File | Page / purpose |
|---|---|
| `index.html` | Home |
| `research.html` | Research and publications |
| `teaching.html` | Teaching |
| `style.css` | Look of all pages (colours, fonts, layout) |
| `pubs.js` | Loads the publication list from ORCID |
| `images/` | Banner, headshot and GFF figure |
| `fonts/` | Source Serif 4 font (SIL Open Font License) |

## Editing a page on github.com

1. Open the file (e.g. `teaching.html`) and click the pencil icon ("Edit this file").
2. Change the text. Each line of a list looks like
   `<li><span class="year">2021/22</span><span>Course name</span></li>` — copy an
   existing line and edit it.
3. Click **Commit changes…** → **Commit changes**. The live site updates shortly after.

To add a picture or PDF: open the folder (e.g. `images/`), choose **Add file → Upload
files**, then link to it as `images/filename.jpg`.

## Publications

The list on the Research page is fetched from ORCID
([0000-0002-1066-0681](https://orcid.org/0000-0002-1066-0681)) each time the page
loads, so to add or correct a paper, edit the ORCID record — no change here is needed.
One entry is shown per ORCID group of duplicate records. `research.html` also holds a
saved copy of the list, shown only if ORCID can't be reached.

## Banner and figure

`images/banner.webp` shows level lines of a (lightly smoothed) sample of the discrete
Gaussian free field, with the zero level line drawn darker; `images/gff-simulation.webp`
is Ellen's simulation of the discrete planar GFF; `images/ellen-powell.jpg` is the headshot.
