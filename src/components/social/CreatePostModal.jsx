import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBackend } from "@/hooks/useBackend";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Image as ImageIcon, Video, Upload, X, Sparkles, Camera } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import AIContentAssistant from "../ai/AIContentAssistant";
import VideoRecorder from "../video/VideoRecorder";

export default function CreatePostModal({ open, onClose, onSuccess }) {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [caption, setCaption] = useState("");
  const [hashtags, setHashtags] = useState("");
  const [mediaFile, setMediaFile] = useState(null);
  const [mediaPreview, setMediaPreview] = useState(null);
  const [mediaType, setMediaType] = useState("image");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [activeTab, setActiveTab] = useState("image");

  const queryClient = useQueryClient();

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

  const createPostMutation = useMutation({
    mutationFn: async (postData) => {
      setUploadProgress(10);
      
      let file_url = null;
      
      // Upload media only if provided
      if (mediaFile) {
        const result = await base44.integrations.Core.UploadFile({ file: mediaFile });
        file_url = result.file_url;
        setUploadProgress(50);
      } else {
        setUploadProgress(50);
      }
      
      // Create post - omit media_url if null
      const postPayload = {
        ...postData,
        media_type: file_url ? postData.media_type : 'text',
      };
      
      if (file_url) {
        postPayload.media_url = file_url;
      }
      
      const post = await base44.entities.Post.create(postPayload);

      setUploadProgress(100);
      return post;
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      
      // Add +2 $BLOOM reward for creating post
      try {
        const currentUser = await base44.auth.me();
        await base44.auth.updateMe({
          pending_bloom: (currentUser.pending_bloom || 0) + 2,
          total_earned: (currentUser.total_earned || 0) + 2,
        });
        console.log('✅ Rewarded 2 $BLOOM for creating post');
      } catch (rewardError) {
        console.error('Failed to add post reward:', rewardError);
      }
      
      handleClose();
      onSuccess?.();
      alert("✅ Post created successfully! +2 $BLOOM earned!");
    },
    onError: (error) => {
      console.error("Error creating post:", error);
      alert("Failed to create post. Please try again.");
      setUploadProgress(0);
    },
  });

  const handleMediaSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 50 * 1024 * 1024) {
        alert("File is too large. Maximum size is 50MB.");
        return;
      }

      let type = 'image';
      if (file.type.startsWith('video/')) {
        type = 'video';
      } else if (file.type.startsWith('audio/')) {
        type = 'audio';
      }
      
      setMediaType(type);
      setMediaFile(file);
      setMediaPreview(URL.createObjectURL(file));
    }
  };

  const handleVideoRecorded = (file) => {
    setMediaType('video');
    setMediaFile(file);
    setMediaPreview(URL.createObjectURL(file));
    setActiveTab("details");
  };

  const removeMedia = () => {
    setMediaFile(null);
    setMediaPreview(null);
    if (mediaPreview) {
      URL.revokeObjectURL(mediaPreview);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!caption.trim()) {
      alert("Please write something");
      return;
    }

    const hashtagsArray = hashtags
      .split(/[,\s#]+/)
      .filter(tag => tag.trim().length > 0)
      .map(tag => tag.trim());

    createPostMutation.mutate({
      creator: user.wallet_address || user.email,
      creator_name: user.full_name || "Anonymous",
      creator_avatar: user.avatar_url,
      media_type: mediaType,
      caption: caption,
      hashtags: hashtagsArray,
      likes: [],
      tips_received: 0,
      comments_count: 0,
      tagged_nft: null,
    });
  };

  const handleClose = () => {
    removeMedia();
    setCaption("");
    setHashtags("");
    setUploadProgress(0);
    setActiveTab("text");
    onClose();
  };

  const handleAIContent = (aiCaption, aiHashtags) => {
    if (aiCaption) setCaption(aiCaption);
    if (aiHashtags) setHashtags(aiHashtags);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Create New Post</DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-4 bg-white/5 border border-white/10">
            <TabsTrigger value="text" className="data-[state=active]:bg-purple-500">
              <Sparkles className="w-4 h-4 mr-2" />
              Text Only
            </TabsTrigger>
            <TabsTrigger value="image" className="data-[state=active]:bg-purple-500">
              <ImageIcon className="w-4 h-4 mr-2" />
              Image/Video
            </TabsTrigger>
            <TabsTrigger value="record" className="data-[state=active]:bg-purple-500">
              <Camera className="w-4 h-4 mr-2" />
              Record Video
            </TabsTrigger>
            <TabsTrigger 
              value="details" 
              className="data-[state=active]:bg-purple-500"
              disabled={!mediaFile && activeTab !== "text"}
            >
              Details
            </TabsTrigger>
          </TabsList>

          {/* Text Only Tab */}
          <TabsContent value="text" className="space-y-4">
            <div className="border-2 border-white/20 rounded-xl p-8 text-center bg-gradient-to-br from-purple-900/20 to-pink-900/20">
              <div className="w-16 h-16 gradient-primary rounded-full flex items-center justify-center mb-4 mx-auto">
                <Sparkles className="w-8 h-8 text-white" />
              </div>
              <p className="text-white font-semibold mb-2">
                Share Your Thoughts
              </p>
              <p className="text-sm text-gray-400 mb-4">
                Create a text-only post without media
              </p>
              <Button
                onClick={() => setActiveTab("details")}
                className="gradient-primary"
              >
                Write Post
              </Button>
            </div>
          </TabsContent>

          {/* Upload Tab */}
          <TabsContent value="image" className="space-y-4">
            <div className="border-2 border-dashed border-white/20 rounded-xl p-8 text-center">
              <Input
                type="file"
                accept="image/*,video/*,audio/*"
                onChange={handleMediaSelect}
                className="hidden"
                id="media-upload"
              />
              <label htmlFor="media-upload" className="cursor-pointer">
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  className="flex flex-col items-center"
                >
                  <div className="w-16 h-16 gradient-primary rounded-full flex items-center justify-center mb-4">
                    <Upload className="w-8 h-8 text-white" />
                  </div>
                  <p className="text-white font-semibold mb-2">
                    Click to upload photo or video
                  </p>
                  <p className="text-sm text-gray-400">
                    Supports: JPG, PNG, GIF, MP4, WebM, MP3, WAV (max. 50MB)
                  </p>
                </motion.div>
              </label>
            </div>

            {mediaPreview && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative rounded-xl overflow-hidden"
              >
                {mediaType === 'video' ? (
                  <video
                    src={mediaPreview}
                    controls
                    playsInline
                    className="w-full max-h-96 object-contain bg-black"
                  />
                ) : mediaType === 'audio' ? (
                  <div className="w-full p-8 bg-gradient-to-br from-purple-900/50 to-pink-900/50 flex items-center justify-center">
                    <audio
                      src={mediaPreview}
                      controls
                      className="w-full"
                    />
                  </div>
                ) : (
                  <img
                    src={mediaPreview}
                    alt="Preview"
                    className="w-full max-h-96 object-contain bg-black"
                  />
                )}
                <Button
                  onClick={removeMedia}
                  variant="destructive"
                  size="icon"
                  className="absolute top-2 right-2"
                >
                  <X className="w-4 h-4" />
                </Button>
              </motion.div>
            )}

            {mediaFile && (
              <Button
                onClick={() => setActiveTab("details")}
                className="w-full gradient-primary"
              >
                Continue to Details
              </Button>
            )}
          </TabsContent>

          {/* Record Tab */}
          <TabsContent value="record">
            <VideoRecorder 
              onVideoReady={handleVideoRecorded}
              maxDuration={60}
            />
          </TabsContent>

          {/* Details Tab */}
          <TabsContent value="details">
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className={`grid ${mediaPreview ? 'md:grid-cols-2' : 'grid-cols-1 max-w-2xl mx-auto'} gap-6`}>
                {/* Media Preview */}
                {mediaPreview && (
                  <div>
                    <div className="rounded-xl overflow-hidden sticky top-0">
                      {mediaType === 'video' ? (
                        <video
                          src={mediaPreview}
                          controls
                          playsInline
                          className="w-full object-contain bg-black"
                        />
                      ) : mediaType === 'audio' ? (
                        <div className="w-full p-8 bg-gradient-to-br from-purple-900/50 to-pink-900/50 rounded-xl flex items-center justify-center">
                          <audio
                            src={mediaPreview}
                            controls
                            className="w-full"
                          />
                        </div>
                      ) : (
                        <img
                          src={mediaPreview}
                          alt="Preview"
                          className="w-full object-contain bg-black rounded-xl"
                        />
                      )}
                    </div>
                  </div>
                )}

                {/* Form Fields */}
                <div className="space-y-4">
                  <div>
                    <Label className="text-white mb-2 block">Caption *</Label>
                    <Textarea
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      placeholder="Write a caption..."
                      className="bg-white/5 border-white/10 text-white resize-none h-32"
                      required
                    />
                  </div>

                  <div>
                    <Label className="text-white mb-2 block">Hashtags</Label>
                    <Input
                      value={hashtags}
                      onChange={(e) => setHashtags(e.target.value)}
                      placeholder="#art #nft #creative (comma or space separated)"
                      className="bg-white/5 border-white/10 text-white"
                    />
                    <p className="text-xs text-gray-400 mt-1">
                      Add hashtags to help people discover your post
                    </p>
                  </div>

                  {/* AI Assistant */}
                  <div className="border border-white/10 rounded-lg p-4 bg-white/5">
                    <div className="flex items-center gap-2 mb-3">
                      <Sparkles className="w-5 h-5 text-purple-500" />
                      <h3 className="font-semibold text-white">AI Caption Generator</h3>
                    </div>
                    <AIContentAssistant
                      onContentGenerated={handleAIContent}
                      contentType="post"
                      compact={true}
                    />
                  </div>

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    disabled={createPostMutation.isPending}
                    className="w-full gradient-primary py-6 text-lg"
                  >
                    {createPostMutation.isPending ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Posting... {uploadProgress}%
                      </>
                    ) : (
                      <>
                        <Upload className="w-5 h-5 mr-2" />
                        Share Post
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </form>
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}