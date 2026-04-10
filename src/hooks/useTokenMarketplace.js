import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/api/client";

export function useManualTokens() {
  return useQuery({
    queryKey: ['manual-tokens'],
    queryFn: async () => {
      try {
        const response = await apiClient('entities/Token/filter', {
          body: { status: 'approved' }
        });
        // Handle both possible wrapper scenarios
        return response?.data || response || [];
      } catch (err) {
        console.error("❌ Error fetching manual tokens:", err);
        return [];
      }
    },
    initialData: [],
  });
}

export function useDexTokens({ activeTab, searchQuery }) {
  return useQuery({
    queryKey: ['dex-tokens', activeTab, searchQuery],
    queryFn: async () => {
      try {
        console.log('🔄 Fetching tokens from DexScreener (via Vercel API)...');
        const response = await apiClient('functions/getDexScreenerTokens', {
          body: {
            limit: 1000,
            timeframe: activeTab,
            search: searchQuery,
            timestamp: Date.now() 
          }
        });
        
        const result = response?.data || response || {};
        if (result.success && result.tokens) {
          console.log(`✅ Fetched ${result.tokens.length} DexScreener tokens`);
          return result.tokens;
        }
        
        console.log('⚠️ No tokens returned from DexScreener');
        return [];
      } catch (err) {
        console.error("❌ Error fetching DEX tokens:", err);
        return [];
      }
    },
    refetchInterval: 10000,
    refetchOnWindowFocus: true,
    refetchOnMount: true,
    staleTime: 0,
    cacheTime: 30000,
    initialData: [],
  });
}
