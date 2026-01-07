# Quick Start: Deployment Checklist

Follow these steps in order to deploy your app to GitHub, Google Play, and App Store.

## Prerequisites Checklist

- [ ] Node.js installed (v20+)
- [ ] **Git installed** ⚠️ If you see "git is not recognized", see `INSTALL_GIT_WINDOWS.md`
- [ ] GitHub account created
- [ ] Expo account created (free at expo.dev)
- [ ] Google Play Developer account ($25 one-time fee)
- [ ] Apple Developer account ($99/year)

---

## Step 1: GitHub Setup (15 minutes)

```bash
# 1. Initialize git (if not done)
git init
git add .
git commit -m "Initial commit"

# 2. Create repository on GitHub.com
# Go to: https://github.com/new
# Name: ghostline-drift-app
# Visibility: Private (recommended)

# 3. Connect and push
git remote add origin https://github.com/YOUR_USERNAME/ghostline-drift-app.git
git branch -M main
git push -u origin main
```

✅ **Done when**: Code is visible on GitHub

---

## Step 2: EAS Build Setup (10 minutes)

```bash
# 1. Install EAS CLI
npm install -g eas-cli

# 2. Login to Expo
eas login

# 3. Configure build (creates eas.json)
eas build:configure

# 4. Get Expo token for CI/CD
# Visit: https://expo.dev/accounts/[your-account]/settings/access-tokens
# Create token and save it
```

✅ **Done when**: `eas.json` file exists in project

---

## Step 3: Google Play Store (30 minutes)

### 3.1: Create Developer Account
1. Go to: https://play.google.com/console
2. Pay $25 registration fee
3. Complete profile

### 3.2: Create App
1. Click "Create app"
2. Fill in app details
3. Complete store listing (description, screenshots, etc.)

### 3.3: Build and Submit
```bash
# Build Android app
eas build --platform android --profile production

# Wait for build to complete (check: eas build:list)
# Then submit
eas submit --platform android --profile production --latest
```

✅ **Done when**: App is submitted to Google Play (review takes 1-3 days)

---

## Step 4: Apple App Store (45 minutes)

### 4.1: Create Developer Account
1. Go to: https://developer.apple.com
2. Enroll in Apple Developer Program ($99/year)
3. Wait for approval (24-48 hours)

### 4.2: Create App in App Store Connect
1. Go to: https://appstoreconnect.apple.com
2. Click "My Apps" → "+" → "New App"
3. Fill in app details
4. Bundle ID: `app.rork.ghostline-drift-app`

### 4.3: Build and Submit
```bash
# Build iOS app
eas build --platform ios --profile production

# Wait for build to complete
# Then submit
eas submit --platform ios --profile production --latest
```

✅ **Done when**: App is submitted to App Store (review takes 1-7 days)

---

## Step 5: CI/CD Setup (20 minutes)

### 5.1: Add GitHub Secrets
1. Go to: GitHub repo → Settings → Secrets and variables → Actions
2. Add secret: `EXPO_TOKEN` (from Step 2.4)

### 5.2: Test Workflow
```bash
# Make a small change
echo "# Test" >> README.md
git add .
git commit -m "Test CI/CD"
git push origin main
```

3. Check: GitHub repo → Actions tab
4. Verify workflow runs successfully

✅ **Done when**: GitHub Actions workflow runs on push

---

## Step 6: First Release

```bash
# 1. Update version in app.json
# version: "1.0.0"

# 2. Commit
git add app.json
git commit -m "Release v1.0.0"

# 3. Create tag (triggers auto-submit)
git tag -a v1.0.0 -m "Release 1.0.0"
git push origin main --tags
```

✅ **Done when**: Apps are automatically built and submitted

---

## Daily Workflow

```bash
# Make changes
# ... edit code ...

# Commit and push
git add .
git commit -m "Your changes"
git push origin main

# CI/CD automatically builds (if configured)
# Or manually build when ready:
eas build --platform all --profile production
```

---

## Troubleshooting

**Build fails?**
- Check: `eas build:list` for error logs
- Verify: `app.json` configuration
- Clear cache: `eas build --clear-cache`

**Can't submit?**
- Verify: Store credentials are correct
- Check: App metadata is complete in store consoles
- Review: Store-specific requirements

**CI/CD not working?**
- Check: GitHub Actions tab for errors
- Verify: `EXPO_TOKEN` secret is set
- Ensure: Workflow file is in `.github/workflows/`

---

## Need Help?

- Full guide: See `DEPLOYMENT_GUIDE.md`
- EAS docs: https://docs.expo.dev/build/introduction/
- Expo support: https://expo.dev/help

---

**Estimated Total Time**: ~2 hours (excluding store review times)
