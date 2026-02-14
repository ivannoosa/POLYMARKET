import { useState, useEffect, useCallback, useRef } from 'react';

const WS_URL = process.env.REACT_APP_BACKEND_URL?.replace('https://', 'wss://').replace('http://', 'ws://') + '/ws/prices';

export const usePriceWebSocket = (marketIds = []) => {
  const [isConnected, setIsConnected] = useState(false);
  const [prices, setPrices] = useState({});
  const [lastUpdate, setLastUpdate] = useState(null);
  const wsRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const marketIdsRef = useRef(marketIds);

  // Update ref when marketIds change
  useEffect(() => {
    marketIdsRef.current = marketIds;
  }, [marketIds]);

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      return;
    }

    try {
      const ws = new WebSocket(WS_URL);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connected');
        setIsConnected(true);
        
        // Subscribe to markets
        if (marketIdsRef.current.length > 0) {
          ws.send(JSON.stringify({
            action: 'subscribe',
            market_ids: marketIdsRef.current
          }));
        }
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          
          if (data.type === 'price_update') {
            setPrices(prev => ({
              ...prev,
              [data.market_id]: {
                yes_price: data.yes_price,
                no_price: data.no_price,
                volume: data.volume,
                liquidity: data.liquidity,
                timestamp: data.timestamp
              }
            }));
            setLastUpdate(new Date(data.timestamp));
          } else if (data.type === 'summary_update') {
            setLastUpdate(new Date(data.timestamp));
          }
        } catch (err) {
          console.error('WebSocket message parse error:', err);
        }
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        setIsConnected(false);
        
        // Attempt reconnect after 5 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
        }, 5000);
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
      };
    } catch (err) {
      console.error('WebSocket connection error:', err);
    }
  }, []);

  const disconnect = useCallback(() => {
    if (reconnectTimeoutRef.current) {
      clearTimeout(reconnectTimeoutRef.current);
    }
    if (wsRef.current) {
      wsRef.current.close();
      wsRef.current = null;
    }
    setIsConnected(false);
  }, []);

  const subscribe = useCallback((newMarketIds) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        action: 'subscribe',
        market_ids: newMarketIds
      }));
    }
  }, []);

  const unsubscribe = useCallback((marketIdsToRemove) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        action: 'unsubscribe',
        market_ids: marketIdsToRemove
      }));
    }
  }, []);

  // Connect on mount
  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  // Subscribe to new markets when marketIds change
  useEffect(() => {
    if (isConnected && marketIds.length > 0) {
      subscribe(marketIds);
    }
  }, [isConnected, marketIds, subscribe]);

  return {
    isConnected,
    prices,
    lastUpdate,
    subscribe,
    unsubscribe,
    connect,
    disconnect
  };
};

export default usePriceWebSocket;
