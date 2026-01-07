/**
 * Layout storage service for track layouts
 * Layouts are saved per event and can be searched/selected
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '@/utils/supabase';
import { TrackConfig } from '@/utils/onlineScoring';
import { saveLayoutToCloud, getLayoutsFromCloud, likeLayoutCloud, searchLayoutsCloud } from '@/services/api';
import { createLogger } from '@/utils/logger';
import {
  validateLayoutName,
  validateUUID,
  validateStringLength,
} from '@/utils/validation';

const log = createLogger('LayoutStorage');

export interface Layout {
  id: string;
  name: string;
  eventId?: string;
  eventName?: string;
  trackConfig: TrackConfig;
  createdAt: string;
  updatedAt: string;
  likes?: number;
  createdBy?: string;
}

const LAYOUTS_STORAGE_KEY = '@ghostline_layouts';
const LAYOUTS_CACHE_KEY = '@ghostline_layouts_cache';

/**
 * Save layout locally and sync to cloud
 */
export async function saveLayoutLocal(layout: Layout): Promise<void> {
  log.info('Saving layout locally', { layoutId: layout.id, name: layout.name });

  // Validation
  if (!layout || typeof layout !== 'object') {
    log.error('Invalid layout: not an object');
    throw new Error('Layout must be an object');
  }

  const layoutIdValidation = validateUUID(layout.id, 'Layout ID');
  if (!layoutIdValidation.isValid) {
    const error = new Error(layoutIdValidation.error || 'Invalid layout ID');
    log.error('Invalid layout ID', error);
    throw error;
  }

  const nameValidation = validateLayoutName(layout.name);
  if (!nameValidation.isValid) {
    const error = new Error(nameValidation.error || 'Invalid layout name');
    log.error('Invalid layout name', error);
    throw error;
  }

  if (!layout.trackConfig || typeof layout.trackConfig !== 'object') {
    const error = new Error('Track config is required and must be an object');
    log.error('Invalid track config', error);
    throw error;
  }

  if (layout.eventId !== undefined && layout.eventId !== null) {
    const eventIdValidation = validateStringLength(layout.eventId, 1, 100, 'Event ID');
    if (!eventIdValidation.isValid) {
      const error = new Error(eventIdValidation.error || 'Invalid event ID');
      log.error('Invalid event ID', error);
      throw error;
    }
  }

  try {
    const layouts = await loadAllLayoutsLocal();
    const existingIndex = layouts.findIndex(l => l.id === layout.id);
    
    if (existingIndex >= 0) {
      layouts[existingIndex] = { ...layout, updatedAt: new Date().toISOString() };
    } else {
      layouts.push(layout);
    }
    
    await AsyncStorage.setItem(LAYOUTS_STORAGE_KEY, JSON.stringify(layouts));
    log.info('Layout saved locally', { layoutId: layout.id });
    
    // Also save to cloud
    try {
      await saveLayoutToCloud({
        id: layout.id,
        name: layout.name,
        eventId: layout.eventId,
        eventName: layout.eventName,
        trackConfig: layout.trackConfig,
      });
      log.info('Layout saved to cloud', { layoutId: layout.id });
    } catch (cloudError) {
      log.warn('Failed to save layout to cloud, but saved locally', { error: cloudError });
      // Continue - local save succeeded
    }
  } catch (error) {
    log.error('Failed to save layout locally', error as Error);
    throw error;
  }
}

/**
 * Load all layouts from local storage
 */
export async function loadAllLayoutsLocal(): Promise<Layout[]> {
  try {
    const data = await AsyncStorage.getItem(LAYOUTS_STORAGE_KEY);
    if (!data) return [];
    return JSON.parse(data);
  } catch (error) {
    console.error('Failed to load layouts:', error);
    return [];
  }
}

/**
 * Search layouts by name (local + cloud)
 */
export async function searchLayouts(query: string, eventId?: string): Promise<Layout[]> {
  // Validation
  if (query !== undefined && query !== null && typeof query === 'string') {
    const queryValidation = validateStringLength(query.trim(), 0, 100, 'Search query');
    if (!queryValidation.isValid) {
      log.warn('Invalid search query', { query, error: queryValidation.error });
      query = ''; // Use empty string for invalid query
    }
  }

  if (eventId !== undefined && eventId !== null && eventId.trim().length > 0) {
    const eventIdValidation = validateStringLength(eventId.trim(), 1, 100, 'Event ID');
    if (!eventIdValidation.isValid) {
      log.warn('Invalid event ID', { eventId, error: eventIdValidation.error });
      eventId = undefined; // Clear invalid eventId
    }
  }

  try {
    // Load from cloud first
    let cloudLayouts: Layout[] = [];
    try {
      // Use searchLayoutsCloud if query is provided, otherwise use getLayoutsFromCloud
      const cloud = query.trim() 
        ? await searchLayoutsCloud(query.trim(), eventId)
        : await getLayoutsFromCloud(eventId);
      cloudLayouts = cloud.map(l => ({
        id: l.id,
        name: l.name,
        eventId: l.eventId,
        eventName: l.eventName,
        trackConfig: l.trackConfig,
        createdAt: l.createdAt,
        updatedAt: l.updatedAt,
        likes: l.likes,
        createdBy: l.createdBy,
      }));
    } catch (cloudError) {
      console.error('Failed to load layouts from cloud:', cloudError);
    }
    
    // Also load local layouts
    const localLayouts = await loadAllLayoutsLocal();
    
    // Merge and deduplicate (cloud takes priority)
    const layoutMap = new Map<string, Layout>();
    localLayouts.forEach(l => layoutMap.set(l.id, l));
    cloudLayouts.forEach(l => layoutMap.set(l.id, l));
    
    const allLayouts = Array.from(layoutMap.values());
    
    // Filter by query
    const filtered = allLayouts.filter(layout => {
      const matchesQuery = layout.name.toLowerCase().includes(query.toLowerCase());
      const matchesEvent = !eventId || layout.eventId === eventId;
      return matchesQuery && matchesEvent;
    });
    
    // Sort by likes (descending) if available
    return filtered.sort((a, b) => (b.likes || 0) - (a.likes || 0));
  } catch (error) {
    console.error('Failed to search layouts:', error);
    return [];
  }
}

/**
 * Get layouts for current event (local + cloud)
 */
export async function getLayoutsForEvent(eventId?: string): Promise<Layout[]> {
  try {
    // Load from cloud first
    let cloudLayouts: Layout[] = [];
    try {
      const cloud = await getLayoutsFromCloud(eventId);
      cloudLayouts = cloud.map(l => ({
        id: l.id,
        name: l.name,
        eventId: l.eventId,
        eventName: l.eventName,
        trackConfig: l.trackConfig,
        createdAt: l.createdAt,
        updatedAt: l.updatedAt,
        likes: l.likes,
        createdBy: l.createdBy,
      }));
    } catch (cloudError) {
      console.error('Failed to load layouts from cloud:', cloudError);
    }
    
    // Also load local layouts
    const localLayouts = await loadAllLayoutsLocal();
    
    // Merge and deduplicate (cloud takes priority)
    const layoutMap = new Map<string, Layout>();
    localLayouts.forEach(l => layoutMap.set(l.id, l));
    cloudLayouts.forEach(l => layoutMap.set(l.id, l));
    
    const allLayouts = Array.from(layoutMap.values());
    
    if (!eventId) return allLayouts;
    return allLayouts.filter(l => l.eventId === eventId);
  } catch (error) {
    console.error('Failed to get layouts for event:', error);
    return [];
  }
}

/**
 * Delete layout
 */
export async function deleteLayout(layoutId: string): Promise<void> {
  try {
    const layouts = await loadAllLayoutsLocal();
    const filtered = layouts.filter(l => l.id !== layoutId);
    await AsyncStorage.setItem(LAYOUTS_STORAGE_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error('Failed to delete layout:', error);
    throw error;
  }
}

/**
 * Like a layout (increment likes count - local + cloud)
 */
export async function likeLayout(layoutId: string): Promise<void> {
  try {
    // Update local
    const layouts = await loadAllLayoutsLocal();
    const layout = layouts.find(l => l.id === layoutId);
    if (layout) {
      layout.likes = (layout.likes || 0) + 1;
      await AsyncStorage.setItem(LAYOUTS_STORAGE_KEY, JSON.stringify(layouts));
    }
    
    // Also update cloud
    try {
      await likeLayoutCloud(layoutId);
    } catch (cloudError) {
      console.error('Failed to like layout in cloud, but updated locally:', cloudError);
    }
  } catch (error) {
    console.error('Failed to like layout:', error);
  }
}



