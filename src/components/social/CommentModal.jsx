import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Avatar } from "@/components/ui/avatar";
import { Heart, Send, Loader2 } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { motion } from "framer-motion";
import { EmailNotifications } from "@/components/utils/emailNotifications";

export default function CommentModal({ open, onClose, post, isReel = false, onSuccess }) {
  const base44 = useBackend();
  const [newComment, setNewComment] = useState("");
  const [replyingTo, setReplyingTo] = useState(null);
  const [showReplies, setShowReplies] = useState({});
  const [user, setUser] = useState(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    loadUser();
  }, []);

  const loadUser = async () => {
    try {
      const isAuth = await base44.auth.isAuthenticated();
      if (!isAuth) return;
      try {
        const currentUser = await base44.auth.me();
        setUser(currentUser);
      } catch (e) {
        console.log("Could not load user for comments");
        setUser(null);
      }
    } catch (error) {
      console.log("User not authenticated");
    }
  };

  const { data: allComments, isLoading } = useQuery({
    queryKey: ['comments', post?.id],
    queryFn: () => base44.entities.Comment.filter({ post_id: post.id }, "-created_date"),
    enabled: !!post?.id,
    initialData: [],
  });

  // Separate top-level comments and replies
  const comments = allComments.filter(c => !c.parent_comment_id);
  const getReplies = (commentId) => allComments.filter(c => c.parent_comment_id === commentId);

  const addCommentMutation = useMutation({
    mutationFn: async (commentData) => {
      const comment = await base44.entities.Comment.create(commentData);
      
      // If it's a reply, update parent comment's reply count
      if (commentData.parent_comment_id) {
        const parentComment = allComments.find(c => c.id === commentData.parent_comment_id);
        await base44.entities.Comment.update(commentData.parent_comment_id, {
          replies_count: (parentComment.replies_count || 0) + 1
        });
      }
      
      // Update comment count on post/reel (only for top-level comments)
      if (!commentData.parent_comment_id) {
        const entityType = isReel ? 'Reel' : 'Post';
        await base44.entities[entityType].update(post.id, {
          comments_count: (post.comments_count || 0) + 1
        });
      }

      // Create notification for post owner (if not commenting on own post)
      if (user && post.creator !== (user.wallet_address || user.email)) {
        await base44.entities.Notification.create({
          user_address: post.creator,
          type: 'comment',
          title: 'New Comment',
          message: `${user.full_name || 'Someone'} commented: "${commentData.content.substring(0, 50)}${commentData.content.length > 50 ? '...' : ''}"`,
          from_user: user.wallet_address || user.email,
          from_user_name: user.full_name,
          from_user_avatar: user.avatar_url,
          action_url: isReel ? `/reels?id=${post.id}` : `/post/${post.id}`,
          metadata: { post_id: post.id, comment_id: comment.id },
        });

        // Skip email notification to avoid User.filter permission error
      }

      return comment;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', post?.id] });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      queryClient.invalidateQueries({ queryKey: ['reels'] });
      setNewComment("");
      setReplyingTo(null);
      onSuccess?.();
    },
  });

  const likeCommentMutation = useMutation({
    mutationFn: async (commentId) => {
      const comment = comments.find(c => c.id === commentId);
      const likes = comment.likes || [];
      const userIdentifier = user.wallet_address || user.email;
      const newLikes = likes.includes(userIdentifier)
        ? likes.filter(l => l !== userIdentifier)
        : [...likes, userIdentifier];
      
      return base44.entities.Comment.update(commentId, { likes: newLikes });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['comments', post?.id] });
    },
  });

  const handleSubmitComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !user) return;

    addCommentMutation.mutate({
      post_id: post.id,
      parent_comment_id: replyingTo?.id || null,
      author: user.wallet_address || user.email,
      author_name: user.full_name || "Anonymous",
      author_avatar: user.avatar_url,
      content: newComment,
      likes: [],
    });
  };

  const toggleReplies = (commentId) => {
    setShowReplies(prev => ({ ...prev, [commentId]: !prev[commentId] }));
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-2xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Comments</DialogTitle>
        </DialogHeader>

        {/* Comments List */}
        <div className="flex-1 overflow-y-auto space-y-4 py-4">
          {isLoading ? (
            <div className="text-center py-8">
              <Loader2 className="w-8 h-8 animate-spin mx-auto text-purple-500" />
            </div>
          ) : comments.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-400">No comments yet. Be the first to comment!</p>
            </div>
          ) : (
            comments.map((comment) => {
              const replies = getReplies(comment.id);
              return (
                <motion.div
                  key={comment.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-2"
                >
                  <div className="flex gap-3">
                    {comment.author_avatar ? (
                      <img 
                        src={comment.author_avatar} 
                        alt={comment.author_name}
                        className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                      />
                    ) : (
                      <div className="w-10 h-10 gradient-secondary rounded-full flex-shrink-0" />
                    )}
                    
                    <div className="flex-1">
                      <div className="bg-white/5 rounded-lg p-3">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-semibold text-white">{comment.author_name}</span>
                          <span className="text-xs text-gray-500">
                            {formatDistanceToNow(new Date(comment.created_date), { addSuffix: true })}
                          </span>
                        </div>
                        <p className="text-gray-300">{comment.content}</p>
                      </div>
                      
                      <div className="flex items-center gap-4 mt-2">
                        <Button
                          variant="ghost"
                          onClick={() => likeCommentMutation.mutate(comment.id)}
                          className="h-auto p-0 hover:bg-transparent flex items-center gap-1 text-sm text-gray-400 hover:text-pink-500 transition-colors"
                        >
                          <Heart 
                            className={`w-4 h-4 ${
                              comment.likes?.includes(user?.wallet_address || user?.email) 
                                ? "fill-pink-500 text-pink-500" 
                                : ""
                            }`}
                          />
                          <span>{comment.likes?.length || 0}</span>
                        </Button>
                        
                        <Button
                          variant="ghost"
                          onClick={() => setReplyingTo(comment)}
                          className="h-auto p-0 hover:bg-transparent text-sm text-gray-400 hover:text-white transition-colors font-semibold"
                        >
                          Reply
                        </Button>
                        
                        {(comment.replies_count > 0 || replies.length > 0) && (
                          <Button
                            variant="ghost"
                            onClick={() => toggleReplies(comment.id)}
                            className="h-auto p-0 hover:bg-transparent text-sm text-purple-400 hover:text-purple-300 transition-colors font-semibold"
                          >
                            {showReplies[comment.id] ? 'Hide' : 'View'} {replies.length} {replies.length === 1 ? 'reply' : 'replies'}
                          </Button>
                        )}
                      </div>
                      
                      {/* Nested Replies */}
                      {showReplies[comment.id] && replies.length > 0 && (
                        <div className="ml-8 mt-3 space-y-3">
                          {replies.map((reply) => (
                            <motion.div
                              key={reply.id}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              className="flex gap-3"
                            >
                              {reply.author_avatar ? (
                                <img 
                                  src={reply.author_avatar} 
                                  alt={reply.author_name}
                                  className="w-8 h-8 rounded-full object-cover flex-shrink-0"
                                />
                              ) : (
                                <div className="w-8 h-8 gradient-secondary rounded-full flex-shrink-0" />
                              )}
                              
                              <div className="flex-1">
                                <div className="bg-white/5 rounded-lg p-3">
                                  <div className="flex items-center gap-2 mb-1">
                                    <span className="font-semibold text-white text-sm">{reply.author_name}</span>
                                    <span className="text-xs text-gray-500">
                                      {formatDistanceToNow(new Date(reply.created_date), { addSuffix: true })}
                                    </span>
                                  </div>
                                  <p className="text-gray-300 text-sm">{reply.content}</p>
                                </div>
                                
                                <Button
                                  variant="ghost"
                                  onClick={() => likeCommentMutation.mutate(reply.id)}
                                  className="h-auto p-0 hover:bg-transparent flex items-center gap-1 mt-2 text-sm text-gray-400 hover:text-pink-500 transition-colors"
                                >
                                  <Heart 
                                    className={`w-3 h-3 ${
                                      reply.likes?.includes(user?.wallet_address || user?.email) 
                                        ? "fill-pink-500 text-pink-500" 
                                        : ""
                                    }`}
                                  />
                                  <span>{reply.likes?.length || 0}</span>
                                </Button>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>

        {/* Add Comment Form */}
        {user ? (
          <form onSubmit={handleSubmitComment} className="border-t border-white/10 pt-4">
            {replyingTo && (
              <div className="mb-3 flex items-center justify-between bg-purple-500/10 border border-purple-500/30 rounded-lg p-2">
                <span className="text-sm text-purple-300">
                  Replying to <span className="font-semibold">{replyingTo.author_name}</span>
                </span>
                <Button
                  variant="ghost"
                  type="button"
                  onClick={() => setReplyingTo(null)}
                  className="h-auto p-0 hover:bg-transparent text-purple-400 hover:text-purple-300"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            )}
            <div className="flex gap-3">
              {user.avatar_url ? (
                <img 
                  src={user.avatar_url} 
                  alt={user.full_name}
                  className="w-10 h-10 rounded-full object-cover flex-shrink-0"
                />
              ) : (
                <div className="w-10 h-10 gradient-secondary rounded-full flex-shrink-0" />
              )}
              
              <div className="flex-1">
                <Textarea
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  placeholder={replyingTo ? `Reply to ${replyingTo.author_name}...` : "Write a comment..."}
                  className="bg-white/5 border-white/10 text-white resize-none"
                  rows={2}
                />
                <div className="flex justify-end gap-2 mt-2">
                  {replyingTo && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setReplyingTo(null)}
                      className="border-white/20"
                    >
                      Cancel
                    </Button>
                  )}
                  <Button
                    type="submit"
                    disabled={!newComment.trim() || addCommentMutation.isPending}
                    className="gradient-primary"
                  >
                    {addCommentMutation.isPending ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Posting...
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4 mr-2" />
                        {replyingTo ? 'Post Reply' : 'Post Comment'}
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </form>
        ) : (
          <div className="border-t border-white/10 pt-4 text-center">
            <p className="text-gray-400">Please log in to comment</p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}