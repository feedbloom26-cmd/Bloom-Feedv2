import React, { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { BookOpen, Clock, User, ArrowRight, Sparkles, Plus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { useBackend } from "@/hooks/useBackend";
import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";

import CreateBlogPostModal from "../components/blog/CreateBlogPostModal";

export default function Blog() {
  const base44 = useBackend();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [user, setUser] = useState(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  const categories = ["all", "NFTs", "Web3", "Tutorials", "Updates", "Community"];

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const currentUser = await base44.auth.me();
      setUser(currentUser);
    } catch (error) {
      console.error("Error loading user:", error);
    }
  };

  const { data: blogPosts, isLoading, refetch } = useQuery({
    queryKey: ['blog-posts'],
    queryFn: async () => {
      const posts = await base44.entities.BlogPost.filter({ published: true }, "-created_date");
      return posts;
    },
    initialData: [],
  });

  const filteredPosts = blogPosts.filter(post => {
    const matchesCategory = selectedCategory === "all" || post.category === selectedCategory;
    const matchesSearch = searchQuery.length < 2 || 
      post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      post.excerpt.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const featuredPost = filteredPosts.find(post => post.featured);
  const regularPosts = filteredPosts.filter(post => !post.featured);

  const isAdmin = user?.role === "admin";

  return (
    <div className="min-h-screen theme-bg py-12 px-4 md:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="w-16 h-16 gradient-primary rounded-2xl flex items-center justify-center mx-auto mb-6 glow-border">
            <BookOpen className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-4xl md:text-5xl font-bold theme-text mb-4 glow-text">
            BloomFeed Blog
          </h1>
          <p className="theme-text-secondary text-lg">
            News, tutorials, and insights from the BloomFeed community
          </p>
        </motion.div>

        {/* Create Post Button (Admin Only) */}
        {isAdmin && (
          <div className="flex justify-end mb-6">
            <Button onClick={() => setShowCreateModal(true)} className="gradient-primary">
              <Plus className="w-5 h-5 mr-2" />
              Create Blog Post
            </Button>
          </div>
        )}

        {/* Search Bar */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="max-w-2xl mx-auto mb-8"
        >
          <Input
            type="text"
            placeholder="Search articles..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-white/5 border-white/10 theme-text text-lg rounded-2xl h-12"
          />
        </motion.div>

        {/* Category Filter */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="flex flex-wrap justify-center gap-3 mb-12"
        >
          {categories.map((category) => (
            <Button
              key={category}
              variant={category === selectedCategory ? "default" : "outline"}
              onClick={() => setSelectedCategory(category)}
              className={category === selectedCategory ? "gradient-primary" : "border-white/20 theme-text hover:bg-white/5"}
            >
              {category}
            </Button>
          ))}
        </motion.div>

        {/* Featured Post */}
        {!searchQuery && selectedCategory === "all" && featuredPost && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mb-16"
          >
            <div className="flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-yellow-400" />
              <h2 className="text-2xl font-bold theme-text">Featured Article</h2>
            </div>
            <Link to={`${createPageUrl("BlogPostDetail")}?id=${featuredPost.id}`}>
              <Card className="glass-effect border-white/10 overflow-hidden group cursor-pointer hover:border-purple-500/50 transition-all">
                <div className="grid md:grid-cols-2 gap-0">
                  <div className="relative aspect-video md:aspect-auto overflow-hidden">
                    <img
                      src={featuredPost.image}
                      alt={featuredPost.title}
                      className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                    />
                    <Badge className="absolute top-4 left-4 bg-purple-500">
                      {featuredPost.category}
                    </Badge>
                  </div>
                  <div className="p-8 flex flex-col justify-center">
                    <h3 className="text-3xl font-bold theme-text mb-4 group-hover:text-purple-400 transition-colors">
                      {featuredPost.title}
                    </h3>
                    <p className="theme-text-secondary mb-6 line-clamp-3">
                      {featuredPost.excerpt}
                    </p>
                    <div className="flex items-center gap-4 text-sm theme-text-tertiary mb-6">
                      <span className="flex items-center gap-2">
                        <User className="w-4 h-4" />
                        {featuredPost.author_name}
                      </span>
                      <span className="flex items-center gap-2">
                        <Clock className="w-4 h-4" />
                        {featuredPost.read_time}
                      </span>
                    </div>
                    <Button className="gradient-primary w-fit">
                      Read Article
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                  </div>
                </div>
              </Card>
            </Link>
          </motion.div>
        )}

        {/* All Posts Grid */}
        <div>
          <h2 className="text-2xl font-bold theme-text mb-6">
            {searchQuery ? "Search Results" : selectedCategory === "all" ? "Latest Articles" : `${selectedCategory} Articles`}
          </h2>
          
          {isLoading ? (
            <div className="text-center py-20">
              <p className="theme-text-secondary">Loading articles...</p>
            </div>
          ) : regularPosts.length === 0 ? (
            <div className="text-center py-20">
              <p className="theme-text-secondary text-lg">
                {isAdmin ? "No articles yet. Create your first blog post!" : "No articles found"}
              </p>
              {isAdmin && (
                <Button onClick={() => setShowCreateModal(true)} className="gradient-primary mt-4">
                  <Plus className="w-5 h-5 mr-2" />
                  Create Blog Post
                </Button>
              )}
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {regularPosts.map((post, index) => (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 + index * 0.05 }}
                >
                  <Link to={`${createPageUrl("BlogPostDetail")}?id=${post.id}`}>
                    <Card className="glass-effect border-white/10 overflow-hidden group cursor-pointer hover:border-purple-500/50 transition-all h-full">
                      <div className="relative aspect-video overflow-hidden">
                        <img
                          src={post.image}
                          alt={post.title}
                          className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                        />
                        <Badge className="absolute top-3 left-3 bg-purple-500">
                          {post.category}
                        </Badge>
                      </div>
                      <CardContent className="p-6">
                        <h3 className="text-xl font-bold theme-text mb-3 group-hover:text-purple-400 transition-colors line-clamp-2">
                          {post.title}
                        </h3>
                        <p className="theme-text-secondary text-sm mb-4 line-clamp-3">
                          {post.excerpt}
                        </p>
                        <div className="flex items-center justify-between text-xs theme-text-tertiary mb-4">
                          <span className="flex items-center gap-1">
                            <User className="w-3 h-3" />
                            {post.author_name}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            {post.read_time}
                          </span>
                        </div>
                        <p className="text-xs theme-text-tertiary">
                          {formatDistanceToNow(new Date(post.created_date), { addSuffix: true })}
                        </p>
                      </CardContent>
                    </Card>
                  </Link>
                </motion.div>
              ))}
            </div>
          )}
        </div>

        {/* Newsletter Section */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-16 glass-effect rounded-2xl p-8 text-center"
        >
          <h2 className="text-2xl font-bold theme-text mb-4">Stay Updated</h2>
          <p className="theme-text-secondary mb-6 max-w-2xl mx-auto">
            Subscribe to our newsletter to get the latest articles, updates, and exclusive content delivered to your inbox.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
            <Input
              type="email"
              placeholder="Enter your email"
              className="bg-white/5 border-white/10 theme-text placeholder:text-gray-500 flex-1"
            />
            <Button className="gradient-primary whitespace-nowrap">
              Subscribe
            </Button>
          </div>
        </motion.div>
      </div>

      {/* Create Blog Post Modal */}
      <CreateBlogPostModal
        open={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onSuccess={refetch}
      />
    </div>
  );
}