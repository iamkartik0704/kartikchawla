# Kartik Chawla — Developer Portfolio

My personal portfolio, focused on developer tools, programming languages, and reliable web and cloud applications.

## Local preview

Serve the project root using any static web server, for example:

```sh
python -m http.server 8000
```

Open http://localhost:8000. No package installation or build step is required.

## Pages

- `index.html`: responsive portfolio with project filters, theme switching, scroll reveals, progress indicator and contact links.
- `resume.html`: current, print-friendly web résumé, with the December 2026 PDF available for download.
- `terminal.html`: interactive terminal, including command history, themes, utilities and games.

The site is deployed at [kartikchawla.in](https://kartikchawla.in/). The project uses static HTML, CSS and JavaScript.

Project claims and metrics reflect the December 2026 résumé. The downloadable PDF is stored at `resume.pdf`. Compile's performance results come from Kartik's Windows benchmark.

## Custom domain and deployment

The canonical URL is `https://kartikchawla.in/`. The root `CNAME` and `.nojekyll` files support GitHub Pages branch-based publishing of this static site.

1. In [GitHub account Pages settings](https://github.com/settings/pages), add `kartikchawla.in` as a verified domain. Create the exact TXT record provided by GitHub and keep it in DNS after verification.
2. In the repository's **Settings > Pages**, publish from `main` / `/ (root)` if using branch-based deployment. Set **Custom domain** to `kartikchawla.in` and save before pointing DNS at GitHub.
3. At the domain's DNS provider, configure the following records. Remove conflicting apex/`www` hosting records, but preserve unrelated records (including mail and verification records).

   | Type | Host | Value |
   | --- | --- | --- |
   | A | @ | 185.199.108.153 |
   | A | @ | 185.199.109.153 |
   | A | @ | 185.199.110.153 |
   | A | @ | 185.199.111.153 |
   | CNAME | www | iamkartik0704.github.io |

   Optional IPv6 support: add the four apex AAAA records `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, and `2606:50c0:8003::153` alongside the A records. Do not create wildcard records.
4. Wait for GitHub's DNS check and HTTPS certificate to complete, then enable **Enforce HTTPS**. With the apex and `www` records configured, GitHub Pages redirects `www.kartikchawla.in` to the apex. A different former domain, such as `marjoballabani.me`, needs its own redirect configuration if it is owned and should continue working; do not register both in `CNAME`.
5. Verify that all three pages, `/robots.txt`, `/sitemap.xml` and `/image/social-cover.png` load over HTTPS. On Windows, use:

   ```powershell
   Resolve-DnsName kartikchawla.in -Type A
   Resolve-DnsName www.kartikchawla.in -Type CNAME
   curl.exe -I https://kartikchawla.in/
   curl.exe -I https://www.kartikchawla.in/
   ```

See [GitHub's custom domain guide](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/managing-a-custom-domain-for-your-github-pages-site) and [domain verification guide](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site/verifying-your-custom-domain-for-github-pages).

## SEO and indexing

Each public HTML page has a unique title, description, canonical URL, Open Graph and Twitter Card metadata. The home page describes the website and Kartik's profile using JSON-LD; secondary pages reference that profile. `robots.txt` allows crawling and points to the sitemap. Update sitemap `lastmod` when page content changes significantly, not on every deploy.

Run the dependency-free checks from the project root:

```sh
python scripts/check-seo.py
```

After deployment, verify ownership of `kartikchawla.in` in [Google Search Console](https://search.google.com/search-console), submit `https://kartikchawla.in/sitemap.xml`, inspect the three canonical URLs, and test the homepage's structured data using the [Rich Results Test](https://search.google.com/test/rich-results). Indexing and rich results are not guaranteed.

*Built by Kartik Chawla.*
