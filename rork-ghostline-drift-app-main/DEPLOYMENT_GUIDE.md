# Deployment Guide: GitHub, Google Play, and App Store

This guide covers setting up continuous deployment for your Ghostline Drift App to GitHub, Google Play Store, and Apple App Store.

## Table of Contents
1. [GitHub Repository Setup](#1-github-repository-setup)
2. [EAS Build Configuration](#2-eas-build-configuration)
3. [Google Play Store Setup](#3-google-play-store-setup)
4. [Apple App Store Setup](#4-apple-app-store-setup)
5. [CI/CD with GitHub Actions](#5-cicd-with-github-actions)
6. [Version Management](#6-version-management)
7. [Continuous Updates Workflow](#7-continuous-updates-workflow)

---

## 1. GitHub Repository Setup

### Prerequisites: Install Git

**If you see "git is not recognized" error:**

1. **Download Git for Windows**: https://git-scm.com/download/win
2. **Install** with default settings (recommended)
3. **Close and reopen** your terminal/PowerShell
4. **Verify**: Run `git --version`

For detailed installation instructions, see `INSTALL_GIT_WINDOWS.md`

### Step 1.1: Navigate to Your Project Directory

**⚠️ Important:** Make sure you're in your project directory, NOT in System32 or other system folders!

```powershell
# Navigate to your project directory
cd C:\Users\bgriffin\Downloads\rork-ghostline-drift-app-main

# Verify you're in the right place
pwd
# Should show: C:\Users\bgriffin\Downloads\rork-ghostline-drift-app-main
```

### Step 1.2: Initialize Git Repository

```powershell
# Initialize git (if not already initialized)
git init

# Check current status
git status
```

**Note:** If you see an error about "dubious ownership", make sure you're in your project directory, not a system folder like System32.

### Step 1.2: Create GitHub Repository

1. Go to [GitHub.com](https://github.com) and sign in
2. Click the **"+"** icon → **"New repository"**
3. Repository name: `ghostline-drift-app` (or your preferred name)
4. Description: "Ghostline Drift App - Cross-platform mobile app for drift tracking"
5. Set visibility: **Private** (recommended) or **Public**
6. **DO NOT** initialize with README, .gitignore, or license (we already have these)
7. Click **"Create repository"**

### Step 1.3: Connect Local Repository to GitHub

```bash
# Add all files to git
git add .

# Create initial commit
git commit -m "Initial commit: Ghostline Drift App"

# Add GitHub remote (replace YOUR_USERNAME and REPO_NAME)
git remote add origin https://github.com/YOUR_USERNAME/REPO_NAME.git

# Rename main branch if needed
git branch -M main

# Push to GitHub
git push -u origin main
```

### Step 1.4: Verify .gitignore is Properly Configured

Ensure your `.gitignore` includes:
- `node_modules/`
- `.expo/`
- `.expo-shared/`
- `dist/`
- `*.log`
- `.env` (if you have environment variables)
- `*.pem` (certificates)
- `*.p12` (iOS certificates)
- `*.keystore` (Android keystores)

---

## 2. EAS Build Configuration

EAS (Expo Application Services) is required for building production apps.

### Step 2.1: Install EAS CLI

```bash
npm install -g eas-cli
# or
bun add -g eas-cli
```

### Step 2.2: Login to Expo Account

```bash
eas login
```

If you don't have an account, create one at [expo.dev](https://expo.dev)

### Step 2.3: Configure EAS Build

```bash
eas build:configure
```

This will create an `eas.json` file. Here's a recommended configuration:

```json
{
  "cli": {
    "version": ">= 5.2.0"
  },
  "build": {
    "development": {
      "developmentClient": true,
      "distribution": "internal",
      "ios": {
        "simulator": true
      }
    },
    "preview": {
      "distribution": "internal",
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "autoIncrement": true,
      "android": {
        "buildType": "app-bundle"
      },
      "ios": {
        "bundleIdentifier": "app.rork.ghostline-drift-app"
      }
    }
  },
  "submit": {
    "production": {}
  }
}
```

### Step 2.4: Update app.json for Production

Ensure your `app.json` has proper versioning:

```json
{
  "expo": {
    "version": "1.0.0",
    "ios": {
      "buildNumber": "1",
      "bundleIdentifier": "app.rork.ghostline-drift-app"
    },
    "android": {
      "versionCode": 1,
      "package": "app.rork.ghostline_drift_app"
    }
  }
}
```

---

## 3. Google Play Store Setup

### Step 3.1: Create Google Play Developer Account

1. Go to [Google Play Console](https://play.google.com/console)
2. Pay the one-time $25 registration fee
3. Complete your developer profile

### Step 3.2: Create Your App in Play Console

1. Click **"Create app"**
2. Fill in app details:
   - App name: "Ghostline Drift App"
   - Default language: English
   - App or game: App
   - Free or paid: Your choice
3. Accept the declarations
4. Click **"Create app"**

### Step 3.3: Set Up App Content

Complete required sections:
- **Store listing**: App description, screenshots, graphics
- **Content rating**: Complete questionnaire
- **Privacy policy**: Required URL
- **App access**: If your app has restricted features

### Step 3.4: Build Android App Bundle

```bash
# Build production Android app
eas build --platform android --profile production
```

This will:
- Create an `.aab` (Android App Bundle) file
- Upload it to EAS servers
- Provide a download link when complete

### Step 3.5: Submit to Google Play

**Option A: Using EAS Submit (Recommended)**

```bash
# Submit to Google Play
eas submit --platform android --profile production
```

You'll need:
- Google Play Service Account JSON key (see [EAS Submit docs](https://docs.expo.dev/submit/android/))

**Option B: Manual Upload**

1. Download the `.aab` file from EAS build
2. Go to Google Play Console → Your App → **"Production"** → **"Create release"**
3. Upload the `.aab` file
4. Add release notes
5. Click **"Review release"** → **"Start rollout to Production"**

### Step 3.6: Set Up Internal Testing (Optional)

1. Create an internal testing track in Play Console
2. Add testers by email
3. Build and submit to internal track:
   ```bash
   eas build --platform android --profile preview
   eas submit --platform android --profile preview
   ```

---

## 4. Apple App Store Setup

### Step 4.1: Create Apple Developer Account

1. Go to [Apple Developer Portal](https://developer.apple.com)
2. Enroll in Apple Developer Program ($99/year)
3. Complete enrollment process (can take 24-48 hours)

### Step 4.2: Configure App in App Store Connect

1. Go to [App Store Connect](https://appstoreconnect.apple.com)
2. Click **"My Apps"** → **"+"** → **"New App"**
3. Fill in:
   - Platform: iOS
   - Name: "Ghostline Drift App"
   - Primary Language: English
   - Bundle ID: `app.rork.ghostline-drift-app` (must match app.json)
   - SKU: Unique identifier (e.g., `ghostline-drift-001`)
4. Click **"Create"**

### Step 4.3: Complete App Information

- **App Information**: Description, keywords, support URL
- **Pricing and Availability**: Set price (or free)
- **App Privacy**: Complete privacy questionnaire
- **App Store Preview**: Screenshots, description, keywords

### Step 4.4: Build iOS App

```bash
# Build production iOS app
eas build --platform ios --profile production
```

**First-time setup:**
- EAS will guide you through Apple credentials setup
- You'll need your Apple ID and App-Specific Password
- EAS can manage certificates automatically

### Step 4.5: Submit to App Store

**Option A: Using EAS Submit (Recommended)**

```bash
# Submit to App Store
eas submit --platform ios --profile production
```

**Option B: Manual Upload via Transporter**

1. Download the `.ipa` file from EAS build
2. Install [Transporter app](https://apps.apple.com/app/transporter/id1450874784) from Mac App Store
3. Open Transporter → Sign in with Apple ID
4. Drag `.ipa` file into Transporter
5. Click **"Deliver"**

### Step 4.6: Complete App Store Review

1. Go to App Store Connect → Your App
2. Create a new version
3. Upload build (if manual) or select from EAS
4. Fill in "What's New" release notes
5. Answer App Review questions
6. Submit for review

---

## 5. CI/CD with GitHub Actions

Automate builds and deployments with GitHub Actions.

### Step 5.1: Create GitHub Actions Workflow

Create `.github/workflows/build-and-deploy.yml`:

```yaml
name: Build and Deploy

on:
  push:
    branches:
      - main
    tags:
      - 'v*'
  pull_request:
    branches:
      - main
  workflow_dispatch:

env:
  EXPO_TOKEN: ${{ secrets.EXPO_TOKEN }}
  EAS_NO_VCS: 1

jobs:
  build-android:
    name: Build Android
    runs-on: ubuntu-latest
    if: github.event_name == 'push' && (github.ref == 'refs/heads/main' || startsWith(github.ref, 'refs/tags/v'))
    steps:
      - uses: actions/checkout@v4
      
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'npm'
      
      - name: Setup Expo
        uses: expo/expo-github-action@v8
        with:
          expo-version: latest
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}
      
      - name: Install dependencies
        run: npm ci
      
      - name: Build Android
        run: eas build --platform android --profile production --non-interactive --no-wait
      
      - name: Submit to Google Play (on tag)
        if: startsWith(github.ref, 'refs/tags/v')
        run: eas submit --platform android --profile production --non-interactive --latest

  build-ios:
    name: Build iOS
    runs-on: macos-latest
    if: github.event_name == 'push' && (github.ref == 'refs/heads/main' || startsWith(github.ref, 'refs/tags/v'))
    steps:
      - uses: actions/checkout@v4
      
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'npm'
      
      - name: Setup Expo
        uses: expo/expo-github-action@v8
        with:
          expo-version: latest
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}
      
      - name: Install dependencies
        run: npm ci
      
      - name: Build iOS
        run: eas build --platform ios --profile production --non-interactive --no-wait
      
      - name: Submit to App Store (on tag)
        if: startsWith(github.ref, 'refs/tags/v')
        run: eas submit --platform ios --profile production --non-interactive --latest

  preview-build:
    name: Preview Build
    runs-on: ubuntu-latest
    if: github.event_name == 'pull_request'
    steps:
      - uses: actions/checkout@v4
      
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: 'npm'
      
      - name: Setup Expo
        uses: expo/expo-github-action@v8
        with:
          expo-version: latest
          eas-version: latest
          token: ${{ secrets.EXPO_TOKEN }}
      
      - name: Install dependencies
        run: npm ci
      
      - name: Build Preview
        run: |
          eas build --platform android --profile preview --non-interactive --no-wait
          eas build --platform ios --profile preview --non-interactive --no-wait
```

### Step 5.2: Set Up GitHub Secrets

1. Go to your GitHub repository
2. **Settings** → **Secrets and variables** → **Actions**
3. Click **"New repository secret"**
4. Add these secrets:

   - **EXPO_TOKEN**: 
     ```bash
     # Get your token
     eas whoami
     # Or create at: https://expo.dev/accounts/[your-account]/settings/access-tokens
     ```

   - **APPLE_ID** (for iOS): Your Apple ID email
   - **APPLE_APP_SPECIFIC_PASSWORD** (for iOS): 
     - Generate at: https://appleid.apple.com/account/manage
     - App-Specific Passwords → Generate
   - **GOOGLE_SERVICE_ACCOUNT_JSON** (for Android): 
     - Service account JSON key from Google Play Console

### Step 5.3: Test CI/CD

```bash
# Make a small change
echo "# Test" >> README.md

# Commit and push
git add .
git commit -m "Test CI/CD workflow"
git push origin main
```

Check Actions tab in GitHub to see the workflow run.

---

## 6. Version Management

### Version Numbering Strategy

**Format**: `MAJOR.MINOR.PATCH` (e.g., `1.2.3`)

- **MAJOR**: Breaking changes, major features
- **MINOR**: New features, backward compatible
- **PATCH**: Bug fixes, small improvements

### Updating Versions

**For Android:**
- Update `version` in `app.json`
- `versionCode` auto-increments with EAS (or manually increment)

**For iOS:**
- Update `version` in `app.json`
- `buildNumber` auto-increments with EAS (or manually increment)

**Example:**
```json
{
  "expo": {
    "version": "1.2.3",
    "ios": {
      "buildNumber": "5"
    },
    "android": {
      "versionCode": 5
    }
  }
}
```

### Creating Release Tags

```bash
# Update version in app.json first
# Then create a git tag
git tag -a v1.2.3 -m "Release version 1.2.3"
git push origin v1.2.3
```

This triggers automatic submission to stores (if CI/CD is configured).

---

## 7. Continuous Updates Workflow

### Daily Development Workflow

```bash
# 1. Make changes to your code
# ... edit files ...

# 2. Test locally
npm start
# or
npm run start-web

# 3. Commit changes
git add .
git commit -m "Description of changes"

# 4. Push to GitHub
git push origin main

# 5. CI/CD automatically builds (if configured)
# Or manually build when ready:
eas build --platform all --profile production
```

### Release Workflow

```bash
# 1. Update version in app.json
# 2. Update CHANGELOG.md with release notes
# 3. Commit version bump
git add app.json CHANGELOG.md
git commit -m "Bump version to 1.2.3"

# 4. Create release tag
git tag -a v1.2.3 -m "Release 1.2.3: [Brief description]"
git push origin main --tags

# 5. CI/CD automatically:
#    - Builds production apps
#    - Submits to stores (if configured)
#    - Creates GitHub release
```

### Manual Release (if not using CI/CD)

```bash
# Build both platforms
eas build --platform all --profile production

# Wait for builds to complete, then submit
eas submit --platform android --profile production --latest
eas submit --platform ios --profile production --latest
```

---

## Quick Reference Commands

### Build Commands
```bash
# Development build
eas build --profile development --platform all

# Preview build (for testing)
eas build --profile preview --platform all

# Production build
eas build --profile production --platform all

# Single platform
eas build --platform android --profile production
eas build --platform ios --profile production
```

### Submit Commands
```bash
# Submit to stores
eas submit --platform android --profile production --latest
eas submit --platform ios --profile production --latest
```

### Git Commands
```bash
# Daily workflow
git add .
git commit -m "Your message"
git push origin main

# Release workflow
git tag -a v1.0.0 -m "Release 1.0.0"
git push origin main --tags
```

---

## Troubleshooting

### Build Fails
- Check EAS build logs: `eas build:list`
- Verify `app.json` configuration
- Ensure all dependencies are in `package.json`
- Clear cache: `eas build --clear-cache`

### Submission Fails
- Verify store credentials are correct
- Check app status in store consoles
- Ensure app metadata is complete
- Review store-specific requirements

### CI/CD Not Triggering
- Check GitHub Actions tab for errors
- Verify secrets are set correctly
- Ensure workflow file is in `.github/workflows/`
- Check branch names match workflow triggers

---

## Additional Resources

- [EAS Build Documentation](https://docs.expo.dev/build/introduction/)
- [EAS Submit Documentation](https://docs.expo.dev/submit/introduction/)
- [Google Play Console Help](https://support.google.com/googleplay/android-developer)
- [App Store Connect Help](https://help.apple.com/app-store-connect/)
- [GitHub Actions Documentation](https://docs.github.com/en/actions)

---

## Next Steps

1. ✅ Set up GitHub repository
2. ✅ Configure EAS Build
3. ✅ Set up Google Play Console account
4. ✅ Set up Apple Developer account
5. ✅ Configure CI/CD (optional but recommended)
6. ✅ Create first production build
7. ✅ Submit to stores
8. ✅ Set up continuous deployment workflow

Good luck with your deployment! 🚀
