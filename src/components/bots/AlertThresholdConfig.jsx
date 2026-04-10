import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Bell, DollarSign, TrendingDown, TrendingUp, Activity, Save, X } from "lucide-react";
import { Switch } from "@/components/ui/switch";

export default function AlertThresholdConfig({ thresholds, onSave, onClose }) {
  const [config, setConfig] = useState(thresholds || {
    plLoss: { enabled: true, value: -50 },
    plProfit: { enabled: true, value: 100 },
    tradeCount: { enabled: false, value: 10 },
    winRate: { enabled: true, value: 40 },
    drawdown: { enabled: true, value: 20 },
    budgetUsage: { enabled: false, value: 80 },
  });

  const handleToggle = (key) => {
    setConfig(prev => ({
      ...prev,
      [key]: { ...prev[key], enabled: !prev[key].enabled }
    }));
  };

  const handleValueChange = (key, value) => {
    setConfig(prev => ({
      ...prev,
      [key]: { ...prev[key], value: parseFloat(value) || 0 }
    }));
  };

  const handleSave = () => {
    onSave(config);
    onClose();
  };

  const thresholdItems = [
    { key: 'plLoss', label: 'P&L Loss Alert', icon: TrendingDown, iconColor: 'text-red-400', unit: '$', desc: 'Alert when loss exceeds' },
    { key: 'plProfit', label: 'P&L Profit Alert', icon: TrendingUp, iconColor: 'text-green-400', unit: '$', desc: 'Alert when profit exceeds' },
    { key: 'tradeCount', label: 'Trade Count Alert', icon: Activity, iconColor: 'text-blue-400', unit: '', desc: 'Alert after X trades' },
    { key: 'winRate', label: 'Low Win Rate Alert', icon: TrendingDown, iconColor: 'text-orange-400', unit: '%', desc: 'Alert when win rate drops below' },
    { key: 'drawdown', label: 'Max Drawdown Alert', icon: TrendingDown, iconColor: 'text-red-400', unit: '%', desc: 'Alert when drawdown exceeds' },
    { key: 'budgetUsage', label: 'Budget Usage Alert', icon: DollarSign, iconColor: 'text-yellow-400', unit: '%', desc: 'Alert when budget usage exceeds' },
  ];

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-lg">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              <Bell className="w-5 h-5 text-purple-400" />
              Configure Alert Thresholds
            </DialogTitle>
            <Button variant="ghost" size="icon" onClick={onClose}>
              <X className="w-5 h-5" />
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {thresholdItems.map((item) => (
            <div 
              key={item.key}
              className={`bg-white/5 border rounded-lg p-4 transition-all ${
                config[item.key].enabled ? 'border-purple-500/30' : 'border-white/10 opacity-60'
              }`}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <item.icon className={`w-5 h-5 ${item.iconColor}`} />
                  <div>
                    <p className="font-semibold theme-text text-sm">{item.label}</p>
                    <p className="text-xs theme-text-tertiary">{item.desc}</p>
                  </div>
                </div>
                <Switch
                  checked={config[item.key].enabled}
                  onCheckedChange={() => handleToggle(item.key)}
                />
              </div>
              {config[item.key].enabled && (
                <div className="flex items-center gap-2">
                  <Input
                    type="number"
                    value={config[item.key].value}
                    onChange={(e) => handleValueChange(item.key, e.target.value)}
                    className="bg-white/5 border-white/10 w-32"
                  />
                  <span className="text-sm theme-text-tertiary">{item.unit}</span>
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="flex gap-3 pt-4 border-t border-white/10">
          <Button onClick={onClose} variant="outline" className="flex-1">
            Cancel
          </Button>
          <Button onClick={handleSave} className="flex-1 gradient-primary">
            <Save className="w-4 h-4 mr-2" />
            Save Thresholds
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}