import React, { useState, useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useBackend } from "@/hooks/useBackend";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Clock, User, Heart, Share2, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import ReactMarkdown from "react-markdown";
import { motion } from "framer-motion";
import { createPageUrl } from "@/utils";

export default function BlogPostDetail() {
  const base44 = useBackend();
  const location = useLocation();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLiked, setIsLiked] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    loadPost();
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

  const loadPost = async () => {
    const urlParams = new URLSearchParams(location.search);
    const postId = urlParams.get("id");
    
    if (postId) {
      try {
        const posts = await base44.entities.BlogPost.filter({ id: postId });
        if (posts.length > 0) {
          const foundPost = posts[0];
          setPost(foundPost);
          
          // Increment views
          await base44.entities.BlogPost.update(postId, {
            views: (foundPost.views || 0) + 1
          });
        }
      } catch (error) {
        console.error("Error loading blog post:", error);
      }
    }
    setIsLoading(false);
  };

  const handleLike = async () => {
    if (!user) {
      alert("Please log in to like posts");
      return;
    }
    
    try {
      const userIdentifier = user.wallet_address || user.email;
      const likes = post.likes || [];
      const newLikes = isLiked
        ? likes.filter(l => l !== userIdentifier)
        : [...likes, userIdentifier];
      
      await base44.entities.BlogPost.update(post.id, { likes: newLikes });
      setIsLiked(!isLiked);
      setPost({ ...post, likes: newLikes });
    } catch (error) {
      console.error("Error liking post:", error);
    }
  };

  const handleShare = () => {
    const url = window.location.href;
    if (navigator.share) {
      navigator.share({
        title: post.title,
        text: post.excerpt,
        url: url,
      });
    } else {
      navigator.clipboard.writeText(url);
      alert("Link copied to clipboard!");
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin theme-text" />
      </div>
    );
  }

  if (!post) {
    return (
      <div className="min-h-screen theme-bg flex items-center justify-center">
        <div className="text-center">
          <p className="theme-text-secondary text-lg mb-4">Blog post not found</p>
          <Button onClick={() => navigate(createPageUrl("Blog"))} className="gradient-primary">
            Back to Blog
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen theme-bg py-12 px-4 md:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Back Button */}
        <Button
          variant="ghost"
          onClick={() => navigate(createPageUrl("Blog"))}
          className="mb-6 theme-text-secondary hover:theme-text"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Blog
        </Button>

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <Badge className="bg-purple-500 mb-4">{post.category}</Badge>
          
          <h1 className="text-4xl md:text-5xl font-bold theme-text mb-6">
            {post.title}
          </h1>

          {/* Meta */}
          <div className="flex flex-wrap items-center gap-4 theme-text-secondary text-sm mb-8 pb-8 border-b border-white/10">
            <div className="flex items-center gap-2">
              <User className="w-4 h-4" />
              <span>{post.author_name || "BloomFeed Team"}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4" />
              <span>{post.read_time}</span>
            </div>
            <span>•</span>
            <span>{formatDistanceToNow(new Date(post.created_date), { addSuffix: true })}</span>
            <span>•</span>
            <span>{post.views || 0} views</span>
          </div>

          {/* Featured Image */}
          {post.image && (
            <div className="relative aspect-video rounded-2xl overflow-hidden mb-8">
              <img
                src={post.image}
                alt={post.title}
                className="w-full h-full object-cover"
              />
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex items-center gap-3 mb-8">
            <Button
              variant="outline"
              onClick={handleLike}
              className="border-white/20 theme-text hover:bg-white/5"
            >
              <Heart className={`w-5 h-5 mr-2 ${isLiked ? "fill-pink-500 text-pink-500" : ""}`} />
              {post.likes?.length || 0}
            </Button>
            <Button
              variant="outline"
              onClick={handleShare}
              className="border-white/20 theme-text hover:bg-white/5"
            >
              <Share2 className="w-5 h-5 mr-2" />
              Share
            </Button>
          </div>

          {/* Content */}
          <article className="prose prose-invert prose-lg max-w-none">
            <ReactMarkdown
              className="theme-text leading-relaxed"
              components={{
                h1: ({node, ...props}) => <h1 className="text-3xl font-bold theme-text mb-4 mt-8" {...props} />,
                h2: ({node, ...props}) => <h2 className="text-2xl font-bold theme-text mb-3 mt-6" {...props} />,
                h3: ({node, ...props}) => <h3 className="text-xl font-bold theme-text mb-2 mt-4" {...props} />,
                p: ({node, ...props}) => <p className="theme-text-secondary mb-4 leading-relaxed" {...props} />,
                ul: ({node, ...props}) => <ul className="theme-text-secondary mb-4 ml-6 list-disc" {...props} />,
                ol: ({node, ...props}) => <ol className="theme-text-secondary mb-4 ml-6 list-decimal" {...props} />,
                li: ({node, ...props}) => <li className="mb-2" {...props} />,
                a: ({node, ...props}) => <a className="text-purple-400 hover:text-purple-300 underline" {...props} />,
                blockquote: ({node, ...props}) => (
                  <blockquote className="border-l-4 border-purple-500 pl-4 italic theme-text-secondary my-4" {...props} />
                ),
                code: ({node, inline, ...props}) => 
                  inline ? (
                    <code className="bg-white/5 px-2 py-1 rounded text-purple-400" {...props} />
                  ) : (
                    <code className="block bg-white/5 p-4 rounded-lg my-4 overflow-x-auto" {...props} />
                  ),
              }}
            >
              {post.content}
            </ReactMarkdown>
          </article>

          {/* Footer */}
          <div className="mt-12 pt-8 border-t border-white/10">
            <Button
              onClick={() => navigate(createPageUrl("Blog"))}
              className="gradient-primary"
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Read More Articles
            </Button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}