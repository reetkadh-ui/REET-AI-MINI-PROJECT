import React, { useState } from 'react';
import { MessageSquare, X, Send } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export function Chatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([{ text: "Hi! I'm MindBot 👋 How are you feeling today?", bot: true }]);
  const [input, setInput] = useState('');

  const send = () => {
    if (!input.trim()) return;
    setMessages(prev => [...prev, { text: input, bot: false }]);
    const val = input.toLowerCase();
    setInput('');
    setTimeout(() => {
      let reply = "I'm here to support you. Try asking about stress, sleep, or study tips!";
      if (val.includes('stress')) reply = "Try the 4-7-8 breathing method to reduce stress quickly.";
      else if (val.includes('study')) reply = "Use the Pomodoro technique: 25m work, 5m break.";
      else if (val.includes('sleep')) reply = "Aim for 7-9 hours of consistent sleep for optimal memory consolidation.";
      setMessages(prev => [...prev, { text: reply, bot: true }]);
    }, 600);
  };

  return (
    <>
      <button 
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 w-14 h-14 bg-gradient-to-r from-purple-600 to-cyan-500 rounded-full flex items-center justify-center text-white shadow-xl hover:scale-110 transition-transform z-50 cursor-pointer"
      >
        <MessageSquare size={24} />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div 
            initial={{ opacity: 0, y: 20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 20, scale: 0.95 }}
            className="fixed bottom-24 right-6 w-80 bg-[#18181b] border border-white/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden z-50"
          >
            <div className="bg-gradient-to-r from-purple-600/20 to-cyan-500/20 p-4 border-b border-white/10 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <span className="text-xl">🤖</span>
                <div>
                  <h3 className="font-bold text-sm text-gray-200">MindBot AI</h3>
                  <p className="text-xs text-green-400 font-semibold">● Online</p>
                </div>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400 hover:text-white cursor-pointer"><X size={18} /></button>
            </div>
            
            <div className="p-4 flex-1 h-64 overflow-y-auto flex flex-col gap-3">
              {messages.map((m, i) => (
                <div key={i} className={`max-w-[85%] p-3 rounded-xl text-sm ${m.bot ? 'bg-purple-500/20 text-purple-100 self-start rounded-tl-sm' : 'bg-gradient-to-r from-purple-600 to-cyan-500 text-white self-end rounded-tr-sm'}`}>
                  {m.text}
                </div>
              ))}
            </div>
            
            <div className="p-3 border-t border-white/10 flex gap-2">
              <input 
                value={input} onChange={e => setInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && send()}
                className="flex-1 bg-white/5 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-purple-500/50"
                placeholder="Type a message..."
              />
              <button onClick={send} className="bg-purple-600 text-white p-2 rounded-lg cursor-pointer"><Send size={18} /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
