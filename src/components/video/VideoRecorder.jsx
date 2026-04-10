import React, { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { 
  Video, 
  Square, 
  RotateCw, 
  Play, 
  Trash2, 
  Check,
  Camera,
  VideoOff
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export default function VideoRecorder({ onVideoReady, maxDuration = 60 }) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPreviewing, setIsPreviewing] = useState(false);
  const [recordedBlob, setRecordedBlob] = useState(null);
  const [recordingTime, setRecordingTime] = useState(0);
  const [stream, setStream] = useState(null);
  const [hasPermission, setHasPermission] = useState(false);

  const videoRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [stream]);

  const requestCameraPermission = async () => {
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 1080 },
          height: { ideal: 1920 }
        },
        audio: true
      });

      setStream(mediaStream);
      setHasPermission(true);
      
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (error) {
      console.error('Camera permission denied:', error);
      alert('Camera access is required to record videos. Please enable camera permissions.');
    }
  };

  const startRecording = async () => {
    if (!stream) {
      await requestCameraPermission();
      return;
    }

    chunksRef.current = [];
    
    const mediaRecorder = new MediaRecorder(stream, {
      mimeType: 'video/webm;codecs=vp9'
    });

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      setRecordedBlob(blob);
      setIsPreviewing(true);
      
      // Show preview
      if (videoRef.current) {
        videoRef.current.srcObject = null;
        videoRef.current.src = URL.createObjectURL(blob);
      }
    };

    mediaRecorderRef.current = mediaRecorder;
    mediaRecorder.start();
    setIsRecording(true);
    setRecordingTime(0);

    // Start timer
    timerRef.current = setInterval(() => {
      setRecordingTime(prev => {
        const newTime = prev + 1;
        if (newTime >= maxDuration) {
          stopRecording();
        }
        return newTime;
      });
    }, 1000);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }
  };

  const resetRecording = () => {
    setRecordedBlob(null);
    setIsPreviewing(false);
    setRecordingTime(0);
    
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
      videoRef.current.src = null;
    }
  };

  const handleConfirm = () => {
    if (recordedBlob) {
      const file = new File([recordedBlob], `recorded-video-${Date.now()}.webm`, {
        type: 'video/webm'
      });
      onVideoReady(file);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const progress = (recordingTime / maxDuration) * 100;

  return (
    <div className="space-y-4">
      {/* Video Preview */}
      <Card className="theme-card border-white/10 overflow-hidden">
        <div className="relative aspect-[9/16] bg-black">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted={!isPreviewing}
            className="w-full h-full object-cover"
          />

          {/* Recording Timer Overlay */}
          {isRecording && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="absolute top-4 left-4 right-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 bg-red-500/90 backdrop-blur-sm px-3 py-2 rounded-full">
                  <div className="w-3 h-3 bg-white rounded-full animate-pulse" />
                  <span className="text-white font-bold text-sm">
                    {formatTime(recordingTime)} / {formatTime(maxDuration)}
                  </span>
                </div>
              </div>
              <Progress value={progress} className="mt-2" />
            </motion.div>
          )}

          {/* No Permission State */}
          {!hasPermission && !stream && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/80">
              <div className="text-center px-4">
                <Camera className="w-16 h-16 mx-auto mb-4 text-white/50" />
                <p className="text-white text-lg mb-2">Camera Access Required</p>
                <p className="text-white/70 text-sm mb-4">
                  We need access to your camera to record videos
                </p>
                <Button onClick={requestCameraPermission} className="gradient-primary">
                  <Camera className="w-4 h-4 mr-2" />
                  Enable Camera
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* Controls */}
      <div className="flex flex-col gap-3">
        {!isPreviewing && (
          <div className="flex gap-3">
            {!isRecording ? (
              <Button
                onClick={startRecording}
                disabled={!hasPermission}
                className="flex-1 gradient-primary py-6 text-lg"
              >
                <Video className="w-5 h-5 mr-2" />
                Start Recording
              </Button>
            ) : (
              <Button
                onClick={stopRecording}
                className="flex-1 bg-red-500 hover:bg-red-600 py-6 text-lg"
              >
                <Square className="w-5 h-5 mr-2" />
                Stop Recording
              </Button>
            )}
          </div>
        )}

        {isPreviewing && (
          <div className="flex gap-3">
            <Button
              onClick={resetRecording}
              variant="outline"
              className="flex-1 border-white/20 theme-text py-6"
            >
              <Trash2 className="w-5 h-5 mr-2" />
              Re-record
            </Button>
            <Button
              onClick={handleConfirm}
              className="flex-1 gradient-primary py-6"
            >
              <Check className="w-5 h-5 mr-2" />
              Use This Video
            </Button>
          </div>
        )}

        <p className="text-center theme-text-tertiary text-sm">
          {isPreviewing 
            ? 'Preview your video. Re-record if needed or use this video.'
            : isRecording 
            ? `Recording... Maximum duration: ${maxDuration} seconds`
            : `Click "Start Recording" to begin. Max ${maxDuration} seconds.`
          }
        </p>
      </div>
    </div>
  );
}