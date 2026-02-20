# Quick Setup Guide for Overseas Dev Team

## 🚀 5-Minute Quick Start

```bash
# 1. Clone repository
git clone <repository-url>
cd ghostline-drift-app

# 2. Install dependencies
bun install

# 3. Create .env file (IMPORTANT!)
cp .env.example .env
# Then edit .env with your Supabase credentials

# 4. Start development
bun run start
```

## 📋 Complete Setup Steps

### Step 1: Create `.env.example` file

Since `.env.example` may not exist, create it manually:

```bash
# Create .env.example file
cat > .env.example << 'EOF'
# Supabase Configuration
# Copy this file to .env and fill in your values
# DO NOT commit .env to version control!

EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
EOF
```

### Step 2: Get Supabase Credentials

1. Go to [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project (or create one)
3. Go to **Settings → API**
4. Copy:
   - **Project URL** (e.g., `https://xxxxx.supabase.co`)
   - **anon public key** (long string starting with `eyJ...`)

### Step 3: Configure Environment

```bash
# Copy example to actual .env
cp .env.example .env

# Edit .env file and add your credentials
# Use any text editor: nano, vim, code, etc.
```

Your `.env` should look like:
```env
EXPO_PUBLIC_SUPABASE_URL=https://your-actual-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-actual-anon-key-here
```

### Step 4: Set Up Database

1. Go to Supabase SQL Editor
2. Run the SQL from `BACKEND_SETUP.md` or `supabase_schema.sql`
3. This creates all necessary tables

### Step 5: Verify Setup

```bash
# Start development server
bun run start

# Should see:
# - Expo DevTools in browser
# - QR code for mobile testing
# - No errors
```

## 📚 Documentation Files

- **`docs/DEVELOPER_SETUP.md`** - Complete setup guide
- **`docs/CONTRIBUTING.md`** - Development workflow
- **`docs/TEAM_ACCESS.md`** - Team-specific guide for 24/7 access
- **`docs/SETUP_CHECKLIST.md`** - Step-by-step checklist
- **`API_DOCUMENTATION.md`** - API reference

## ⚠️ Important Notes

1. **Never commit `.env` file** - It's in `.gitignore`
2. **Always use environment variables** - Never hardcode secrets
3. **Rotate keys if exposed** - If you accidentally commit secrets, rotate them immediately
4. **Use `.env.example`** - As a template for other developers

## 🆘 Need Help?

- Check `docs/DEVELOPER_SETUP.md` for detailed instructions
- Check `docs/TEAM_ACCESS.md` for team workflow
- Create GitHub Issue for questions
- Contact project maintainers

## ✅ Verification

After setup, verify:

- [ ] Can run `bun run start` without errors
- [ ] Can access app in browser (`bun run start-web`)
- [ ] Can sign up/login in app
- [ ] Linter passes: `npm run lint`
- [ ] TypeScript compiles: `bunx tsc --noEmit`

Once all checks pass, you're ready to develop! 🎉
