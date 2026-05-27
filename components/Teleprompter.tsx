"use client";

import { useState, useEffect, useRef } from "react";
import { X, Play, Pause, RotateCcw, Monitor, Video, VideoOff } from "lucide-react";

interface TeleprompterProps {
  script: string;
  onClose: () => void;
}

export function Teleprompter({ script, onClose }: TeleprompterProps) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [scrollSpeed, setScrollSpeed] = useState(30);
  const [fontSize, setFontSize] = useState(24);
  const [showCamera, setShowCamera] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let interval: any;
    if (isPlaying && scrollRef.current) {
      interval = setInterval(() => {
        if (scrollRef.current) {
          scrollRef.current.scrollTop += 1;
        }
      }, 100 - scrollSpeed);
    }
    return () => clearInterval(interval);
  }, [isPlaying, scrollSpeed]);

  useEffect(() => {
    if (showCamera) {
      navigator.mediaDevices.getUserMedia({ video: true }).then((stream) => {
        if (videoRef.current) videoRef.current.srcObject = stream;
      }).catch(err => {
        console.error("Error accessing camera:", err);
        setShowCamera(false);
      });
    } else {
      const stream = videoRef.current?.srcObject as MediaStream;
      stream?.getTracks().forEach(track => track.stop());
    }
  }, [showCamera]);

  return (
    <div className="fixed inset-0 bg-black z-[100] flex flex-col font-sans overflow-hidden">
      {/* Camera Background */}
      {showCamera && (
        <video 
          ref={videoRef} 
          autoPlay 
          playsInline 
          muted 
          className="absolute inset-0 w-full h-full object-cover opacity-30 scale-x-[-1]"
        />
      )}

      {/* Header */}
      <div className="relative z-10 p-6 flex justify-between items-center bg-gradient-to-b from-black to-transparent">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-red-600 animate-pulse flex items-center justify-center">
            <div className="w-4 h-4 rounded-full bg-white" />
          </div>
          <span className="font-black tracking-widest uppercase text-xs">Modo Grabación IA</span>
        </div>
        <button onClick={onClose} className="p-3 bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/15 rounded-full transition-colors">
          <X className="w-6 h-6" />
        </button>
      </div>

      {/* Script Area */}
      <div className="flex-1 relative z-10 flex flex-col items-center justify-center px-12 overflow-hidden">
        <div 
          ref={scrollRef}
          className="w-full max-w-4xl h-[400px] overflow-y-auto hide-scrollbar text-center select-none"
          style={{ fontSize: `${fontSize}px` }}
        >
          <div className="py-[30vh] font-bold leading-relaxed text-white space-y-8">
            {script.split("\n\n").map((para, i) => (
              <p key={i} className="px-4 opacity-90">{para}</p>
            ))}
          </div>
        </div>
        
        {/* Progress Bar (Visual indicator for focus) */}
        <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-brand/50 pointer-events-none" />
        <div className="absolute top-[48%] left-10 text-[10px] font-black text-brand uppercase tracking-widest italic">Mirar Aquí</div>
      </div>

      {/* Controls */}
      <div className="relative z-10 p-8 bg-gradient-to-t from-black to-transparent space-y-6">
        <div className="flex flex-wrap items-center justify-center gap-8">
          <div className="flex flex-col items-center gap-2">
            <span className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase">Velocidad</span>
            <input 
              type="range" 
              min="1" 
              max="90" 
              value={scrollSpeed} 
              onChange={(e) => setScrollSpeed(parseInt(e.target.value))}
              className="w-32 accent-brand"
            />
          </div>

          <div className="flex items-center gap-4">
            <button 
              onClick={() => { if(scrollRef.current) scrollRef.current.scrollTop = 0; setIsPlaying(false); }} 
              className="p-4 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 rounded-full transition-all"
            >
              <RotateCcw className="w-6 h-6" />
            </button>
            <button 
              onClick={() => setIsPlaying(!isPlaying)} 
              className="w-20 h-20 bg-white text-black rounded-full flex items-center justify-center hover:scale-105 active:scale-95 transition-all shadow-2xl"
            >
              {isPlaying ? <Pause className="w-8 h-8" /> : <Play className="w-8 h-8 ml-1" />}
            </button>
            <button 
              onClick={() => setShowCamera(!showCamera)} 
              className={`p-4 rounded-full transition-all ${showCamera ? 'bg-brand text-white shadow-lg shadow-brand/20' : 'bg-gray-100 dark:bg-white/5 text-gray-500 dark:text-white/55'}`}
            >
              {showCamera ? <Video className="w-6 h-6" /> : <VideoOff className="w-6 h-6" />}
            </button>
          </div>

          <div className="flex flex-col items-center gap-2">
            <span className="text-[10px] font-black text-gray-500 dark:text-white/55 uppercase">Texto</span>
            <div className="flex items-center gap-3">
              <button onClick={() => setFontSize(s => Math.max(16, s - 2))} className="w-8 h-8 bg-gray-100 dark:bg-white/10 rounded-lg flex items-center justify-center font-bold">-</button>
              <span className="text-xs font-mono">{fontSize}</span>
              <button onClick={() => setFontSize(s => Math.min(60, s + 2))} className="w-8 h-8 bg-gray-100 dark:bg-white/10 rounded-lg flex items-center justify-center font-bold">+</button>
            </div>
          </div>
        </div>

        <p className="text-center text-[10px] text-gray-500 dark:text-white/45 font-bold uppercase tracking-[0.2em] max-w-sm mx-auto">
          Pro-Tip: Mantén el contacto visual cerca de la cámara del móvil mientras lees.
        </p>
      </div>

      <style jsx>{`
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}
