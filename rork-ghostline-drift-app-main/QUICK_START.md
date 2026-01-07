# Quick Start Guide - Supabase Setup

## 🚀 5-Minute Setup

### 1. Install Package
```bash
npm install @supabase/supabase-js --legacy-peer-deps
```

### 2. Get Your Supabase Keys

1. Go to **https://supabase.com** and create a free account
2. Create a new project
3. Go to **Settings → API**
4. Copy:
   - **Project URL** (e.g., `https://xxxxx.supabase.co`)
   - **anon public** key (long string)

### 3. Configure the App

Open `utils/supabase.ts` and replace:
- `'YOUR_SUPABASE_URL_HERE'` with your Project URL
- `'YOUR_SUPABASE_ANON_KEY_HERE'` with your anon key

### 4. Set Up Database

1. In Supabase dashboard, go to **SQL Editor**
2. Copy the SQL from `BACKEND_SETUP.md` (the big SQL block)
3. Paste and click **Run**

### 5. Done! 🎉

Restart your app and try signing up - it will work with Supabase!

---

**Full instructions:** See `SUPABASE_SETUP.md` for detailed steps.










