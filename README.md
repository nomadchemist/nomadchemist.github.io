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
python -m http.server 8080 --directory public
```

Then open http://localhost:8080.

## Deploy

Hosted on Cloudflare Pages, connected to this repository. Every push to `master` deploys automatically.

| Setting                | Value    |
| ---------------------- | -------- |
| Production branch      | `master` |
| Framework preset       | None     |
| Build command          | (empty)  |
| Build output directory | `public` |
