import React from 'react';
import { motion } from 'framer-motion';
import { Activity, BookOpen, Brain, Zap } from 'lucide-react';

const icons = { activity: Activity, book: BookOpen, brain: Brain, zap: Zap };

export function MetricBox({ title, subtitle, value, progress, status, icon, colorClass = "from-purple-500 to-cyan-400" }) {
  const Icon = icons[icon] || Activity;
  
  return (
    <motion.div 
      whileHover={{ y: -5, scale: 1.02 }}
      className="p-5 bg-black/40 backdrop-blur-xl border border-white/10 rounded-2xl shadow-xl flex flex-col gap-3 group transition-colors hover:border-purple-500/50"
    >
      <div className="flex items-center gap-3">
        <div className="p-2 bg-white/5 rounded-xl text-purple-400 group-hover:text-purple-300 transition-colors">
          <Icon size={24} />
        </div>
        <div>
          <h3 className="text-sm font-bold text-gray-200">{title}</h3>
          <p className="text-xs text-gray-400">{subtitle}</p>
        </div>
      </div>
      
      <div className="text-3xl font-black font-mono tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
        {value || <span className="text-gray-600 animate-pulse">--</span>}
      </div>
      
      <div className="flex flex-col gap-1 mt-auto">
        <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
          <motion.div 
            initial={{ width: 0 }}
            animate={{ width: `${progress || 0}%` }}
            transition={{ duration: 1, ease: "easeOut" }}
            className={`h-full rounded-full bg-gradient-to-r ${colorClass}`}
          />
        </div>
        <div className="flex justify-between text-[10px] uppercase tracking-wider font-semibold text-gray-500">
          <span>{status || 'Awaiting'}</span>
          <span>{progress ? `${Math.round(progress)}%` : ''}</span>
        </div>
      </div>
    </motion.div>
  );
}
