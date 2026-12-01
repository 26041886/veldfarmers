# Veldhaven

## 1. Supabase
1. Create a project. In SQL Editor, run `supabase/schema.sql`.
2. Storage > New bucket named `media`, set to Public.
3. Project Settings > API: copy the Project URL and the `service_role` key (server only, never put it in frontend code).

## 2. Run locally
```
cp .env.example .env     # fill in the values
npm install
npm run seed             # uploads public/media to Supabase and creates the products
npm start                # http://localhost:3000
```

## 3. Deploy on Render
1. Push this folder to a private GitHub repository (`.env` is git-ignored).
2. Render > New > Web Service > pick the repo. Runtime Node, Build `npm install`, Start `npm start`.
3. Environment tab, add: `SUPABASE_URL`, `SUPABASE_SERVICE_KEY`, `SUPABASE_BUCKET=media`, `JWT_SECRET` (long random string), `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `PLATFORM_FEE_PERCENT=5`, `PAYMENT_MODE=sandbox`.
4. Deploy, then run `npm run seed` once from your computer (or Render Shell).
5. Custom domain: Settings > Custom Domains, add your .co.za or .com and set the DNS records Render shows.
6. Free Render services sleep when idle; use a paid instance for a live shop.

## 4. Where your pictures and videos go
Folder `public/media/` (this is also the Supabase path after `npm run seed`):
- `background/site-background.jpg` site background (temporary crop from your cow photo; replace with yours)
- `background/hero.mp4` and `hero-poster.jpg` homepage video
- `brand/logo.svg` placeholder wordmark. Replace with your logo, keep the filename, or upload a PNG and update `index.html`
- `products/<animal>/image.jpg`, `video.mp4`, `poster.jpg` for pig, cow, chicken, goat, sheep, rabbit
- Goat and rabbit videos are motion clips made from their pictures; replace them with real footage when you have it
- Still needed: video for each processed meat and feed item, processed meat pictures (`products/processed-meat/`), farm feed pictures (`products/feed/`)
Easiest later: Admin page > product > Replace image, video or poster. No code changes needed.
Video tips: MP4 (H.264), vertical, 540 wide, under 15 seconds, no audio, around 2 MB.

## 5. Going live with real payments
The sandbox simulates bank approval so the whole flow works. Before launch, replace the body of `/api/pay/start` and `/api/pay/approve` in `server.js` with PayFast, Ozow or Stripe test mode and verify their server webhook. Set `PAYMENT_MODE=live` to disable the sandbox approve endpoint.
