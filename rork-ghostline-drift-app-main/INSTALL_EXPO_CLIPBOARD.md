# Install expo-clipboard

## Issue
The `expo-clipboard` package is missing and causing a bundling error. Expo is trying to use `bun` which is not installed.

## Solution

**I've created a `.npmrc` file to force Expo to use npm instead of bun.**

### Manual Installation (Recommended)

Since Expo is trying to use bun (which isn't installed), manually install with npm:

```bash
npm install expo-clipboard@~8.0.8 --legacy-peer-deps
```

The `--legacy-peer-deps` flag is needed because of a peer dependency conflict with React versions.

### Alternative: If npm command doesn't work

If you get "npm is not recognized", you may need to:
1. Open a new terminal/PowerShell window
2. Navigate to the project directory
3. Run the install command again

Or use the full path to npm (usually in your Node.js installation directory).

## After Installation

1. **Restart the Metro bundler**:
   - Stop the current process (Ctrl+C)
   - Run `npm start` or `npx expo start` again

2. **Clear cache if needed**:
   ```bash
   npx expo start --clear
   ```

3. **For iOS specifically**:
   ```bash
   npx expo run:ios
   ```

## Verification

The package has been added to `package.json`. After running the install command, the error should be resolved.

## Note

The `expo-clipboard` package is used in:
- `app/invite-drivers.tsx` - For copying invite links to clipboard

---

**Status**: Package added to package.json, ready to install



