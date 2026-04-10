import React from "react";
import { Button } from "@/components/ui/button";
import { Filter, TrendingUp, Clock, DollarSign, Grid3x3, List } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

export default function MarketplaceFilters({ 
  activeTab, 
  setActiveTab, 
  sortBy, 
  setSortBy,
  category,
  setCategory,
  viewMode,
  setViewMode 
}) {
  const categories = [
    "all",
    "art",
    "photography",
    "gaming",
    "music",
    "collectibles",
    "sports",
    "virtual_worlds",
    "trading_cards"
  ];

  return (
    <>
      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="shrink-0">
        <TabsList className="bg-white/5 border border-white/10 h-10 shrink-0 flex-nowrap w-auto">
          <TabsTrigger value="all" className="data-[state=active]:bg-purple-500 rounded-md">
            All
          </TabsTrigger>
          <TabsTrigger value="trending" className="data-[state=active]:bg-purple-500 rounded-md flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5" />
            Trending
          </TabsTrigger>
          <TabsTrigger value="new" className="data-[state=active]:bg-purple-500 rounded-md flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5" />
            New
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Category */}
      <div className="shrink-0">
        <Select value={category} onValueChange={setCategory}>
          <SelectTrigger className="w-[130px] md:w-[150px] bg-white/5 border-white/10 text-white h-10">
            <SelectValue placeholder="Category" />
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

      {/* Sort */}
      <div className="shrink-0">
        <Select value={sortBy} onValueChange={setSortBy}>
          <SelectTrigger className="w-[140px] md:w-[150px] bg-white/5 border-white/10 text-white h-10">
            <SelectValue placeholder="Sort by" />
          </SelectTrigger>
          <SelectContent className="bg-[#15161A] border-white/10">
            <SelectItem value="newest" className="text-white">Newest</SelectItem>
            <SelectItem value="oldest" className="text-white">Oldest</SelectItem>
            <SelectItem value="price_high" className="text-white">Highest Price</SelectItem>
            <SelectItem value="price_low" className="text-white">Lowest Price</SelectItem>
            <SelectItem value="recent" className="text-white">Recently Listed</SelectItem>
            <SelectItem value="popular" className="text-white">Most Popular</SelectItem>
            <SelectItem value="rarity" className="text-white">Rarity (Rare First)</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* View Mode */}
      <div className="shrink-0 flex items-center gap-0.5 bg-white/5 border border-white/10 rounded-lg p-0.5 h-10">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setViewMode("grid")}
          className={`h-8 w-8 rounded-md ${viewMode === "grid" ? "bg-purple-500" : ""}`}
        >
          <Grid3x3 className="w-4 h-4" />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setViewMode("list")}
          className={`h-8 w-8 rounded-md ${viewMode === "list" ? "bg-purple-500" : ""}`}
        >
          <List className="w-4 h-4" />
        </Button>
      </div>
    </>
  );
}