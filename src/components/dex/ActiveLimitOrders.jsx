import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Target, Clock, X, CheckCircle, Loader2, ExternalLink } from "lucide-react";
import { motion } from "framer-motion";

export default function ActiveLimitOrders({ userAddress }) {
  const base44 = useBackend();
  const queryClient = useQueryClient();

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['limit-orders', userAddress],
    queryFn: async () => {
      if (!userAddress) return [];
      return await base44.entities.LimitOrder.filter({
        user_address: userAddress
      }, '-created_date');
    },
    enabled: !!userAddress,
    refetchInterval: 5000, // Real-time refresh every 5 seconds
  });

  const cancelMutation = useMutation({
    mutationFn: async (orderId) => {
      await base44.entities.LimitOrder.update(orderId, { status: 'cancelled' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['limit-orders']);
    }
  });

  const handleCancel = async (orderId) => {
    if (!confirm('Cancel this limit order?')) return;
    cancelMutation.mutate(orderId);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
      case 'executed': return 'bg-green-500/20 text-green-300 border-green-500/30';
      case 'cancelled': return 'bg-gray-500/20 text-gray-300 border-gray-500/30';
      case 'expired': return 'bg-red-500/20 text-red-300 border-red-500/30';
      default: return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
    }
  };

  if (isLoading) {
    return (
      <div className="text-center py-8">
        <Loader2 className="w-8 h-8 animate-spin mx-auto theme-text-tertiary" />
      </div>
    );
  }

  const activeOrders = orders.filter(o => o.status === 'pending');
  const completedOrders = orders.filter(o => o.status !== 'pending');

  return (
    <div className="space-y-4">
      {/* Active Orders */}
      {activeOrders.length > 0 && (
        <div>
          <h3 className="text-lg font-bold theme-text mb-3 flex items-center gap-2">
            <Target className="w-5 h-5" />
            Active Orders ({activeOrders.length})
          </h3>
          <div className="space-y-3">
            {activeOrders.map((order, index) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-white/5 rounded-xl p-4 border border-white/10"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h4 className="font-bold theme-text">
                      {order.from_amount} {order.from_token_symbol} → {order.to_token_symbol}
                    </h4>
                    <p className="text-sm theme-text-tertiary">
                      Target: {order.target_price.toFixed(6)} {order.to_token_symbol} per {order.from_token_symbol}
                    </p>
                  </div>
                  <Badge className={getStatusColor(order.status)}>
                    {order.status}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm mb-3">
                  <div>
                    <p className="theme-text-tertiary">Expected Output</p>
                    <p className="font-bold theme-text">{order.min_output_amount.toFixed(4)} {order.to_token_symbol}</p>
                  </div>
                  <div>
                    <p className="theme-text-tertiary">Expires</p>
                    <p className="font-bold theme-text flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {new Date(order.expires_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleCancel(order.id)}
                  disabled={cancelMutation.isPending}
                  className="w-full border-red-500/30 hover:bg-red-500/10 text-red-400"
                >
                  <X className="w-4 h-4 mr-2" />
                  Cancel Order
                </Button>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Completed Orders */}
      {completedOrders.length > 0 && (
        <div>
          <h3 className="text-lg font-bold theme-text mb-3">Order History</h3>
          <div className="space-y-2">
            {completedOrders.slice(0, 5).map((order) => (
              <div key={order.id} className="bg-white/5 rounded-lg p-3 border border-white/10">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="text-sm theme-text">
                      {order.from_amount} {order.from_token_symbol} → {order.to_token_symbol}
                    </p>
                    {order.status === 'executed' && (
                      <p className="text-xs text-green-400">
                        Executed at {order.execution_price?.toFixed(6)}
                      </p>
                    )}
                  </div>
                  <Badge className={getStatusColor(order.status)} size="sm">
                    {order.status === 'executed' && <CheckCircle className="w-3 h-3 mr-1" />}
                    {order.status}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {orders.length === 0 && (
        <div className="text-center py-8">
          <Target className="w-12 h-12 mx-auto theme-text-tertiary mb-3" />
          <p className="theme-text-secondary">No limit orders yet</p>
          <p className="text-sm theme-text-tertiary">Create your first limit order to get started</p>
        </div>
      )}
    </div>
  );
}