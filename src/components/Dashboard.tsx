import { useState, useEffect, useMemo } from 'react';
import { 
  Flame, 
  Calendar, 
  Clock, 
  Github, 
  TrendingUp, 
  CheckCircle2, 
  Droplets, 
  Target, 
  Sparkles, 
  Compass, 
  Shield, 
  BookOpen, 
  Wallet, 
  ChevronRight, 
  Plus, 
  Shuffle, 
  ArrowUpRight, 
  Zap,
  Check,
  Layers,
  Dumbbell,
  Code2,
  Video,
  ListTodo,
  CheckCheck,
  PenTool,
  Trash2,
  StickyNote
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import initialHabitsData from '../../data/habit.json';
import { YearCalendar } from './YearCalendar';
import rulebookData from '../../data/rulebook.json';
import defaultChecklistData from '../../data/life-checklist.json';
import { JournalCover } from './ArchiveMark';

interface DashboardProps {
  onDayClick?: (date: string) => void;
  onNavigate?: (tab: string) => void;
}

interface QuickTask {
  id: string;
  label: string;
  category: 'health' | 'growth' | 'routine';
  completed: boolean;
}

interface MasterHabitItem {
  id: string;
  name: string;
  color: string;
}

const HABIT_COLOR_THEMES: Record<string, { active: string; dot: string; text: string }> = {
  emerald: { active: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.15)]', dot: 'bg-emerald-500', text: 'text-emerald-400' },
  purple: { active: 'text-purple-400 bg-purple-500/10 border-purple-500/30 shadow-[0_0_12px_rgba(168,85,247,0.15)]', dot: 'bg-purple-500', text: 'text-purple-400' },
  cyan: { active: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/30 shadow-[0_0_12px_rgba(6,182,212,0.15)]', dot: 'bg-cyan-500', text: 'text-cyan-400' },
  green: { active: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/30 shadow-[0_0_12px_rgba(16,185,129,0.15)]', dot: 'bg-emerald-500', text: 'text-emerald-400' },
  amber: { active: 'text-amber-400 bg-amber-500/10 border-amber-500/30 shadow-[0_0_12px_rgba(245,158,11,0.15)]', dot: 'bg-amber-500', text: 'text-amber-400' },
  orange: { active: 'text-orange-400 bg-orange-500/10 border-orange-500/30 shadow-[0_0_12px_rgba(249,115,22,0.15)]', dot: 'bg-orange-500', text: 'text-orange-400' },
  rose: { active: 'text-rose-400 bg-rose-500/10 border-rose-500/30 shadow-[0_0_12px_rgba(244,63,94,0.15)]', dot: 'bg-rose-500', text: 'text-rose-400' },
  blue: { active: 'text-blue-400 bg-blue-500/10 border-blue-500/30 shadow-[0_0_12px_rgba(59,130,246,0.15)]', dot: 'bg-blue-500', text: 'text-blue-400' },
  indigo: { active: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/30 shadow-[0_0_12px_rgba(99,102,241,0.15)]', dot: 'bg-indigo-500', text: 'text-indigo-400' },
};

export function Dashboard({ onDayClick, onNavigate }: DashboardProps) {
  const today = new Date();
  const year = today.getFullYear();
  const todayKey = `${year}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  
  const isLeapYear = (year % 4 === 0 && year % 100 !== 0) || (year % 400 === 0);
  const totalDays = isLeapYear ? 366 : 365;
  const startOfYear = new Date(year, 0, 1);
  const currentDayOfYear = Math.floor((today.getTime() - startOfYear.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  const daysRemaining = totalDays - currentDayOfYear;
  const percentage = ((currentDayOfYear / totalDays) * 100).toFixed(1);

  // Profile data & precise age
  const profileImage = "/profile-thumb.webp";
  const [height, setHeight] = useState(() => localStorage.getItem('profile_height') || '175');
  const [weight, setWeight] = useState(() => localStorage.getItem('profile_weight') || '65');
  const [age, setAge] = useState('');

  // Daily Tasks State (persisted per day) - defaults to empty [] when browser storage is empty or wiped
  const [tasks, setTasks] = useState<QuickTask[]>(() => {
    try {
      const saved = localStorage.getItem(`lifeos_tasks_${todayKey}`);
      if (saved) return JSON.parse(saved);
    } catch {
      // fallback
    }
    return [];
  });

  const [newTaskInput, setNewTaskInput] = useState('');
  const [showAddTask, setShowAddTask] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(`lifeos_tasks_${todayKey}`, JSON.stringify(tasks));
    } catch (e) {
      console.error(e);
    }
  }, [tasks, todayKey]);

  const toggleTask = (id: string) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const deleteTask = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setTasks(prev => prev.filter(t => t.id !== id));
  };

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskInput.trim()) return;
    const newTask: QuickTask = {
      id: `custom_${Date.now()}`,
      label: newTaskInput.trim(),
      category: 'routine',
      completed: false
    };
    setTasks(prev => [...prev, newTask]);
    setNewTaskInput('');
    setShowAddTask(false);
  };

  const completedCount = tasks.filter(t => t.completed).length;
  const taskProgress = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  // Hydration tracker (4L target = 8 glasses of 500ml)
  // Guaranteed persistent storage in browser localStorage per date, resetting to ZERO on every new day
  const [waterGlasses, setWaterGlasses] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(`lifeos_water_${todayKey}`);
      if (saved !== null) {
        const parsed = parseInt(saved, 10);
        if (!isNaN(parsed) && parsed >= 0 && parsed <= 8) {
          return parsed;
        }
      }
    } catch (e) {
      console.error('Failed to load hydration', e);
    }
    return 0; // Starts from ZERO every new day!
  });

  // Always sync hydration count to localStorage for today's date
  useEffect(() => {
    try {
      localStorage.setItem(`lifeos_water_${todayKey}`, waterGlasses.toString());
    } catch (e) {
      console.error('Failed to save hydration', e);
    }
  }, [waterGlasses, todayKey]);

  const setWater = (count: number) => {
    const next = Math.max(0, Math.min(8, count));
    setWaterGlasses(next);
  };

  const updateWater = (delta: number) => {
    setWaterGlasses(prev => Math.max(0, Math.min(8, prev + delta)));
  };

  // Today's Primary Focus / Main Intent (persisted per day)
  const [dailyFocus, setDailyFocus] = useState(() => {
    return localStorage.getItem(`lifeos_daily_focus_${todayKey}`) || '';
  });
  const [isEditingFocus, setIsEditingFocus] = useState(false);

  // Habits & completions loaded directly from habit.json (with master store sync)
  const [masterHabits, setMasterHabits] = useState<MasterHabitItem[]>(() => {
    try {
      const saved = localStorage.getItem('lifeos_habits_master');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.habits) && parsed.habits.length > 0) return parsed.habits;
      }
    } catch (e) {
      console.error(e);
    }
    return (initialHabitsData.habits || []) as MasterHabitItem[];
  });

  const [masterCompletions, setMasterCompletions] = useState<Record<string, string[]>>(() => {
    try {
      const saved = localStorage.getItem('lifeos_habits_master');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.completions && typeof parsed.completions === 'object') {
          return { ...initialHabitsData.completions, ...parsed.completions };
        }
      }
    } catch (e) {
      console.error(e);
    }
    return (initialHabitsData.completions || {}) as Record<string, string[]>;
  });

  // Keep in sync with HabitTracker component or other tabs
  useEffect(() => {
    const handleSync = () => {
      try {
        const saved = localStorage.getItem('lifeos_habits_master');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed.habits)) {
            setMasterHabits(parsed.habits);
          }
          if (parsed.completions && typeof parsed.completions === 'object') {
            setMasterCompletions(parsed.completions);
          }
        }
      } catch (e) {
        console.error('Failed to sync habits in Dashboard', e);
      }
    };

    window.addEventListener('lifeos_habits_changed', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('lifeos_habits_changed', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const todayCompletedHabits = useMemo(() => {
    return masterCompletions[todayKey] || [];
  }, [masterCompletions, todayKey]);

  const toggleCoreHabit = (habitId: string) => {
    const currentCompleted = masterCompletions[todayKey] || [];
    const updatedToday = currentCompleted.includes(habitId)
      ? currentCompleted.filter(id => id !== habitId)
      : [...currentCompleted, habitId];

    const updatedCompletions = {
      ...masterCompletions,
      [todayKey]: updatedToday
    };

    setMasterCompletions(updatedCompletions);

    try {
      const payload = {
        habits: masterHabits,
        completions: updatedCompletions
      };
      localStorage.setItem('lifeos_habits_master', JSON.stringify(payload));
      window.dispatchEvent(new Event('lifeos_habits_changed'));
    } catch (e) {
      console.error('Failed to save habit toggle to master store', e);
    }
  };

  // Life Checklist data synchronization
  const checklistItems = useMemo(() => {
    try {
      const saved = localStorage.getItem('lifeos_checklist_master');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.items) && parsed.items.length > 0) {
          return parsed.items;
        } else if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return (defaultChecklistData.items || []) as Array<{ id: string; title: string; category: string; completed: boolean }>;
  }, []);

  const checklistCompletedCount = checklistItems.filter(i => i.completed).length;

  // Rulebook Directive (Stoic principle of the day)
  const rules = useMemo(() => {
    try {
      const saved = localStorage.getItem('lifeos_rulebook_master');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.rules) && parsed.rules.length > 0) {
          return parsed.rules;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return (rulebookData.rules || []) as Array<{ id: string | number; title: string; description: string; categoryId: string | number }>;
  }, []);
  const [activeRuleIndex, setActiveRuleIndex] = useState(() => {
    return Math.floor(Math.random() * (rules.length || 1));
  });

  const activeRule: { id: string; title: string; description: string; categoryId: string } = rules[activeRuleIndex] || {
    id: '11',
    title: 'Fight till END',
    description: 'Never resign after a blunder; even stalemate is a victory',
    categoryId: 'mindset'
  };

  const shuffleRule = () => {
    let nextIdx = Math.floor(Math.random() * rules.length);
    if (nextIdx === activeRuleIndex && rules.length > 1) {
      nextIdx = (nextIdx + 1) % rules.length;
    }
    setActiveRuleIndex(nextIdx);
  };

  // Precise Age calculation
  useEffect(() => {
    const calculateAge = () => {
      const birthDate = new Date(2008, 3, 11); // April 11, 2008
      const now = new Date();
      
      let years = now.getFullYear() - birthDate.getFullYear();
      let months = now.getMonth() - birthDate.getMonth();
      let days = now.getDate() - birthDate.getDate();

      if (days < 0) {
        months -= 1;
        const previousMonth = new Date(now.getFullYear(), now.getMonth(), 0);
        days += previousMonth.getDate();
      }

      if (months < 0) {
        years -= 1;
        months += 12;
      }

      setAge(`${years}Y / ${months}M / ${days}D`);
    };

    calculateAge();
    const timer = setInterval(calculateAge, 1000 * 60 * 60);
    return () => clearInterval(timer);
  }, []);

  const updateStat = (key: 'height' | 'weight', value: string) => {
    if (key === 'height') {
      setHeight(value);
      localStorage.setItem('profile_height', value);
    } else {
      setWeight(value);
      localStorage.setItem('profile_weight', value);
    }
  };

  return (
    <div className="daybook">
      <div className="greeting"><div><p className="section-kicker"><Calendar size={14}/>{today.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</p>
        <h1>Hey, Atharva<span>.</span></h1></div>
        <a className="source-link" href="https://github.com/atharvahadke/LifeOS-atharva" target="_blank" rel="noopener noreferrer"><Github size={16}/>Source</a>
      </div>
      <div className="feature-grid">
        <button className="journal-feature" onClick={() => onDayClick?.(todayKey)}>
          <div className="journal-copy"><span className="section-kicker"><PenTool size={15}/>Daily log</span>
          <h2>How was<br/>your day?</h2><span className="paper-button">Open today's log <BookOpen size={16}/></span></div>
          <JournalCover year={year}/>
        </button>
        <button className="year-feature" onClick={() => document.getElementById('dashboard-year-matrix')?.scrollIntoView({block:'start'})}>
          <span className="section-kicker"><Calendar size={15}/>Year in view</span>
          <span className="year-number">{percentage}<small>%</small></span>
          <span className="year-bars" aria-hidden="true">{Array.from({length:28},(_,i)=><i className={i < Math.round(Number(percentage)*.28) ? 'filled' : ''} key={i}/>)}</span>
          <span className="year-caption"><span>Day {currentDayOfYear} of {totalDays}</span><b>{daysRemaining} days left</b></span>
        </button>
      </div>
      <section><div className="workspace-heading"><h2>Your workspace</h2><span className="heading-line"/></div>
        <div className="workspace-tiles">
        {[
          {id:'habit-tracker',title:'Habits',desc:'Daily rituals',icon:Flame,tone:'apricot'},
          {id:'life-checklist',title:'Checklist',desc:`${checklistCompletedCount}/${checklistItems.length} complete`,icon:ListTodo,tone:'mint'},
          {id:'planning',title:'Planning',desc:'Maps & ideas',icon:Compass,tone:'lilac'},
          {id:'wealth',title:'Wealth',desc:'Ledger & budget',icon:Wallet,tone:'sand'},
          {id:'rulebook',title:'Rulebook',desc:`${rules.length} principles`,icon:BookOpen,tone:'sky'},
          {id:'notepad',title:'Notepad',desc:'Notes & ideas',icon:StickyNote,tone:'rose'},
        ].map(item=><button key={item.id} className={'workspace-tile '+item.tone} onClick={() => onNavigate?.(item.id)}>
          <item.icon size={21}/><b>{item.title}</b><small>{item.desc}</small>
        </button>)}</div>
      </section>
      {/* ⚡ Core Operations Grid: Protocol Tasks, Focus Engine, and Vitals */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
        
        {/* Card 1: Today's Mission & Protocol Tasks */}
        <motion.div 
          id="dashboard-tasks-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="lg:col-span-2 bg-[var(--card-surface)] border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl flex flex-col justify-between"
        >
          <div>
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-white/5">
              <div>
                <div className="flex items-center gap-2 text-indigo-400 font-mono text-xs uppercase tracking-widest font-semibold mb-1">
                  <CheckCircle2 size={15} />
                  <span>Daily focus</span>
                </div>
                <h2 className="text-2xl font-serif text-white font-bold tracking-wide">Today's tasks</h2>
              </div>

              {/* Progress Pill */}
              <div className="flex items-center gap-3 bg-black/40 border border-white/10 p-2 px-4 rounded-2xl">
                <div className="text-right">
                  <p className="text-[10px] text-zinc-400 uppercase font-mono">Completion</p>
                  <p className="text-sm font-bold font-mono text-emerald-400">{completedCount}/{tasks.length} ({taskProgress}%)</p>
                </div>
                <div className="w-10 h-10 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 font-mono text-xs font-bold">
                  {taskProgress}%
                </div>
              </div>
            </div>

            {/* Daily Primary Intent / North Star Focus */}
            <div className="mt-4 p-3 px-4 rounded-2xl bg-gradient-to-r from-indigo-500/10 via-purple-500/5 to-transparent border border-indigo-500/20 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <div className="w-6 h-6 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-400 shrink-0">
                  <Sparkles size={13} />
                </div>
                {isEditingFocus ? (
                  <form 
                    onSubmit={(e) => { e.preventDefault(); setIsEditingFocus(false); }} 
                    className="flex-1 flex gap-2"
                  >
                    <input
                      type="text"
                      value={dailyFocus}
                      onChange={(e) => {
                        setDailyFocus(e.target.value);
                        localStorage.setItem(`lifeos_daily_focus_${todayKey}`, e.target.value);
                      }}
                      placeholder="What is your single #1 priority for today?"
                      className="w-full bg-black/60 border border-indigo-500/40 rounded-lg px-2.5 py-1 text-xs text-white outline-none font-medium"
                      autoFocus
                      onBlur={() => setIsEditingFocus(false)}
                    />
                  </form>
                ) : (
                  <div 
                    onClick={() => setIsEditingFocus(true)}
                    className="cursor-pointer group/focus flex items-center gap-2 min-w-0 flex-1"
                    title="Click to set today's primary objective"
                  >
                    <span className="text-[10px] uppercase font-mono tracking-wider text-indigo-400 font-bold shrink-0">
                      PRIMARY INTENT:
                    </span>
                    <span className="text-xs text-zinc-200 font-medium truncate group-hover/focus:text-white transition-colors">
                      {dailyFocus || "What matters most today?"}
                    </span>
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => setIsEditingFocus(prev => !prev)}
                className="text-[11px] font-mono text-zinc-400 hover:text-indigo-300 transition-colors shrink-0"
              >
                {isEditingFocus ? "Done" : "Edit"}
              </button>
            </div>

            {/* Task Progress Bar */}
            <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden my-5">
              <motion.div 
                className="bg-gradient-to-r from-indigo-500 via-sky-400 to-emerald-400 h-full rounded-full"
                initial={{ width: 0 }}
                animate={{ width: `${taskProgress}%` }}
                transition={{ duration: 0.5, ease: "easeOut" }}
              />
            </div>

            {/* Task List */}
            <div className="space-y-2.5 mt-2">
              {tasks.length === 0 ? (
                <div className="py-8 text-center bg-white/[0.02] border border-dashed border-white/10 rounded-2xl p-6">
                  <p className="text-zinc-400 text-sm font-medium">No tasks logged for today.</p>
                  <p className="text-zinc-500 text-xs mt-1">Add the first task you want to finish.</p>
                  <div className="mt-4 flex items-center justify-center">
                    <button
                      type="button"
                      onClick={() => setShowAddTask(true)}
                      className="inline-flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 font-mono transition-colors bg-indigo-500/10 hover:bg-indigo-500/20 px-4 py-2 rounded-xl border border-indigo-500/20 cursor-pointer"
                    >
                      <Plus size={13} />
                      <span>Add First Task</span>
                    </button>
                  </div>
                </div>
              ) : (
                tasks.map((task) => (
                  <div 
                    key={task.id}
                    onClick={() => toggleTask(task.id)}
                    className={`p-3.5 px-4 rounded-2xl border transition-all duration-200 flex items-center justify-between cursor-pointer group select-none ${
                      task.completed 
                        ? 'bg-emerald-500/5 border-emerald-500/20 text-zinc-400' 
                        : 'bg-white/[0.03] border-white/5 hover:border-white/15 text-white'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0 pr-2">
                      <button 
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleTask(task.id);
                        }}
                        className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-all shrink-0 ${
                          task.completed 
                            ? 'bg-emerald-500 border-emerald-500 text-black shadow-[0_0_12px_rgba(16,185,129,0.4)]' 
                            : 'border-white/20 bg-black/40 group-hover:border-indigo-400'
                        }`}
                        aria-label={task.completed ? "Mark incomplete" : "Mark complete"}
                      >
                        {task.completed && <Check size={14} strokeWidth={3} />}
                      </button>
                      <span className={`text-sm font-medium truncate ${task.completed ? 'line-through text-zinc-500' : 'text-zinc-200'}`}>
                        {task.label}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => deleteTask(task.id, e)}
                      className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-all opacity-70 group-hover:opacity-100 shrink-0"
                      title="Delete task"
                      aria-label={`Delete task ${task.label}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                ))
              )}
            </div>

            {/* Inline Add Task Form */}
            <AnimatePresence>
              {showAddTask && (
                <motion.form 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  onSubmit={handleAddTask}
                  className="mt-3 flex gap-2"
                >
                  <input 
                    type="text"
                    placeholder="Enter new objective..."
                    value={newTaskInput}
                    onChange={(e) => setNewTaskInput(e.target.value)}
                    autoFocus
                    className="flex-1 bg-black/60 border border-white/15 rounded-xl px-4 py-2 text-sm text-white focus:outline-none focus:border-indigo-500 placeholder:text-zinc-600 font-medium"
                  />
                  <button 
                    type="submit"
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider transition-all"
                  >
                    Add
                  </button>
                  <button 
                    type="button"
                    onClick={() => setShowAddTask(false)}
                    className="px-3 py-2 bg-white/5 hover:bg-white/10 text-zinc-400 rounded-xl text-xs"
                  >
                    Cancel
                  </button>
                </motion.form>
              )}
            </AnimatePresence>
          </div>

          {/* Bottom Actions */}
          <div className="flex items-center justify-between pt-5 mt-4 border-t border-white/5">
            <button
              onClick={() => setShowAddTask(prev => !prev)}
              className="flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300 font-mono transition-colors"
            >
              <Plus size={15} />
              <span>Add Custom Task</span>
            </button>

            <button
              onClick={() => onNavigate?.('habit-tracker')}
              className="text-xs text-zinc-400 hover:text-white flex items-center gap-1 font-mono transition-colors"
            >
              <span>View habits</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </motion.div>

        {/* Card 2: Profile & Life Vitals */}
        <motion.div 
          id="dashboard-vitals-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="bg-[var(--card-surface)] border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl flex flex-col justify-between"
        >
          <div>
            {/* Avatar & Identity */}
            <div className="flex flex-col items-center text-center pb-6 border-b border-white/5">
              <div className="relative mb-4 group">
                <div className="w-20 h-20 rounded-full border-2 border-indigo-500/40 p-1 bg-gradient-to-tr from-orange-500 via-indigo-500 to-sky-400 group-hover:scale-105 transition-transform shadow-[0_0_25px_rgba(99,102,241,0.25)]">
                  <div className="w-full h-full rounded-full bg-[var(--card-surface)] flex items-center justify-center overflow-hidden">
                    <img src={profileImage} loading="lazy" decoding="async" alt="Profile" className="w-full h-full object-cover" />
                  </div>
                </div>
                <div className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-emerald-500 border-2 border-[#0c0c12] flex items-center justify-center text-black">
                  <Zap size={13} strokeWidth={2.5} />
                </div>
              </div>

              <div className="flex items-center gap-2">
                <h3 className="text-xl font-bold text-white tracking-tight">Atharva</h3>
                <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[10px] font-mono uppercase font-bold">
                  Active
                </span>
              </div>
              <p className="text-zinc-500 text-xs mt-0.5">Personal profile</p>
            </div>

            {/* Life Metrics */}
            <div className="space-y-4 mt-6">
              {/* Age */}
              <div className="bg-black/40 rounded-2xl p-3.5 px-4 border border-white/5">
                <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono font-bold mb-0.5">Precise Age</p>
                <p className="text-base font-mono text-white font-bold tracking-wider">{age}</p>
              </div>

              {/* Height & Weight */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-black/40 rounded-2xl p-3 px-4 border border-white/5">
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono font-bold mb-0.5">Height</p>
                  <div className="flex items-baseline gap-1">
                    <input 
                      type="text" 
                      value={height} 
                      onChange={(e) => updateStat('height', e.target.value)}
                      className="bg-transparent text-base font-mono font-bold text-white w-12 outline-none focus:text-indigo-400 transition-colors"
                    />
                    <span className="text-[10px] text-zinc-500 font-mono font-bold uppercase">cm</span>
                  </div>
                </div>
                <div className="bg-black/40 rounded-2xl p-3 px-4 border border-white/5">
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest font-mono font-bold mb-0.5">Weight</p>
                  <div className="flex items-baseline gap-1">
                    <input 
                      type="text" 
                      value={weight} 
                      onChange={(e) => updateStat('weight', e.target.value)}
                      className="bg-transparent text-base font-mono font-bold text-white w-12 outline-none focus:text-indigo-400 transition-colors"
                    />
                    <span className="text-[10px] text-zinc-500 font-mono font-bold uppercase">kg</span>
                  </div>
                </div>
              </div>

              {/* Water Intake Tracker (4L / 8 cups) - Persistent in localStorage, resets each day */}
              <div className="bg-black/40 rounded-2xl p-3.5 px-4 border border-white/5">
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5 text-sky-400 font-mono text-[11px] font-bold">
                    <Droplets size={14} />
                    <span>HYDRATION (4L GOAL)</span>
                  </div>
                  <span className="text-xs font-mono text-zinc-300 font-bold">
                    {(waterGlasses * 0.5).toFixed(1)}L / 4.0L
                  </span>
                </div>
                
                {/* 8 cups grid (500ml per bar) */}
                <div className="grid grid-cols-8 gap-1.5 my-2">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setWater(i + 1 === waterGlasses ? i : i + 1)}
                      className={`h-6 rounded-md border transition-all cursor-pointer ${
                        i < waterGlasses 
                          ? 'bg-sky-500 border-sky-400 shadow-[0_0_8px_rgba(14,165,233,0.5)]' 
                          : 'bg-white/5 border-white/10 hover:border-sky-500/40'
                      }`}
                      title={`Glass ${i + 1}: ${(i + 1) * 0.5}L (${(i + 1) * 500}ml)`}
                    />
                  ))}
                </div>
                
                <div className="flex justify-between items-center text-[10px] text-zinc-500 font-mono mt-1">
                  <span>{waterGlasses}/8 glasses ({waterGlasses * 500}ml)</span>
                  <div className="flex items-center gap-2">
                    <button 
                      type="button" 
                      onClick={() => updateWater(-1)} 
                      disabled={waterGlasses <= 0}
                      className="hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      -0.5L
                    </button>
                    <span>|</span>
                    <button 
                      type="button" 
                      onClick={() => updateWater(1)} 
                      disabled={waterGlasses >= 8}
                      className="hover:text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      +0.5L
                    </button>
                    <span>|</span>
                    <button 
                      type="button" 
                      onClick={() => setWater(0)} 
                      className="hover:text-rose-400 transition-colors"
                      title="Reset today's water to 0"
                    >
                      Reset
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Creed */}
          <div className="p-4 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 mt-6">
            <p className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest font-mono mb-1">Personal creed</p>
            <p className="text-xs text-zinc-300 leading-relaxed font-serif italic">"Be consistent. Never complain, never explain. Figure it out."</p><p className="mt-2 text-xs text-zinc-400">11 April 2008 · Peaceful end &amp; no regrets</p>
          </div>
        </motion.div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
        
        <motion.div 
          id="dashboard-habits-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="lg:col-span-2 bg-[var(--card-surface)] border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl flex flex-col justify-between"
        >
          <div><div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Flame size={14} className="text-orange-400" />
                  <span className="text-xs font-mono uppercase tracking-widest text-zinc-300 font-bold">
                    Today's Core Habit Log
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[11px] font-mono text-zinc-400">
                    <strong className="text-white">{todayCompletedHabits.length}</strong> of {masterHabits.length} completed
                  </span>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('habit-tracker')}
                      className="text-[11px] font-mono text-indigo-400 hover:text-indigo-300 transition-colors cursor-pointer"
                    >
                      Manage Habits →
                    </button>
                  )}
                </div>
              </div>

              {masterHabits.length === 0 ? (
                <div className="py-6 text-center bg-white/[0.02] border border-dashed border-white/10 rounded-2xl p-4">
                  <p className="text-zinc-400 text-xs font-medium">No habits found in habit.json.</p>
                  {onNavigate && (
                    <button
                      type="button"
                      onClick={() => onNavigate('habit-tracker')}
                      className="mt-2 text-xs text-indigo-400 hover:text-indigo-300 font-mono underline cursor-pointer"
                    >
                      Open Habit Tracker to add habits
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2.5">
                  {masterHabits.map((habit) => {
                    const isDone = todayCompletedHabits.includes(habit.id);
                    const colorStyle = HABIT_COLOR_THEMES[habit.color] || HABIT_COLOR_THEMES.emerald;
                    return (
                      <button
                        key={habit.id}
                        type="button"
                        onClick={() => toggleCoreHabit(habit.id)}
                        className={`p-2.5 px-3 rounded-xl border text-left transition-all flex items-center justify-between gap-2 select-none cursor-pointer ${
                          isDone 
                            ? `${colorStyle.active}` 
                            : 'bg-white/[0.02] border-white/5 text-zinc-500 hover:border-white/15'
                        }`}
                        title={isDone ? `Mark "${habit.name}" as pending` : `Mark "${habit.name}" as completed for today`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 mb-1">
                            <span className={`w-2 h-2 rounded-full ${colorStyle.dot} shrink-0`} />
                            <p className={`text-xs font-semibold truncate ${isDone ? 'text-white' : 'text-zinc-300'}`}>
                              {habit.name}
                            </p>
                          </div>
                          <p className="text-[10px] font-mono text-zinc-500">
                            {isDone ? '✓ Completed' : 'Tap to log'}
                          </p>
                        </div>
                        <div className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-all ${
                          isDone ? 'border-current bg-white/15 text-white' : 'border-white/10 text-transparent'
                        }`}>
                          {isDone && <Check size={12} strokeWidth={3} />}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>


        </motion.div>
        {/* Card 2: Stoic Directive / Rulebook Principle Card */}
        <motion.div 
          id="stoic-directive-card"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18 }}
          className="bg-[var(--card-surface)] border border-white/10 rounded-3xl p-6 md:p-8 shadow-2xl flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-white/5">
              <div className="flex items-center gap-2 text-purple-400 font-mono text-xs uppercase tracking-widest font-semibold">
                <Shield size={15} />
                <span>DAILY DIRECTIVE</span>
              </div>

              <button
                onClick={shuffleRule}
                className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-all text-xs flex items-center gap-1 font-mono cursor-pointer"
                title="Shuffle Directive"
              >
                <Shuffle size={13} />
                <span>Rotate</span>
              </button>
            </div>

            <div className="my-6">
              <span className="text-[10px] font-mono uppercase tracking-widest px-2.5 py-1 rounded-md bg-purple-500/10 border border-purple-500/20 text-purple-400 font-bold">
                LAW #{activeRule.id || '11'} • {activeRule.categoryId || 'Mindset'}
              </span>

              <h3 className="text-2xl font-serif text-white font-bold mt-4 mb-3 tracking-wide">
                "{activeRule.title}"
              </h3>

              <p className="text-zinc-300 text-sm leading-relaxed font-sans bg-black/40 p-4 rounded-2xl border border-white/5">
                {activeRule.description}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-white/5 flex items-center justify-between">
            <span className="text-[11px] text-zinc-500 font-mono">{rules.length} Core Laws Available</span>
            <button
              onClick={() => onNavigate?.('rulebook')}
              className="text-xs text-purple-400 hover:text-purple-300 font-mono flex items-center gap-1"
            >
              <span>View Rulebook</span>
              <ChevronRight size={14} />
            </button>
          </div>
        </motion.div>

      </div>

      <YearCalendar today={today} onDayClick={onDayClick} />
    </div>
  );
}
