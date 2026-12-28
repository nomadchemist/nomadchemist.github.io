# subhendupandit.com

Personal website of Subhendu Pandit. Plain HTML, CSS and JavaScript, with no build step.

## Structure

```
public/                 # everything Cloudflare Pages serves
  index.html
  404.html
  favicon.svg
  robots.txt
  _headers              # Cloudflare Pages security and cache headers
  _redirects            # Cloudflare Pages redirects (old Google Sites paths)
  assets/
    css/main.css
    js/main.js
    img/portrait.jpg
```

## Preview locally

```
python -m http.server 8080 --bind 127.0.0.1 --directory public
```

Then open http://localhost:8080.

## Deploy

Use these settings when connecting the repository to Cloudflare Pages:

| Setting                | Value    |
| ---------------------- | -------- |
| Production branch      | `master` |
| Framework preset       | None     |
| Build command          | (empty)  |
| Build output directory | `public` |

`nomadchemist.github.io` only redirects to www.subhendupandit.com. The redirect page is published by [.github/workflows/github-pages-redirect.yml](.github/workflows/github-pages-redirect.yml). In the repository's Settings → Pages, Source must be set to **GitHub Actions**.
