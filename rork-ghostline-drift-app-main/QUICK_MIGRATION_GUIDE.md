# Quick Migration Guide - Fix for "syntax error at or near DATABASE_MIGRATIONS"

## ❌ What You Did Wrong
You tried to run the **filename** `DATABASE_MIGRATIONS.sql` as SQL code. Supabase SQL Editor expects SQL commands, not filenames.

## ✅ What To Do Instead

### Option 1: Copy-Paste Method (Easiest)

1. **Open the file** `DATABASE_MIGRATIONS.sql` in your code editor
2. **Select ALL** (Ctrl+A or Cmd+A)
3. **Copy** (Ctrl+C or Cmd+C)
4. **Go to Supabase Dashboard** → SQL Editor → New Query
5. **Paste** the SQL code (Ctrl+V or Cmd+V)
6. **Click "Run"** button

### Option 2: Use the Safe Version

I've created `DATABASE_MIGRATIONS_SAFE.sql` which:
- Checks if tables exist before modifying
- Provides better error messages
- Handles edge cases

**Use this if you get errors with the original file.**

## 📋 Step-by-Step Visual Guide

```
1. Open Supabase Dashboard
   ↓
2. Click "SQL Editor" (left sidebar)
   ↓
3. Click "New query" button
   ↓
4. Open DATABASE_MIGRATIONS.sql file
   ↓
5. Select ALL text (Ctrl+A)
   ↓
6. Copy (Ctrl+C)
   ↓
7. Paste into SQL Editor (Ctrl+V)
   ↓
8. Click "Run" button
   ↓
9. See "Success" message ✅
```

## 🔍 What You Should See

**Before running:**
- Empty SQL editor

**After running:**
- Success message: "Success. No rows returned" or similar
- No red error messages

## ⚠️ If You Still Get Errors

### Error: "relation 'public.profiles' does not exist"
**Fix:** Run `supabase_schema.sql` first to create base tables, then run migrations.

### Error: "permission denied"
**Fix:** Make sure you're logged in as the project owner in Supabase.

### Error: "column already exists"
**Fix:** This is OK! The migration uses `IF NOT EXISTS` so it's safe to run multiple times.

## ✅ Verification Query

After running, paste this to verify it worked:

```sql
-- Check profiles table
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name IN ('current_status', 'current_event_id');

-- Check layouts table
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'layouts';
```

You should see:
- 2 rows for profiles columns
- 1 row for layouts table








