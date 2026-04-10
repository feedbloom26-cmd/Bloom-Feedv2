import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Shield, Target, Clock, X, CheckCircle, Loader2, TrendingUp, TrendingDown } from "lucide-react";
import { motion } from "framer-motion";

export default function ActiveAdvancedOrders({ userAddress }) {
  const base44 = useBackend();
  const queryClient = useQueryClient();

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['advanced-orders', userAddress],
    queryFn: async () => {
      if (!userAddress) return [];
      return await base44.entities.AdvancedOrder.filter({
        user_address: userAddress
      }, '-created_date');
    },
    enabled: !!userAddress,
    refetchInterval: 5000,
  });

  const cancelMutation = useMutation({
    mutationFn: async (orderId) => {
      await base44.entities.AdvancedOrder.update(orderId, { status: 'cancelled' });
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['advanced-orders']);
    }
  });

  const handleCancel = async (orderId) => {
    if (!confirm('Cancel this order?')) return;
    cancelMutation.mutate(orderId);
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending': return 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30';
      case 'triggered': return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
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

  const activeOrders = orders.filter(o => o.status === 'pending' || o.status === 'triggered');
  const completedOrders = orders.filter(o => o.status === 'executed' || o.status === 'cancelled' || o.status === 'expired');

  return (
    <div className="space-y-4">
      {/* Active Orders */}
      {activeOrders.length > 0 && (
        <div>
          <h3 className="text-lg font-bold theme-text mb-3 flex items-center gap-2">
            <Shield className="w-5 h-5" />
            Active Orders ({activeOrders.length})
          </h3>
          <div className="space-y-3">
            {activeOrders.map((order, index) => (
              <motion.div
                key={order.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className={`rounded-xl p-4 border ${
                  order.order_type === 'stop_loss' 
                    ? 'bg-red-500/5 border-red-500/20' 
                    : 'bg-green-500/5 border-green-500/20'
                }`}
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    {order.order_type === 'stop_loss' ? (
                      <Shield className="w-5 h-5 text-red-400" />
                    ) : (
                      <Target className="w-5 h-5 text-green-400" />
                    )}
                    <div>
                      <h4 className="font-bold theme-text">
                        {order.order_type === 'stop_loss' ? 'Stop-Loss' : 'Take-Profit'}
                      </h4>
                      <p className="text-sm theme-text-tertiary">
                        {order.from_amount} {order.from_token_symbol} → {order.to_token_symbol}
                      </p>
                    </div>
                  </div>
                  <Badge className={getStatusColor(order.status)}>
                    {order.status}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-3 text-sm mb-3">
                  <div>
                    <p className="theme-text-tertiary">Trigger Price</p>
                    <p className="font-bold theme-text flex items-center gap-1">
                      {order.trigger_condition === 'below' ? (
                        <TrendingDown className="w-3 h-3 text-red-400" />
                      ) : (
                        <TrendingUp className="w-3 h-3 text-green-400" />
                      )}
                      ${order.trigger_price.toFixed(6)}
                    </p>
                  </div>
                  <div>
                    <p className="theme-text-tertiary">Expected Output</p>
                    <p className="font-bold theme-text">{order.min_output_amount.toFixed(4)} {order.to_token_symbol}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs theme-text-tertiary mb-3">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    Expires: {new Date(order.expires_at).toLocaleDateString()}
                  </span>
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
                    <p className="text-sm theme-text flex items-center gap-2">
                      {order.order_type === 'stop_loss' ? (
                        <Shield className="w-3 h-3 text-red-400" />
                      ) : (
                        <Target className="w-3 h-3 text-green-400" />
                      )}
                      {order.from_amount} {order.from_token_symbol} → {order.to_token_symbol}
                    </p>
                    {order.status === 'executed' && (
                      <p className="text-xs text-green-400">
                        Executed at ${order.execution_price?.toFixed(6)}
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
          <Shield className="w-12 h-12 mx-auto theme-text-tertiary mb-3" />
          <p className="theme-text-secondary">No advanced orders yet</p>
          <p className="text-sm theme-text-tertiary">Create stop-loss or take-profit orders to protect your positions</p>
        </div>
      )}
    </div>
  );
}