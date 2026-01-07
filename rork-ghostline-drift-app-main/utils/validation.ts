/**
 * Validation Utilities
 * Centralized validation functions for the app
 */

import { createLogger } from './logger';

const log = createLogger('Validation');

/**
 * Validation result
 */
export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Validate email format
 */
export function validateEmail(email: string): ValidationResult {
  if (!email || typeof email !== 'string') {
    return { isValid: false, error: 'Email is required' };
  }

  const trimmed = email.trim();
  if (trimmed.length === 0) {
    return { isValid: false, error: 'Email cannot be empty' };
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(trimmed)) {
    return { isValid: false, error: 'Invalid email format' };
  }

  if (trimmed.length > 255) {
    return { isValid: false, error: 'Email is too long (max 255 characters)' };
  }

  return { isValid: true };
}

/**
 * Validate password
 */
export function validatePassword(password: string, minLength: number = 6): ValidationResult {
  if (!password || typeof password !== 'string') {
    return { isValid: false, error: 'Password is required' };
  }

  if (password.length < minLength) {
    return { isValid: false, error: `Password must be at least ${minLength} characters` };
  }

  if (password.length > 128) {
    return { isValid: false, error: 'Password is too long (max 128 characters)' };
  }

  return { isValid: true };
}

/**
 * Validate username
 */
export function validateUsername(username: string): ValidationResult {
  if (!username || typeof username !== 'string') {
    return { isValid: false, error: 'Username is required' };
  }

  const trimmed = username.trim();
  if (trimmed.length === 0) {
    return { isValid: false, error: 'Username cannot be empty' };
  }

  if (trimmed.length < 3) {
    return { isValid: false, error: 'Username must be at least 3 characters' };
  }

  if (trimmed.length > 30) {
    return { isValid: false, error: 'Username is too long (max 30 characters)' };
  }

  // Allow alphanumeric, underscore, hyphen
  const usernameRegex = /^[a-zA-Z0-9_-]+$/;
  if (!usernameRegex.test(trimmed)) {
    return { isValid: false, error: 'Username can only contain letters, numbers, underscores, and hyphens' };
  }

  return { isValid: true };
}

/**
 * Validate required string
 */
export function validateRequired(value: any, fieldName: string): ValidationResult {
  if (value === null || value === undefined) {
    return { isValid: false, error: `${fieldName} is required` };
  }

  if (typeof value === 'string' && value.trim().length === 0) {
    return { isValid: false, error: `${fieldName} cannot be empty` };
  }

  return { isValid: true };
}

/**
 * Validate string length
 */
export function validateStringLength(
  value: string,
  minLength: number,
  maxLength: number,
  fieldName: string
): ValidationResult {
  if (typeof value !== 'string') {
    return { isValid: false, error: `${fieldName} must be a string` };
  }

  const trimmed = value.trim();
  if (trimmed.length < minLength) {
    return { isValid: false, error: `${fieldName} must be at least ${minLength} characters` };
  }

  if (trimmed.length > maxLength) {
    return { isValid: false, error: `${fieldName} is too long (max ${maxLength} characters)` };
  }

  return { isValid: true };
}

/**
 * Validate number range
 */
export function validateNumberRange(
  value: number,
  min: number,
  max: number,
  fieldName: string
): ValidationResult {
  if (typeof value !== 'number' || isNaN(value)) {
    return { isValid: false, error: `${fieldName} must be a number` };
  }

  if (value < min) {
    return { isValid: false, error: `${fieldName} must be at least ${min}` };
  }

  if (value > max) {
    return { isValid: false, error: `${fieldName} must be at most ${max}` };
  }

  return { isValid: true };
}

/**
 * Validate positive integer
 */
export function validatePositiveInteger(value: number, fieldName: string): ValidationResult {
  if (typeof value !== 'number' || isNaN(value)) {
    return { isValid: false, error: `${fieldName} must be a number` };
  }

  if (!Number.isInteger(value)) {
    return { isValid: false, error: `${fieldName} must be an integer` };
  }

  if (value <= 0) {
    return { isValid: false, error: `${fieldName} must be greater than 0` };
  }

  return { isValid: true };
}

/**
 * Validate UUID
 */
export function validateUUID(value: string, fieldName: string): ValidationResult {
  if (!value || typeof value !== 'string') {
    return { isValid: false, error: `${fieldName} is required` };
  }

  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(value)) {
    return { isValid: false, error: `${fieldName} must be a valid UUID` };
  }

  return { isValid: true };
}

/**
 * Validate car year
 */
export function validateCarYear(year: number | string): ValidationResult {
  if (year === null || year === undefined || year === '') {
    return { isValid: true }; // Year is optional
  }

  const yearNum = typeof year === 'string' ? parseInt(year, 10) : year;
  
  if (isNaN(yearNum)) {
    return { isValid: false, error: 'Year must be a valid number' };
  }

  const currentYear = new Date().getFullYear();
  const minYear = 1900;
  const maxYear = currentYear + 1; // Allow next year for new models

  if (yearNum < minYear || yearNum > maxYear) {
    return { isValid: false, error: `Year must be between ${minYear} and ${maxYear}` };
  }

  return { isValid: true };
}

/**
 * Validate car make/model
 */
export function validateCarMakeModel(value: string, fieldName: string): ValidationResult {
  if (!value || typeof value !== 'string') {
    return { isValid: false, error: `${fieldName} is required` };
  }

  const trimmed = value.trim();
  if (trimmed.length === 0) {
    return { isValid: false, error: `${fieldName} cannot be empty` };
  }

  if (trimmed.length < 2) {
    return { isValid: false, error: `${fieldName} must be at least 2 characters` };
  }

  if (trimmed.length > 50) {
    return { isValid: false, error: `${fieldName} is too long (max 50 characters)` };
  }

  return { isValid: true };
}

/**
 * Validate status value
 */
export function validateStatus(status: string): ValidationResult {
  const validStatuses = ['drifting', 'event_selection'];
  if (!validStatuses.includes(status)) {
    return { isValid: false, error: `Status must be one of: ${validStatuses.join(', ')}` };
  }
  return { isValid: true };
}

/**
 * Validate battle type
 */
export function validateBattleType(type: string): ValidationResult {
  const validTypes = ['one_and_done', 'best_of_3'];
  if (!validTypes.includes(type)) {
    return { isValid: false, error: `Battle type must be one of: ${validTypes.join(', ')}` };
  }
  return { isValid: true };
}

/**
 * Validate leaderboard type
 */
export function validateLeaderboardType(type: string): ValidationResult {
  const validTypes = ['global', 'battle', 'tandem', 'team_tandem'];
  if (!validTypes.includes(type)) {
    return { isValid: false, error: `Leaderboard type must be one of: ${validTypes.join(', ')}` };
  }
  return { isValid: true };
}

/**
 * Validate scoring mode
 */
export function validateScoringMode(mode: string): ValidationResult {
  const validModes = ['solo', 'battle', 'tandem', 'online'];
  if (!validModes.includes(mode)) {
    return { isValid: false, error: `Scoring mode must be one of: ${validModes.join(', ')}` };
  }
  return { isValid: true };
}

/**
 * Validate score value
 */
export function validateScore(score: number, fieldName: string = 'Score'): ValidationResult {
  if (typeof score !== 'number' || isNaN(score)) {
    return { isValid: false, error: `${fieldName} must be a number` };
  }

  if (score < 0) {
    return { isValid: false, error: `${fieldName} cannot be negative` };
  }

  if (score > 1000000000) {
    return { isValid: false, error: `${fieldName} is too large (max 1,000,000,000)` };
  }

  return { isValid: true };
}

/**
 * Validate layout name
 */
export function validateLayoutName(name: string): ValidationResult {
  if (!name || typeof name !== 'string') {
    return { isValid: false, error: 'Layout name is required' };
  }

  const trimmed = name.trim();
  if (trimmed.length === 0) {
    return { isValid: false, error: 'Layout name cannot be empty' };
  }

  if (trimmed.length < 3) {
    return { isValid: false, error: 'Layout name must be at least 3 characters' };
  }

  if (trimmed.length > 100) {
    return { isValid: false, error: 'Layout name is too long (max 100 characters)' };
  }

  return { isValid: true };
}

/**
 * Validate image URI
 */
export function validateImageUri(uri: string): ValidationResult {
  if (!uri || typeof uri !== 'string') {
    return { isValid: false, error: 'Image URI is required' };
  }

  if (uri.trim().length === 0) {
    return { isValid: false, error: 'Image URI cannot be empty' };
  }

  // Basic URI validation
  try {
    new URL(uri);
  } catch {
    // If not a URL, check if it's a file path
    if (!uri.startsWith('file://') && !uri.startsWith('content://') && !uri.startsWith('ph://')) {
      return { isValid: false, error: 'Invalid image URI format' };
    }
  }

  return { isValid: true };
}

/**
 * Validate multiple validations (returns first error)
 */
export function validateAll(validations: ValidationResult[]): ValidationResult {
  for (const validation of validations) {
    if (!validation.isValid) {
      return validation;
    }
  }
  return { isValid: true };
}

/**
 * Validate and log
 */
export function validateAndLog(
  validation: ValidationResult,
  context: string
): boolean {
  if (!validation.isValid) {
    log.warn(`Validation failed: ${context}`, { error: validation.error });
    return false;
  }
  return true;
}








