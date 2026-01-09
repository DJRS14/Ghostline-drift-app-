# Next Steps After GitHub Setup

✅ **Step 1 Complete:** Your code is now on GitHub!

## Step 2: Set Up EAS Build (10-15 minutes)

EAS (Expo Application Services) is required to build production apps for Android and iOS.

### 2.1: Install EAS CLI

```powershell
npm install -g eas-cli
```

Or if you prefer using bun:
```powershell
bun add -g eas-cli
```

### 2.2: Login to Expo

```powershell
eas login
```

**If you don't have an Expo account:**
1. Go to: https://expo.dev/signup
2. Create a free account (or sign in with GitHub)
3. Then run `eas login` again

### 2.3: Configure Your Project

```powershell
eas build:configure
```

This will:
- Use the `eas.json` file we already created
- Set up your project for EAS builds
- Ask a few questions (use defaults/recommended)

### 2.4: Get Your Expo Token (for CI/CD later)

1. Go to: https://expo.dev/accounts/[your-account]/settings/access-tokens
2. Click **"Create Token"**
3. Name: `GitHub Actions`
4. Copy the token (you'll need it for Step 5)

---

## Step 3: Create Store Accounts (if not done)

### Google Play Store
- Go to: https://play.google.com/console
- Pay $25 one-time registration fee
- Complete your developer profile

### Apple App Store
- Go to: https://developer.apple.com
- Enroll in Apple Developer Program ($99/year)
- Wait for approval (24-48 hours)

**Note:** You can set up EAS Build first, then create store accounts while builds are running.

---

## Step 4: Test Your First Build (Optional)

Before submitting to stores, you can test building:

```powershell
# Build for Android (takes 10-20 minutes)
eas build --platform android --profile preview

# Build for iOS (takes 15-25 minutes)
eas build --platform ios --profile preview
```

These create test builds you can install on your device.

---

## Step 5: Set Up CI/CD (Automated Builds)

### 5.1: Add GitHub Secret

1. Go to your GitHub repository: https://github.com/DJRS14/Ghostline-drift-app-
2. Click **Settings** → **Secrets and variables** → **Actions**
3. Click **"New repository secret"**
4. Name: `EXPO_TOKEN`
5. Value: Paste the token from Step 2.4
6. Click **"Add secret"**

### 5.2: Test CI/CD

```powershell
# Make a small change
echo "# Test CI/CD" >> README.md

# Commit and push
git add README.md
git commit -m "Test CI/CD workflow"
git push origin main
```

3. Check: Go to your GitHub repo → **Actions** tab
4. You should see a workflow running

---

## Step 6: Prepare for Store Submission

### Update app.json Version

Before your first release, make sure your version is set:

```json
{
  "expo": {
    "version": "1.0.0",
    "ios": {
      "buildNumber": "1"
    },
    "android": {
      "versionCode": 1
    }
  }
}
```

### Prepare Store Assets

**For Google Play:**
- App icon (512x512 PNG)
- Screenshots (at least 2, up to 8)
- Feature graphic (1024x500)
- App description
- Privacy policy URL

**For App Store:**
- App icon (1024x1024 PNG)
- Screenshots (various sizes for different devices)
- App description
- Keywords
- Privacy policy URL

---

## Quick Reference: What to Do Now

**Immediate Next Steps:**
1. ✅ Install EAS CLI: `npm install -g eas-cli`
2. ✅ Login: `eas login`
3. ✅ Configure: `eas build:configure`
4. ✅ Get Expo token for CI/CD
5. ✅ Add token to GitHub Secrets

**Then (when ready):**
- Create store accounts
- Build production apps
- Submit to stores

---

## Need Help?

- Full guide: See `DEPLOYMENT_GUIDE.md`
- EAS docs: https://docs.expo.dev/build/introduction/
- Expo support: https://expo.dev/help
