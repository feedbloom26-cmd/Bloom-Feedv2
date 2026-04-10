import React from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { X } from "lucide-react";

export default function TokenFilters({ filters, setFilters }) {
  const handleReset = () => {
    setFilters({
      minVolume: 0,
      maxPrice: null,
      minMarketCap: 0,
      categories: [],
    });
  };

  return (
    <div className="theme-card p-6 rounded-xl space-y-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-bold theme-text text-lg">Filters</h3>
        <Button variant="ghost" size="sm" onClick={handleReset}>
          <X className="w-4 h-4 mr-1" />
          Reset
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Min Volume */}
        <div>
          <Label className="theme-text-secondary mb-2 block">
            Min 24h Volume (USD)
          </Label>
          <Input
            type="number"
            value={filters.minVolume || ''}
            onChange={(e) => setFilters({ ...filters, minVolume: parseFloat(e.target.value) || 0 })}
            placeholder="e.g., 100000"
            className="theme-card border-white/10"
          />
        </div>

        {/* Max Price */}
        <div>
          <Label className="theme-text-secondary mb-2 block">
            Max Price (USD)
          </Label>
          <Input
            type="number"
            value={filters.maxPrice || ''}
            onChange={(e) => setFilters({ ...filters, maxPrice: parseFloat(e.target.value) || null })}
            placeholder="e.g., 100"
            className="theme-card border-white/10"
          />
        </div>

        {/* Min Market Cap */}
        <div>
          <Label className="theme-text-secondary mb-2 block">
            Min Market Cap (USD)
          </Label>
          <Input
            type="number"
            value={filters.minMarketCap || ''}
            onChange={(e) => setFilters({ ...filters, minMarketCap: parseFloat(e.target.value) || 0 })}
            placeholder="e.g., 1000000"
            className="theme-card border-white/10"
          />
        </div>
      </div>

      {/* Quick Filters */}
      <div>
        <Label className="theme-text-secondary mb-2 block">Quick Filters</Label>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={filters.minVolume >= 100000 ? "default" : "outline"}
            size="sm"
            onClick={() => setFilters({ ...filters, minVolume: 100000 })}
          >
            High Volume ($100K+)
          </Button>
          <Button
            variant={filters.maxPrice <= 1 ? "default" : "outline"}
            size="sm"
            onClick={() => setFilters({ ...filters, maxPrice: 1 })}
          >
            Under $1
          </Button>
          <Button
            variant={filters.minMarketCap >= 1000000 ? "default" : "outline"}
            size="sm"
            onClick={() => setFilters({ ...filters, minMarketCap: 1000000 })}
          >
            Large Cap ($1M+)
          </Button>
        </div>
      </div>
    </div>
  );
}