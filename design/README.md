# Design files

Not part of the site: GitHub Actions deploys only `/www`.

## medal/

The gold medal and ribbon version of the Chess JD icon and home page image, kept for later.

- `icon.svg`: the icon (goes in `www/images/logo.svg`).
- `icon-512.png`: the same icon as a 512 px PNG.
- `hero.jpg` (1200 x 600) and `share.jpg` (1200 x 630): the home page image and the link preview image.
- `hero-source.html` with `common.css` and `b-common.css`: the page the images were made from. Open it in a
  browser sized 1200 x 600 (or 1200 x 630) and take a screenshot to make the images again.

To switch back, copy `icon.svg` to `www/images/logo.svg`, regenerate `icon-32.png`, `icon-180.png` and
`icon-512.png` from it, and copy `hero.jpg` and `share.jpg` to `www/images/`.
