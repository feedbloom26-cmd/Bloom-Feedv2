import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Filter,
  Settings2,
  Zap,
  Droplets,
  TrendingDown,
  Check,
  X,
  RotateCcw,
  ChevronDown,
  ChevronUp,
  Info
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const AVAILABLE_DEXS = [
  { id: 'jupiter', name: 'Jupiter', logo: '🪐', description: 'Best rates aggregator' },
  { id: 'raydium', name: 'Raydium', logo: '☀️', description: 'AMM & Concentrated Liquidity' },
  { id: 'orca', name: 'Orca', logo: '🐋', description: 'User-friendly DEX' },
  { id: 'meteora', name: 'Meteora', logo: '☄️', description: 'Dynamic AMM pools' },
  { id: 'phoenix', name: 'Phoenix', logo: '🔥', description: 'Order book DEX' },
  { id: 'lifinity', name: 'Lifinity', logo: '♾️', description: 'Proactive market maker' },
];

export default function DEXFilters({ filters, setFilters, onApply }) {
  const [isOpen, setIsOpen] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [localFilters, setLocalFilters] = useState(filters || {
    preferredDexs: [],
    excludedDexs: [],
    minLiquidity: 0,
    maxPriceImpact: 5,
    onlyDirectRoutes: false,
    prioritize: 'best_price', // 'best_price', 'lowest_fees', 'fastest'
  });

  const handleDexToggle = (dexId, type) => {
    setLocalFilters(prev => {
      const field = type === 'prefer' ? 'preferredDexs' : 'excludedDexs';
      const otherField = type === 'prefer' ? 'excludedDexs' : 'preferredDexs';
      
      const isInList = prev[field].includes(dexId);
      let updated = { ...prev };
      
      if (isInList) {
        updated[field] = prev[field].filter(id => id !== dexId);
      } else {
        updated[field] = [...prev[field], dexId];
        // Remove from other list if present
        updated[otherField] = prev[otherField].filter(id => id !== dexId);
      }
      
      return updated;
    });
  };

  const handleReset = () => {
    const defaultFilters = {
      preferredDexs: [],
      excludedDexs: [],
      minLiquidity: 0,
      maxPriceImpact: 5,
      onlyDirectRoutes: false,
      prioritize: 'best_price',
    };
    setLocalFilters(defaultFilters);
  };

  const handleApply = () => {
    setFilters(localFilters);
    if (onApply) onApply(localFilters);
    setIsOpen(false);
  };

  const activeFilterCount = 
    localFilters.preferredDexs.length + 
    localFilters.excludedDexs.length + 
    (localFilters.minLiquidity > 0 ? 1 : 0) +
    (localFilters.maxPriceImpact < 5 ? 1 : 0) +
    (localFilters.onlyDirectRoutes ? 1 : 0);

  const getDexStatus = (dexId) => {
    if (localFilters.preferredDexs.includes(dexId)) return 'preferred';
    if (localFilters.excludedDexs.includes(dexId)) return 'excluded';
    return 'neutral';
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          size="sm" 
          className="border-white/20 hover:bg-white/5 gap-2 text-white"
        >
          <Filter className="w-4 h-4" />
          DEX Filters
          {activeFilterCount > 0 && (
            <Badge className="bg-purple-500 text-white text-xs ml-1 px-1.5">
              {activeFilterCount}
            </Badge>
          )}
        </Button>
      </DialogTrigger>
      
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle className="flex items-center gap-2">
              <Settings2 className="w-5 h-5 text-purple-400" />
              DEX Routing Filters
            </DialogTitle>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={handleReset}
              className="text-gray-400 hover:text-white"
            >
              <RotateCcw className="w-4 h-4 mr-1" />
              Reset
            </Button>
          </div>
        </DialogHeader>

        <div className="space-y-6 py-4">
          {/* Quick Priority Selection */}
          <div>
            <label className="text-sm theme-text-secondary mb-3 block">Optimize For</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'best_price', label: 'Best Price', icon: '💰', desc: 'Maximum output' },
                { id: 'lowest_fees', label: 'Low Fees', icon: '🏷️', desc: 'Minimize costs' },
                { id: 'fastest', label: 'Speed', icon: '⚡', desc: 'Quick execution' },
              ].map((option) => (
                <Button variant="ghost"
                  key={option.id}
                  onClick={() => setLocalFilters(prev => ({ ...prev, prioritize: option.id }))}
                  className={`p-3 rounded-lg border text-center transition-all ${
                    localFilters.prioritize === option.id
                      ? 'bg-purple-500/20 border-purple-500 text-white'
                      : 'bg-white/5 border-white/10 hover:border-white/20 text-gray-300'
                  }`}
                >
                  <span className="text-xl mb-1 block">{option.icon}</span>
                  <p className="text-xs font-semibold">{option.label}</p>
                </Button>
              ))}
            </div>
          </div>

          {/* DEX Selection */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm theme-text-secondary">DEX Preferences</label>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="w-4 h-4 text-gray-500" />
                  </TooltipTrigger>
                  <TooltipContent className="bg-gray-800 border-gray-700 max-w-xs">
                    <p className="text-xs">
                      <span className="text-green-400">Preferred:</span> Routes through these DEXs will be prioritized<br/>
                      <span className="text-red-400">Excluded:</span> Routes through these DEXs will be avoided
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
            
            <div className="space-y-2">
              {AVAILABLE_DEXS.map((dex) => {
                const status = getDexStatus(dex.id);
                return (
                  <div 
                    key={dex.id}
                    className={`flex items-center justify-between p-3 rounded-lg border transition-all ${
                      status === 'preferred' ? 'bg-green-500/10 border-green-500/30' :
                      status === 'excluded' ? 'bg-red-500/10 border-red-500/30' :
                      'bg-white/5 border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-xl">{dex.logo}</span>
                      <div>
                        <p className="font-semibold text-sm">{dex.name}</p>
                        <p className="text-xs text-gray-500">{dex.description}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDexToggle(dex.id, 'prefer')}
                        className={`h-8 w-8 p-0 ${
                          status === 'preferred' 
                            ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30' 
                            : 'text-gray-500 hover:text-green-400 hover:bg-green-500/10'
                        }`}
                      >
                        <Check className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDexToggle(dex.id, 'exclude')}
                        className={`h-8 w-8 p-0 ${
                          status === 'excluded' 
                            ? 'bg-red-500/20 text-red-400 hover:bg-red-500/30' 
                            : 'text-gray-500 hover:text-red-400 hover:bg-red-500/10'
                        }`}
                      >
                        <X className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Advanced Filters Toggle */}
          <Button variant="ghost"
            onClick={() => setShowAdvanced(!showAdvanced)}
            className="w-full flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/10 hover:border-white/20 transition-all"
          >
            <span className="text-sm font-semibold">Advanced Filters</span>
            {showAdvanced ? (
              <ChevronUp className="w-4 h-4 text-gray-400" />
            ) : (
              <ChevronDown className="w-4 h-4 text-gray-400" />
            )}
          </Button>

          {/* Advanced Filters */}
          {showAdvanced && (
            <div className="space-y-5 pl-2 border-l-2 border-purple-500/30">
              {/* Minimum Liquidity */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm theme-text-secondary flex items-center gap-2">
                    <Droplets className="w-4 h-4 text-blue-400" />
                    Minimum Liquidity
                  </label>
                  <span className="text-sm font-mono text-purple-400">
                    ${localFilters.minLiquidity.toLocaleString()}
                  </span>
                </div>
                <Slider
                  value={[localFilters.minLiquidity]}
                  onValueChange={([value]) => setLocalFilters(prev => ({ ...prev, minLiquidity: value }))}
                  min={0}
                  max={1000000}
                  step={10000}
                  className="py-2"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>$0</span>
                  <span>$500K</span>
                  <span>$1M</span>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Only route through pools with at least this much liquidity
                </p>
              </div>

              {/* Maximum Price Impact */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-sm theme-text-secondary flex items-center gap-2">
                    <TrendingDown className="w-4 h-4 text-orange-400" />
                    Maximum Price Impact
                  </label>
                  <span className={`text-sm font-mono ${
                    localFilters.maxPriceImpact <= 1 ? 'text-green-400' :
                    localFilters.maxPriceImpact <= 3 ? 'text-yellow-400' :
                    'text-red-400'
                  }`}>
                    {localFilters.maxPriceImpact}%
                  </span>
                </div>
                <Slider
                  value={[localFilters.maxPriceImpact]}
                  onValueChange={([value]) => setLocalFilters(prev => ({ ...prev, maxPriceImpact: value }))}
                  min={0.1}
                  max={10}
                  step={0.1}
                  className="py-2"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>0.1%</span>
                  <span>5%</span>
                  <span>10%</span>
                </div>
                <p className="text-xs text-gray-500 mt-2">
                  Reject routes with price impact above this threshold
                </p>
              </div>

              {/* Direct Routes Only */}
              <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-yellow-400" />
                  <div>
                    <p className="text-sm font-semibold">Direct Routes Only</p>
                    <p className="text-xs text-gray-500">Skip multi-hop routing</p>
                  </div>
                </div>
                <Checkbox
                  checked={localFilters.onlyDirectRoutes}
                  onCheckedChange={(checked) => 
                    setLocalFilters(prev => ({ ...prev, onlyDirectRoutes: checked }))
                  }
                  className="border-purple-500 data-[state=checked]:bg-purple-500"
                />
              </div>
            </div>
          )}

          {/* Active Filters Summary */}
          {activeFilterCount > 0 && (
            <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-3">
              <p className="text-sm font-semibold text-purple-300 mb-2">Active Filters ({activeFilterCount})</p>
              <div className="flex flex-wrap gap-2">
                {localFilters.preferredDexs.map(dexId => {
                  const dex = AVAILABLE_DEXS.find(d => d.id === dexId);
                  return (
                    <Badge key={dexId} className="bg-green-500/20 text-green-300 text-xs">
                      ✓ {dex?.name}
                    </Badge>
                  );
                })}
                {localFilters.excludedDexs.map(dexId => {
                  const dex = AVAILABLE_DEXS.find(d => d.id === dexId);
                  return (
                    <Badge key={dexId} className="bg-red-500/20 text-red-300 text-xs">
                      ✗ {dex?.name}
                    </Badge>
                  );
                })}
                {localFilters.minLiquidity > 0 && (
                  <Badge className="bg-blue-500/20 text-blue-300 text-xs">
                    Min ${(localFilters.minLiquidity / 1000).toFixed(0)}K liq
                  </Badge>
                )}
                {localFilters.maxPriceImpact < 5 && (
                  <Badge className="bg-orange-500/20 text-orange-300 text-xs">
                    Max {localFilters.maxPriceImpact}% impact
                  </Badge>
                )}
                {localFilters.onlyDirectRoutes && (
                  <Badge className="bg-yellow-500/20 text-yellow-300 text-xs">
                    Direct only
                  </Badge>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-4 border-t border-white/10">
          <Button 
            variant="outline" 
            onClick={() => setIsOpen(false)}
            className="flex-1 border-white/20"
          >
            Cancel
          </Button>
          <Button 
            onClick={handleApply}
            className="flex-1 gradient-primary"
          >
            Apply Filters
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}