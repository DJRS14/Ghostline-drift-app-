# How to Push This Project to GitHub

Use your **same** GitHub repo (no new project). Follow these steps.

---

## Step 1: Open a terminal

- In Cursor: **Terminal → New Terminal**
- Or open **Command Prompt** or **PowerShell** on your PC

---

## Step 2: Go to the project folder

Type this (change the path if your folder is somewhere else):

```bash
cd C:\Users\bgriffin\Downloads\ghostline-drift-app-main
```

Press **Enter**.

---

## Step 3: Add all files

Type:

```bash
git add .
```

Press **Enter**.

---

## Step 4: Check what will be committed

Type:

```bash
git status
```

Press **Enter**. You should see the new Flutter folders and files listed.

---

## Step 5: Commit

Type:

```bash
git commit -m "Pivot to Flutter - add ghostline_flutter and drift_app_cursor_development"
```

Press **Enter**.

---

## Step 6: Push to GitHub

Type:

```bash
git push origin main
```

Press **Enter**.

- If it asks for your GitHub username and password, use a **Personal Access Token** instead of your normal password (GitHub no longer accepts account passwords for push).
- If your branch is not called `main`, use its name. For example: `git push origin master`.

---

## Done

After Step 6 finishes, your Flutter projects and the updated README are on GitHub in the same repo as before. The old React Native app is still there in the `rork-ghostline-drift-app-main` folder for reference.
