# Installing Git on Windows

## Option 1: Install Git for Windows (Recommended)

### Step 1: Download Git
1. Go to: https://git-scm.com/download/win
2. The download will start automatically
3. Or click the download button for the latest version

### Step 2: Install Git
1. Run the downloaded installer (e.g., `Git-2.43.0-64-bit.exe`)
2. **Important Installation Options:**
   - ✅ Check "Add a Git Bash profile to Windows Terminal" (recommended)
   - ✅ Select "Git from the command line and also from 3rd-party software"
   - ✅ Choose "Use bundled OpenSSH"
   - ✅ Choose "Use the OpenSSL library"
   - ✅ Choose "Checkout Windows-style, commit Unix-style line endings"
   - ✅ Choose "Use MinTTY (the default terminal of MSYS2)"
   - ✅ Check "Enable file system caching"
   - ✅ Check "Enable Git Credential Manager"

3. Click **"Install"** and wait for completion

### Step 3: Verify Installation
1. **Close and reopen** your terminal/PowerShell
2. Run:
   ```powershell
   git --version
   ```
3. You should see something like: `git version 2.43.0.windows.1`

### Step 4: Configure Git (First Time Setup)
```powershell
# Set your name
git config --global user.name "Your Name"

# Set your email
git config --global user.email "your.email@example.com"

# Verify settings
git config --list
```

---

## Option 2: Install via Winget (Windows Package Manager)

If you have Windows 10/11 with winget installed:

```powershell
winget install --id Git.Git -e --source winget
```

Then close and reopen your terminal.

---

## Option 3: Install via Chocolatey

If you have Chocolatey installed:

```powershell
choco install git
```

---

## After Installation

1. **Close and reopen** your terminal/PowerShell/VS Code
2. Verify Git is working:
   ```powershell
   git --version
   ```
3. Now you can proceed with Step 1 from the deployment guide:
   ```powershell
   git init
   git add .
   git commit -m "Initial commit: Ghostline Drift App"
   ```

---

## Troubleshooting

### Git still not recognized after installation?
1. **Restart your terminal** - Close and reopen PowerShell/Command Prompt
2. **Restart VS Code** - If using VS Code, close and reopen it
3. **Check PATH**: 
   - Git should be installed to: `C:\Program Files\Git\cmd\`
   - Verify it's in your PATH:
     ```powershell
     $env:PATH -split ';' | Select-String "Git"
     ```
4. **Manual PATH addition** (if needed):
   - Open System Properties → Environment Variables
   - Add to PATH: `C:\Program Files\Git\cmd\`
   - Restart terminal

### Still having issues?
- Try using **Git Bash** (installed with Git for Windows)
- Or use **GitHub Desktop** (GUI alternative): https://desktop.github.com/

---

## Quick Test

After installation, test with:
```powershell
git --version
git config --global --list
```

If both commands work, you're ready to proceed! ✅
