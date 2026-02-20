# Fix: 'bun' is not recognized error

## 🔍 Problem
Expo is trying to use `bun` package manager, but it's not installed on your system.

## ✅ Solution: Use npm instead

Since your project has `package-lock.json`, you can use npm directly:

### Quick Fix:
```bash
npm install react-native-maps@1.20.1
```

This will install the correct version for Expo SDK 54.0.0.

## 🔄 Alternative Solutions

### Option 1: Install bun (if you want to use it)
1. **Install bun:**
   - Windows: `powershell -c "irm bun.sh/install.ps1 | iex"`
   - Or download from: https://bun.sh/

2. **Then run:**
   ```bash
   npx expo install react-native-maps
   ```

### Option 2: Force npm usage
You can also set the package manager explicitly:
```bash
npm config set package-manager npm
npx expo install react-native-maps
```

## ✅ Recommended: Use npm with --legacy-peer-deps

If you get peer dependency conflicts, use:
```bash
npm install react-native-maps@1.20.1 --legacy-peer-deps
```

This bypasses peer dependency checks and will work with your current React version.

## 📝 After Installation

1. **Restart your Expo server:**
   ```bash
   npx expo start --clear
   ```

2. **The package will be added to `package.json` automatically**

