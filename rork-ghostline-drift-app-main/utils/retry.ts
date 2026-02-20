/**
 * Retry utility for network operations
 * Provides automatic retry with exponential backoff for failed network requests
 */

export interface RetryOptions {
  maxRetries?: number;
  initialDelay?: number;
  maxDelay?: number;
  backoffMultiplier?: number;
  retryCondition?: (error: any) => boolean;
}

const DEFAULT_OPTIONS: Required<RetryOptions> = {
  maxRetries: 3,
  initialDelay: 1000, // 1 second
  maxDelay: 10000, // 10 seconds
  backoffMultiplier: 2,
  retryCondition: (error: any) => {
    // Retry on network errors or 5xx server errors
    if (!error) return false;
    const message = error.message?.toLowerCase() || '';
    const status = error.status || error.statusCode;
    
    return (
      message.includes('network') ||
      message.includes('timeout') ||
      message.includes('fetch') ||
      (status >= 500 && status < 600) ||
      status === 429 // Too Many Requests
    );
  },
};

/**
 * Retry a function with exponential backoff
 * @param fn Function to retry
 * @param options Retry options
 * @returns Promise that resolves with the function result
 */
export async function retry<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  let lastError: any;
  let delay = opts.initialDelay;

  for (let attempt = 0; attempt <= opts.maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;

      // Check if we should retry
      if (attempt === opts.maxRetries || !opts.retryCondition(error)) {
        throw error;
      }

      // Wait before retrying (exponential backoff)
      if (attempt < opts.maxRetries) {
        await new Promise(resolve => setTimeout(resolve, delay));
        delay = Math.min(delay * opts.backoffMultiplier, opts.maxDelay);
      }
    }
  }

  throw lastError;
}

/**
 * Retry with custom delay function
 */
export async function retryWithDelay<T>(
  fn: () => Promise<T>,
  delays: number[]
): Promise<T> {
  let lastError: any;

  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;

      if (attempt === delays.length) {
        throw error;
      }

      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, delays[attempt]));
    }
  }

  throw lastError;
}

/**
 * Check if an error is a network error
 */
export function isNetworkError(error: any): boolean {
  if (!error) return false;
  
  const message = error.message?.toLowerCase() || '';
  const code = error.code?.toLowerCase() || '';
  
  return (
    message.includes('network') ||
    message.includes('timeout') ||
    message.includes('fetch') ||
    message.includes('connection') ||
    code === 'network_error' ||
    code === 'timeout' ||
    code === 'econnrefused'
  );
}

/**
 * Check if an error is retryable
 */
export function isRetryableError(error: any): boolean {
  if (!error) return false;
  
  // Network errors are always retryable
  if (isNetworkError(error)) return true;
  
  // 5xx server errors are retryable
  const status = error.status || error.statusCode;
  if (status >= 500 && status < 600) return true;
  
  // 429 Too Many Requests is retryable
  if (status === 429) return true;
  
  return false;
}

