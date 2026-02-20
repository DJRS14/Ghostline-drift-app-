# Database Migration Instructions

## ⚠️ Important: How to Run Migrations

**DO NOT** copy the filename `DATABASE_MIGRATIONS.sql` into the SQL editor.

**DO** copy the **SQL content** from inside the file.

## Step-by-Step Instructions

### Step 1: Open Supabase SQL Editor
1. Go to your Supabase Dashboard
2. Click **"SQL Editor"** in the left sidebar
3. Click **"New query"** button

### Step 2: Copy the SQL Content
1. Open the file `DATABASE_MIGRATIONS.sql` in your code editor
2. **Select ALL the SQL code** (from line 1 to the end)
3. **Copy it** (Ctrl+C / Cmd+C)
4. **DO NOT copy the filename** - only copy the SQL statements

### Step 3: Paste and Run
1. Paste the SQL into the Supabase SQL Editor
2. Click **"Run"** button (or press Ctrl+Enter / Cmd+Enter)
3. Wait for it to complete

## What You Should See

**Success:**
- Green checkmark
- "Success. No rows returned" or similar message
- No error messages

**If You See Errors:**
- Some errors are OK if tables/columns already exist (IF NOT EXISTS handles this)
- If you see "relation already exists" - that's fine, it means it's already created
- If you see other errors, check the error message and let me know

## Alternative: Run in Sections

If you get errors, you can run the migrations in smaller sections. See `DATABASE_MIGRATIONS_STEP_BY_STEP.sql` for individual sections.

## Verification

After running, verify the migrations worked:

```sql
-- Check if profiles table has new columns
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name IN ('current_status', 'current_event_id');

-- Check if layouts table exists
SELECT table_name 
FROM information_schema.tables 
WHERE table_name = 'layouts';
```

Both queries should return results if migrations succeeded.


## ⚠️ Common Error
If you see: `ERROR: 42601: syntax error at or near "DATABASE_MIGRATIONS"`
- **You tried to run the filename instead of the SQL content**
- **Solution:** Copy the SQL code from the file, not the filename

## ✅ Correct Steps

### Step 1: Open Supabase SQL Editor
1. Go to your Supabase Dashboard: https://supabase.com/dashboard
2. Select your project
3. Click **"SQL Editor"** in the left sidebar
4. Click **"New query"** button

### Step 2: Copy the SQL Code
1. Open `DATABASE_MIGRATIONS.sql` file in your project
2. **Select ALL the text** (Ctrl+A / Cmd+A)
3. **Copy** it (Ctrl+C / Cmd+C)
4. **DO NOT** copy the filename - only copy the SQL code inside

### Step 3: Paste and Run
1. Paste the SQL into the Supabase SQL Editor
2. Click **"Run"** button (or press Ctrl+Enter / Cmd+Enter)
3. Wait for "Success" message

## 🔍 Verify It Worked

After running, verify the migrations:

```sql
-- Check if profiles table has new columns
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'profiles' 
AND column_name IN ('current_status', 'current_event_id');

-- Should return 2 rows

-- Check if layouts table exists
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name = 'layouts';

-- Should return 1 row
```

## 🐛 Troubleshooting

### Error: "relation 'public.profiles' does not exist"
**Problem:** The base tables haven't been created yet.

**Solution:** Run `supabase_schema.sql` first, then run `DATABASE_MIGRATIONS.sql`

### Error: "column already exists"
**Problem:** Some columns already exist (this is OK with `IF NOT EXISTS`)

**Solution:** This is safe to ignore - the migration uses `IF NOT EXISTS` so it won't fail

### Error: "permission denied"
**Problem:** RLS policies might be blocking

**Solution:** Make sure you're running as the database owner or have proper permissions

## 📋 What the Migration Does

1. ✅ Adds `current_status` and `current_event_id` to profiles table
2. ✅ Creates `layouts` table for track layouts
3. ✅ Adds RLS policies for layouts
4. ✅ Updates battles table RLS for run submission
5. ✅ Adds indexes for performance
6. ✅ Creates function to increment layout likes
7. ✅ Creates trigger to auto-update `updated_at` timestamp

## ✅ Success Indicators

After running successfully, you should see:
- ✅ "Success. No rows returned" (or similar success message)
- ✅ No error messages
- ✅ Tables and columns created (verify with queries above)








