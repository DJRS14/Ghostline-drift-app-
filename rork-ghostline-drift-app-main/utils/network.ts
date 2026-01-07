import { useEffect, useState } from 'react';

// Simple network status hook - can be enhanced with expo-network later
export function useNetworkStatus() {
  const [isConnected, setIsConnected] = useState(true);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkNetworkStatus();
    const interval = setInterval(checkNetworkStatus, 5000); // Check every 5 seconds
    
    return () => clearInterval(interval);
  }, []);

  const checkNetworkStatus = async () => {
    try {
      // Simple fetch check - can be replaced with expo-network if installed
      const response = await fetch('https://www.google.com/favicon.ico', {
        method: 'HEAD',
        mode: 'no-cors',
        cache: 'no-cache',
      });
      setIsConnected(true);
      setIsLoading(false);
    } catch (error) {
      setIsConnected(false);
      setIsLoading(false);
    }
  };

  return { isConnected, isLoading };
}

