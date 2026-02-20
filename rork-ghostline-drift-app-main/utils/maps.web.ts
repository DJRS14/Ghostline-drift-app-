/**
 * Web fallback for map utilities
 * This file is explicitly for web platform
 * Native platforms use maps.native.ts instead
 */

export const MapView: any = null;
export const Marker: any = null;
export const Polyline: any = null;
export const PROVIDER_GOOGLE: any = null;

export const isMapAvailable = () => {
  return false; // Maps not available on web
};








