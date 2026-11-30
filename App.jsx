import React, { useState, useEffect } from 'react';
import { Slider } from './components/Slider';
import { MetricBox } from './components/MetricBox';
import { Navbar } from './components/Navbar';
import { CameraPanel } from './components/CameraPanel';
import { ChartPanel } from './components/ChartPanel';
import { Chatbot } from './components/Chatbot';
import { WellnessPanel } from './components/WellnessPanel';
import { API_BASE } from './config';
import { useSliderSound } from './hooks/useSliderSound';

function App() {
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [sleep, setSleep] = useState(7);
  const [study, setStudy] = useState(6);
  const [screen, setScreen] = useState(3);
  const [stressHistory, setStressHistory] = useState([]);
  const { playClick } = useSliderSound();

  useEffect(() => {
    fetch(`${API_BASE}/api/user_data`).then(r => r.json()).then(d => {
      if(d.stressHistory) setStressHistory(d.stressHistory);
      if(d.sliderValues) {
        if(d.sliderValues.sleep) setSleep(parseFloat(d.sliderValues.sleep));
        if(d.sliderValues.study) setStudy(parseFloat(d.sliderValues.study));
        if(d.sliderValues.screen) setScreen(parseFloat(d.sliderValues.screen));
      }
    }).catch(()=>{});
  }, []);

  const saveState = (key, val) => {
    fetch(`${API_BASE}/api/user_data`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ stressHistory, sliderValues: { sleep, study, screen, [key]: val }})});
  };

  const handleEmotion = ({ emotion, score }) => {
    const newEntry = { score: parseFloat(score.toFixed(1)), emotion, time: new Date().toLocaleTimeString(), ts: Date.now() };
    setStressHistory(prev => {
      const next = [...prev, newEntry];
      if (next.length > 50) next.shift();
      fetch(`${API_BASE}/api/user_data`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify({ stressHistory: next, sliderValues: { sleep, study, screen }})});
      return next;
    });
  };

  const currentStress = stressHistory.length > 0 ? stressHistory[stressHistory.length - 1].score : 5;
  const burnoutRisk = Math.min(100, Math.max(0, (screen * 10) - (sleep * 5) + (study * 8) + (currentStress * 5)));
  const prodScore = Math.min(100, Math.max(0, 100 - burnoutRisk + (sleep * 2)));

  return (
    <div className="min-h-screen pt-24 pb-12 px-4 text-white max-w-[1600px] mx-auto">
      <Navbar soundEnabled={soundEnabled} setSoundEnabled={setSoundEnabled} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Camera & Wellness */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          <CameraPanel onEmotionDetected={handleEmotion} soundEnabled={soundEnabled} />
          <WellnessPanel soundEnabled={soundEnabled} />
        </div>

        {/* CENTER COLUMN: Sliders & Charts */}
        <div className="lg:col-span-6 flex flex-col gap-6">
          <div className="bg-white/5 p-6 rounded-3xl border border-white/10 backdrop-blur-md shadow-xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold">📋 Lifestyle Inputs</h2>
              <button onClick={() => soundEnabled && playClick()} className="bg-gradient-to-r from-purple-600 to-cyan-500 px-4 py-2 rounded-full text-sm font-bold shadow-[0_0_15px_rgba(139,92,246,0.5)] hover:scale-105 transition-transform cursor-pointer">
                ⚡ Predict
              </button>
            </div>
            
            <div className="grid gap-2">
              <Slider label="Sleep Hours (per night)" min={2} max={12} step={0.5} value={sleep} 
                onChange={v => { setSleep(v); saveState('sleep', v); }} formatValue={v => `${v}h`} hint="Recommended: 7-9h" />
              <Slider label="Study/Work Hours" min={0} max={16} step={0.5} value={study} 
                onChange={v => { setStudy(v); saveState('study', v); }} formatValue={v => `${v}h`} hint="Optimal: 6-8h" />
              <Slider label="Screen Time" min={0} max={12} step={0.5} value={screen} 
                onChange={v => { setScreen(v); saveState('screen', v); }} formatValue={v => `${v}h`} hint="Limit non-study screen time" />
            </div>
          </div>
          
          <ChartPanel dataHistory={stressHistory} />
        </div>

        {/* RIGHT COLUMN: AI Predictions */}
        <div className="lg:col-span-3 flex flex-col gap-6">
          <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-3xl p-5 shadow-xl">
            <h2 className="text-lg font-bold text-gray-200 mb-4 flex items-center justify-between">
              <span>🎯 AI Predictions</span>
              <span className="px-2 py-0.5 bg-green-500/20 text-green-400 border border-green-500/30 rounded-full text-[10px] uppercase font-bold tracking-wider">Live</span>
            </h2>
            <div className="flex flex-col gap-4">
              <MetricBox title="Stress Index" subtitle="Psychological Load" icon="activity" value={`${currentStress.toFixed(1)}/10`} progress={currentStress * 10} 
                status={currentStress > 7 ? 'High' : currentStress > 4 ? 'Moderate' : 'Low'} colorClass={currentStress > 7 ? "from-red-500 to-orange-400" : currentStress > 4 ? "from-orange-400 to-yellow-400" : "from-green-400 to-emerald-500"} />
              <MetricBox title="Burnout Probability" subtitle="Risk of Burnout" icon="zap" value={`${Math.round(burnoutRisk)}%`} progress={burnoutRisk} 
                status={burnoutRisk > 60 ? 'High Risk' : 'Healthy'} colorClass={burnoutRisk > 60 ? "from-red-500 to-orange-400" : "from-green-400 to-emerald-500"} />
              <MetricBox title="Productivity Score" subtitle="Daily Efficiency" icon="brain" value={`${Math.round(prodScore)}/100`} progress={prodScore} 
                status={prodScore > 75 ? 'High Performer' : 'Average'} colorClass={prodScore > 75 ? "from-purple-500 to-cyan-400" : "from-blue-400 to-indigo-500"} />
            </div>
          </div>
        </div>

      </div>

      <Chatbot />
    </div>
  );
}

export default App;
