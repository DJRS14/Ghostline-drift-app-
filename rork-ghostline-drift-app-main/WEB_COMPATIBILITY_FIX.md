# Web Compatibility Fix for react-native-maps

## 🔍 Problem
`react-native-maps` is a native-only module that doesn't work on web. When running on web, Metro bundler tries to resolve it and causes bundling errors.

## ✅ Solution Applied

**Platform-specific file extensions:**
- `utils/maps.ts` - Web fallback (exports null, no native imports)
- `utils/maps.native.ts` - Native implementation (loads react-native-maps)

Expo's Metro bundler automatically:
- Uses `maps.native.ts` on iOS/Android (loads react-native-maps)
- Uses `maps.ts` on web (no native imports, no bundling errors)

This prevents Metro from even trying to bundle react-native-maps on web.

## 📝 Changes Made

1. **Platform check before require:**
   ```typescript
   if (Platform.OS !== 'web') {
     try {
       const maps = require('react-native-maps');
       // ...
     }
   }
   ```

2. **Conditional MapView rendering:**
   ```typescript
   {MapView && Platform.OS !== 'web' ? (
     <MapView ... />
   ) : (
     <View>Placeholder map</View>
   )}
   ```

3. **Web-specific message:**
   - Shows "Interactive maps are not available on web" message
   - Directs users to use mobile app for full features

## 🎯 Result

- ✅ **Web:** Shows placeholder map (no errors)
- ✅ **iOS/Android:** Shows interactive map (full features)
- ✅ **No bundling errors** on web

## 📱 Testing

- **Web:** Run `npx expo start --web` - should work without errors
- **Mobile:** Run `npx expo start` and test on device - map should work

## ⚠️ Note

Site Lap map features are **designed for mobile use** where GPS and native maps are available. Web version shows a placeholder for reference only.

