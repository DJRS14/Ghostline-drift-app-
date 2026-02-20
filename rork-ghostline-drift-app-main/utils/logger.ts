/**
 * Centralized Logging Utility
 * Provides consistent logging across all modules with different log levels
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LogEntry {
  timestamp: string;
  level: LogLevel;
  module: string;
  message: string;
  data?: any;
  error?: Error;
}

class Logger {
  private isDevelopment = __DEV__;
  private logHistory: LogEntry[] = [];
  private maxHistorySize = 100;

  /**
   * Log a message with context
   */
  private log(level: LogLevel, module: string, message: string, data?: any, error?: Error) {
    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      level,
      module,
      message,
      data,
      error,
    };

    // Add to history
    this.logHistory.push(entry);
    if (this.logHistory.length > this.maxHistorySize) {
      this.logHistory.shift();
    }

    // Format log message
    const timestamp = new Date().toLocaleTimeString();
    const prefix = `[${timestamp}] [${level.toUpperCase()}] [${module}]`;
    const logMessage = `${prefix} ${message}`;

    // Log to console based on level
    if (!this.isDevelopment && level === 'debug') {
      return; // Skip debug logs in production
    }

    switch (level) {
      case 'debug':
        console.log(logMessage, data || '');
        break;
      case 'info':
        console.log(logMessage, data || '');
        break;
      case 'warn':
        console.warn(logMessage, data || '');
        break;
      case 'error':
        console.error(logMessage, data || '', error || '');
        if (error) {
          console.error('Error stack:', error.stack);
        }
        break;
    }
  }

  /**
   * Create a module-specific logger
   */
  createModuleLogger(moduleName: string) {
    return {
      debug: (message: string, data?: any) => this.log('debug', moduleName, message, data),
      info: (message: string, data?: any) => this.log('info', moduleName, message, data),
      warn: (message: string, data?: any) => this.log('warn', moduleName, message, data),
      error: (message: string, error?: Error, data?: any) => this.log('error', moduleName, message, data, error),
    };
  }

  /**
   * Get log history (useful for debugging)
   */
  getHistory(level?: LogLevel): LogEntry[] {
    if (level) {
      return this.logHistory.filter(entry => entry.level === level);
    }
    return [...this.logHistory];
  }

  /**
   * Clear log history
   */
  clearHistory() {
    this.logHistory = [];
  }

  /**
   * Export logs as string (useful for sharing with support)
   */
  exportLogs(): string {
    return this.logHistory
      .map(entry => {
        const parts = [
          entry.timestamp,
          entry.level.toUpperCase(),
          entry.module,
          entry.message,
        ];
        if (entry.data) parts.push(JSON.stringify(entry.data));
        if (entry.error) parts.push(entry.error.stack || entry.error.message);
        return parts.join(' | ');
      })
      .join('\n');
  }
}

// Export singleton instance
export const logger = new Logger();

// Export convenience function to create module loggers
export function createLogger(moduleName: string) {
  return logger.createModuleLogger(moduleName);
}

// Export default logger for quick access
export default logger;








