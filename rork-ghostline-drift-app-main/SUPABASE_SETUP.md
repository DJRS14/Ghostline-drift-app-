# Supabase Setup Guide - Step by Step

This guide will help you set up Supabase for the GHOSTLINE app in about 15 minutes.

## Step 1: Create Supabase Account (2 minutes)

1. Go to **https://supabase.com**
2. Click **"Start your project"** (top right)
3. Sign up with your email
4. Verify your email address

## Step 2: Create a Project (3 minutes)

1. Once logged in, click **"New Project"**
2. Fill in:
   - **Name**: `ghostline-drift` (or any name you like)
   - **Database Password**: Create a strong password (SAVE THIS - you'll need it!)
   - **Region**: Choose the closest region to you
3. Click **"Create new project"**
4. Wait 2-3 minutes for the project to initialize

## Step 3: Get Your API Keys (2 minutes)

1. In your project dashboard, click the **⚙️ Settings** icon (bottom left)
2. Click **"API"** in the left sidebar
3. You'll see two important values:
   - **Project URL** (looks like: `https://xxxxx.supabase.co`)
   - **anon public** key (long string starting with `eyJ...`)
4. **Copy both of these** - you'll need them in the next step

## Step 4: Set Up Database Tables (5 minutes)

### Option A: Using SQL Editor (Recommended)

1. In Supabase dashboard, click **"SQL Editor"** in the left sidebar
2. Click **"New query"**
3. Copy the entire SQL from `BACKEND_SETUP.md` (starting from `-- Users table`)
4. Paste it into the SQL editor
5. Click **"Run"** (or press Ctrl+Enter)
6. You should see "Success. No rows returned"

### Option B: Using Table Editor (Visual)

If you prefer a visual interface:

1. Click **"Table Editor"** in the left sidebar
2. Click **"New table"**
3. Create each table manually (this takes longer, but is more visual)

**For now, use Option A (SQL Editor) - it's much faster!**

## Step 5: Configure the App (3 minutes)

### Option 1: Environment Variables (Recommended)

1. Create a file called `.env` in the project root:
   ```
   EXPO_PUBLIC_SUPABASE_URL=your_project_url_here
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
   ```

2. Replace `your_project_url_here` with your Project URL from Step 3
3. Replace `your_anon_key_here` with your anon public key from Step 3

### Option 2: Direct Configuration

1. Open `utils/supabase.ts`
2. Find these lines:
   ```typescript
   const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'YOUR_SUPABASE_URL_HERE';
   const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'YOUR_SUPABASE_ANON_KEY_HERE';
   ```
3. Replace `'YOUR_SUPABASE_URL_HERE'` with your Project URL
4. Replace `'YOUR_SUPABASE_ANON_KEY_HERE'` with your anon public key

## Step 6: Install Package

Run this command in your terminal:

```bash
npm install @supabase/supabase-js --legacy-peer-deps
```

## Step 7: Test It!

1. Restart your app (`npm run start-web` or `npx expo start`)
2. Try signing up with a new account
3. Check Supabase dashboard → **Authentication** → **Users** - you should see your new user!

## Troubleshooting

### "Invalid API key" error
- Double-check you copied the **anon public** key (not the service_role key)
- Make sure there are no extra spaces

### "Table doesn't exist" error
- Make sure you ran the SQL from `BACKEND_SETUP.md`
- Check **Table Editor** to see if tables were created

### App still uses mock auth
- Make sure your `.env` file is in the project root
- Restart the development server after adding environment variables
- Check that the URL starts with `https://`

## What's Next?

Once Supabase is set up:
- ✅ User authentication will work
- ✅ Runs will sync to the cloud
- ✅ Leaderboards will be real
- ✅ Friends system will work
- ✅ Battles will work

## Need Help?

- Supabase Docs: https://supabase.com/docs
- Supabase Discord: https://discord.supabase.com

---

**That's it!** Your backend is now set up. The app will automatically use Supabase when configured, or fall back to local storage if not configured (for development).










