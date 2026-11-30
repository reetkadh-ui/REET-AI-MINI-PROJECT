import React from 'react';
import { LogOut, Volume2, VolumeX } from 'lucide-react';
import { useSliderSound } from '../hooks/useSliderSound';

export function Navbar({ soundEnabled, setSoundEnabled }) {
  const { playClick } = useSliderSound();

  const toggleSound = () => {
    setSoundEnabled(!soundEnabled);
    if (!soundEnabled) playClick();
  };

  return (
    <nav className="fixed top-0 w-full z-50 bg-black/50 backdrop-blur-xl border-b border-white/10 shadow-lg">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <a href="/" className="flex items-center gap-2 font-bold text-lg tracking-tight text-white hover:scale-105 transition-transform">
          🧠 ML DL <span className="text-purple-400">Student Prediction</span>
        </a>
        
        <div className="flex gap-4 items-center">
          <button 
            onClick={toggleSound}
            className={`p-2 rounded-full border border-white/10 transition-all ${soundEnabled ? 'bg-purple-500/20 text-purple-400 border-purple-500/50 shadow-[0_0_15px_rgba(139,92,246,0.3)]' : 'bg-white/5 text-gray-500'}`}
          >
            {soundEnabled ? <Volume2 size={18} /> : <VolumeX size={18} />}
          </button>
          
          <div className="flex items-center gap-3 px-3 py-1.5 border border-white/10 rounded-full hover:border-purple-500/50 transition-colors bg-white/5 cursor-pointer">
            <div className="w-6 h-6 rounded-full bg-gradient-to-tr from-purple-500 to-cyan-400 flex items-center justify-center text-xs font-bold text-white">
              A
            </div>
            <div className="text-sm">
              <div className="font-semibold text-gray-200">User</div>
            </div>
            <button className="text-gray-500 hover:text-red-400 transition-colors ml-2">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
