/**
 * Platform-specific map utilities
 * This file is used as a fallback - platform-specific files take precedence
 */

import { Platform } from 'react-native';

// Web fallback - exports null
export const MapView: any = null;
export const Marker: any = null;
export const Polyline: any = null;
export const PROVIDER_GOOGLE: any = null;

export const isMapAvailable = () => {
  return false;
};








