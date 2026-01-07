# Correct Installation Command

## ✅ Use the FULL flag name

The correct command is:

```bash
npm install react-native-maps@1.20.1 --legacy-peer-deps
```

**Important:** It's `--legacy-peer-deps` (with the `-peer-deps` part), NOT just `--legacy`

## 🔄 Alternative: Use --force

If `--legacy-peer-deps` still doesn't work, try:

```bash
npm install react-native-maps@1.20.1 --force
```

## 📝 Step-by-Step

1. Make sure you're in the project directory:
   ```
   C:\Users\bgriffin\Downloads\rork-ghostline-drift-app-main\rork-ghostline-drift-app-main
   ```

2. Run the command:
   ```bash
   npm install react-native-maps@1.20.1 --legacy-peer-deps
   ```

3. Wait for installation to complete

4. Restart Expo:
   ```bash
   npx expo start --clear
   ```

## ⚠️ Note

The warning about "Unknown cli config" means you used `--legacy` instead of `--legacy-peer-deps`. Make sure to use the full flag name.








