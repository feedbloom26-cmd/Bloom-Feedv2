import React, { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Video, StopCircle, Upload } from "lucide-react";
import { useBackend } from "@/hooks/useBackend";

export default function RaceReplayRecorder({ canvasRef, isRecording, onRecordingChange }) {
  const base44 = useBackend();
  const [uploading, setUploading] = useState(false);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);

  const startRecording = () => {
    if (!canvasRef?.current) return;

    try {
      const stream = canvasRef.current.captureStream(30); // 30 FPS
      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'video/webm;codecs=vp9',
        videoBitsPerSecond: 2500000, // 2.5 Mbps
      });

      recordedChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(recordedChunksRef.current, { type: 'video/webm' });
        await uploadToBloomFeed(blob);
      };

      mediaRecorder.start();
      mediaRecorderRef.current = mediaRecorder;
      onRecordingChange(true);
    } catch (error) {
      console.error('Failed to start recording:', error);
      alert('Recording failed: ' + error.message);
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      onRecordingChange(false);
    }
  };

  const uploadToBloomFeed = async (videoBlob) => {
    setUploading(true);
    try {
      // Convert blob to file
      const file = new File([videoBlob], `race-replay-${Date.now()}.webm`, { type: 'video/webm' });

      // Upload to IPFS/storage
      const uploadResult = await base44.integrations.Core.UploadFile({ file });

      if (uploadResult?.file_url) {
        // Post as a Reel to BloomFeed
        await base44.entities.Reel.create({
          creator: (await base44.auth.me()).email,
          video_url: uploadResult.file_url,
          caption: "🏁 Epic race replay! #BloomRush #P2E",
          hashtags: ["BloomRush", "Racing", "P2E", "Solana"],
        });

        alert('✅ Race replay posted to BloomFeed!');
      }
    } catch (error) {
      console.error('Upload failed:', error);
      alert('Failed to upload replay: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex gap-2">
      {!isRecording ? (
        <Button
          onClick={startRecording}
          size="sm"
          className="bg-red-600 hover:bg-red-700"
        >
          <Video className="w-4 h-4 mr-2" />
          Record Replay
        </Button>
      ) : (
        <Button
          onClick={stopRecording}
          size="sm"
          className="bg-red-600 hover:bg-red-700 animate-pulse"
        >
          <StopCircle className="w-4 h-4 mr-2" />
          Stop Recording
        </Button>
      )}

      {uploading && (
        <div className="flex items-center gap-2 text-white text-sm">
          <Upload className="w-4 h-4 animate-bounce" />
          Uploading...
        </div>
      )}
    </div>
  );
}