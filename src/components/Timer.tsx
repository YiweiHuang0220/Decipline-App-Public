import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Play, Pause, CheckCircle } from 'lucide-react';

interface TimerProps {
  title: string;
  durationMinutes: number;
  onComplete: () => void;
  onCancel: () => void;
  onFail: () => void;
}

export const Timer: React.FC<TimerProps> = ({ title, durationMinutes, onComplete, onCancel, onFail }) => {
  const [timeLeft, setTimeLeft] = useState(durationMinutes * 60);
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    let interval: number | undefined;
    if (isActive && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => prev - 1);
      }, 1000);
    } else if (timeLeft === 0) {
      setIsActive(false);
      onFail(); // Timeout counts as failure in this mode
    }
    return () => clearInterval(interval);
  }, [isActive, timeLeft, onFail]);

  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;
  const progress = (timeLeft / (durationMinutes * 60));

  return (
    <div className="fixed inset-0 bg-slate-900 text-white z-[100] flex flex-col items-center justify-center p-8">
      <button onClick={onCancel} className="absolute top-12 right-8 p-2 bg-white/10 rounded-full">
        <X className="w-6 h-6" />
      </button>

      <div className="text-center space-y-4 mb-12">
        <h2 className="text-2xl font-bold">{title}</h2>
        <p className="text-slate-400">正在进行专注倒计时...</p>
      </div>

      <div className="relative w-64 h-64 flex items-center justify-center mb-16">
        <svg className="w-full h-full -rotate-90">
          <circle cx="128" cy="128" r="120" stroke="currentColor" strokeWidth="8" fill="transparent" className="text-white/10" />
          <motion.circle 
            cx="128" cy="128" r="120" stroke="currentColor" strokeWidth="8" fill="transparent" 
            className="text-primary"
            strokeDasharray="754"
            initial={{ strokeDashoffset: 0 }}
            animate={{ strokeDashoffset: 754 * (1 - progress) }}
          />
        </svg>
        <span className="absolute text-6xl font-mono font-bold">
          {minutes}:{seconds.toString().padStart(2, '0')}
        </span>
      </div>

      <div className="flex space-x-6">
        {!isActive ? (
          <button 
            onClick={() => setIsActive(true)}
            className="px-8 py-4 bg-primary rounded-full font-bold flex items-center space-x-2 shadow-lg shadow-primary/20"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>开始专注</span>
          </button>
        ) : (
          <>
            <button 
              onClick={() => setIsActive(false)}
              className="px-6 py-4 bg-white/10 rounded-full font-bold"
            >
              <Pause className="w-5 h-5" />
            </button>
            <button 
              onClick={onComplete}
              className="px-8 py-4 bg-primary rounded-full font-bold flex items-center space-x-2"
            >
              <CheckCircle className="w-5 h-5" />
              <span>已完成</span>
            </button>
          </>
        )}
      </div>
    </div>
  );
};
