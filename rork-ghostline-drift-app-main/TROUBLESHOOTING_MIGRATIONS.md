# Troubleshooting Database Migrations

## Common Error: "syntax error at or near 'DATABASE_MIGRATIONS'"

**Cause:** You copied the filename instead of the SQL content.

**Solution:**
1. Open `DATABASE_MIGRATIONS_CLEAN.sql` (or `DATABASE_MIGRATIONS.sql`)
2. Select ALL the SQL code (from the first `--` comment to the last `;`)
3. Copy ONLY the SQL code (not the filename)
4. Paste into Supabase SQL Editor
5. Click Run

## Step-by-Step Fix

### Option 1: Use the Clean File (Recommended)
1. Open `DATABASE_MIGRATIONS_CLEAN.sql`
2. Select everything starting from `-- Database Migrations for New Features`
3. Copy (Ctrl+C / Cmd+C)
4. Paste into Supabase SQL Editor
5. Click "Run"

### Option 2: Run Step-by-Step
If you're getting errors, use `DATABASE_MIGRATIONS_STEP_BY_STEP.sql`:
1. Run Section 1 first
2. Check for errors
3. If successful, run Section 2
4. Continue with each section

### Option 3: Manual Copy
1. Open `DATABASE_MIGRATIONS.sql` in a text editor
2. Select from line 7 (first `ALTER TABLE`) to line 108 (last line)
3. Copy and paste into Supabase SQL Editor
4. Run

## Verification Queries

After running migrations, verify they worked:

```sql
-- Check profiles table has new columns
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name IN ('current_status', 'current_event_id');
-- Should return 2 rows

-- Check layouts table exists
SELECT table_name 
FROM information_schema.tables 
WHERE table_name = 'layouts';
-- Should return 1 row

-- Check battles table has new columns
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'battles' 
AND column_name IN ('challenger_score', 'opponent_score', 'results_viewed');
-- Should return 3 rows
```

## Common Errors and Solutions

### Error: "relation 'profiles' does not exist"
**Solution:** Run `supabase_schema.sql` first to create base tables.

### Error: "column already exists"
**Solution:** This is OK! The `IF NOT EXISTS` clause handles this. You can ignore these warnings.

### Error: "policy already exists"
**Solution:** This is OK! The `IF NOT EXISTS` clause handles this. You can ignore these warnings.

### Error: "function already exists"
**Solution:** This is OK! The `CREATE OR REPLACE` handles this. You can ignore these warnings.

## What to Copy

**✅ CORRECT:** Copy the SQL code starting from:
```sql
-- Database Migrations for New Features
ALTER TABLE public.profiles 
...
```

**❌ WRONG:** Do NOT copy:
- The filename `DATABASE_MIGRATIONS.sql`
- Just the first line
- File path or directory structure

## Still Having Issues?

If you're still getting errors:
1. Copy the exact error message
2. Check which line number it's on
3. Try running `DATABASE_MIGRATIONS_STEP_BY_STEP.sql` one section at a time
4. Share the specific error message for help








