# Push to GitHub Without Adding the RN Folder

The React Native app folder (`rork-ghostline-drift-app-main`) has `node_modules` with very long paths that break Git on Windows. The good news: **that folder is already on GitHub**. So we only add your new stuff and let the RN app stay as it is from the remote.

---

## Step 1: Add only what we need (skip the RN folder)

In PowerShell, from your repo root (`C:\Users\bgriffin\Downloads\ghostline-drift-app-main`):

```powershell
git add .gitignore
git add ghostline-drift-app-main/
```

Do **not** run `git add .` and do **not** add `rork-ghostline-drift-app-main/`.

---

## Step 2: Check

```powershell
git status
```

You should see only `.gitignore` and `ghostline-drift-app-main/` under "Changes to be committed". You should **not** see any `node_modules` or `rork-ghostline-drift-app-main`.

---

## Step 3: Commit

```powershell
git commit -m "Pivot to Flutter - add ghostline_flutter and drift_app_cursor_development"
```

---

## Step 4: Pull from GitHub (merge with existing repo)

```powershell
git pull origin main --allow-unrelated-histories
```

If it asks for a merge message, save and close the editor. If it reports conflicts, say so and we can fix them.

---

## Step 5: Push

```powershell
git push origin main
```

(If your branch is `master`, you may need: `git push origin master:main`)

---

## Result

- GitHub will have: the existing **rork-ghostline-drift-app-main** (from before) plus your new **ghostline-drift-app-main** (with Flutter projects) and the root **.gitignore**.
- You never add the local `rork-ghostline-drift-app-main` folder, so `node_modules` and long-path errors are avoided.
