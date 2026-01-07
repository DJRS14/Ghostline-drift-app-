/**
 * Native-only map utilities
 * This file is only loaded on iOS/Android, not on web
 */

import { Platform } from 'react-native';

let MapView: any = null;
let Marker: any = null;
let Polyline: any = null;
let PROVIDER_GOOGLE: any = null;

try {
  const maps = require('react-native-maps');
  MapView = maps.default || maps.MapView;
  Marker = maps.Marker;
  Polyline = maps.Polyline;
  PROVIDER_GOOGLE = maps.PROVIDER_GOOGLE;
} catch (error) {
  console.warn('react-native-maps not available:', error);
}

export { MapView, Marker, Polyline, PROVIDER_GOOGLE };

export const isMapAvailable = () => {
  return MapView !== null;
};








