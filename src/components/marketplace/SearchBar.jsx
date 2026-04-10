import React, { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Search, X, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function SearchBar({ nfts, onSearch }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [showResults, setShowResults] = useState(false);

  useEffect(() => {
    if (query.length > 2) {
      const filtered = nfts.filter(
        (nft) =>
          nft.title.toLowerCase().includes(query.toLowerCase()) ||
          nft.collection?.toLowerCase().includes(query.toLowerCase()) ||
          nft.creator_name?.toLowerCase().includes(query.toLowerCase()) ||
          nft.description?.toLowerCase().includes(query.toLowerCase())
      );
      setResults(filtered.slice(0, 5));
      setShowResults(true);
    } else {
      setResults([]);
      setShowResults(false);
    }
  }, [query, nfts]);

  const handleClear = () => {
    setQuery("");
    setResults([]);
    setShowResults(false);
    onSearch?.("");
  };

  return (
    <div className="relative w-full max-w-2xl mx-auto">
      <div className="relative group">
        <div className="absolute inset-0 bg-gradient-to-r from-purple-500 via-pink-500 to-purple-500 rounded-full opacity-0 group-hover:opacity-20 blur-xl transition-opacity duration-300" />
        
        <div className="relative">
          <Search className="absolute left-5 top-1/2 transform -translate-y-1/2 w-5 h-5 text-purple-400" />
          <Input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              onSearch?.(e.target.value);
            }}
            placeholder="Search NFTs, collections, creators..."
            className="pl-14 pr-14 bg-white/5 border-2 border-white/10 hover:border-purple-500/50 focus:border-purple-500 text-white placeholder:text-gray-500 h-12 text-base rounded-full transition-all duration-300 shadow-lg hover:shadow-purple-500/20"
          />
          {query && (
            <Button
              variant="ghost"
              size="icon"
              onClick={handleClear}
              className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-white rounded-full h-8 w-8"
            >
              <X className="w-4 h-4" />
            </Button>
          )}
          
          {!query && (
            <Sparkles className="absolute right-5 top-1/2 transform -translate-y-1/2 w-4 h-4 text-purple-400 animate-pulse" />
          )}
        </div>
      </div>

      {/* Search Results Dropdown */}
      <AnimatePresence>
        {showResults && results.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-full mt-3 w-full glass-effect border border-white/10 rounded-2xl overflow-hidden z-50 shadow-2xl"
          >
            <div className="p-2">
              {results.map((nft) => (
                <Link
                  key={nft.id}
                  to={`${createPageUrl("NFTDetail")}?id=${nft.id}`}
                  onClick={() => setShowResults(false)}
                  className="flex items-center gap-3 p-3 hover:bg-white/5 transition-colors rounded-xl"
                >
                  <img
                    src={nft.image_url}
                    alt={nft.title}
                    className="w-12 h-12 rounded-lg object-cover"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-white truncate">{nft.title}</p>
                    <p className="text-sm text-gray-400 truncate">{nft.collection}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-purple-400 font-bold">{nft.price} SOL</p>
                    <p className="text-xs text-gray-500">~${(nft.price * 125).toFixed(0)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}