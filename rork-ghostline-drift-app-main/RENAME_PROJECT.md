# How to Rename Your Project Directory

## Current Directory Name
`rork-ghostline-drift-app-main`

## Steps to Rename

### Option 1: Rename in File Explorer (Easiest)

1. **Close your terminal/PowerShell** (if open)
2. **Open File Explorer**
3. Navigate to: `C:\Users\bgriffin\Downloads\`
4. **Right-click** on `rork-ghostline-drift-app-main` folder
5. Select **"Rename"**
6. Type new name: `ghostline-drift-app` (or your preferred name)
7. Press **Enter**

### Option 2: Rename Using PowerShell

**Important:** You must navigate OUT of the directory first!

```powershell
# 1. Navigate to the parent directory
cd C:\Users\bgriffin\Downloads

# 2. Rename the folder
Rename-Item -Path "rork-ghostline-drift-app-main" -NewName "ghostline-drift-app"

# 3. Navigate into the renamed folder
cd ghostline-drift-app

# 4. Verify you're in the right place
pwd
```

### Option 3: Rename Using Command Prompt

```cmd
cd C:\Users\bgriffin\Downloads
ren rork-ghostline-drift-app-main ghostline-drift-app
cd ghostline-drift-app
```

## After Renaming

### Update Your Terminal/VS Code

1. **Close** your current terminal/VS Code
2. **Reopen** terminal/VS Code
3. **Navigate** to the new folder:
   ```powershell
   cd C:\Users\bgriffin\Downloads\ghostline-drift-app
   ```

### Verify Git Still Works

```powershell
# Check git status
git status

# Check remote (should still point to GitHub)
git remote -v
```

Everything should still work - Git tracks the contents, not the folder name!

## Recommended Names

- `ghostline-drift-app` (simple, clean)
- `ghostline-app` (shorter)
- `ghostline-drift` (even shorter)
- `drift-app` (very short)

## Important Notes

✅ **Safe to rename** - The folder name doesn't affect:
- Git repository
- GitHub remote
- Project code
- Dependencies
- Configuration files

⚠️ **Remember to:**
- Close terminal/VS Code before renaming
- Reopen and navigate to new folder after renaming
- Update any shortcuts/bookmarks you have
