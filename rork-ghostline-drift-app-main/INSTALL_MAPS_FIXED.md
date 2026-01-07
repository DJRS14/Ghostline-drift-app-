# Install react-native-maps - Fixed Instructions

## ✅ Solution for Peer Dependency Conflict

Run this command:

```bash
npm install react-native-maps@1.20.1 --legacy-peer-deps
```

The `--legacy-peer-deps` flag tells npm to ignore peer dependency conflicts, which is safe in this case since React Native Maps is compatible with your React version.

## 🔍 Why This Works

Your project has:
- `react@19.1.0`
- `@ai-sdk/react@2.0.113` which has strict React version requirements

The `--legacy-peer-deps` flag allows npm to install the package anyway, which is fine because:
- React Native Maps works with React 19.1.0
- The conflict is just a version check, not an actual incompatibility

## 📝 After Installation

1. **Restart your Expo server:**
   ```bash
   npx expo start --clear
   ```

2. **Verify installation:**
   - Check `package.json` - `react-native-maps` should be listed
   - The Site Lap map should now work interactively

## 🎯 Alternative: If you still get errors

If `--legacy-peer-deps` doesn't work, try:

```bash
npm install react-native-maps@1.20.1 --force
```

But `--legacy-peer-deps` is the safer option and should work.








