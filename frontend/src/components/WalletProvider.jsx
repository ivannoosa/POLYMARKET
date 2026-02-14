import React, { createContext, useContext, useState, useEffect } from 'react';

// Wallet Context for managing wallet connection
const WalletContext = createContext(null);

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (!context) {
    throw new Error('useWallet must be used within WalletProvider');
  }
  return context;
};

export const WalletProvider = ({ children }) => {
  const [address, setAddress] = useState(null);
  const [chainId, setChainId] = useState(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState(null);

  // Check if wallet is already connected on mount
  useEffect(() => {
    checkConnection();
  }, []);

  const checkConnection = async () => {
    if (typeof window.ethereum !== 'undefined') {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_accounts' });
        if (accounts.length > 0) {
          setAddress(accounts[0]);
          const chainId = await window.ethereum.request({ method: 'eth_chainId' });
          setChainId(parseInt(chainId, 16));
        }
      } catch (err) {
        console.error('Error checking connection:', err);
      }
    }
  };

  const connect = async (walletType = 'metamask') => {
    setIsConnecting(true);
    setError(null);

    try {
      if (walletType === 'metamask') {
        if (typeof window.ethereum === 'undefined') {
          throw new Error('MetaMask is not installed. Please install MetaMask to connect.');
        }

        // Request account access
        const accounts = await window.ethereum.request({
          method: 'eth_requestAccounts'
        });

        if (accounts.length > 0) {
          setAddress(accounts[0]);
          
          // Get chain ID
          const chainId = await window.ethereum.request({ method: 'eth_chainId' });
          setChainId(parseInt(chainId, 16));

          // Switch to Polygon if not already
          const polygonChainId = '0x89'; // 137 in hex
          if (chainId !== polygonChainId) {
            try {
              await window.ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: polygonChainId }]
              });
              setChainId(137);
            } catch (switchError) {
              // Chain not added, try to add it
              if (switchError.code === 4902) {
                await window.ethereum.request({
                  method: 'wallet_addEthereumChain',
                  params: [{
                    chainId: polygonChainId,
                    chainName: 'Polygon Mainnet',
                    nativeCurrency: { name: 'MATIC', symbol: 'MATIC', decimals: 18 },
                    rpcUrls: ['https://polygon-rpc.com'],
                    blockExplorerUrls: ['https://polygonscan.com']
                  }]
                });
                setChainId(137);
              }
            }
          }

          // Listen for account changes
          window.ethereum.on('accountsChanged', (accounts) => {
            if (accounts.length > 0) {
              setAddress(accounts[0]);
            } else {
              setAddress(null);
            }
          });

          // Listen for chain changes
          window.ethereum.on('chainChanged', (chainId) => {
            setChainId(parseInt(chainId, 16));
          });
        }
      }
    } catch (err) {
      console.error('Connection error:', err);
      setError(err.message);
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnect = () => {
    setAddress(null);
    setChainId(null);
    setError(null);
  };

  const formatAddress = (addr) => {
    if (!addr) return '';
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  const isPolygon = chainId === 137;

  return (
    <WalletContext.Provider value={{
      address,
      chainId,
      isConnecting,
      error,
      isConnected: !!address,
      isPolygon,
      connect,
      disconnect,
      formatAddress
    }}>
      {children}
    </WalletContext.Provider>
  );
};

export default WalletProvider;
