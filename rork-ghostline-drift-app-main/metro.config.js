// Learn more https://docs.expo.dev/guides/customizing-metro

const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// Store original resolver
const defaultResolver = config.resolver.resolveRequest;

// Custom resolver to stub react-native-maps on web
config.resolver.resolveRequest = (context, realModuleName, platform, moduleName) => {
  // On web, return empty module for react-native-maps
  if (platform === 'web' && (realModuleName === 'react-native-maps' || moduleName === 'react-native-maps')) {
    return {
      type: 'empty',
    };
  }

  // Use default resolver for everything else
  if (defaultResolver) {
    try {
      return defaultResolver(context, realModuleName, platform, moduleName);
    } catch (e) {
      // Fall through to default
    }
  }

  // Fallback to default resolution
  return context.resolveRequest(context, realModuleName, platform);
};

module.exports = config;

