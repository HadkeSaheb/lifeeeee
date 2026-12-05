import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Check, 
  ChevronLeft, 
  ChevronRight, 
  Calendar, 
  Plus, 
  Github, 
  BarChart3, 
  Code, 
  Copy, 
  X, 
  Flame, 
  TrendingUp, 
  Sparkles, 
  Award,
  Download,
  Upload,
  Edit2,
  Trash2,
  CheckCircle2,
  RotateCcw
} from 'lucide-react';
import { AreaChart, Area, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import './habit-book.css';
import initialHabitsData from '../../data/habit.json';

// Helper to format date as YYYY-MM-DD for data storage
const formatDateString = (date: Date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

// Get all days for the current month
const getMonthDays = (date: Date) => {
  const year = date.getFullYear();
  const month = date.getMonth();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  return Array.from({ length: daysInMonth }).map((_, i) => {
    return new Date(year, month, i + 1);
  });
};

const DAY_NAMES = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

const COLOR_CLASSES: Record<string, { dot: string; glow: string; text: string; bg: string; border: string }> = {
  emerald: { dot: 'bg-emerald-500', glow: 'shadow-emerald-500/20', text: 'text-emerald-500 dark:text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
  purple: { dot: 'bg-purple-500', glow: 'shadow-purple-500/20', text: 'text-purple-500 dark:text-purple-400', bg: 'bg-purple-500/10', border: 'border-purple-500/20' },
  cyan: { dot: 'bg-cyan-500', glow: 'shadow-cyan-500/20', text: 'text-cyan-500 dark:text-cyan-400', bg: 'bg-cyan-500/10', border: 'border-cyan-500/20' },
  green: { dot: 'bg-emerald-500', glow: 'shadow-emerald-500/20', text: 'text-emerald-500 dark:text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
  amber: { dot: 'bg-amber-500', glow: 'shadow-amber-500/20', text: 'text-amber-500 dark:text-amber-400', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
  orange: { dot: 'bg-orange-500', glow: 'shadow-orange-500/20', text: 'text-orange-500 dark:text-orange-400', bg: 'bg-orange-500/10', border: 'border-orange-500/20' },
  rose: { dot: 'bg-rose-500', glow: 'shadow-rose-500/20', text: 'text-rose-500 dark:text-rose-400', bg: 'bg-rose-500/10', border: 'border-rose-500/20' },
  blue: { dot: 'bg-blue-500', glow: 'shadow-blue-500/20', text: 'text-blue-500 dark:text-blue-400', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
  indigo: { dot: 'bg-indigo-500', glow: 'shadow-indigo-500/20', text: 'text-indigo-500 dark:text-indigo-400', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' },
};

interface HabitItem {
  id: string;
  name: string;
  color: string;
}

export function HabitTracker() {
  const TODAY = useMemo(() => new Date(), []);
  const todayStr = useMemo(() => formatDateString(TODAY), [TODAY]);
  
  const [currentDate, setCurrentDate] = useState(() => new Date(TODAY.getFullYear(), TODAY.getMonth(), 1));
  
  // Custom habits saved to single localStorage store, fallback to /data/habit.json
  const [habits, setHabits] = useState<HabitItem[]>(() => {
    try {
      const saved = localStorage.getItem('lifeos_habits_master');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.habits)) return parsed.habits;
      }
      const legacyConfig = localStorage.getItem('lifeos_habits_config');
      if (legacyConfig) {
        const parsed = JSON.parse(legacyConfig);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // fallback
    }
    return initialHabitsData.habits || [];
  });

  // All completions across all dates stored in one master dictionary
  const [completions, setCompletions] = useState<Record<string, string[]>>(() => {
    try {
      const saved = localStorage.getItem('lifeos_habits_master');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.completions && typeof parsed.completions === 'object') {
          return { ...initialHabitsData.completions, ...parsed.completions };
        }
      }
    } catch {
      // fallback
    }
    return (initialHabitsData.completions || {}) as Record<string, string[]>;
  });

  // Listen for habit changes from Dashboard or other tabs
  useEffect(() => {
    const handleSync = () => {
      try {
        const saved = localStorage.getItem('lifeos_habits_master');
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed.habits)) {
            setHabits(parsed.habits);
          }
          if (parsed.completions && typeof parsed.completions === 'object') {
            setCompletions(parsed.completions);
          }
        }
      } catch (e) {
        console.error('Failed to sync habits from event', e);
      }
    };

    window.addEventListener('lifeos_habits_changed', handleSync);
    window.addEventListener('storage', handleSync);
    return () => {
      window.removeEventListener('lifeos_habits_changed', handleSync);
      window.removeEventListener('storage', handleSync);
    };
  }, []);

  const [isJsonOpen, setIsJsonOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [isManageModalOpen, setIsManageModalOpen] = useState(false);
  const [newHabitName, setNewHabitName] = useState('');
  const [newHabitColor, setNewHabitColor] = useState('emerald');
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);

  const monthDays = useMemo(() => getMonthDays(currentDate), [currentDate]);
  const year = currentDate.getFullYear();
  const monthName = currentDate.toLocaleString('default', { month: 'long' });

  // Save master habit data whenever habits or completions update
  const saveMasterData = (newHabits: HabitItem[], newCompletions: Record<string, string[]>) => {
    try {
      const payload = {
        habits: newHabits,
        completions: newCompletions
      };
      localStorage.setItem('lifeos_habits_master', JSON.stringify(payload));
      window.dispatchEvent(new Event('lifeos_habits_changed'));
    } catch (e) {
      console.error(e);
    }
  };

  // Persist habits list changes
  const updateHabitsList = (newHabits: HabitItem[]) => {
    setHabits(newHabits);
    saveMasterData(newHabits, completions);
  };

  const changeMonth = (months: number) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + months);
    setCurrentDate(newDate);
  };

  const toggleHabit = (habitId: string, dateStr: string) => {
    const day = completions[dateStr] || [];
    const updatedDay = day.includes(habitId)
      ? day.filter(id => id !== habitId)
      : [...day, habitId];
    const updated = { ...completions, [dateStr]: updatedDay };
    setCompletions(updated);
    saveMasterData(habits, updated);
  };

  // Unified single habit.json export
  const generateJson = () => {
    return JSON.stringify({
      habits,
      completions
    }, null, 2);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    });
  };

  const downloadJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(generateJson());
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `habit.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (typeof parsed === 'object' && parsed !== null) {
          // Supports both master format { habits, completions } and raw completions dictionary
          let importedHabits = habits;
          let importedCompletions = completions;

          if (Array.isArray(parsed.habits)) {
            importedHabits = parsed.habits;
            setHabits(importedHabits);
          }
          if (parsed.completions && typeof parsed.completions === 'object') {
            importedCompletions = { ...completions, ...parsed.completions };
            setCompletions(importedCompletions);
          } else if (!parsed.habits && !parsed.completions) {
            // raw completions dictionary
            importedCompletions = { ...completions, ...parsed };
            setCompletions(importedCompletions);
          }

          saveMasterData(importedHabits, importedCompletions);
          setIsJsonOpen(false);
        }
      } catch (err) {
        alert('Invalid JSON file format.');
      }
    };
    reader.readAsText(file);
  };

  // Streaks and statistics calculation
  const habitStats = useMemo(() => {
    const stats: Record<string, { currentStreak: number; bestStreak: number; monthTotal: number; completionRate: number }> = {};
    
    // Sort all dates in completions
    const daysInMonthCount = monthDays.length;

    habits.forEach(habit => {
      let currentStreak = 0;
      let bestStreak = 0;
      let tempStreak = 0;
      let monthTotal = 0;

      // Calculate for the current month days
      monthDays.forEach(day => {
        const dStr = formatDateString(day);
        const isDone = (completions[dStr] || []).includes(habit.id);
        
        if (isDone) {
          monthTotal += 1;
          tempStreak += 1;
          if (tempStreak > bestStreak) bestStreak = tempStreak;
        } else {
          tempStreak = 0;
        }
      });

      // Calculate current active streak ending today or yesterday
      let checkDate = new Date(TODAY);
      let active = true;
      while (active) {
        const dStr = formatDateString(checkDate);
        if ((completions[dStr] || []).includes(habit.id)) {
          currentStreak += 1;
          checkDate.setDate(checkDate.getDate() - 1);
        } else {
          // If today is not done yet, check if yesterday was done to preserve streak
          if (dStr === todayStr && currentStreak === 0) {
            checkDate.setDate(checkDate.getDate() - 1);
            const yesterdayStr = formatDateString(checkDate);
            if ((completions[yesterdayStr] || []).includes(habit.id)) {
              currentStreak += 1;
              checkDate.setDate(checkDate.getDate() - 1);
            } else {
              active = false;
            }
          } else {
            active = false;
          }
        }
      }

      stats[habit.id] = {
        currentStreak,
        bestStreak: Math.max(bestStreak, currentStreak),
        monthTotal,
        completionRate: Math.round((monthTotal / daysInMonthCount) * 100)
      };
    });

    return stats;
  }, [habits, completions, monthDays, TODAY, todayStr]);

  // Prepare graph data for the current month
  const graphData = useMemo(() => {
    return monthDays.map((date) => {
      const dateStr = formatDateString(date);
      const count = (completions[dateStr] || []).length;
      return {
        name: date.getDate().toString(),
        dayName: DAY_NAMES[date.getDay()],
        count: count,
        fullDate: dateStr
      };
    });
  }, [monthDays, completions]);

  const averageCompletion = useMemo(() => {
    const total = graphData.reduce((acc, curr) => acc + curr.count, 0);
    return (total / (monthDays.length || 1)).toFixed(1);
  }, [graphData, monthDays]);

  const totalCompletionsThisMonth = useMemo(() => {
    return graphData.reduce((acc, curr) => acc + curr.count, 0);
  }, [graphData]);

  // Today's completion count
  const todayCompletedCount = useMemo(() => {
    return habits.filter(habit => completions[todayStr]?.includes(habit.id)).length;
  }, [habits, completions, todayStr]);

  const monthLabel = currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });
  const githubUrl = `https://github.com/atharvahadke/LifeOS-atharva/blob/main/data/habit.json`;

  const handleSaveHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabitName.trim()) return;

    if (editingHabitId) {
      updateHabitsList(habits.map(h => h.id === editingHabitId ? { ...h, name: newHabitName.trim(), color: newHabitColor } : h));
      setEditingHabitId(null);
    } else {
      const newHabit: HabitItem = {
        id: `h_${Date.now().toString(36)}`,
        name: newHabitName.trim(),
        color: newHabitColor
      };
      updateHabitsList([...habits, newHabit]);
    }
    setNewHabitName('');
    setIsManageModalOpen(false);
  };

  const handleDeleteHabit = (habitId: string) => {
    if (confirm("Are you sure you want to remove this habit? Your past records will remain in the JSON files.")) {
      updateHabitsList(habits.filter(h => h.id !== habitId));
    }
  };

  const startEditHabit = (h: HabitItem) => {
    setEditingHabitId(h.id);
    setNewHabitName(h.name);
    setNewHabitColor(h.color);
    setIsManageModalOpen(true);
  };

  const week = useMemo(() => Array.from({length:7}, (_,i) => {
    const day = new Date(TODAY);
    day.setDate(day.getDate() - (day.getDay()+6)%7 + i);
    return day;
  }), [TODAY]);
  const [checkDate, setCheckDate] = useState(todayStr);
  const checkDay = week.find(day=>formatDateString(day)===checkDate) || TODAY;
  const [selectedId, setSelectedId] = useState<string | undefined>();
  const selectedHabit = selectedId === '' ? undefined : habits.find(habit => habit.id === selectedId) || habits[0];
  const [expandedDay, setExpandedDay] = useState('');
  const manageHabits = () => {
    setEditingHabitId(null);
    setNewHabitName('');
    setIsManageModalOpen(true);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="practice-page flex flex-col gap-6 w-full pb-12"
    >
      {/* Manage Habits Modal */}
      <AnimatePresence>
        {isManageModalOpen && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-[var(--card-surface)] border border-zinc-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl"
            >
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-xl font-bold text-zinc-900 dark:text-white">
                    {editingHabitId ? 'Edit Habit' : 'Manage Habits'}
                  </h3>
                  <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-1">
                    Add new habits or adjust colors and titles
                  </p>
                </div>
                <button 
                  onClick={() => {
                    setIsManageModalOpen(false);
                    setEditingHabitId(null);
                    setNewHabitName('');
                  }} 
                  className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Add / Edit Form */}
              <form onSubmit={handleSaveHabit} className="flex flex-col gap-4 mb-6 p-4 rounded-2xl bg-zinc-50 dark:bg-white/[0.03] border border-zinc-200 dark:border-white/5">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-2">
                    Habit Name
                  </label>
                  <input 
                    type="text"
                    value={newHabitName}
                    onChange={(e) => setNewHabitName(e.target.value)}
                    placeholder="e.g. Read 20 mins, Workout..."
                    className="w-full bg-white dark:bg-zinc-900 border border-zinc-300 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                    autoFocus
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-zinc-600 dark:text-zinc-400 mb-2">
                    Accent Color
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {Object.keys(COLOR_CLASSES).map(c => (
                      <button
                        type="button"
                        key={c}
                        onClick={() => setNewHabitColor(c)}
                        className={`w-7 h-7 rounded-full transition-transform flex items-center justify-center ${COLOR_CLASSES[c].dot} ${newHabitColor === c ? 'ring-2 ring-offset-2 ring-emerald-500 scale-110' : 'opacity-80 hover:opacity-100'}`}
                      >
                        {newHabitColor === c && <Check size={14} className="text-white drop-shadow" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="submit"
                    className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-medium py-2.5 rounded-xl text-sm transition-all shadow-md shadow-emerald-500/20"
                  >
                    {editingHabitId ? 'Save Changes' : 'Create Habit'}
                  </button>
                  {editingHabitId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingHabitId(null);
                        setNewHabitName('');
                      }}
                      className="px-4 py-2.5 rounded-xl text-sm font-medium text-zinc-500 hover:bg-zinc-200 dark:hover:bg-white/5 transition-all"
                    >
                      Cancel
                    </button>
                  )}
                </div>
              </form>

              {/* Existing Habits List */}
              <div className="flex flex-col gap-2 max-h-60 overflow-y-auto pr-1">
                <span className="text-xs font-mono uppercase tracking-wider text-zinc-500 dark:text-zinc-400 mb-1">
                  Active Habits ({habits.length})
                </span>
                {habits.map(h => {
                  const colorConfig = COLOR_CLASSES[h.color] || COLOR_CLASSES.emerald;
                  return (
                    <div 
                      key={h.id}
                      className="flex items-center justify-between p-3 rounded-xl bg-zinc-50 dark:bg-white/[0.02] border border-zinc-200 dark:border-white/5"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${colorConfig.dot}`} />
                        <span className="text-sm font-semibold text-zinc-800 dark:text-zinc-200">{h.name}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => startEditHabit(h)}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-zinc-800 dark:hover:text-white hover:bg-zinc-200 dark:hover:bg-white/10 transition-colors"
                          title="Edit Habit"
                        >
                          <Edit2 size={14} />
                        </button>
                        <button
                          onClick={() => handleDeleteHabit(h.id)}
                          className="p-1.5 rounded-lg text-zinc-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                          title="Delete Habit"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* JSON Generation / Import Modal */}
      <AnimatePresence>
        {isJsonOpen && (
          <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white dark:bg-[var(--card-surface)] border border-zinc-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 w-full max-w-2xl shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-xl font-bold text-zinc-900 dark:text-white">Habit Data Sync</h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">
                    Target: data/habit.json
                  </p>
                </div>
                <button 
                  onClick={() => setIsJsonOpen(false)} 
                  className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                <button 
                  onClick={() => copyToClipboard(generateJson())}
                  className="flex items-center gap-2 px-3.5 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl text-xs font-semibold shadow-sm transition-all"
                >
                  {isCopied ? <Check size={14} /> : <Copy size={14} />}
                  {isCopied ? 'COPIED TO CLIPBOARD' : 'COPY JSON'}
                </button>

                <button 
                  onClick={downloadJson}
                  className="flex items-center gap-2 px-3.5 py-2 bg-zinc-100 dark:bg-white/10 hover:bg-zinc-200 dark:hover:bg-white/15 text-zinc-800 dark:text-zinc-200 rounded-xl text-xs font-semibold transition-all border border-zinc-200 dark:border-white/5"
                >
                  <Download size={14} />
                  DOWNLOAD FILE
                </button>

                <label className="flex items-center gap-2 px-3.5 py-2 bg-zinc-100 dark:bg-white/10 hover:bg-zinc-200 dark:hover:bg-white/15 text-zinc-800 dark:text-zinc-200 rounded-xl text-xs font-semibold transition-all border border-zinc-200 dark:border-white/5 cursor-pointer">
                  <Upload size={14} />
                  <span>IMPORT JSON</span>
                  <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
                </label>
              </div>
              
              <div className="relative group">
                <pre className="w-full bg-zinc-950 text-emerald-400 font-mono text-xs rounded-2xl p-5 overflow-x-auto max-h-[340px] border border-zinc-800">
                  {generateJson()}
                </pre>
              </div>
              
              <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-4">
                Changes are automatically cached in your browser. Copy or download this JSON whenever you wish to commit it to GitHub.
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <header className="ridge-cover">
        <div className="ridge-top"><span><Flame size={17}/> Habit tracker</span><button onClick={manageHabits}><Plus size={15}/>{habits.length ? 'Manage habits' : 'New habit'}</button></div>
        <h1>Daily<br/><em>practice.</em></h1>
        <div className="ridge-foot"><span>{TODAY.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</span><span>{todayCompletedCount} / {habits.length} done today</span></div>
      </header>
      <div className="practice-grid">
        <section className="practice-today"><div className="ritual-heading"><h2>{checkDate===todayStr ? 'Today’s rituals' : checkDay.toLocaleDateString('en-GB',{weekday:'long'})+'’s rituals'}</h2><CheckCircle2 size={23}/></div>
        {habits.length ? <div className="ritual-list">{habits.map(habit=>{
          const done = !!completions[checkDate]?.includes(habit.id);
          return <button key={habit.id} aria-pressed={done} onClick={()=>toggleHabit(habit.id,checkDate)}><i className={(COLOR_CLASSES[habit.color] || COLOR_CLASSES.emerald).dot}/><span><strong>{habit.name}</strong><small>{habitStats[habit.id].currentStreak} day streak</small></span><b>{done && <Check size={17}/>}</b></button>
        })}</div> : <div className="practice-start"><p>What would you like to do regularly?</p><div>{['Play chess','Read','Exercise'].map(name=><button key={name} onClick={()=>{manageHabits();setNewHabitName(name);}}><Plus size={13}/>{name}</button>)}</div><button className="practice-custom" onClick={manageHabits}>Create a custom habit</button></div>}
        </section>
        <section className="practice-week"><div className="ritual-heading"><h2>Your week</h2><span>{week[0].getDate()} – {week[6].toLocaleDateString('en-GB',{day:'numeric',month:'short'})}</span></div>
        <div className="practice-bars">{week.map(day=>{
          const date=formatDateString(day);
          const count=habits.filter(h=>completions[date]?.includes(h.id)).length;
          return <button key={date} aria-label={day.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})+', '+count+' completed'} aria-pressed={date===checkDate} onClick={()=>setCheckDate(date)}><span>{count}</span><i><b style={{height:(habits.length ? 100*count/habits.length : 0)+'%'}}/></i><small>{day.toLocaleDateString('en-GB',{weekday:'short'}).slice(0,2)}</small></button>
        })}</div></section>
      </div>
      <div className="ritual-month-head"><h2>Practice history</h2><div><button aria-label="Previous month" onClick={()=>changeMonth(-1)}><ChevronLeft size={18}/></button><input aria-label="Choose month" type="month" value={formatDateString(currentDate).slice(0,7)} onChange={e=>{if(e.target.value){const [y,m]=e.target.value.split('-').map(Number);setCurrentDate(new Date(y,m-1,1));}}}/><button aria-label="Next month" onClick={()=>changeMonth(1)}><ChevronRight size={18}/></button>{formatDateString(currentDate).slice(0,7)!==todayStr.slice(0,7) && <button onClick={()=>setCurrentDate(new Date(TODAY.getFullYear(),TODAY.getMonth(),1))}>This month</button>}</div></div>
      <div className="ritual-columns"><section className="ritual-panel"><div className="ritual-heading"><h3>{monthName}</h3><select aria-label="Habit calendar" value={selectedHabit?.id ?? ''} onChange={e=>{setSelectedId(e.target.value);setExpandedDay('');}}>
          <option value="">All habits</option>
          {habits.map(h=><option key={h.id} value={h.id}>{h.name}</option>)}
        </select></div>
        <div className="ritual-calendar">{['M','T','W','T','F','S','S'].map((label,i)=><small key={i}>{label}</small>)}{monthDays.map((day,i)=>{
          const iso=formatDateString(day);
          const log=completions[iso] || [];
          const count=habits.filter(h=>log.includes(h.id)).length;
          const done=selectedHabit ? log.includes(selectedHabit.id) : habits.length>0 && count===habits.length;
          return <button key={iso} style={i===0?{gridColumnStart:(day.getDay()+6)%7+1}:undefined} disabled={!habits.length} aria-current={iso===todayStr?'date':undefined} aria-pressed={selectedHabit ? done : undefined} aria-expanded={selectedHabit ? undefined : expandedDay===iso} data-complete={done} aria-label={iso+' '+(selectedHabit?.name || count+' of '+habits.length+' habits completed')} onClick={()=>selectedHabit ? toggleHabit(selectedHabit.id,iso) : setExpandedDay(expandedDay===iso?'':iso)}>
            {day.getDate()}{selectedHabit ? done && <Check size={10}/> : <small className="calendar-count">{count}/{habits.length}</small>}
          </button>
        })}</div>
        <p className="ritual-caption">{selectedHabit ? 'Tap a date to change its check-in.' : habits.length ? 'Select a date to review its habits.' : 'Your check-ins will appear here.'}</p>
        {!selectedHabit && habits.length>0 && expandedDay.startsWith(formatDateString(currentDate).slice(0,7)+'-') && <div className="aggregate-day">
          <strong>{new Date(expandedDay+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long'})}</strong>
          {habits.map(h=><label key={h.id}><input type="checkbox" checked={!!completions[expandedDay]?.includes(h.id)} onChange={()=>toggleHabit(h.id,expandedDay)}/>{h.name}</label>)}
        </div>}
      </section><section className="ritual-panel ritual-trend"><div className="ritual-heading"><h3>Consistency</h3><span>{monthLabel}</span></div><strong>{totalCompletionsThisMonth}</strong><p>check-ins · {averageCompletion} per day</p><div className="ritual-chart">                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart 
                        data={graphData} 
                        margin={{ top: 8, right: 0, left: 0, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="colorHabit" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#7654aa" stopOpacity={0.35}/>
                            <stop offset="95%" stopColor="#7654aa" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(150,150,150,0.1)" />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: '#121218', 
                            border: '1px solid rgba(255,255,255,0.1)', 
                            borderRadius: '12px', 
                            color: '#fff', 
                            padding: '6px 10px',
                            boxShadow: '0 8px 16px rgba(0,0,0,0.3)'
                          }}
                          itemStyle={{ color: '#10b981', fontSize: '11px', fontWeight: 'bold' }}
                          labelStyle={{ color: '#a1a1aa', marginBottom: '2px', fontSize: '9px', fontFamily: 'monospace' }}
                          formatter={(value: number) => [`${value} / ${habits.length} habits`, 'Completed']}
                          labelFormatter={(_, payload) => payload[0]?.payload?.fullDate}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="count" 
                          stroke="#7654aa" 
                          strokeWidth={2}
                          fillOpacity={1} 
                          fill="url(#colorHabit)"
                          animationDuration={600}
                        />
                      </AreaChart>
                    </ResponsiveContainer></div></section></div>
      <details className="ritual-panel ritual-matrix"><summary>All habits by day</summary><div className="ritual-matrix-scroll"><div>          {/* Header Row */}
          <div className="flex items-center border-b border-zinc-200 dark:border-white/10 bg-zinc-50 dark:bg-white/[0.01]">
            <div className="p-2.5 sm:p-3 text-zinc-500 dark:text-zinc-400 font-mono text-[10px] sm:text-xs tracking-widest uppercase font-bold border-r border-zinc-200 dark:border-white/10 shrink-0 w-28 sm:w-36 md:w-44">
              Habit
            </div>

            {/* Day numbers */}
            <div 
              className="flex-1 grid min-w-0" 
              style={{ gridTemplateColumns: `repeat(${monthDays.length}, minmax(0, 1fr))` }}
            >
              {monthDays.map((dateObj, i) => {
                const dStr = formatDateString(dateObj);
                const isToday = dStr === todayStr;
                const isWeekend = dateObj.getDay() === 0 || dateObj.getDay() === 6;

                return (
                  <div 
                    key={i} 
                    className={`
                      flex flex-col items-center justify-center py-2 px-0 transition-colors min-w-0
                      ${isToday ? 'bg-emerald-500/10 dark:bg-emerald-500/15 font-bold' : ''}
                    `}
                  >
                    <span className={`text-[8px] sm:text-[9px] font-mono tracking-tighter uppercase ${isToday ? 'text-emerald-600 dark:text-emerald-400 font-bold' : isWeekend ? 'text-zinc-400 dark:text-zinc-500' : 'text-zinc-500 dark:text-zinc-400'}`}>
                      {DAY_NAMES[dateObj.getDay()].substring(0, 1)}
                    </span>
                    <span className={`text-[9px] sm:text-[11px] font-mono leading-none mt-0.5 ${isToday ? 'text-emerald-600 dark:text-emerald-400 font-bold' : 'text-zinc-700 dark:text-zinc-300'}`}>
                      {dateObj.getDate()}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Stats column header */}
            <div className="hidden lg:flex items-center justify-center p-2 text-zinc-500 dark:text-zinc-400 font-mono text-[9px] tracking-wider uppercase font-semibold border-l border-zinc-200 dark:border-white/10 shrink-0 w-20">
              Rate
            </div>
          </div>

          {/* Habit Rows */}
          <div className="flex flex-col divide-y divide-zinc-200 dark:divide-white/5">
            {habits.map((habit) => {
              const colorConfig = COLOR_CLASSES[habit.color] || COLOR_CLASSES.emerald;
              const stats = habitStats[habit.id] || { currentStreak: 0, bestStreak: 0, monthTotal: 0, completionRate: 0 };

              return (
                <div 
                  key={habit.id} 
                  className="flex items-center transition-colors hover:bg-zinc-50/80 dark:hover:bg-white/[0.02]"
                >
                  {/* Habit Label + Streak badge */}
                  <div className="p-2 sm:p-2.5 md:p-3 text-zinc-900 dark:text-white font-medium text-xs sm:text-sm flex items-center justify-between gap-1.5 shrink-0 border-r border-zinc-200 dark:border-white/10 w-28 sm:w-36 md:w-44">
                    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                      <div className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full ${colorConfig.dot} shrink-0`} />
                      <span className="truncate font-semibold text-xs sm:text-sm tracking-tight">{habit.name}</span>
                    </div>
                    
                    <div className="flex items-center gap-0.5 shrink-0 px-1.5 py-0.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-[9px] font-mono font-bold text-orange-600 dark:text-orange-400" title={`Current streak: ${stats.currentStreak} days`}>
                      <Flame size={9} className="fill-orange-500" />
                      <span>{stats.currentStreak}</span>
                    </div>
                  </div>
                  
                  {/* Day Checkboxes */}
                  <div 
                    className="flex-1 grid min-w-0" 
                    style={{ gridTemplateColumns: `repeat(${monthDays.length}, minmax(0, 1fr))` }}
                  >
                    {monthDays.map((dateObj, i) => {
                      const dateStr = formatDateString(dateObj);
                      const isCompleted = (completions[dateStr] || []).includes(habit.id);
                      const isToday = dateStr === todayStr;
                      
                      return (
                        <div 
                          key={i} 
                          className={`flex items-center justify-center py-1.5 px-0 min-w-0 ${isToday ? 'bg-emerald-500/5 dark:bg-emerald-500/10' : ''}`}
                        >
                          <button
                            onClick={() => toggleHabit(habit.id, dateStr)}
                            aria-label={`${habit.name} for ${dateStr}`}
                            className={`
                              w-4 h-4 sm:w-5 sm:h-5 md:w-6 md:h-6 max-w-full rounded-[5px] sm:rounded-md flex items-center justify-center transition-all duration-150
                              ${isCompleted 
                                ? `${colorConfig.dot} text-white shadow-sm ${colorConfig.glow} scale-100` 
                                : 'bg-zinc-100 dark:bg-zinc-900/90 hover:bg-zinc-200 dark:hover:bg-zinc-800 text-transparent border border-zinc-200 dark:border-white/10 hover:border-zinc-300 dark:hover:border-white/20'}
                            `}
                          >
                            <Check className={`w-2.5 h-2.5 sm:w-3 sm:h-3 ${isCompleted ? 'opacity-100' : 'opacity-0'}`} strokeWidth={3.5} />
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {/* End-of-row progress */}
                  <div className="hidden lg:flex flex-col items-center justify-center p-2 border-l border-zinc-200 dark:border-white/10 shrink-0 w-20">
                    <div className="w-full bg-zinc-200 dark:bg-zinc-800 rounded-full h-1 overflow-hidden mb-1">
                      <div 
                        className={`h-full ${colorConfig.dot} transition-all duration-500`}
                        style={{ width: `${stats.completionRate}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between w-full text-[9px] font-mono text-zinc-500 dark:text-zinc-400">
                      <span>{stats.monthTotal}d</span>
                      <span className="font-bold text-zinc-700 dark:text-zinc-300">{stats.completionRate}%</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Daily Total Summary Row */}
          <div className="flex items-center border-t border-zinc-200 dark:border-white/10 bg-zinc-50/50 dark:bg-white/[0.01]">
            <div className="p-2 sm:p-2.5 text-zinc-500 dark:text-zinc-400 font-mono text-[9px] sm:text-[10px] tracking-wider uppercase font-semibold border-r border-zinc-200 dark:border-white/10 shrink-0 w-28 sm:w-36 md:w-44 truncate">
              Daily Count
            </div>

            <div 
              className="flex-1 grid min-w-0" 
              style={{ gridTemplateColumns: `repeat(${monthDays.length}, minmax(0, 1fr))` }}
            >
              {monthDays.map((dateObj, i) => {
                const dStr = formatDateString(dateObj);
                const count = (completions[dStr] || []).length;
                const isPerfect = count === habits.length && habits.length > 0;
                const isToday = dStr === todayStr;

                return (
                  <div 
                    key={i} 
                    className={`flex items-center justify-center py-1.5 px-0 min-w-0 font-mono text-[9px] sm:text-[10px] ${isToday ? 'bg-emerald-500/10' : ''}`}
                  >
                    <span className={`
                      px-0.5 sm:px-1 py-0.2 rounded font-bold
                      ${isPerfect 
                        ? 'bg-emerald-500 text-white' 
                        : count > 0 
                          ? 'text-zinc-700 dark:text-zinc-300 font-medium' 
                          : 'text-zinc-400 dark:text-zinc-600'}
                    `}>
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="hidden lg:flex items-center justify-center p-2 text-zinc-500 dark:text-zinc-400 font-mono text-[9px] uppercase border-l border-zinc-200 dark:border-white/10 shrink-0 w-20">
              Total
            </div>
          </div>

</div></div></details>
      <div className="ritual-data"><button onClick={()=>setIsJsonOpen(true)}><Code size={16}/>Habit data</button><a href={githubUrl} target="_blank" rel="noreferrer"><Github size={16}/>GitHub</a></div>
      {/* Habit Insights Cards */}
      <div className="practice-insights grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Most Consistent Habit */}
        {(() => {
          let topHabit = habits[0];
          let topCount = -1;
          habits.forEach(h => {
            const count = habitStats[h.id]?.monthTotal || 0;
            if (count > topCount) {
              topCount = count;
              topHabit = h;
            }
          });

          return (
            <div className="bg-white dark:bg-[var(--card-surface)] border border-zinc-200 dark:border-white/10 rounded-3xl p-5 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                <Award size={22} />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block font-semibold">
                  Top Habit This Month
                </span>
                <h4 className="text-base font-bold text-zinc-900 dark:text-white truncate mt-0.5">
                  {topHabit?.name || 'No habits yet'}
                </h4>
                <p className="text-xs text-emerald-600 dark:text-emerald-400 font-mono mt-0.5">
                  {topCount > 0 ? `${topCount} / ${monthDays.length} days (${Math.round((topCount / monthDays.length) * 100)}%)` : 'Start ticking habits!'}
                </p>
              </div>
            </div>
          );
        })()}

        {/* Highest Streak */}
        {(() => {
          let bestStreakHabit = habits[0];
          let maxStreak = 0;
          habits.forEach(h => {
            const s = habitStats[h.id]?.currentStreak || 0;
            if (s > maxStreak) {
              maxStreak = s;
              bestStreakHabit = h;
            }
          });

          return (
            <div className="bg-white dark:bg-[var(--card-surface)] border border-zinc-200 dark:border-white/10 rounded-3xl p-5 shadow-sm flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0">
                <Flame size={22} />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block font-semibold">
                  Active Leader Streak
                </span>
                <h4 className="text-base font-bold text-zinc-900 dark:text-white truncate mt-0.5">
                  {bestStreakHabit?.name || 'None'}
                </h4>
                <p className="text-xs text-orange-600 dark:text-orange-400 font-mono mt-0.5">
                  {maxStreak} consecutive days
                </p>
              </div>
            </div>
          );
        })()}

        {/* Kaizen Momentum Score */}
        <div className="bg-white dark:bg-[var(--card-surface)] border border-zinc-200 dark:border-white/10 rounded-3xl p-5 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-cyan-500/10 text-cyan-500 flex items-center justify-center shrink-0">
            <Sparkles size={22} />
          </div>
          <div className="min-w-0">
            <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block font-semibold">
              Monthly Completion Rate
            </span>
            <h4 className="text-base font-bold text-zinc-900 dark:text-white truncate mt-0.5">
              {habits.length > 0 ? `${Math.round((totalCompletionsThisMonth / (habits.length * monthDays.length)) * 100)}% Momentum` : '0%'}
            </h4>
            <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">
              Across all {habits.length} daily rituals
            </p>
          </div>
        </div>
      </div>
    </motion.div>
  );
}

