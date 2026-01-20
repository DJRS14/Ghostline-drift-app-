# Developer Setup Guide

Complete setup guide for new developers joining the Ghostline Drift App project.

## ⚡ Quick Start (5 minutes)

```bash
# 1. Clone repository
git clone <repository-url>
cd ghostline-drift-app

# 2. Install dependencies
bun install

# 3. Set up environment
cp .env.example .env
# Edit .env with your Supabase credentials

# 4. Start development server
bun run start
```

## 📋 Detailed Setup

### Step 1: Install Prerequisites

#### Node.js (v20+)

**Windows:**
- Download from [nodejs.org](https://nodejs.org/)
- Or use [nvm-windows](https://github.com/coreybutler/nvm-windows)

**Mac/Linux:**
```bash
# Using nvm (recommended)
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.0/install.sh | bash
nvm install 20
nvm use 20
```

#### Bun

```bash
# Mac/Linux
curl -fsSL https://bun.sh/install | bash

# Windows (PowerShell)
powershell -c "irm bun.sh/install.ps1 | iex"
```

Verify installation:
```bash
node --version  # Should be v20+
bun --version   # Should show version number
```

### Step 2: Clone Repository

```bash
git clone <repository-url>
cd ghostline-drift-app
```

### Step 3: Install Dependencies

```bash
# Using Bun (recommended)
bun install

# Or using npm
npm install
```

### Step 4: Environment Configuration

1. **Copy environment template:**
   ```bash
   cp .env.example .env
   ```

2. **Get Supabase credentials:**
   - Go to [Supabase Dashboard](https://supabase.com/dashboard)
   - Select your project (or create one)
   - Go to **Settings → API**
   - Copy:
     - **Project URL** (e.g., `https://xxxxx.supabase.co`)
     - **anon public key** (long string starting with `eyJ...`)

3. **Edit `.env` file:**
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
   ```

4. **Set up database:**
   - Go to Supabase SQL Editor
   - Run the SQL from `BACKEND_SETUP.md` or `supabase_schema.sql`
   - This creates all necessary tables

### Step 5: Verify Setup

```bash
# Start development server
bun run start

# In another terminal, test web version
bun run start-web
```

You should see:
- Expo DevTools in browser
- QR code for mobile testing
- No errors in console

## 🧪 Testing Your Setup

### Test 1: Web Preview

```bash
bun run start-web
```

Open `http://localhost:8081` - App should load.

### Test 2: Mobile Preview

1. Install **Expo Go** app on your phone:
   - [iOS App Store](https://apps.apple.com/app/expo-go/id982107779)
   - [Google Play](https://play.google.com/store/apps/details?id=host.exp.exponent)

2. Run:
   ```bash
   bun run start
   ```

3. Scan QR code with Expo Go app

### Test 3: Authentication

1. Open the app
2. Try to sign up with a test account
3. Should successfully create account and log in

## 🛠️ Development Tools

### Recommended VS Code Extensions

- **ES7+ React/Redux/React-Native snippets**
- **TypeScript and JavaScript Language Features** (built-in)
- **ESLint**
- **Prettier** (if using)
- **Expo Tools**

### VS Code Settings

Create `.vscode/settings.json`:
```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "typescript.tsdk": "node_modules/typescript/lib",
  "files.exclude": {
    "**/.expo": true,
    "**/node_modules": true
  }
}
```

## 📱 Platform-Specific Setup

### iOS Development (Mac only)

1. **Install Xcode:**
   ```bash
   # From App Store or
   xcode-select --install
   ```

2. **Install CocoaPods:**
   ```bash
   sudo gem install cocoapods
   ```

3. **Run iOS Simulator:**
   ```bash
   bun run start -- --ios
   ```

### Android Development

1. **Install Android Studio:**
   - Download from [developer.android.com](https://developer.android.com/studio)
   - Install Android SDK
   - Set up Android Virtual Device (AVD)

2. **Set environment variables:**
   ```bash
   # Add to ~/.bashrc or ~/.zshrc
   export ANDROID_HOME=$HOME/Library/Android/sdk
   export PATH=$PATH:$ANDROID_HOME/emulator
   export PATH=$PATH:$ANDROID_HOME/tools
   export PATH=$PATH:$ANDROID_HOME/tools/bin
   export PATH=$PATH:$ANDROID_HOME/platform-tools
   ```

3. **Run Android Emulator:**
   ```bash
   bun run start -- --android
   ```

## 🔧 Troubleshooting

### Issue: "Command not found: bun"

**Solution:**
```bash
# Reinstall Bun
curl -fsSL https://bun.sh/install | bash
# Restart terminal
```

### Issue: "Missing Supabase configuration"

**Solution:**
1. Check that `.env` file exists
2. Verify environment variables are set:
   ```bash
   # Check if variables are loaded
   echo $EXPO_PUBLIC_SUPABASE_URL
   ```
3. Restart development server after changing `.env`

### Issue: "Cannot connect to Metro bundler"

**Solution:**
```bash
# Clear cache and restart
bun run start -- --clear
# Or
npx expo start --clear
```

### Issue: "Module not found"

**Solution:**
```bash
# Reinstall dependencies
rm -rf node_modules
bun install
# Or
npm install
```

### Issue: "Port already in use"

**Solution:**
```bash
# Kill process on port 8081
# Mac/Linux
lsof -ti:8081 | xargs kill -9

# Windows
netstat -ano | findstr :8081
taskkill /PID <PID> /F
```

## 📚 Next Steps

After setup is complete:

1. **Read the codebase:**
   - Start with `app/(tabs)/index.tsx` (home screen)
   - Review `services/api.ts` (API layer)
   - Check `contexts/AuthContext.tsx` (authentication)

2. **Review documentation:**
   - `README.md` - Project overview
   - `docs/CONTRIBUTING.md` - Development workflow
   - `API_DOCUMENTATION.md` - API reference

3. **Pick a first task:**
   - Look for "good first issue" labels
   - Start with small bug fixes
   - Ask questions in PR comments

## 🆘 Getting Help

- **Documentation:** Check `docs/` folder
- **GitHub Issues:** Search existing issues
- **Team:** Contact via (add your team communication method)
- **Expo Docs:** [docs.expo.dev](https://docs.expo.dev)

## ✅ Setup Checklist

- [ ] Node.js v20+ installed
- [ ] Bun installed
- [ ] Repository cloned
- [ ] Dependencies installed (`bun install`)
- [ ] `.env` file created and configured
- [ ] Supabase database set up
- [ ] Development server starts without errors
- [ ] Web preview works
- [ ] Mobile preview works (optional)
- [ ] Can sign up/login
- [ ] VS Code extensions installed (optional)

## 🎉 You're Ready!

Once all checklist items are complete, you're ready to start developing!

Start by:
1. Creating a feature branch
2. Making a small change
3. Testing it
4. Creating a Pull Request

Welcome to the team! 🚀
