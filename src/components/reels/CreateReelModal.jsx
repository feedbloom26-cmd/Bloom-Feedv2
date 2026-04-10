import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useBackend } from "@/hooks/useBackend";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Loader2, Upload, Video, Sparkles, Camera } from "lucide-react";
import { motion } from "framer-motion";
import AIContentAssistant from "../ai/AIContentAssistant";
import VideoRecorder from "../video/VideoRecorder";

export default function CreateReelModal({ open, onClose, onSuccess }) {
  const base44 = useBackend();
  const [user, setUser] = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const [videoPreview, setVideoPreview] = useState(null);
  const [caption, setCaption] = useState("");
  const [music, setMusic] = useState("");
  const [hashtags, setHashtags] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [activeTab, setActiveTab] = useState("upload");
  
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

  const createReelMutation = useMutation({
    mutationFn: async (reelData) => {
      // Upload video to storage
      setUploadProgress(10);
      const { file_url } = await base44.integrations.Core.UploadFile({ file: videoFile });
      
      setUploadProgress(50);
      
      // Create reel entity
      const reel = await base44.entities.Reel.create({
        ...reelData,
        video_url: file_url,
        thumbnail_url: file_url, // Can be improved with actual thumbnail
      });

      setUploadProgress(100);
      return reel;
    },
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['reels'] });
      
      // Add +3 $BLOOM reward for creating reel
      try {
        const currentUser = await base44.auth.me();
        await base44.auth.updateMe({
          pending_bloom: (currentUser.pending_bloom || 0) + 3,
          total_earned: (currentUser.total_earned || 0) + 3,
        });
        console.log('✅ Rewarded 3 $BLOOM for creating reel');
      } catch (rewardError) {
        console.error('Failed to add reel reward:', rewardError);
      }
      
      handleClose();
      onSuccess?.();
      alert("✅ Reel posted successfully! +3 $BLOOM earned!");
    },
    onError: (error) => {
      console.error("Error creating reel:", error);
      alert("Failed to post reel. Please try again.");
      setUploadProgress(0);
    },
  });

  const handleVideoSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 100 * 1024 * 1024) {
        alert("Video file is too large. Maximum size is 100MB.");
        return;
      }
      
      if (!file.type.startsWith('video/')) {
        alert("Please select a valid video file.");
        return;
      }

      setVideoFile(file);
      setVideoPreview(URL.createObjectURL(file));
    }
  };

  const handleVideoRecorded = (file) => {
    setVideoFile(file);
    setVideoPreview(URL.createObjectURL(file));
    setActiveTab("details");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!videoFile) {
      alert("Please select or record a video");
      return;
    }

    if (!caption.trim()) {
      alert("Please add a caption");
      return;
    }

    const hashtagsArray = hashtags
      .split(/[,\s#]+/)
      .filter(tag => tag.trim().length > 0)
      .map(tag => tag.trim());

    createReelMutation.mutate({
      creator: user.wallet_address || user.email,
      creator_name: user.full_name || "Anonymous",
      creator_avatar: user.avatar_url,
      caption: caption,
      music: music || null,
      hashtags: hashtagsArray,
      likes: [],
      views: 0,
      shares: 0,
      comments_count: 0,
      duration: 0,
    });
  };

  const handleClose = () => {
    setVideoFile(null);
    setVideoPreview(null);
    setCaption("");
    setMusic("");
    setHashtags("");
    setUploadProgress(0);
    setActiveTab("upload");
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
          <DialogTitle className="text-2xl font-bold flex items-center gap-2">
            <Video className="w-6 h-6 text-purple-500" />
            Create Reel
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid grid-cols-3 bg-white/5 border border-white/10">
            <TabsTrigger value="upload" className="data-[state=active]:bg-purple-500">
              <Upload className="w-4 h-4 mr-2" />
              Upload
            </TabsTrigger>
            <TabsTrigger value="record" className="data-[state=active]:bg-purple-500">
              <Camera className="w-4 h-4 mr-2" />
              Record
            </TabsTrigger>
            <TabsTrigger 
              value="details" 
              className="data-[state=active]:bg-purple-500"
              disabled={!videoFile}
            >
              Details
            </TabsTrigger>
          </TabsList>

          {/* Upload Tab */}
          <TabsContent value="upload" className="space-y-4">
            <div className="border-2 border-dashed border-white/20 rounded-xl p-8 text-center">
              <Input
                type="file"
                accept="video/*"
                onChange={handleVideoSelect}
                className="hidden"
                id="video-upload"
              />
              <label htmlFor="video-upload" className="cursor-pointer">
                <motion.div
                  whileHover={{ scale: 1.05 }}
                  className="flex flex-col items-center"
                >
                  <div className="w-16 h-16 gradient-primary rounded-full flex items-center justify-center mb-4">
                    <Upload className="w-8 h-8 text-white" />
                  </div>
                  <p className="text-white font-semibold mb-2">
                    Click to upload video
                  </p>
                  <p className="text-sm text-gray-400">
                    MP4, WebM, or MOV (max. 100MB)
                  </p>
                </motion.div>
              </label>
            </div>

            {videoPreview && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="relative aspect-[9/16] max-w-sm mx-auto rounded-xl overflow-hidden"
              >
                <video
                  src={videoPreview}
                  controls
                  playsInline
                  preload="auto"
                  className="w-full h-full object-cover"
                />
              </motion.div>
            )}

            {videoFile && (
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
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid md:grid-cols-2 gap-6">
                {/* Video Preview */}
                <div>
                  {videoPreview && (
                    <div className="aspect-[9/16] rounded-xl overflow-hidden sticky top-0">
                      <video
                        src={videoPreview}
                        controls
                        playsInline
                        preload="auto"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}
                </div>

                {/* Form Fields */}
                <div className="space-y-4">
                  <div>
                    <Label className="text-white mb-2 block">Caption *</Label>
                    <Textarea
                      value={caption}
                      onChange={(e) => setCaption(e.target.value)}
                      placeholder="Tell us about your reel..."
                      className="bg-white/5 border-white/10 text-white resize-none h-32"
                      required
                    />
                  </div>

                  <div>
                    <Label className="text-white mb-2 block">Music/Audio</Label>
                    <Input
                      value={music}
                      onChange={(e) => setMusic(e.target.value)}
                      placeholder="e.g., Original Audio, Song Name"
                      className="bg-white/5 border-white/10 text-white"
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
                      Add hashtags to help people discover your reel
                    </p>
                  </div>

                  {/* AI Assistant */}
                  <div className="border border-white/10 rounded-lg p-4 bg-white/5">
                    <div className="flex items-center gap-2 mb-3">
                      <Sparkles className="w-5 h-5 text-purple-500" />
                      <h3 className="font-semibold text-white">AI Assistant</h3>
                    </div>
                    <AIContentAssistant
                      onContentGenerated={handleAIContent}
                      contentType="reel"
                      compact={true}
                    />
                  </div>

                  {/* Submit Button */}
                  <Button
                    type="submit"
                    disabled={createReelMutation.isPending}
                    className="w-full gradient-primary py-6 text-lg"
                  >
                    {createReelMutation.isPending ? (
                      <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Uploading... {uploadProgress}%
                      </>
                    ) : (
                      <>
                        <Video className="w-5 h-5 mr-2" />
                        Post Reel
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