import React from 'react';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

const TaskChart = ({ tasks }) => {
  const completedCount = tasks.filter(t => t.completed).length;
  const pendingCount = tasks.filter(t => !t.completed).length;

  const data = {
    labels: ['Completed', 'Pending'],
    datasets: [
      {
        data: [completedCount, pendingCount],
        backgroundColor: [
          'rgba(59, 130, 246, 0.2)', // Blue-500 (transparency for glass feel)
          'rgba(239, 68, 68, 0.2)',  // Red-500
        ],
        borderColor: [
          '#3b82f6', // Solid Blue
          '#ef4444', // Solid Red
        ],
        borderWidth: 2,
        hoverOffset: 15,
        hoverBackgroundColor: [
          '#3b82f6',
          '#ef4444',
        ],
        spacing: 5,
        borderRadius: 8,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '75%', // Makes it a sleek ring
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#cbd5e1', // slate-300
          font: {
            size: 11,
            weight: '700',
            family: "'Outfit', sans-serif",
          },
          padding: 25,
          usePointStyle: true,
          pointStyle: 'rectRounded',
        },
      },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        titleColor: '#fff',
        bodyColor: '#fff',
        titleFont: { size: 14, weight: '900', family: "'Outfit', sans-serif" },
        bodyFont: { size: 13, family: "'Outfit', sans-serif" },
        padding: 16,
        cornerRadius: 16,
        displayColors: true,
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderWidth: 1,
      },
    },
    animation: {
      animateRotate: true,
      animateScale: true,
      duration: 2000,
      easing: 'easeOutQuart',
    },
  };

  return (
    <div className="w-full h-72 relative flex items-center justify-center p-2">
      {tasks.length === 0 ? (
        <div className="flex flex-col items-center gap-2 text-slate-600">
           <div className="w-24 h-24 rounded-full border-4 border-dashed border-slate-800 flex items-center justify-center">
             <span className="text-[10px] font-black uppercase tracking-tighter">No Tasks</span>
           </div>
        </div>
      ) : (
        <>
          <Doughnut data={data} options={options} />
          <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none mt-[-30px]">
            <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Success</span>
            <span className="text-3xl font-black text-white">
              {tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0}%
            </span>
          </div>
        </>
      )}
    </div>
  );
};

export default TaskChart;

