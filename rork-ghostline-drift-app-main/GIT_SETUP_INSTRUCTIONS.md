# Git Setup Instructions

## ⚠️ Important: You're in the Wrong Directory

You're currently in `C:\Windows\System32` - this is a system directory and should NOT be used for your project.

**DO NOT** run the command Git suggested:
```powershell
git config --global --add safe.directory C:/Windows/System32
```
This would be a security risk!

## ✅ Correct Steps

### Step 1: Navigate to Your Project Directory

```powershell
# Navigate to your project
cd C:\Users\bgriffin\Downloads\rork-ghostline-drift-app-main

# Verify you're in the right place
pwd
# Should show: C:\Users\bgriffin\Downloads\rork-ghostline-drift-app-main
```

### Step 2: Initialize Git in the Project Directory

```powershell
# Initialize git repository
git init

# Check status
git status
```

### Step 3: Configure Git (First Time Only)

```powershell
# Set your name (replace with your actual name)
git config --global user.name "Your Name"

# Set your email (replace with your GitHub email)
git config --global user.email "your.email@example.com"

# Verify settings
git config --list
```

### Step 4: Add Files and Create Initial Commit

```powershell
# Add all files
git add .

# Create initial commit
git commit -m "Initial commit: Ghostline Drift App"

# Check status (should show "nothing to commit")
git status
```

### Step 5: Connect to GitHub

1. **Create repository on GitHub:**
   - Go to: https://github.com/new
   - Repository name: `ghostline-drift-app` (or your preferred name)
   - Description: "Ghostline Drift App - Cross-platform mobile app"
   - Visibility: Private (recommended) or Public
   - **DO NOT** check "Initialize with README" (we already have files)
   - Click "Create repository"

2. **Connect your local repository:**
   ```powershell
   # Add GitHub remote (replace YOUR_USERNAME and REPO_NAME)
   git remote add origin https://github.com/YOUR_USERNAME/REPO_NAME.git
   
   # Rename branch to main (if needed)
   git branch -M main
   
   # Push to GitHub
   git push -u origin main
   ```

## Quick Reference: Always Check Your Directory

Before running git commands, always check where you are:

```powershell
# Check current directory
pwd
# or
Get-Location

# Should show your project path, not System32!
```

## Common Mistakes to Avoid

❌ **Don't run git commands in System32**
❌ **Don't add System32 as a safe directory**
❌ **Don't initialize git in Windows system folders**
✅ **Always navigate to your project directory first**
✅ **Use `cd` to change directories**
✅ **Verify location with `pwd` before git commands**

## If You Already Initialized Git in the Wrong Place

If you accidentally ran `git init` in System32:

1. **Don't worry** - just navigate to the correct directory
2. **Run `git init` in your project directory** (it's safe to run multiple times)
3. The System32 git repository won't affect your project
