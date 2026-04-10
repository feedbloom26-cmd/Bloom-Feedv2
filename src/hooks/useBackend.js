import { useMemo } from 'react';
import { apiClient } from '@/api/apiClient';


export const backendProxy = {
  // --- MOCK DATABASE ENTITIES ---
  entities: new Proxy({}, {
    get: (obj, entityName) => new Proxy({}, {
      get: (obj, actionName) => async (payload = {}) => {
        console.log(`[MOCK API] ${entityName}.${actionName}`, payload);
        const stored = JSON.parse(localStorage.getItem(`mock_${entityName}`) || '[]');
        if (actionName === 'list') return stored;
        if (actionName === 'create') {
          const newItem = { id: Date.now().toString(), ...payload };
          localStorage.setItem(`mock_${entityName}`, JSON.stringify([...stored, newItem]));
          return newItem;
        }
        return stored;
      }
    })
  }),

  // --- MOCK AUTHENTICATION ---
  auth: {
    isAuthenticated: async () => {
      return localStorage.getItem('mock_session') === 'active';
    },
    me: async () => {
      if (localStorage.getItem('mock_session') !== 'active') return null;
      return {
        id: 'usr_mock_123',
        email: 'tester@bloomfeed.com',
        has_in_app_wallet: localStorage.getItem('mock_wallet_created') === 'true',
        wallet_address: localStorage.getItem('mock_wallet_address') || null,
        bloom_balance: 540.5,
        total_earned: 1200,
        pending_bloom: 15,
        display_name: "Bloom Tester"
      };
    },
    login: async (payload) => {
      console.log("[MOCK API] login", payload);
      localStorage.setItem('mock_session', 'active');
      return { success: true };
    },
    logout: async () => {
      localStorage.removeItem('mock_session');
      return { success: true };
    }
  },

  // --- MOCK INTEGRATIONS ---
  integrations: new Proxy({}, {
    get: (obj, integrationName) => new Proxy({}, {
      get: (obj, actionName) => async (payload = {}) => {
        console.log(`[MOCK API] integration ${integrationName}.${actionName}`, payload);
        return { success: true };
      }
    })
  }),

  // --- MOCK SERVERLESS FUNCTIONS ---
  functions: {
    invoke: async (name, payload = {}) => {
      console.log(`[MOCK API] function init: ${name}`, payload);

      if (name === 'debugWallet' && payload?.action === 'delete_all') {
        localStorage.removeItem('mock_wallet_created');
        localStorage.removeItem('mock_wallet_address');
        return { data: { success: true } };
      }
      
      if (name === 'getInAppWalletBalance') {
        const hasWallet = localStorage.getItem('mock_wallet_created') === 'true';
        return {
          data: {
            success: true,
            hasWallet: hasWallet,
            walletAddress: localStorage.getItem('mock_wallet_address'),
            solBalance: 1.5,
            bloomBalance: 540.5,
            isUnlocked: true
          }
        };
      }

      if (name === 'createInAppWallet') {
        localStorage.setItem('mock_wallet_created', 'true');
        const mockAddress = 'Mock' + Math.random().toString(36).substring(2, 10).toUpperCase() + 'SolanaBase';
        localStorage.setItem('mock_wallet_address', mockAddress);
        return { 
          data: { 
            success: true, 
            publicKey: mockAddress, 
            mnemonic: 'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about' 
          } 
        };
      }

      if (name === 'transferBloomTokens') {
        return {
          data: {
            success: true,
            signature: 'mock_tx_signature_123456789',
            explorer_url: 'https://solscan.io/'
          }
        };
      }

      // Default mock fallback
      return { data: { success: true, fallback: true } };
    }
  }
};

/**
 * Universal backend hook to replace `base44Client`.
 * Proxies all requests to standard Vercel API routes.
 */
export function useBackend() {
  return useMemo(() => backendProxy, []);
}
