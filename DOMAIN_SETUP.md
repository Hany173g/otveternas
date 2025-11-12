# Domain Setup Guide - Fix Session Issues

## Problem
1. Session not persisting when navigating between pages
2. Authentication not working on your domain `otveterans.net`

## Solution

### Step 1: Update `.env` file on your server

Edit your `.env` file on your Linux server:

```bash
cd /home/OTV
nano .env
```

Update `NEXTAUTH_URL` to your actual domain:

```env
# Change from:
NEXTAUTH_URL=http://localhost:3000

# To:
NEXTAUTH_URL=https://otveterans.net
# OR if you're using HTTP (not recommended for production):
NEXTAUTH_URL=http://otveterans.net
```

### Step 2: Restart your server

After updating `.env`, restart your Next.js server:

```bash
# Stop the current server (Ctrl+C), then:
npm run dev
# OR for production:
npm run build
npm start
```

### Step 3: Verify your domain setup

Make sure:
- Your domain `otveterans.net` points to your server IP
- Port 3000 is accessible (or use a reverse proxy on port 80/443)
- If using HTTPS, SSL certificate is configured

### Step 4: Test authentication

1. Visit `https://otveterans.net` (or `http://otveterans.net`)
2. Try logging in
3. Navigate to another page
4. Session should persist

## For Production (Recommended)

### Use a Reverse Proxy (Nginx/Apache)

Instead of exposing port 3000 directly, use a reverse proxy:

**Nginx example:**
```nginx
server {
    listen 80;
    server_name otveterans.net;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

Then:
- Use port 80/443 (standard HTTP/HTTPS ports)
- Set `NEXTAUTH_URL=https://otveterans.net`
- Configure SSL with Let's Encrypt

## Troubleshooting

### Session still not persisting?

1. Check browser console for errors
2. Verify cookies are being set (check browser DevTools → Application → Cookies)
3. Make sure `NEXTAUTH_SECRET` is set in `.env`
4. Clear browser cookies and try again

### Domain not working?

1. Verify DNS: `ping otveterans.net` should resolve to your server IP
2. Check firewall: Port 3000 (or 80/443) should be open
3. Verify `.env` has correct `NEXTAUTH_URL`
4. Restart the server after changing `.env`

### Still having issues?

Check the server logs for NextAuth errors:
```bash
# Watch the logs while testing
npm run dev
```

