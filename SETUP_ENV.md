# Environment Configuration Guide

## Step 1: Create `.env.local` File

Create a file named `.env.local` in the root directory of your project (same level as `package.json`).

## Step 2: Generate NEXTAUTH_SECRET

You need a secure random string for `NEXTAUTH_SECRET`. Here are several ways to generate one:

### Option A: Using OpenSSL (Linux/Mac)
```bash
openssl rand -base64 32
```

### Option B: Using Node.js
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

### Option C: Using Online Generator
Visit: https://generate-secret.vercel.app/32

### Option D: Manual (less secure, but works)
Just use a long random string like: `my-super-secret-key-12345-abcdef-xyz`

## Step 3: Configure PostgreSQL Connection

### For Local PostgreSQL (on your Linux server):

1. **Install PostgreSQL** (if not already installed):
   ```bash
   sudo apt update
   sudo apt install postgresql postgresql-contrib
   ```

2. **Create Database and User**:
   ```bash
   sudo -u postgres psql
   ```
   
   Then in PostgreSQL prompt:
   ```sql
   CREATE DATABASE otv_community;
   CREATE USER otv_user WITH PASSWORD 'your_secure_password';
   GRANT ALL PRIVILEGES ON DATABASE otv_community TO otv_user;
   \q
   ```

3. **Your DATABASE_URL**:
   ```
   DATABASE_URL=postgresql://otv_user:your_secure_password@localhost:5432/otv_community?schema=public
   ```

### For Remote PostgreSQL:

If your PostgreSQL is on a different server:
```
DATABASE_URL=postgresql://username:password@your-server-ip:5432/otv_community?schema=public
```

### For Cloud PostgreSQL Providers:

#### Supabase:
1. Go to your Supabase project → Settings → Database
2. Copy the connection string
3. Format: `postgresql://postgres:[YOUR-PASSWORD]@db.[PROJECT-REF].supabase.co:5432/postgres`

#### Railway:
1. Create a PostgreSQL service
2. Copy the connection string from the service variables
3. Format: `postgresql://postgres:[PASSWORD]@[HOST]:[PORT]/railway`

#### Neon:
1. Create a project and copy the connection string
2. Format: `postgresql://[USER]:[PASSWORD]@[HOST]/[DATABASE]?sslmode=require`

#### AWS RDS:
1. Create RDS PostgreSQL instance
2. Get endpoint from AWS Console
3. Format: `postgresql://[USER]:[PASSWORD]@[ENDPOINT]:5432/[DATABASE]`

## Step 4: Complete `.env.local` File

Your final `.env.local` should look like this:

```env
# NextAuth Configuration
NEXTAUTH_URL=http://localhost:3000
# For production, use your actual domain:
# NEXTAUTH_URL=https://yourdomain.com

NEXTAUTH_SECRET=your-generated-secret-here

# PostgreSQL Database
DATABASE_URL=postgresql://username:password@host:5432/database_name?schema=public
```

## Step 5: For Production (Linux Server)

When deploying to production:

1. **Set NEXTAUTH_URL to your actual domain**:
   ```env
   NEXTAUTH_URL=https://yourdomain.com
   ```

2. **Use environment variables** (recommended for security):
   ```bash
   # Set in your systemd service file or PM2 ecosystem
   export NEXTAUTH_URL=https://yourdomain.com
   export NEXTAUTH_SECRET=your-secret
   export DATABASE_URL=postgresql://...
   ```

3. **Or use `.env.local`** (make sure it's not committed to git):
   - The `.env.local` file is already in `.gitignore`
   - Never commit secrets to version control

## Security Notes

- ✅ `.env.local` is automatically ignored by git (already in `.gitignore`)
- ✅ Never commit `.env.local` to version control
- ✅ Use strong passwords for database
- ✅ Use a secure, random NEXTAUTH_SECRET
- ✅ In production, consider using environment variables instead of files

## Testing Your Connection

After setting up `.env.local`, test the connection:

```bash
# Generate Prisma Client
npx prisma generate

# Test database connection
npx prisma db pull

# If successful, you'll see your database schema
```

## Troubleshooting

### Connection Refused
- Check PostgreSQL is running: `sudo systemctl status postgresql`
- Verify firewall allows port 5432
- Check host/port in DATABASE_URL

### Authentication Failed
- Verify username and password are correct
- Check user has permissions: `GRANT ALL PRIVILEGES ON DATABASE otv_community TO otv_user;`

### SSL Required (Cloud Providers)
- Add `?sslmode=require` to DATABASE_URL
- Example: `postgresql://user:pass@host:5432/db?schema=public&sslmode=require`

