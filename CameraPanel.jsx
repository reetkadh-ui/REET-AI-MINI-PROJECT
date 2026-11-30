import React, { useRef, useEffect, useState } from 'react';
import * as faceapi from 'face-api.js';
import { Camera, StopCircle, Video } from 'lucide-react';
import { useSliderSound } from '../hooks/useSliderSound';

const EMAP = {
  happy: { emoji: '😊', color: '#ffd700', label: 'Happy', stress: -2 },
  neutral: { emoji: '😐', color: '#b2bec3', label: 'Neutral', stress: 0 },
  sad: { emoji: '😢', color: '#6495ed', label: 'Sad', stress: 1 },
  angry: { emoji: '😠', color: '#ff4757', label: 'Angry', stress: 2.5 },
  fearful: { emoji: '😨', color: '#a29bfe', label: 'Fearful', stress: 2 },
  disgusted: { emoji: '🤢', color: '#00b894', label: 'Disgusted', stress: 1.5 },
  surprised: { emoji: '😮', color: '#fd79a8', label: 'Surprised', stress: 0.5 }
};

export function CameraPanel({ onEmotionDetected, soundEnabled }) {
  const videoRef = useRef();
  const canvasRef = useRef();
  const [isActive, setIsActive] = useState(false);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [emotion, setEmotion] = useState(null);
  const [stressScore, setStressScore] = useState(0);
  const { playClick } = useSliderSound();
  const streamRef = useRef(null);
  const intervalRef = useRef(null);

  useEffect(() => {
    const loadModels = async () => {
      const MODEL_URL = 'https://justadudewhohacks.github.io/face-api.js/models';
      await Promise.all([
        faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL),
        faceapi.nets.faceExpressionNet.loadFromUri(MODEL_URL)
      ]);
      setModelsLoaded(true);
    };
    loadModels();
    return () => stopCam();
  }, []);

  const startCam = async () => {
    if (soundEnabled) playClick();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      setIsActive(true);
    } catch (e) {
      console.error(e);
    }
  };

  const stopCam = () => {
    if (soundEnabled && isActive) playClick();
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
    }
    clearInterval(intervalRef.current);
    setIsActive(false);
    setEmotion(null);
    setStressScore(0);
  };

  const handleVideoPlay = () => {
    if (!modelsLoaded) return;
    const canvas = canvasRef.current;
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    
    intervalRef.current = setInterval(async () => {
      if (!isActive) return;
      const det = await faceapi.detectSingleFace(videoRef.current, new faceapi.TinyFaceDetectorOptions()).withFaceExpressions();
      if (det) {
        const top = Object.entries(det.expressions).sort((a,b) => b[1] - a[1])[0];
        if (top) {
          setEmotion(top[0]);
          const info = EMAP[top[0]] || { stress: 0 };
          let base = 5 + info.stress;
          Object.entries(det.expressions).forEach(([e,v]) => { base += (EMAP[e]?.stress||0)*v; });
          base = Math.max(1, Math.min(10, base));
          setStressScore(base);
          if (onEmotionDetected) onEmotionDetected({ emotion: top[0], score: base });
        }
      }
    }, 1000);
  };

  return (
    <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-3xl p-5 flex flex-col gap-4 shadow-xl">
      <div className="flex justify-between items-center">
        <h2 className="text-lg font-bold text-gray-200 flex items-center gap-2">
          <Camera size={20} className="text-cyan-400" />
          Emotion Detection
        </h2>
        <div className={`flex items-center gap-2 text-xs font-semibold px-2 py-1 rounded-full ${isActive ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-white/5 text-gray-500'}`}>
          <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-green-400 animate-pulse' : 'bg-gray-500'}`} />
          {isActive ? 'Active' : 'Off'}
        </div>
      </div>

      <div className={`relative w-full aspect-video bg-black/60 rounded-2xl overflow-hidden border-2 transition-colors ${isActive ? 'border-purple-500/50 shadow-[0_0_20px_rgba(139,92,246,0.3)]' : 'border-white/5'}`}>
        {!isActive && (
          <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500 gap-2">
            <Video size={48} className="opacity-50" />
            <p className="text-sm font-semibold">{modelsLoaded ? 'Click Start Camera' : 'Loading AI Models...'}</p>
          </div>
        )}
        <video ref={videoRef} onPlay={handleVideoPlay} autoPlay muted playsInline className={`w-full h-full object-cover ${isActive ? 'block' : 'hidden'}`} />
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
      </div>

      <div className="flex gap-3">
        <button onClick={startCam} disabled={isActive || !modelsLoaded} className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-cyan-500 text-white font-bold text-sm shadow-lg hover:shadow-purple-500/25 transition-all hover:scale-[1.02] disabled:opacity-50 disabled:scale-100 flex justify-center items-center gap-2 cursor-pointer">
          <Camera size={16} /> Start
        </button>
        <button onClick={stopCam} disabled={!isActive} className="flex-1 py-2.5 rounded-xl bg-white/10 text-gray-300 font-bold text-sm hover:bg-red-500/20 hover:text-red-400 transition-all flex justify-center items-center gap-2 disabled:opacity-50 cursor-pointer">
          <StopCircle size={16} /> Stop
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 mt-2">
        <div className="bg-white/5 rounded-2xl p-4 text-center border border-white/5">
          <p className="text-xs text-gray-500 uppercase font-bold mb-2">Detected Emotion</p>
          <div className="text-4xl mb-1">{emotion ? EMAP[emotion].emoji : '—'}</div>
          <div className="text-sm font-bold" style={{ color: emotion ? EMAP[emotion].color : '#888' }}>
            {emotion ? EMAP[emotion].label : 'Waiting...'}
          </div>
        </div>
        <div className="bg-white/5 rounded-2xl p-4 text-center border border-white/5 flex flex-col justify-center">
          <p className="text-xs text-gray-500 uppercase font-bold mb-2">Live Stress</p>
          <div className={`text-3xl font-black ${stressScore > 7 ? 'text-red-400' : stressScore > 4 ? 'text-orange-400' : 'text-green-400'}`}>
            {stressScore ? stressScore.toFixed(1) : '—'}
          </div>
          <div className="text-xs text-gray-400 mt-1">out of 10</div>
        </div>
      </div>
    </div>
  );
}
