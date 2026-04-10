import { useEffect, useRef } from "react";

export default function AudioManager({ 
  isNitro = false, 
  speed = 0, 
  isDrifting = false,
  onVictory = false 
}) {
  const engineRef = useRef(null);
  const nitroRef = useRef(null);
  const driftRef = useRef(null);
  const victoryRef = useRef(null);

  useEffect(() => {
    try {
      // Car engine sound
      engineRef.current = new Audio("https://assets.mixkit.co/active_storage/sfx/2854/2854-preview.mp3");
      // Nitro boost
      nitroRef.current = new Audio("https://assets.mixkit.co/active_storage/sfx/2754/2754-preview.mp3");
      // Drift/tire squeal
      driftRef.current = new Audio("https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3");
      // Victory
      victoryRef.current = new Audio("https://assets.mixkit.co/active_storage/sfx/1435/1435-preview.mp3");

      engineRef.current.loop = true;
      driftRef.current.loop = true;
      
      engineRef.current.volume = 0.4;
      nitroRef.current.volume = 0.6;
      driftRef.current.volume = 0.5;
      victoryRef.current.volume = 0.7;

      engineRef.current.play().catch(() => {});
    } catch (error) {
      console.log("Audio initialization failed:", error);
    }

    return () => {
      [engineRef, nitroRef, driftRef, victoryRef].forEach(ref => {
        if (ref.current) {
          ref.current.pause();
          ref.current = null;
        }
      });
    };
  }, []);

  useEffect(() => {
    if (engineRef.current?.playbackRate !== undefined) {
      try {
        engineRef.current.playbackRate = 0.5 + (speed / 200);
      } catch (e) {}
    }
  }, [speed]);

  useEffect(() => {
    if (isNitro && nitroRef.current?.play) {
      try {
        nitroRef.current.currentTime = 0;
        nitroRef.current.play().catch(() => {});
      } catch (e) {}
    }
  }, [isNitro]);

  useEffect(() => {
    if (isDrifting && driftRef.current?.play) {
      try {
        driftRef.current.play().catch(() => {});
      } catch (e) {}
    } else if (driftRef.current?.pause) {
      try {
        driftRef.current.pause();
      } catch (e) {}
    }
  }, [isDrifting]);

  useEffect(() => {
    if (onVictory && victoryRef.current?.play) {
      try {
        victoryRef.current.play().catch(() => {});
      } catch (e) {}
    }
  }, [onVictory]);

  return null;
}