# Plink Piano website

The public site for Plink Piano (iOS app): home, privacy policy and terms of use.
Static HTML and CSS, no build step, served by GitHub Pages from `main` at the root, on the custom domain https://plinkpiano.com (`CNAME` file; DNS at Cloudflare, records DNS only). Old kiracih.github.io/plink-website/ links redirect there.

- `index.html`: the home page.
- `privacy.html`: the privacy policy. App Store Connect's privacy policy URL points here.
- `support.html`: help and contact. App Store Connect's support URL points here; contact is the support email, support@plinkpiano.com (iCloud+). Never link visitors to this repo or its issues.
- `terms.html`: the terms of use. Subscriptions use Apple's standard EULA plus these terms.
- `guides/`: answer pages for search engines and AI assistants (GEO plan:
  /mnt/project-files/website/geo/plan.md). Each answers in its first lines, carries a
  "Last updated" date and Article JSON-LD, and goes into `sitemap.xml` and `llms.txt`.
- `style.css`: the app's colours (Theme.swift), light and dark.
- `sitemap.xml`, `llms.txt`: every page, with its last-changed date. Add new pages to both.
- `robots.txt`: allows every crawler, AI assistants included, and points to the sitemap.
- `.github/workflows/indexnow.yml` and the `<key>.txt` file: tell Bing about the pages after
  every push to main (ChatGPT search draws on Bing).
- Every page has a canonical URL and a meta description. The home page has JSON-LD as a
  graph: Organization (`#organization`, with `sameAs` to the Instagram and TikTok profiles),
  WebSite, and SoftwareApplication (App Store `installUrl`, free `offers`) matching its visible
  text. Guides' Article `publisher` points to the same Organization.
- Every footer links Instagram (instagram.com/plinkpiano) and TikTok (tiktok.com/@plinkpiano)
  with `rel="me"`; llms.txt lists them under Follow. New social profiles go in all three places.

Custom domain: the `CNAME` file holds plinkpiano.com. Cloudflare DNS has the four GitHub Pages
A records, the four AAAA records and `www` CNAME to kiracih.github.io, all DNS only (grey
cloud) so GitHub can issue the HTTPS certificate. Enforce HTTPS is on in Settings → Pages.
