# ScaleAra website

Static site in `public/`, contact-form API in `functions/api/lead.js`, lead dashboard in `functions/admin/`, leads stored in Cloudflare D1.
Hosting: GitHub + Cloudflare Pages (auto-deploys on every push).

## A. One-time setup on your computer
1. Install Node.js (LTS) from nodejs.org and Git from git-scm.com.
2. Unzip this project, open a terminal in the `scaleara` folder, run:
   ```
   npm install
   npx wrangler login
   ```
3. Set your WhatsApp number (country code + number, digits only):
   ```
   npm run configure -- 919876543210
   ```

## B. Create the database
```
npm run db:create
```
Copy the `database_id` it prints into `wrangler.toml` (replace `PASTE_YOUR_DATABASE_ID_HERE`). Then:
```
npm run db:init
```
(If you used the older basic version before, run `npm run db:upgrade` instead.)

## C. Put the code on GitHub
1. Go to github.com/new, name it `scaleara`, keep it Private, do NOT add a README, click Create.
2. In your project folder:
   ```
   git init
   git add .
   git commit -m "Initial commit"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/scaleara.git
   git push -u origin main
   ```
   GitHub no longer accepts your account password for pushing. Easiest options: install GitHub Desktop and sign in, or install GitHub CLI and run `gh auth login` before `git push`.

## D. Deploy with Cloudflare Pages (Git integration)
1. Cloudflare dashboard > Workers & Pages > Create application > Pages > Connect to Git.
2. Authorize GitHub, pick the `scaleara` repo, click Begin setup.
3. Project name: `scaleara`. Production branch: `main`. Framework preset: None.
   Build command: leave empty. Build output directory: `public`. Click Save and Deploy.
4. Open Settings > Bindings > Add > D1 database. Variable name `DB`, choose `scaleara-leads`. (Skip if it already shows up from `wrangler.toml`.)
5. Add secrets (from your terminal, after the project exists):
   ```
   npm run secret:admin
   npm run secret:email        # optional, needs a free Resend account
   ```
   For email alerts also add plain variables in Settings > Variables: `NOTIFY_EMAIL` and `FROM_EMAIL`.
6. Deployments > Retry deployment (a binding or secret only applies to the next deployment).

Note: a project connected to Git cannot be switched to Direct Upload later. Pick one method.

## E. Custom domain
Pages project > Custom domains > Set up a domain > `scaleara.com` and `www.scaleara.com`. If the domain is not on Cloudflare, add the DNS records Cloudflare shows you at your registrar.

## F. Updating the site later
Edit files, then:
```
git add .
git commit -m "Update pricing"
git push
```
Cloudflare redeploys automatically in about a minute. Every other branch and pull request gets its own preview link.

## G. Before you announce the site
```
npm run check
```
Fix everything it lists (pricing, testimonials, work cards, `December 19, 2026`). Then send a test enquiry and check `https://scaleara.pages.dev/admin` (any username, password = ADMIN_PASSWORD). Enable Cloudflare Web Analytics (free), submit `sitemap.xml` in Google Search Console, create a Google Business Profile.

## Editing content
- Text: `public/index.html`. Hindi texts are in the `HI` list inside the script at the bottom. If you change an English sentence, change the same sentence in `HI`, otherwise it stays English in Hindi mode.
- Selected work: add, edit and remove cards (with photo upload) at `/admin/work`. Run `npm run db:work` once first.
- Share the Hindi version directly with `https://scaleara.pages.dev/?lang=hi`.
- See leads: `npm run leads` or the `/admin` page.

## Folder map
```
public/            index.html, privacy, terms, 404, favicon, robots, sitemap, _headers
functions/api/     lead.js    POST /api/lead (validation, rate limit, email alert)
functions/admin/   password-protected leads dashboard and CSV export
scripts/           check.mjs (find placeholders), configure.mjs (set WhatsApp number)
migrations/        SQL to upgrade an older database
schema.sql         leads table
wrangler.toml      Cloudflare config (D1 binding)
```

## Contact, WhatsApp and social links
Run `npm run db:settings` once. Then edit email, WhatsApp number, WhatsApp message and social links at `/admin/settings`. Changes show on the site within about a minute.

## Security and growth setup (do once)
1. `npm run secret:salt`: set a long random HASH_SALT (hides visitor IPs properly).
2. Spam check: Cloudflare dashboard > Turnstile > add a widget for your domain. Add `TURNSTILE_SITEKEY` under Settings > Variables and run `npm run secret:turnstile` for the secret. Forms get the check automatically.
3. Admin lock: Zero Trust > Access > Applications > add `yourdomain/admin*` and allow only your email. Free for up to 50 users.
4. Email alerts: verify your domain in Resend, then set FROM_EMAIL to an address on it.
5. Custom domain: `npm run domain https://yourdomain.com`, then deploy.

## Troubleshooting
- Email alerts missing: open Resend > Emails (Logs) and read the error. The domain in FROM_EMAIL must show Verified in Resend > Domains.
- Spam check: open `https://yourdomain/api/site`. If `"turnstile"` is empty, the site key variable is not reaching the site and the check stays off. Fill it in Settings > Variables (or `[vars]` in wrangler.toml) and deploy again.
- Add every hostname you test on (for example `yourdomain` and `www.yourdomain`) to the Turnstile widget.

## New Year sale, Business Software plan and customer reviews
Existing database (already live): run these two once, in order, then deploy with `npm run deploy`.
1. `npm run db:columns` adds the sale price, monthly-charge line and review fields (run only once).
2. `npm run db:sale` applies 50% off to every plan, adds the Business Software plan (Rs 29,999 per year, all service included) and adds the two owner reviews. Safe to run twice.

New database: `npm run db:init` already includes all of this.

- Sale: in `/admin/plans` the "Sale price" is what the customer pays and "Original price" is shown struck out. The New Year Sale banner shows while any plan has an original price above its sale price. Set the original price to 0 to end the sale.
- Reviews: visitors send a review with the "Write a review" button. It stays hidden until you press "Approve and show" in `/admin/reviews`.

## Google indexing: "Alternate page with proper canonical tag"
That message meant Google found the same page at more than one address (scaleara.pages.dev, www, /index.html, .html versions, ?lang=hi). Now every page has one address on https://scaleara.in:
- www, scaleara.pages.dev and /index.html redirect (301) to the main domain. To use another domain, set `SITE_URL` (and `PAGES_HOST`) as Pages variables.
- Pages use clean links without .html (`/privacy`, `/terms`, `/work/itraveda`), and each has a matching canonical tag and sitemap entry.
- Run `npm run db:urls` once so the "Selected work" cards also link to the clean addresses.
- After deploying, in Search Console open the sitemap page, resubmit `sitemap.xml`, then use "Validate fix" on this issue. Google recrawls over a few days to weeks, and `?lang=hi` stays an "alternate" on purpose because it is the same page as the home page.


- Monthly care: the website plans (Starter, Growth, Ultra, Custom) show an optional Rs 1,999 per month line for management and maintenance from the 4th month. Business Software has no monthly charge. Existing database: run `npm run db:monthly` once.


## Weekly Instagram lucky draw (free demo for one winner every week)
How it works: people follow @scaleara, like and comment on the lucky draw reel, then fill the entry form at `/lucky-draw` (name, phone, Instagram username, business, what they need). Every entry is saved in the database (and also as a lead with source `lucky-draw`). When the draw closes (default Sunday 8:00 pm IST) one winner is picked at random, shown on `/lucky-draw` (short name, masked username) and you get an email.

One-time setup (existing database):
1. `npm run db:draw` creates the `draws` and `draw_entries` tables and the default settings. New databases get them from `schema.sql`.
2. Make a secret that only the website and KIRA share (any 20+ random characters, see KIRA's docs/LUCKY_DRAW.md for the exact command), then: `npm run secret:kira` and paste it. Without `KIRA_KEY` the `/api/kira/*` endpoints do not exist (404).
3. `npm run deploy` (or `git push`).
4. Open `/admin/luckydraw`: set the prize text, closing day/time, and paste this week's reel link.

Who picks the winner: KIRA (checks the Instagram comments first, then asks the website to pick); if nobody has picked 6 hours after closing the website picks by itself (switch it off in the admin settings); or you press "Draw winner now" in `/admin/luckydraw`. A draw can only be picked once. If the winner turns out invalid (does not follow, fake account), press "Redraw".

Instagram only lets an app read who COMMENTED. Who followed or liked is not available from the official API, so follow and like are the entrant's own tick boxes plus your manual look at the winner's profile before you announce.

The KIRA dashboard (Instagram tab > Lucky draw) can also change the prize and closing day/time, list entries, block them and download a CSV (`/api/kira/manage`, same `KIRA_KEY`). No database change is needed: just `npm run deploy`. Changing the closing day/time moves the draw that is taking entries, so existing entries stay in it.
