# Quick Setup - Fix DATABASE_URL Error

## The Issue
Prisma CLI reads from `.env` file, not `.env.local`. Next.js reads `.env.local`, but Prisma needs `.env`.

## Solution: Create `.env` file

Run these commands on your Linux server:

```bash
cd /home/OTV

# Generate NEXTAUTH_SECRET
NEXTAUTH_SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))")
echo "Generated NEXTAUTH_SECRET: $NEXTAUTH_SECRET"

# Create .env file
cat > .env << EOF
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=$NEXTAUTH_SECRET
DATABASE_URL=postgresql://otv_user:your_password@localhost:5432/otv_community?schema=public
EOF

# Edit the file to replace 'your_password' with your actual PostgreSQL password
nano .env
```

## Or create manually:

```bash
cd /home/OTV
nano .env
```

Add this content (replace with your actual values):

```env
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-generated-secret-here
DATABASE_URL=postgresql://username:password@localhost:5432/otv_community?schema=public
```

## Verify the file:

```bash
cat .env
```

You should see your environment variables.

## Then test:

```bash
npx prisma db pull
```

## Note:
- `.env` is for Prisma CLI (database operations)
- `.env.local` is for Next.js (runtime)
- You can have both, or just `.env` (Next.js will also read `.env`)

