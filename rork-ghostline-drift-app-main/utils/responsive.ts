/**
 * Responsive Design Utilities
 * Provides responsive sizing and scaling for all device sizes (iOS & Android)
 */

import { Dimensions, Platform, PixelRatio } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

// Design dimensions (based on iPhone 14 Pro - 393x852)
const DESIGN_WIDTH = 393;
const DESIGN_HEIGHT = 852;

// Scale factor based on screen width
const scale = SCREEN_WIDTH / DESIGN_WIDTH;
const verticalScale = SCREEN_HEIGHT / DESIGN_HEIGHT;

// Moderate scale for font sizes (less aggressive scaling)
const moderateScale = (size: number, factor: number = 0.5) => {
  return size + (scale - 1) * factor * size;
};

/**
 * Scale a size based on screen width
 */
export const scaleSize = (size: number): number => {
  return Math.round(size * scale);
};

/**
 * Scale a size based on screen height
 */
export const scaleVertical = (size: number): number => {
  return Math.round(size * verticalScale);
};

/**
 * Scale font size (moderate scaling to prevent text from being too large/small)
 */
export const scaleFont = (size: number): number => {
  return moderateScale(size);
};

/**
 * Get responsive width percentage
 */
export const wp = (percentage: number): number => {
  return (SCREEN_WIDTH * percentage) / 100;
};

/**
 * Get responsive height percentage
 */
export const hp = (percentage: number): number => {
  return (SCREEN_HEIGHT * percentage) / 100;
};

/**
 * Get screen dimensions
 */
export const getScreenDimensions = () => {
  return {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT,
    scale,
    verticalScale,
  };
};

/**
 * Check if device is small (iPhone SE, etc.)
 */
export const isSmallDevice = (): boolean => {
  return SCREEN_WIDTH < 375;
};

/**
 * Check if device is tablet
 */
export const isTablet = (): boolean => {
  return SCREEN_WIDTH >= 768;
};

/**
 * Check if device is large phone (iPhone Pro Max, etc.)
 */
export const isLargeDevice = (): boolean => {
  return SCREEN_WIDTH >= 428;
};

/**
 * Get responsive padding
 */
export const getResponsivePadding = (base: number = 24): number => {
  if (isSmallDevice()) {
    return base * 0.75; // 18px on small devices
  }
  if (isTablet()) {
    return base * 1.5; // 36px on tablets
  }
  return base;
};

/**
 * Get responsive margin
 */
export const getResponsiveMargin = (base: number = 16): number => {
  if (isSmallDevice()) {
    return base * 0.75;
  }
  if (isTablet()) {
    return base * 1.5;
  }
  return base;
};

/**
 * Get responsive font size
 */
export const getResponsiveFontSize = (base: number): number => {
  if (isSmallDevice()) {
    return scaleFont(base * 0.9);
  }
  if (isTablet()) {
    return scaleFont(base * 1.2);
  }
  return scaleFont(base);
};

/**
 * Get card width for grid layouts (2 columns)
 * @param padding - Horizontal padding (will be doubled for both sides)
 * @param gap - Gap between cards
 * @param screenWidth - Optional screen width, defaults to current screen width
 */
export const getCardWidth = (padding: number = 24, gap: number = 16, screenWidth?: number): number => {
  const width = screenWidth || SCREEN_WIDTH;
  const totalPadding = padding * 2;
  const totalGap = gap;
  const availableWidth = width - totalPadding - totalGap;
  return Math.floor(availableWidth / 2);
};

/**
 * Get card width for grid layouts (3 columns)
 */
export const getCardWidth3Col = (padding: number = 24, gap: number = 16): number => {
  const totalPadding = padding * 2;
  const totalGap = gap * 2;
  const availableWidth = SCREEN_WIDTH - totalPadding - totalGap;
  return Math.floor(availableWidth / 3);
};

/**
 * Platform-specific adjustments
 */
export const getPlatformValue = <T>(ios: T, android: T): T => {
  return Platform.OS === 'ios' ? ios : android;
};

/**
 * Get safe area aware dimensions
 */
export const getSafeAreaDimensions = (insets: { top: number; bottom: number }) => {
  return {
    width: SCREEN_WIDTH,
    height: SCREEN_HEIGHT - insets.top - insets.bottom,
    top: insets.top,
    bottom: insets.bottom,
  };
};

