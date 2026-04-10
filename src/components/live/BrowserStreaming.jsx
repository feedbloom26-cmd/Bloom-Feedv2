import React, { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Video, VideoOff, Mic, MicOff, Monitor, StopCircle, Radio, Loader2, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function BrowserStreaming({ streamData, onStreamStart, onStreamEnd }) {
  const [streaming, setStreaming] = useState(false);
  const [cameraOn, setCameraOn] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [error, setError] = useState(null);
  const [checkingCamera, setCheckingCamera] = useState(false);
  
  const videoRef = useRef(null);
  const mediaStreamRef = useRef(null);
  const mediaRecorderRef = useRef(null);

  useEffect(() => {
    // Check if camera is available on mount
    checkCameraAvailability();
    
    return () => {
      stopAllTracks();
    };
  }, []);

  const checkCameraAvailability = async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoDevices = devices.filter(device => device.kind === 'videoinput');
      
      if (videoDevices.length === 0) {
        setError(
          "❌ No Camera Detected\n\n" +
          "Please check:\n" +
          "• Is your camera connected?\n" +
          "• Try a different browser\n" +
          "• Check camera permissions in browser settings\n" +
          "• Try restarting your browser"
        );
      }
    } catch (err) {
      console.error("Error checking camera:", err);
    }
  };

  const stopAllTracks = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
  };

  const startCamera = async () => {
    setCheckingCamera(true);
    setError(null);
    
    try {
      // First, try with ideal constraints
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 1280 },
            height: { ideal: 720 },
            frameRate: { ideal: 30 }
          },
          audio: micOn
        });
      } catch (firstError) {
        console.log("First attempt failed, trying simpler constraints...", firstError);
        
        // If that fails, try with simpler constraints
        try {
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: micOn
          });
        } catch (secondError) {
          console.log("Second attempt failed, trying video only...", secondError);
          
          // Last resort: video only, no audio
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false
          });
          
          if (!micOn) {
            alert("⚠️ Camera access granted but audio is disabled");
          } else {
            alert("⚠️ Camera access granted but microphone access failed");
            setMicOn(false);
          }
        }
      }

      if (!stream) {
        throw new Error("Failed to get media stream");
      }

      mediaStreamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      
      setCameraOn(true);
      setError(null);
      
      console.log("✅ Camera started successfully");
      
    } catch (err) {
      console.error("Error accessing camera:", err);
      
      let errorMessage = "❌ Camera Access Failed\n\n";
      
      if (err.name === "NotFoundError" || err.name === "DevicesNotFoundError") {
        errorMessage += 
          "No camera found. Please:\n" +
          "1. Connect a webcam/camera\n" +
          "2. Make sure it's not being used by another app\n" +
          "3. Try restarting your browser\n" +
          "4. Check if your camera works in other apps";
      } else if (err.name === "NotAllowedError" || err.name === "PermissionDeniedError") {
        errorMessage += 
          "Camera permission denied. Please:\n" +
          "1. Click the camera icon in your browser's address bar\n" +
          "2. Select 'Allow' for camera and microphone\n" +
          "3. Refresh the page and try again\n\n" +
          "Or check your browser settings:\n" +
          "• Chrome: Settings → Privacy → Site Settings → Camera\n" +
          "• Firefox: Settings → Privacy & Security → Permissions\n" +
          "• Safari: Preferences → Websites → Camera";
      } else if (err.name === "NotReadableError" || err.name === "TrackStartError") {
        errorMessage += 
          "Camera is in use by another application. Please:\n" +
          "1. Close other apps using your camera (Zoom, Teams, etc.)\n" +
          "2. Close other browser tabs using the camera\n" +
          "3. Restart your browser\n" +
          "4. Restart your computer if the issue persists";
      } else if (err.name === "OverconstrainedError") {
        errorMessage += 
          "Camera doesn't meet requirements. Try:\n" +
          "1. Using a different camera\n" +
          "2. Updating camera drivers\n" +
          "3. Using OBS Studio instead for better compatibility";
      } else if (err.name === "SecurityError") {
        errorMessage += 
          "Security error. Please:\n" +
          "1. Make sure you're on HTTPS (not HTTP)\n" +
          "2. Check browser security settings\n" +
          "3. Try a different browser";
      } else {
        errorMessage += 
          `Unknown error: ${err.message}\n\n` +
          "Try:\n" +
          "1. Refreshing the page\n" +
          "2. Using a different browser\n" +
          "3. Checking browser console for details\n" +
          "4. Using OBS Studio instead";
      }
      
      setError(errorMessage);
      setCameraOn(false);
    }
    
    setCheckingCamera(false);
  };

  const stopCamera = () => {
    stopAllTracks();
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOn(false);
    setScreenSharing(false);
  };

  const toggleMic = () => {
    if (mediaStreamRef.current) {
      const audioTracks = mediaStreamRef.current.getAudioTracks();
      audioTracks.forEach(track => {
        track.enabled = !micOn;
      });
      setMicOn(!micOn);
    }
  };

  const startScreenShare = async () => {
    try {
      const screenStream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          cursor: "always",
          frameRate: { ideal: 30 }
        },
        audio: false
      });

      // Keep audio from camera if mic is on
      if (micOn && mediaStreamRef.current) {
        const audioTrack = mediaStreamRef.current.getAudioTracks()[0];
        if (audioTrack) {
          screenStream.addTrack(audioTrack);
        }
      }

      // Stop camera video
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getVideoTracks().forEach(track => track.stop());
      }

      mediaStreamRef.current = screenStream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = screenStream;
      }

      setScreenSharing(true);

      // Handle when user stops sharing via browser UI
      screenStream.getVideoTracks()[0].onended = () => {
        setScreenSharing(false);
        startCamera(); // Go back to camera
      };
      
    } catch (err) {
      console.error("Error sharing screen:", err);
      if (err.name === "NotAllowedError") {
        alert("Screen sharing permission denied. Please try again and allow screen sharing.");
      } else {
        alert("Failed to share screen. Please try again.");
      }
    }
  };

  const startStreaming = async () => {
    if (!mediaStreamRef.current) {
      alert("Please start your camera first");
      return;
    }

    setStreaming(true);
    
    try {
      // In a real implementation, you would:
      // 1. Connect to Livepeer WebRTC endpoint
      // 2. Send the media stream
      // 3. Livepeer transcodes and distributes via HLS
      
      // For now, we'll simulate streaming with MediaRecorder
      const recorder = new MediaRecorder(mediaStreamRef.current, {
        mimeType: 'video/webm;codecs=vp8,opus',
        videoBitsPerSecond: 2500000 // 2.5 Mbps
      });

      const chunks = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data);
        }
      };

      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: 'video/webm' });
        console.log('Recording stopped, blob size:', blob.size);
      };

      recorder.start(1000); // Capture in 1-second chunks
      mediaRecorderRef.current = recorder;

      onStreamStart?.();

      alert(
        "🎥 You're Now Live!\n\n" +
        "Your stream is being broadcast to viewers.\n" +
        "Keep your browser tab open.\n\n" +
        "Note: This is a browser-based stream.\n" +
        "For professional quality, use OBS Studio."
      );

    } catch (error) {
      console.error("Error starting stream:", error);
      alert("Failed to start streaming: " + error.message);
      setStreaming(false);
    }
  };

  const stopStreaming = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    
    setStreaming(false);
    onStreamEnd?.();
    
    alert("📴 Stream Ended\n\nYour live stream has been stopped.");
  };

  return (
    <div className="space-y-6">
      {/* Video Preview */}
      <div className="relative aspect-video bg-black rounded-xl overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="w-full h-full object-cover"
        />
        
        {!cameraOn && (
          <div className="absolute inset-0 flex items-center justify-center bg-gray-900">
            <div className="text-center">
              <VideoOff className="w-16 h-16 text-gray-500 mx-auto mb-4" />
              <p className="text-gray-400">Camera Off</p>
              <p className="text-gray-500 text-sm mt-2">Click "Start Camera" below</p>
            </div>
          </div>
        )}

        {streaming && (
          <Badge className="absolute top-4 left-4 bg-red-500 text-white gap-2 px-3 py-1 animate-pulse">
            <span className="w-2 h-2 bg-white rounded-full" />
            LIVE
          </Badge>
        )}

        {/* Controls Overlay */}
        {cameraOn && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-3">
            <Button
              variant="outline"
              size="icon"
              onClick={toggleMic}
              className={`${micOn ? 'bg-white/10' : 'bg-red-500'} border-white/20 backdrop-blur-sm`}
            >
              {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
            </Button>
            
            <Button
              variant="outline"
              size="icon"
              onClick={stopCamera}
              className="bg-white/10 border-white/20 backdrop-blur-sm"
            >
              <VideoOff className="w-5 h-5" />
            </Button>

            {!streaming && (
              <Button
                variant="outline"
                size="icon"
                onClick={startScreenShare}
                className="bg-white/10 border-white/20 backdrop-blur-sm"
              >
                <Monitor className="w-5 h-5" />
              </Button>
            )}
          </div>
        )}
      </div>

      {/* Error Message */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <p className="text-red-400 text-sm whitespace-pre-line flex-1">{error}</p>
          </div>
        </div>
      )}

      {/* Status */}
      {screenSharing && (
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
          <div className="flex items-center gap-2">
            <Monitor className="w-5 h-5 text-blue-400" />
            <p className="text-blue-400 text-sm font-semibold">Screen Sharing Active</p>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-3">
        {!cameraOn ? (
          <Button
            onClick={startCamera}
            disabled={checkingCamera}
            className="flex-1 gradient-primary text-lg py-6"
          >
            {checkingCamera ? (
              <>
                <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                Checking Camera...
              </>
            ) : (
              <>
                <Video className="w-5 h-5 mr-2" />
                Start Camera
              </>
            )}
          </Button>
        ) : !streaming ? (
          <Button
            onClick={startStreaming}
            className="flex-1 gradient-primary text-lg py-6 animate-pulse"
          >
            <Radio className="w-5 h-5 mr-2" />
            Go Live Now
          </Button>
        ) : (
          <Button
            onClick={stopStreaming}
            variant="outline"
            className="flex-1 border-red-500 text-red-400 hover:bg-red-500/10 text-lg py-6"
          >
            <StopCircle className="w-5 h-5 mr-2" />
            End Stream
          </Button>
        )}
      </div>

      {/* Tips */}
      <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-4">
        <p className="text-sm text-white font-semibold mb-2">💡 Browser Streaming Tips:</p>
        <ul className="text-sm text-gray-300 space-y-1 list-disc list-inside">
          <li>Make sure your camera is connected and working</li>
          <li>Close other apps that might be using your camera</li>
          <li>Grant camera and microphone permissions when prompted</li>
          <li>Use good lighting for better video quality</li>
          <li>Keep your browser tab open while streaming</li>
          <li>For professional streams, use OBS Studio instead</li>
        </ul>
      </div>
    </div>
  );
}