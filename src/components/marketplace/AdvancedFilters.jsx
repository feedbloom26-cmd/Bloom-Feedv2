import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { SlidersHorizontal, X, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function AdvancedFilters({ filters, setFilters, allTraits = [], onApply }) {
  const [localFilters, setLocalFilters] = useState(filters);

  const categories = [
    "all", "art", "photography", "gaming", "music", "collectibles", 
    "sports", "virtual_worlds", "trading_cards", "utility", "pfp"
  ];

  const blockchains = ["all", "Solana", "Ethereum", "Polygon"];
  const statuses = ["all", "listed", "auction", "sold"];
  const rarities = ["all", "common", "uncommon", "rare", "epic", "legendary"];

  const handleApply = () => {
    setFilters(localFilters);
    onApply?.();
  };

  const handleReset = () => {
    const resetFilters = {
      category: "all",
      blockchain: "all",
      status: "all",
      priceMin: 0,
      priceMax: 1000,
      verifiedOnly: false,
      hasOffers: false,
      rarity: "all",
      selectedTraits: [],
    };
    setLocalFilters(resetFilters);
    setFilters(resetFilters);
  };

  const handleTraitToggle = (traitType, value) => {
    const currentTraits = localFilters.selectedTraits || [];
    const traitExists = currentTraits.some(
      t => t.trait_type === traitType && t.value === value
    );

    let newTraits;
    if (traitExists) {
      newTraits = currentTraits.filter(
        t => !(t.trait_type === traitType && t.value === value)
      );
    } else {
      newTraits = [...currentTraits, { trait_type: traitType, value }];
    }

    setLocalFilters({ ...localFilters, selectedTraits: newTraits });
  };

  const isTraitSelected = (traitType, value) => {
    return (localFilters.selectedTraits || []).some(
      t => t.trait_type === traitType && t.value === value
    );
  };

  const activeFiltersCount = Object.entries(localFilters).filter(([key, value]) => {
    if (key === "category" || key === "blockchain" || key === "status" || key === "rarity") {
      return value !== "all";
    }
    if (key === "priceMin") return value > 0;
    if (key === "priceMax") return value < 1000;
    if (key === "verifiedOnly" || key === "hasOffers") return value === true;
    if (key === "selectedTraits") return Array.isArray(value) && value.length > 0;
    return false;
  }).length;

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" className="border-white/20 text-white relative h-10 w-auto px-3 shrink-0">
          <SlidersHorizontal className="w-4 h-4 mr-0 md:mr-2" />
          <span className="hidden md:inline">Advanced Filters</span>
          {activeFiltersCount > 0 && (
            <Badge className="absolute -top-2 -right-2 bg-purple-500 text-white h-5 w-5 p-0 flex items-center justify-center rounded-full">
              {activeFiltersCount}
            </Badge>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="bottom" className="bg-[#15161A] border-white/10 text-white overflow-y-auto w-full md:max-w-md mx-auto rounded-t-2xl h-[85vh] md:h-[80vh] flex flex-col p-4">
        <SheetHeader className="mb-0">
          <SheetTitle className="text-white text-xl flex items-center gap-2">
            <SlidersHorizontal className="w-5 h-5" />
            Advanced Filters
          </SheetTitle>
          <SheetDescription className="text-gray-400">
            Refine your NFT search with powerful filters
          </SheetDescription>
        </SheetHeader>

        <div className="space-y-6 mt-6">
          {/* Category */}
          <div>
            <Label className="text-white mb-2 block">Category</Label>
            <Select
              value={localFilters.category}
              onValueChange={(value) =>
                setLocalFilters({ ...localFilters, category: value })
              }
            >
              <SelectTrigger className="bg-white/5 border-white/10 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#15161A] border-white/10">
                {categories.map((cat) => (
                  <SelectItem key={cat} value={cat} className="text-white">
                    {cat.charAt(0).toUpperCase() + cat.slice(1).replace(/_/g, " ")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Price Range */}
          <div className="glass-effect rounded-lg p-4 space-y-3">
            <Label className="text-white block">
              Price Range (SOL)
            </Label>
            <div className="flex items-center gap-3">
              <div className="flex-1">
                <Label className="text-gray-400 text-xs mb-1 block">Min</Label>
                <Input
                  type="number"
                  value={localFilters.priceMin}
                  onChange={(e) =>
                    setLocalFilters({ ...localFilters, priceMin: Number(e.target.value) })
                  }
                  className="bg-white/5 border-white/10 text-white"
                  placeholder="0"
                />
              </div>
              <span className="text-gray-400 mt-5">-</span>
              <div className="flex-1">
                <Label className="text-gray-400 text-xs mb-1 block">Max</Label>
                <Input
                  type="number"
                  value={localFilters.priceMax}
                  onChange={(e) =>
                    setLocalFilters({ ...localFilters, priceMax: Number(e.target.value) })
                  }
                  className="bg-white/5 border-white/10 text-white"
                  placeholder="1000"
                />
              </div>
            </div>
          </div>

          {/* Rarity Filter */}
          <div>
            <Label className="text-white mb-2 block flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-yellow-500" />
              Rarity Tier
            </Label>
            <Select
              value={localFilters.rarity}
              onValueChange={(value) =>
                setLocalFilters({ ...localFilters, rarity: value })
              }
            >
              <SelectTrigger className="bg-white/5 border-white/10 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#15161A] border-white/10">
                {rarities.map((rarity) => (
                  <SelectItem key={rarity} value={rarity} className="text-white">
                    {rarity.charAt(0).toUpperCase() + rarity.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Traits Filter (Accordion) */}
          {allTraits && allTraits.length > 0 && (
            <div className="glass-effect rounded-lg p-4">
              <Label className="text-white mb-3 block">Filter by Traits</Label>
              <Accordion type="multiple" className="w-full">
                {allTraits.map((trait, index) => (
                  <AccordionItem key={index} value={`trait-${index}`} className="border-white/10">
                    <AccordionTrigger className="text-white hover:no-underline py-3">
                      <span className="text-sm">{trait.trait_type}</span>
                    </AccordionTrigger>
                    <AccordionContent className="space-y-2 pt-2">
                      {trait.values.map((value) => (
                        <div key={value} className="flex items-center space-x-2">
                          <Checkbox
                            id={`${trait.trait_type}-${value}`}
                            checked={isTraitSelected(trait.trait_type, value)}
                            onCheckedChange={() => handleTraitToggle(trait.trait_type, value)}
                            className="border-white/20"
                          />
                          <label
                            htmlFor={`${trait.trait_type}-${value}`}
                            className="text-sm text-gray-300 cursor-pointer flex-1"
                          >
                            {value}
                          </label>
                        </div>
                      ))}
                    </AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
              
              {localFilters.selectedTraits && localFilters.selectedTraits.length > 0 && (
                <div className="mt-3 pt-3 border-t border-white/10">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs text-gray-400">Selected Traits:</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setLocalFilters({ ...localFilters, selectedTraits: [] })}
                      className="text-xs text-red-400 hover:text-red-300 h-auto py-1"
                    >
                      Clear All
                    </Button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {localFilters.selectedTraits.map((trait, i) => (
                      <Badge key={i} variant="secondary" className="text-xs">
                        {trait.value}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Blockchain */}
          <div>
            <Label className="text-white mb-2 block">Blockchain</Label>
            <Select
              value={localFilters.blockchain}
              onValueChange={(value) =>
                setLocalFilters({ ...localFilters, blockchain: value })
              }
            >
              <SelectTrigger className="bg-white/5 border-white/10 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#15161A] border-white/10">
                {blockchains.map((chain) => (
                  <SelectItem key={chain} value={chain} className="text-white">
                    {chain.charAt(0).toUpperCase() + chain.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Status */}
          <div>
            <Label className="text-white mb-2 block">Status</Label>
            <Select
              value={localFilters.status}
              onValueChange={(value) =>
                setLocalFilters({ ...localFilters, status: value })
              }
            >
              <SelectTrigger className="bg-white/5 border-white/10 text-white">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-[#15161A] border-white/10">
                {statuses.map((status) => (
                  <SelectItem key={status} value={status} className="text-white">
                    {status.charAt(0).toUpperCase() + status.slice(1)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Verified Only */}
          <div className="flex items-center justify-between glass-effect rounded-lg p-4">
            <div>
              <Label className="text-white">Verified Only</Label>
              <p className="text-sm text-gray-400">Show only verified collections</p>
            </div>
            <Switch
              checked={localFilters.verifiedOnly}
              onCheckedChange={(checked) =>
                setLocalFilters({ ...localFilters, verifiedOnly: checked })
              }
            />
          </div>

          {/* Has Offers */}
          <div className="flex items-center justify-between glass-effect rounded-lg p-4">
            <div>
              <Label className="text-white">Has Offers</Label>
              <p className="text-sm text-gray-400">NFTs with active offers</p>
            </div>
            <Switch
              checked={localFilters.hasOffers}
              onCheckedChange={(checked) =>
                setLocalFilters({ ...localFilters, hasOffers: checked })
              }
            />
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-4 sticky bottom-0 bg-[#15161A] pb-4">
            <Button
              variant="outline"
              onClick={handleReset}
              className="flex-1 border-white/20 text-white"
            >
              <X className="w-4 h-4 mr-2" />
              Reset
            </Button>
            <Button onClick={handleApply} className="flex-1 gradient-primary">
              Apply Filters
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}