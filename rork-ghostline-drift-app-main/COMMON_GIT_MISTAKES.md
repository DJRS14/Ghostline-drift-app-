# Common Git Command Mistakes

## Typo: "it" instead of "git"

If you see an error like:
```
Cannot process argument transformation on parameter 'test'. Cannot convert the "main" value...
```

**Problem:** You typed `it` instead of `git`

**Solution:** Use `git` (not `it`)

### Correct Commands:

```powershell
# ✅ Correct
git push -u origin main

# ❌ Wrong (what you typed)
it push -u origin main
```

## Other Common Typos

| Wrong | Correct |
|-------|---------|
| `it add .` | `git add .` |
| `it commit` | `git commit` |
| `it status` | `git status` |
| `it init` | `git init` |
| `it push` | `git push` |
| `it pull` | `git pull` |

## Quick Reference: Correct Git Commands

```powershell
# Initialize repository
git init

# Check status
git status

# Add files
git add .

# Commit changes
git commit -m "Your message"

# Add remote
git remote add origin https://github.com/USERNAME/REPO.git

# Push to GitHub
git push -u origin main

# Pull from GitHub
git pull origin main
```

## Tips to Avoid Typos

1. **Type slowly** - Git commands are short, take your time
2. **Use tab completion** - PowerShell can autocomplete `git` commands
3. **Copy-paste** - Copy commands from documentation to avoid typos
4. **Check before Enter** - Review your command before pressing Enter
