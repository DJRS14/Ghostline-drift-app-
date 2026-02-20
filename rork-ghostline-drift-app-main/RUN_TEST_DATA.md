# How to Run Test Data Script

## Prerequisites

1. **Node.js installed** - Download from https://nodejs.org/ (if not already installed)
2. **Supabase Service Role Key** - Get from Supabase Dashboard > Settings > API > `service_role` key (keep this secret!)
3. **Supabase Project URL** - Your project URL (e.g., `https://yourproject.supabase.co`)

## Step 1: Get Your Supabase Credentials

1. Go to your Supabase project dashboard
2. Click **Settings** (gear icon) in the left sidebar
3. Click **API** in the settings menu
4. Find your **Project URL** (e.g., `https://xxxxx.supabase.co`)
5. Find your **service_role** key (under "Project API keys")
   - ⚠️ **WARNING**: This key has admin privileges. Keep it secret!
   - Copy this key - you'll need it for the script

## Step 2: Open PowerShell/Terminal

Open PowerShell (Windows) or Terminal (Mac/Linux) in the project directory.

## Step 3: Set Environment Variables

### Windows (PowerShell)

```powershell
# Set environment variables for current session
$env:SUPABASE_URL = "https://YOUR_PROJECT.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY = "your_service_role_key_here"
```

**Example:**
```powershell
$env:SUPABASE_URL = "https://ughnnvfmunsusonselqe.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### Windows (Command Prompt / CMD)

```cmd
set SUPABASE_URL=https://YOUR_PROJECT.supabase.co
set SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

### Mac/Linux (Bash/Zsh)

```bash
export SUPABASE_URL="https://YOUR_PROJECT.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="your_service_role_key_here"
```

## Step 4: Verify Environment Variables (Optional)

Check that variables are set:

### PowerShell:
```powershell
echo $env:SUPABASE_URL
echo $env:SUPABASE_SERVICE_ROLE_KEY
```

### CMD:
```cmd
echo %SUPABASE_URL%
echo %SUPABASE_SERVICE_ROLE_KEY%
```

### Mac/Linux:
```bash
echo $SUPABASE_URL
echo $SUPABASE_SERVICE_ROLE_KEY
```

## Step 5: Run the Script

Make sure you're in the project root directory, then run:

```bash
node create_test_users.js
```

**Full PowerShell Example:**
```powershell
# Navigate to project directory (if not already there)
cd C:\Users\bgriffin\Downloads\rork-ghostline-drift-app-main\rork-ghostline-drift-app-main

# Set environment variables
$env:SUPABASE_URL = "https://ughnnvfmunsusonselqe.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY = "your_actual_service_role_key"

# Run the script
node create_test_users.js
```

## Step 6: Verify Users Were Created

The script will output:
- ✅ Success messages for each user created
- User IDs for reference
- Any errors if something went wrong

## Step 7: Run the SQL Script

After users are created, run `test_data.sql` in Supabase SQL Editor:

1. Go to Supabase Dashboard > **SQL Editor**
2. Open `test_data.sql` file
3. Copy and paste the entire contents
4. Click **"Run"**

## Alternative: Create Users Manually

If you prefer not to use the script, you can create users manually:

1. Go to Supabase Dashboard > **Authentication** > **Users**
2. Click **"Add User"** for each test user
3. Fill in:
   - **Email**: `driftking@yopmail.com` (and others)
   - **Password**: `Test123!`
   - Check **"Auto Confirm User"**
4. Click **"Create User"**
5. Repeat for all 10 users

## Troubleshooting

### "node: command not found"
- **Solution**: Install Node.js from https://nodejs.org/
- Or use the manual method above

### "Failed to create user: User already exists"
- **Solution**: The user already exists. Skip that user or delete it first from Supabase Dashboard

### "Invalid API key" or "Unauthorized"
- **Solution**: 
  - Check that you're using the **service_role** key (not the anon key)
  - Make sure the key is copied correctly (no extra spaces)
  - Verify your SUPABASE_URL is correct

### Environment variables not persisting
- **Solution**: Environment variables set this way only last for the current terminal session
- If you close the terminal, you'll need to set them again
- For permanent setup, create a `.env` file (see below)

## Using .env File (Optional - More Permanent)

Create a `.env` file in the project root:

```env
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here
```

Then modify `create_test_users.js` to use `dotenv`:

```javascript
// Add at the top of create_test_users.js
require('dotenv').config();
```

Install dotenv:
```bash
npm install dotenv
```

Then you can just run:
```bash
node create_test_users.js
```

## Quick Reference: All Test Users

| Username | Email | Password |
|----------|-------|----------|
| DriftKing | driftking@yopmail.com | Test123! |
| SpeedDemon | speeddemon@yopmail.com | Test123! |
| AngleMaster | anglemaster@yopmail.com | Test123! |
| SlidePro | slidepro@yopmail.com | Test123! |
| DriftQueen | driftqueen@yopmail.com | Test123! |
| SmokeShow | smokeshow@yopmail.com | Test123! |
| TireBurner | tireburner@yopmail.com | Test123! |
| DriftLord | driftlord@yopmail.com | Test123! |
| SidewaysSam | sidewayssam@yopmail.com | Test123! |
| DriftNinja | driftninja@yopmail.com | Test123! |


