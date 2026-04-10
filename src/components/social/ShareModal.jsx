import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Check, Copy, Facebook, Twitter, Link as LinkIcon, MessageCircle } from "lucide-react";

export default function ShareModal({ open, onClose, post }) {
  const [copied, setCopied] = useState(false);

  const postUrl = `${window.location.origin}/post/${post?.id}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(postUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShareTwitter = () => {
    const text = `Check out this post on BloomFeed: ${post?.caption?.slice(0, 100)}...`;
    window.open(
      `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(postUrl)}`,
      '_blank'
    );
  };

  const handleShareFacebook = () => {
    window.open(
      `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(postUrl)}`,
      '_blank'
    );
  };

  const handleShareWhatsApp = () => {
    const text = `Check out this post on BloomFeed: ${postUrl}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(text)}`,
      '_blank'
    );
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'BloomFeed Post',
          text: post?.caption || 'Check out this post!',
          url: postUrl,
        });
      } catch (error) {
        console.log('Error sharing:', error);
      }
    } else {
      handleCopyLink();
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="bg-[#15161A] border-white/10 text-white">
        <DialogHeader>
          <DialogTitle className="text-2xl font-bold">Share Post</DialogTitle>
        </DialogHeader>

        <div className="space-y-3">
          {/* Copy Link */}
          <Button
            variant="outline"
            className="w-full justify-start border-white/20 hover:bg-white/5"
            onClick={handleCopyLink}
          >
            {copied ? (
              <>
                <Check className="w-5 h-5 mr-3 text-green-500" />
                <span>Link Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-5 h-5 mr-3" />
                <span>Copy Link</span>
              </>
            )}
          </Button>

          {/* Twitter */}
          <Button
            variant="outline"
            className="w-full justify-start border-white/20 hover:bg-white/5"
            onClick={handleShareTwitter}
          >
            <Twitter className="w-5 h-5 mr-3 text-blue-400" />
            <span>Share on Twitter</span>
          </Button>

          {/* Facebook */}
          <Button
            variant="outline"
            className="w-full justify-start border-white/20 hover:bg-white/5"
            onClick={handleShareFacebook}
          >
            <Facebook className="w-5 h-5 mr-3 text-blue-600" />
            <span>Share on Facebook</span>
          </Button>

          {/* WhatsApp */}
          <Button
            variant="outline"
            className="w-full justify-start border-white/20 hover:bg-white/5"
            onClick={handleShareWhatsApp}
          >
            <MessageCircle className="w-5 h-5 mr-3 text-green-500" />
            <span>Share on WhatsApp</span>
          </Button>

          {/* Native Share (mobile) */}
          {navigator.share && (
            <Button
              variant="outline"
              className="w-full justify-start border-white/20 hover:bg-white/5"
              onClick={handleNativeShare}
            >
              <LinkIcon className="w-5 h-5 mr-3" />
              <span>Share via...</span>
            </Button>
          )}
        </div>

        {/* Post Preview */}
        <div className="mt-4 p-3 bg-white/5 rounded-lg border border-white/10">
          <p className="text-sm text-gray-400 mb-2">Post Preview:</p>
          <p className="text-white text-sm line-clamp-2">{post?.caption}</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}