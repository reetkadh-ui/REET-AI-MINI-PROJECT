import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { Activity } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

export function ChartPanel({ dataHistory }) {
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { legend: { display: false } },
    scales: {
      y: { min: 0, max: 10, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#8892b0' } },
      x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#8892b0', maxTicksLimit: 6 } }
    }
  };

  const data = {
    labels: dataHistory.map(d => new Date(d.ts || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })),
    datasets: [{
      label: 'Stress Score',
      data: dataHistory.map(d => d.score),
      borderColor: '#f43f5e',
      backgroundColor: 'rgba(244, 63, 94, 0.1)',
      fill: true,
      tension: 0.4,
      pointBackgroundColor: dataHistory.map(d => d.score > 7 ? '#ef4444' : d.score > 4 ? '#f59e0b' : '#10b981')
    }]
  };

  return (
    <div className="bg-black/40 backdrop-blur-xl border border-white/10 rounded-3xl p-5 shadow-xl flex flex-col h-[300px]">
      <h2 className="text-lg font-bold text-gray-200 flex items-center gap-2 mb-4">
        <Activity size={20} className="text-purple-400" />
        Stress History
      </h2>
      <div className="flex-1 w-full relative">
        <Line options={options} data={data} />
      </div>
    </div>
  );
}
