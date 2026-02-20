# How to Install react-native-maps

## 📍 Where to Run the Command

**Navigate to the project root directory:**
```
C:\Users\bgriffin\Downloads\rork-ghostline-drift-app-main\rork-ghostline-drift-app-main
```

This is the directory that contains:
- `package.json`
- `app/` folder
- `node_modules/` folder
- `expo-env.d.ts`

## 🚀 Installation Steps

### Option 1: Using Terminal/Command Prompt

1. **Open Terminal/Command Prompt** (or PowerShell)

2. **Navigate to the project directory:**
   ```bash
   cd "C:\Users\bgriffin\Downloads\rork-ghostline-drift-app-main\rork-ghostline-drift-app-main"
   ```

3. **Run the installation command:**
   
   **Option A: Use npm directly (Recommended if bun error occurs):**
   ```bash
   npm install react-native-maps@1.20.1
   ```
   
   **Option B: Use npx expo install (if bun is installed):**
   ```bash
   npx expo install react-native-maps
   ```

### Option 2: Using VS Code Terminal

1. **Open VS Code** in the project folder
2. **Open Terminal** (View → Terminal, or `` Ctrl+` ``)
3. **Run:**
   ```bash
   npx expo install react-native-maps
   ```

### Option 3: If npx is not found

If you get an error that `npx` is not recognized:

1. **Make sure Node.js is installed:**
   - Download from: https://nodejs.org/
   - Install the LTS version

2. **Restart your terminal** after installing Node.js

3. **Try again:**
   ```bash
   npx expo install react-native-maps
   ```

## ✅ Verification

After installation, you should see:
- `react-native-maps` added to `package.json` dependencies
- Package installed in `node_modules/`

## 📝 Note

The Site Lap feature will work **without** this package (shows a placeholder map), but the **interactive map features** require `react-native-maps` to be installed.

## 🔄 After Installation

1. **Restart your Expo development server:**
   ```bash
   npx expo start
   ```

2. **Clear cache if needed:**
   ```bash
   npx expo start --clear
   ```

## 🐛 Troubleshooting

**If you get permission errors:**
- Run terminal as Administrator (Windows)
- Or use: `npm install react-native-maps --legacy-peer-deps`

**If installation fails:**
- Make sure you're in the correct directory (the one with `package.json`)
- Check that Node.js and npm are installed: `node --version` and `npm --version`

