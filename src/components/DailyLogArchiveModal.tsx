import { useState, useMemo } from 'react';
import { 
  Search, 
  Calendar, 
  Moon, 
  Timer, 
  X, 
  ArrowRight, 
  BookOpen, 
  Sparkles,
  Tag,
  Trophy
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { DailyLogEntry } from './DailyLog';

const allStaticData = import.meta.glob('../../data/**/*.json', { eager: true });

interface DailyLogArchiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectDate: (dateString: string) => void;
  currentSelectedDate: string;
}

interface ArchivedDay {
  dateString: string;
  year: number;
  month: number;
  day: number;
  data: DailyLogEntry;
}

export function DailyLogArchiveModal({
  isOpen,
  onClose,
  onSelectDate,
  currentSelectedDate
}: DailyLogArchiveModalProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterMood, setFilterMood] = useState<string>('all');

  // Discover all logged days across static data files and localStorage
  const archivedEntries = useMemo(() => {
    if (!isOpen) return [];

    const entriesMap = new Map<string, DailyLogEntry>();

    // 1. Scan static data files for any monthly entries
    try {
      for (const path in allStaticData) {
        if (path.includes('/data/')) {
          const mod = (allStaticData as Record<string, any>)[path];
          const data = mod?.default || mod;
          if (data && typeof data === 'object') {
            for (const dateKey in data) {
              if (/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) {
                const val = data[dateKey];
                if (val && (val.mood || val.sleep || val.focusedTime || val.summary || val.tags?.length || val.highlights?.some(Boolean))) {
                  entriesMap.set(dateKey, {
                    mood: val.mood || '',
                    sleep: val.sleep !== undefined ? String(val.sleep) : '',
                    focusedTime: val.focusedTime !== undefined ? String(val.focusedTime) : '',
                    summary: val.summary || '',
                    tags: Array.isArray(val.tags) ? val.tags : [],
                    highlights: Array.isArray(val.highlights)
                      ? [val.highlights[0] || '', val.highlights[1] || '', val.highlights[2] || '']
                      : ['', '', '']
                  });
                }
              }
            }
          }
        }
      }
    } catch (e) {
      console.error('Error reading static data for archives:', e);
    }

    // 2. Scan localStorage for lifeos_daily_log_YYYY-MM-DD to overlay newer user edits
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('lifeos_daily_log_')) {
          const dateStr = key.replace('lifeos_daily_log_', '');
          if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
            try {
              const val = JSON.parse(localStorage.getItem(key) || '{}');
              if (val.mood || val.sleep || val.focusedTime || val.summary || val.tags?.length || val.highlights?.some(Boolean)) {
                entriesMap.set(dateStr, {
                  mood: val.mood || '',
                  sleep: val.sleep !== undefined ? String(val.sleep) : '',
                  focusedTime: val.focusedTime !== undefined ? String(val.focusedTime) : '',
                  summary: val.summary || '',
                  tags: Array.isArray(val.tags) ? val.tags : [],
                  highlights: Array.isArray(val.highlights) 
                    ? [val.highlights[0] || '', val.highlights[1] || '', val.highlights[2] || ''] 
                    : ['', '', '']
                });
              } else {
                entriesMap.delete(dateStr);
              }
            } catch {}
          }
        }
      }
    } catch (e) {
      console.error('Error reading localStorage for archives:', e);
    }

    // Convert map to sorted array descending by date
    const list: ArchivedDay[] = Array.from(entriesMap.entries()).map(([dateString, data]) => {
      const [y, m, d] = dateString.split('-').map(Number);
      return {
        dateString,
        year: y,
        month: m,
        day: d,
        data
      };
    });

    list.sort((a, b) => b.dateString.localeCompare(a.dateString));
    return list;
  }, [isOpen]);

  // Filter based on search and mood
  const filteredEntries = useMemo(() => {
    return archivedEntries.filter(entry => {
      // Mood filter
      if (filterMood !== 'all' && entry.data.mood !== filterMood) {
        return false;
      }

      // Search term filter
      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();

      const inSummary = entry.data.summary.toLowerCase().includes(term);
      const inDate = entry.dateString.toLowerCase().includes(term);
      const inTags = entry.data.tags?.some(t => t.toLowerCase().includes(term));
      const inHighlights = entry.data.highlights?.some(h => h.toLowerCase().includes(term));

      return inSummary || inDate || inTags || inHighlights;
    });
  }, [archivedEntries, searchTerm, filterMood]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 bg-black/80 backdrop-blur-xl">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.2 }}
          className="bg-[var(--card-surface)] border border-white/10 rounded-[2.5rem] w-full max-w-3xl shadow-[0_25px_60px_rgba(0,0,0,0.85)] relative overflow-hidden flex flex-col max-h-[85vh]"
        >
          {/* Ambient header glow */}
          <div className="absolute top-0 right-0 w-96 h-48 bg-indigo-500/10 blur-[100px] pointer-events-none rounded-full" />
          <div className="absolute bottom-0 left-0 w-72 h-48 bg-sky-500/10 blur-[100px] pointer-events-none rounded-full" />

          {/* Top Bar */}
          <div className="p-6 sm:p-8 border-b border-white/10 relative z-10 flex items-start justify-between">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
                <BookOpen size={22} />
              </div>
              <div>
                <h3 className="text-2xl font-serif font-bold text-white tracking-tight">Chronicle Archives</h3>
                <p className="text-zinc-400 font-mono text-[10px] tracking-widest uppercase mt-0.5">
                  Search & recall previous daily reflections ({archivedEntries.length} logged)
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-2.5 hover:bg-white/5 rounded-2xl text-zinc-400 hover:text-white transition-all active:scale-95"
            >
              <X size={20} />
            </button>
          </div>

          {/* Search & Filter Controls */}
          <div className="p-6 sm:px-8 py-4 border-b border-white/5 bg-[var(--card-surface)]/50 flex flex-col sm:flex-row gap-3 items-center justify-between relative z-10">
            {/* Search Input */}
            <div className="relative w-full sm:w-80">
              <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search reflections, tags, victories..."
                className="w-full bg-[var(--card-surface)] border border-white/10 rounded-xl pl-9 pr-4 py-2.5 text-xs text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 transition-all font-mono"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            {/* Mood Filters */}
            <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
              {['all', 'great', 'good', 'neutral', 'bad', 'terrible'].map((m) => (
                <button
                  key={m}
                  onClick={() => setFilterMood(m)}
                  className={`px-2.5 py-1.5 rounded-lg text-[10px] font-mono uppercase tracking-wider transition-all cursor-pointer ${
                    filterMood === m
                      ? 'bg-indigo-600 text-white font-bold shadow-sm'
                      : 'bg-white/[0.03] text-zinc-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {/* Entry List */}
          <div className="flex-1 overflow-y-auto p-6 sm:p-8 space-y-3.5 custom-scrollbar relative z-10">
            {filteredEntries.length === 0 ? (
              <div className="py-16 text-center flex flex-col items-center justify-center">
                <div className="w-12 h-12 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-center text-zinc-500 mb-3">
                  <Sparkles size={20} />
                </div>
                <h4 className="text-zinc-300 font-serif text-lg font-medium">No recorded logs match</h4>
                <p className="text-zinc-500 text-xs font-mono mt-1 max-w-sm">
                  {searchTerm ? `Try clearing your search term "${searchTerm}"` : 'Logs you write and auto-save will appear here.'}
                </p>
              </div>
            ) : (
              filteredEntries.map((item) => {
                const isCurrent = item.dateString === currentSelectedDate;
                const dObj = new Date(item.year, item.month - 1, item.day);
                const dayName = dObj.toLocaleDateString('default', { weekday: 'short' });
                const monthName = dObj.toLocaleDateString('default', { month: 'short' });

                return (
                  <div
                    key={item.dateString}
                    onClick={() => {
                      onSelectDate(item.dateString);
                      onClose();
                    }}
                    className={`
                      p-4 sm:p-5 rounded-2xl border transition-all cursor-pointer group flex flex-col sm:flex-row sm:items-center justify-between gap-4
                      ${isCurrent 
                        ? 'bg-indigo-500/10 border-indigo-500/40 shadow-[0_0_20px_rgba(99,102,241,0.15)]' 
                        : 'bg-[var(--card-surface)] border-white/10 hover:border-white/25 hover:bg-white/[0.02]'
                      }
                    `}
                  >
                    {/* Left: Date Badge + Mood */}
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="flex flex-col items-center justify-center w-14 h-14 rounded-xl bg-white/[0.03] border border-white/10 group-hover:border-indigo-500/30 transition-colors">
                        <span className="text-[9px] font-mono uppercase text-zinc-500 tracking-wider">
                          {monthName} {item.day}
                        </span>
                        <span className="text-sm font-serif font-bold text-white mt-0.5">
                          {dayName}
                        </span>
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-mono font-bold text-white tracking-tight">
                            {item.dateString}
                          </span>
                          {item.data.mood && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-sky-500/10 text-sky-300 font-mono text-[9px] uppercase tracking-wider border border-sky-500/20">
                              {item.data.mood}
                            </span>
                          )}
                          {isCurrent && (
                            <span className="text-[9px] font-mono px-2 py-0.5 rounded-full bg-indigo-600 text-white font-bold">
                              Viewing
                            </span>
                          )}
                        </div>

                        {/* Vitals Summary Pill */}
                        <div className="flex items-center gap-3 mt-1.5 text-zinc-400 font-mono text-[10px]">
                          {item.data.sleep && (
                            <span className="flex items-center gap-1 text-indigo-300">
                              <Moon size={11} />
                              {item.data.sleep}h sleep
                            </span>
                          )}
                          {item.data.focusedTime && (
                            <span className="flex items-center gap-1 text-emerald-400">
                              <Timer size={11} />
                              {item.data.focusedTime}h focus
                            </span>
                          )}
                          {item.data.highlights?.[0] && (
                            <span className="hidden md:flex items-center gap-1 text-amber-400 truncate max-w-[200px]">
                              <Trophy size={11} />
                              {item.data.highlights[0]}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Middle: Snippet Preview */}
                    <div className="flex-1 min-w-0 pr-2">
                      {item.data.summary ? (
                        <p className="text-xs text-zinc-400 line-clamp-2 leading-relaxed font-sans group-hover:text-zinc-300 transition-colors">
                          {item.data.summary.replace(/#+\s/g, '').replace(/[*_~`]/g, '')}
                        </p>
                      ) : (
                        <p className="text-xs text-zinc-600 italic font-mono">
                          Vitals logged, no written notes.
                        </p>
                      )}

                      {/* Tags */}
                      {item.data.tags && item.data.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mt-2">
                          {item.data.tags.slice(0, 3).map((t) => (
                            <span key={t} className="text-[9px] font-mono px-2 py-0.5 rounded-md bg-white/5 text-zinc-400">
                              {t}
                            </span>
                          ))}
                          {item.data.tags.length > 3 && (
                            <span className="text-[9px] font-mono text-zinc-500">
                              +{item.data.tags.length - 3} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Right: Jump Arrow */}
                    <div className="flex items-center justify-end shrink-0">
                      <div className="w-8 h-8 rounded-xl bg-white/[0.03] group-hover:bg-indigo-600 group-hover:text-white text-zinc-500 flex items-center justify-center transition-all">
                        <ArrowRight size={14} />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
