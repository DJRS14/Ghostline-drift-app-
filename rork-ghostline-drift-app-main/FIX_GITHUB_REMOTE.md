# Fix GitHub Remote Repository Error

## Problem: "Repository not found"

This error means either:
1. The repository doesn't exist on GitHub yet
2. The repository URL is incorrect
3. You don't have access to the repository

## Solution Steps

### Step 1: Check Your Current Remote

```powershell
# Check what remote is currently set
git remote -v
```

This will show your current remote URL. If it's wrong, we'll fix it.

### Step 2: Create Repository on GitHub (If Not Created)

1. Go to: https://github.com/new
2. Repository name: `Ghostline-drift-app` (or your preferred name)
   - **Note:** Keep it simple, no duplicates
3. Description: "Ghostline Drift App - Cross-platform mobile app"
4. Visibility: **Private** (recommended) or **Public**
5. **DO NOT** check:
   - ❌ "Add a README file"
   - ❌ "Add .gitignore"
   - ❌ "Choose a license"
   (We already have these files)
6. Click **"Create repository"**

### Step 3: Fix the Remote URL

After creating the repository, use the correct URL format:

```powershell
# Remove the incorrect remote (if it exists)
git remote remove origin

# Add the correct remote (replace with your actual username and repo name)
git remote add origin https://github.com/DJRS14/Ghostline-drift-app.git

# Verify it's correct
git remote -v
```

**Correct URL format:**
- ✅ `https://github.com/USERNAME/REPO_NAME.git`
- ❌ `https://github.com/USERNAME/REPO_NAME-REPO_NAME-/` (duplicate/wrong)

### Step 4: Push to GitHub

```powershell
# Make sure you're on main branch
git branch -M main

# Push to GitHub
git push -u origin main
```

## If You Still Get "Repository not found"

### Option A: Repository is Private - Use Authentication

If the repository is private, you may need to authenticate:

1. **Use Personal Access Token:**
   - Go to: https://github.com/settings/tokens
   - Generate new token (classic)
   - Select scopes: `repo` (full control)
   - Copy the token
   - Use it when prompted for password

2. **Or use GitHub CLI:**
   ```powershell
   # Install GitHub CLI
   winget install GitHub.cli
   
   # Authenticate
   gh auth login
   ```

### Option B: Check Repository Name

Make sure the repository name matches exactly:
- Check on GitHub: https://github.com/DJRS14?tab=repositories
- Use the exact name (case-sensitive)

### Option C: Verify You Have Access

- Make sure you're logged into the correct GitHub account
- If it's someone else's repository, make sure you have access
- Check: https://github.com/DJRS14/Ghostline-drift-app (replace with actual name)

## Quick Fix Commands

```powershell
# 1. Check current remote
git remote -v

# 2. Remove wrong remote
git remote remove origin

# 3. Add correct remote (update with your actual repo name)
git remote add origin https://github.com/DJRS14/Ghostline-drift-app.git

# 4. Verify
git remote -v

# 5. Push
git push -u origin main
```

## Common Issues

### Issue: URL has duplicate name
**Wrong:** `https://github.com/DJRS14/Ghostline-drift-app-Ghostline-drift-app-/`
**Right:** `https://github.com/DJRS14/Ghostline-drift-app.git`

### Issue: Missing .git extension
**Wrong:** `https://github.com/DJRS14/Ghostline-drift-app`
**Right:** `https://github.com/DJRS14/Ghostline-drift-app.git`

### Issue: Wrong username
Make sure `DJRS14` is your correct GitHub username.
