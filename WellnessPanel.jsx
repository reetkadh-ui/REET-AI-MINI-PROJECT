import React, { useState, useEffect } from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import { useSliderSound } from '../hooks/useSliderSound';
import { API_BASE } from '../config';

export function WellnessPanel({ soundEnabled }) {
  const [tasks, setTasks] = useState([]);
  const [journal, setJournal] = useState('');
  const { playClick } = useSliderSound();

  useEffect(() => {
    fetch(`${API_BASE}/api/tasks`).then(r => r.json()).then(setTasks).catch(()=>{});
    fetch(`${API_BASE}/api/journal`).then(r => r.json()).then(d => setJournal(d.lastEntry || '')).catch(()=>{});
  }, []);

  const toggleTask = (id) => {
    const updated = tasks.map(t => t.id === id ? { ...t, done: !t.done } : t);
    setTasks(updated);
    fetch(`${API_BASE}/api/tasks`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(updated)});
    if(soundEnabled && updated.find(t => t.id === id).done) playClick();
  };

  const saveJournal = () => {
    fetch(`${API_BASE}/api/journal`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ lastEntry: journal, sentiment: 'Neutral' })});
    if(soundEnabled) playClick();
  };

  return (
    <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-3xl p-5 flex flex-col gap-6 shadow-xl h-full">
      <div>
        <h2 className="text-lg font-bold text-gray-200 mb-4 flex items-center justify-between">
          <span>🧘 Wellness Rituals</span>
        </h2>
        <div className="flex flex-col gap-3">
          {tasks.map(t => (
            <div key={t.id} onClick={() => toggleTask(t.id)} className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all hover:scale-[1.01] ${t.done ? 'bg-purple-500/10 border-purple-500/30' : 'bg-white/5 border-white/10 hover:border-white/20'}`}>
              <div className={t.done ? 'text-purple-400' : 'text-gray-500'}>
                {t.done ? <CheckCircle2 size={20} /> : <Circle size={20} />}
              </div>
              <div>
                <p className={`text-sm font-semibold ${t.done ? 'text-gray-300 line-through' : 'text-gray-200'}`}>{t.label}</p>
                <p className="text-xs text-gray-500">{t.hint}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      
      <div className="flex-1 flex flex-col">
        <h2 className="text-lg font-bold text-gray-200 mb-4 flex items-center justify-between">
          <span>📝 Gratitude Journal</span>
          <button onClick={saveJournal} className="text-xs font-bold px-3 py-1 bg-gradient-to-r from-purple-600 to-cyan-500 text-white rounded-full hover:scale-105 transition-transform cursor-pointer">Save</button>
        </h2>
        <textarea 
          value={journal}
          onChange={e => setJournal(e.target.value)}
          className="flex-1 w-full bg-white/5 border border-white/10 rounded-xl p-3 text-sm text-gray-200 outline-none focus:border-purple-500/50 transition-colors min-h-[120px] resize-none"
          placeholder="Today I am grateful for..."
        />
      </div>
    </div>
  );
}
