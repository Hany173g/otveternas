# OTV Community Website

A modern community website for Tibia and game developers featuring marketplace, donations, resources, and server ads.

## Features

- 🌓 Dark/Light mode toggle
- 🔐 Authentication (Login/Register/Forgot Password)
- 🛒 Marketplace for bold Tibia systems and services
- 💰 Donation system with 3 tiers (Bronze/Silver/Gold)
- 📦 Resources & Downloads
- 📢 Server Ads

## Getting Started

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment**

   Create a `.env.local` file with:
       ```
       NEXTAUTH_URL=http://localhost:3000
       NEXTAUTH_SECRET=your-secret-key-here
       DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/otv_community?schema=public
       NEXT_PUBLIC_DISCORD_SERVER_ID=your-discord-server-id
       
       # PayPal Integration (for donations)
       PAYPAL_CLIENT_ID=your-paypal-client-id
       PAYPAL_CLIENT_SECRET=your-paypal-client-secret
       PAYPAL_MODE=sandbox
       NEXT_PUBLIC_PAYPAL_CLIENT_ID=your-paypal-client-id
       ```
       
       **PayPal Setup**:
       1. Go to https://developer.paypal.com/
       2. Create a new app (Sandbox for testing, Live for production)
       3. Copy the Client ID and Secret
       4. Add `PAYPAL_CLIENT_ID` and `PAYPAL_CLIENT_SECRET` to `.env.local`
       5. Add `NEXT_PUBLIC_PAYPAL_CLIENT_ID` (same as Client ID) for the frontend
       6. Set `PAYPAL_MODE=sandbox` for testing or `PAYPAL_MODE=live` for production

   **Discord Server ID**: To get your Discord server ID:
   1. Open Discord and go to your server
   2. Right-click on your server name → Server Settings
   3. Go to Widget → Enable Server Widget
   4. Copy the Server ID shown (it's a long number)
   5. Add it to `.env.local` as `NEXT_PUBLIC_DISCORD_SERVER_ID`

3. **Run database migrations**
   ```bash
   npx prisma migrate dev
   ```

4. **Seed initial data (admin account, sample resources)**
   ```bash
   npx prisma db seed
   ```

   Default admin credentials: `admin@otv.dev` / `admin123`

5. **Start the development server**
   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000) to view the site.

## Tech Stack

- Next.js 14 (App Router)
- TypeScript
- Tailwind CSS
- Prisma ORM + PostgreSQL
- NextAuth.js (Prisma adapter)
- React Hook Form + Zod validation
- BBCode-rendering utilities

## SEO & Marketing

### SEO Features
- ✅ Dynamic sitemap.xml with all content
- ✅ Robots.txt for search engine optimization
- ✅ Structured data (JSON-LD) for rich snippets
- ✅ Optimized meta tags and Open Graph
- ✅ Canonical URLs to prevent duplicate content
- ✅ Performance optimizations (lazy loading, compression)

### Attracting Otland Users
- Homepage targets "Otland alternative" keywords
- Compatibility messaging for TFS, OTX, OTServ
- Modern features highlighted vs Otland
- Free resources emphasized (no paywalls)

### Next Steps
1. Submit sitemap to Google Search Console: `https://otveterans.net/sitemap.xml`
2. Add Google Site Verification code to `.env.local` as `GOOGLE_SITE_VERIFICATION`
3. Create social media accounts and share content
4. Reach out to Tibia communities for backlinks

See `SEO_IMPROVEMENTS.md` for detailed SEO strategy.

## Deployment Notes

- Ensure PostgreSQL is reachable from your Linux host and `DATABASE_URL` is set in the environment before running the app.
- Run `npx prisma migrate deploy` on the server after pulling new migrations.
- Seed baseline data with `npx prisma db seed` (safe to re-run; uses idempotent upserts).
- Use a process manager (PM2/systemd) to keep `npm run start` alive behind an HTTPS-capable reverse proxy (e.g., NGINX or Caddy).

