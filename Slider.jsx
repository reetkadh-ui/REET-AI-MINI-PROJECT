import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useSliderSound } from '../hooks/useSliderSound';

export function Slider({ label, min, max, step, value, onChange, formatValue, hint }) {
  const [isDragging, setIsDragging] = useState(false);
  const { playClick } = useSliderSound(0.2);

  const handlePointerUp = () => {
    setIsDragging(false);
    playClick();
  };

  const handlePointerDown = () => {
    setIsDragging(true);
  };

  const percent = ((value - min) / (max - min)) * 100;

  return (
    <div className="flex flex-col gap-2 p-4 bg-white/5 border border-white/10 rounded-2xl transition-all hover:border-purple-500/30 hover:bg-white/10 group">
      <div className="flex justify-between items-center">
        <label className="text-sm font-semibold text-gray-200">{label}</label>
        <span className="text-sm font-bold text-cyan-400">
          {formatValue ? formatValue(value) : value}
        </span>
      </div>
      
      <div className="relative flex items-center h-6">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(parseFloat(e.target.value))}
          onPointerDown={handlePointerDown}
          onPointerUp={handlePointerUp}
          className="absolute w-full h-2 bg-transparent appearance-none cursor-pointer outline-none z-10 opacity-0"
        />
        {/* Custom Track */}
        <div className="absolute w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
          <motion.div 
            className="h-full bg-gradient-to-r from-purple-500 to-cyan-400"
            style={{ width: `${percent}%` }}
            layout
          />
        </div>
        {/* Custom Thumb */}
        <motion.div
          className="absolute h-4 w-4 bg-white rounded-full shadow-[0_0_15px_rgba(139,92,246,0.8)] pointer-events-none z-0"
          style={{ left: `calc(${percent}% - 8px)` }}
          animate={{ scale: isDragging ? 1.4 : 1 }}
          transition={{ type: "spring", stiffness: 400, damping: 20 }}
        >
          {isDragging && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: -30 }}
              className="absolute -top-6 left-1/2 -translate-x-1/2 bg-purple-600 text-white text-xs px-2 py-1 rounded shadow-lg whitespace-nowrap"
            >
              {formatValue ? formatValue(value) : value}
            </motion.div>
          )}
        </motion.div>
      </div>
      
      {hint && <span className="text-xs text-gray-400">{hint}</span>}
    </div>
  );
}
