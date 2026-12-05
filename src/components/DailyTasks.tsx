import React, { useState, useEffect, useMemo } from 'react';
import { 
  Heart, TrendingUp, Shield, CheckCircle2, 
  Activity, Zap, Moon, Timer, Book, Headphones, PenTool
} from 'lucide-react';
import tasksData from '../../data/tasks.json';

interface Task {
  id: string;
  label: string;
}

interface Category {
  id: string;
  category: string;
  icon: string;
  color: string;
  tasks: Task[];
}

interface CompletionData {
  [day: string]: {
    [taskId: string]: boolean;
  };
}

export function DailyTasks() {
  const categories = tasksData as Category[];
  
  const today = new Date();
  const year = today.getFullYear();
  const month = today.getMonth();
  const dayOfMonth = today.getDate();
  
  const storageKey = `daily_tasks_v1_${year}_${month}`;
  
  const [completions, setCompletions] = useState<CompletionData>(() => {
    const saved = localStorage.getItem(storageKey);
    return saved ? JSON.parse(saved) : {};
  });

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(completions));
  }, [completions, storageKey]);

  const toggleTask = (day: number, taskId: string) => {
    setCompletions(prev => {
      const dayKey = day.toString();
      const dayData = prev[dayKey] || {};
      return {
        ...prev,
        [dayKey]: {
          ...dayData,
          [taskId]: !dayData[taskId]
        }
      };
    });
  };

  const dayCompletions = completions[dayOfMonth.toString()] || {};

  return (
    <div className="flex flex-col gap-10">
      {/* Daily Rituals Section */}
      <div className="flex flex-col gap-8">
        {/* Section Title */}
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-500/10 rounded-full text-emerald-500">
            <Zap size={18} />
          </div>
          <h2 className="text-zinc-400 font-mono text-xs tracking-[0.15em] uppercase">
            Daily Rituals
          </h2>
        </div>

        {/* Task Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {categories.flatMap(cat => cat.tasks.map(task => {
            const isDone = dayCompletions[task.id];
            const Icon = task.id === 'water' ? Activity : 
                         task.id === 'pushups' ? Activity :
                         task.id === 'stretch' ? Activity :
                         task.id === 'reading' ? Book :
                         task.id === 'podcast' ? Headphones :
                         task.id === 'journaling' ? PenTool : Zap;
            
            return (
              <button
                key={task.id}
                onClick={() => toggleTask(dayOfMonth, task.id)}
                className={`
                  flex items-center gap-4 p-4 rounded-2xl border transition-all duration-300 text-left
                  ${isDone 
                    ? 'bg-[var(--card-surface)] border-emerald-500/30 shadow-[0_0_20px_rgba(16,185,129,0.05)]' 
                    : 'bg-[var(--card-surface)] border-white/5 hover:border-white/10'}
                `}
              >
                <div className={`
                  w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors
                  ${isDone ? 'bg-emerald-500/10 text-emerald-500' : 'bg-zinc-900 text-zinc-500'}
                `}>
                  <Icon size={20} />
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className={`text-sm font-bold truncate transition-colors ${isDone ? 'text-emerald-400' : 'text-zinc-200'}`}>
                    {task.label}
                  </h4>
                  <p className="text-zinc-600 text-[10px] font-mono tracking-widest uppercase truncate">{cat.category}</p>
                </div>
                <div className={`
                  w-6 h-6 rounded-full border-2 flex items-center justify-center shrink-0 transition-all
                  ${isDone ? 'bg-emerald-500 border-emerald-500 text-black' : 'border-zinc-800 text-transparent'}
                `}>
                  <CheckCircle2 size={14} strokeWidth={3} />
                </div>
              </button>
            );
          }))}
        </div>
      </div>
    </div>
  );
}
