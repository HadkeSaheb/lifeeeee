/// <reference types="vite/client" />
import { useState, useEffect, useRef, useMemo } from 'react';
import { 
  ChevronLeft, 
  ChevronRight, 
  Moon, 
  Timer, 
  Calendar, 
  Edit2, 
  Eye, 
  Maximize2, 
  Github, 
  X, 
  Code, 
  Copy, 
  Check as CheckIcon, 
  RotateCcw, 
  Trash2,
  Download,
  Plus,
  Minus,
  Check,
  Trophy,
  Lightbulb,
  Target,
  Hash,
  Sparkles,
  Clock,
  Bold,
  Italic,
  List,
  CheckSquare,
  Quote,
  Activity,
  Zap,
  TrendingUp,
  BookOpen,
  LayoutGrid,
  Layers,
  Flame,
  Smile
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import Markdown from 'react-markdown';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { DailyLogZenModal } from './DailyLogZenModal';
import { DailyLogArchiveModal } from './DailyLogArchiveModal';
import './daily-book.css';
import { KaizenMountainCard } from './KaizenMountainCard';

// Load all JSON files in the data directory
const allData = import.meta.glob('../../data/**/*.json', { eager: true });

export interface DailyLogEntry {
  mood: string;
  sleep: string;
  focusedTime: string;
  summary: string;
  tags?: string[];
  highlights?: [string, string, string]; // Top Victory, Key Insight, Anchor Priority
}

export const MONTH_TO_SHORT_NAME: Record<number, string> = {
  1: 'jan',
  2: 'feb',
  3: 'mar',
  4: 'apr',
  5: 'may',
  6: 'june',
  7: 'july',
  8: 'aug',
  9: 'sept',
  10: 'oct',
  11: 'nov',
  12: 'dec',
};

export const MONTH_TO_FULL_NAME: Record<number, string> = {
  1: 'January',
  2: 'February',
  3: 'March',
  4: 'April',
  5: 'May',
  6: 'June',
  7: 'July',
  8: 'August',
  9: 'September',
  10: 'October',
  11: 'November',
  12: 'December',
};

function getMonthData(year: number, monthInput: string | number) {
  let monthNum = 1;
  let monthName = '';

  if (typeof monthInput === 'number') {
    monthNum = monthInput;
    monthName = MONTH_TO_FULL_NAME[monthNum] || new Date(year, monthNum - 1, 1).toLocaleString('default', { month: 'long' });
  } else {
    monthName = monthInput;
    const lower = monthName.toLowerCase();
    const shortIdx = Object.values(MONTH_TO_SHORT_NAME).indexOf(lower);
    if (shortIdx !== -1) {
      monthNum = shortIdx + 1;
      monthName = MONTH_TO_FULL_NAME[monthNum] || new Date(year, monthNum - 1, 1).toLocaleString('default', { month: 'long' });
    } else {
      const testDate = new Date(`${monthName} 1, ${year}`);
      if (!isNaN(testDate.getTime())) {
        monthNum = testDate.getMonth() + 1;
        monthName = MONTH_TO_FULL_NAME[monthNum] || monthName;
      }
    }
  }

  const shortMonth = MONTH_TO_SHORT_NAME[monthNum] || monthName.toLowerCase().slice(0, 3);
  const fullMonth = MONTH_TO_FULL_NAME[monthNum] || monthName;

  // Check all variations: data/daily-log/YYYY/month.json and data/YYYY/month.json
  const candidates = [
    `../../data/daily-log/${year}/${fullMonth}.json`,
    `../../data/daily-log/${year}/${shortMonth}.json`,
    `../../data/daily-log/${year}/${monthName}.json`,
    `../../data/daily-log/${year}/${monthName.toLowerCase()}.json`,
    `../../data/${year}/${fullMonth}.json`,
    `../../data/${year}/${shortMonth}.json`,
    `../../data/${year}/${monthName}.json`,
    `../../data/${year}/${monthName.toLowerCase()}.json`,
  ];

  let merged: Record<string, any> = {};
  for (const path of candidates) {
    const module = (allData as Record<string, any>)[path];
    if (module) {
      const data = module.default || module;
      if (data && typeof data === 'object') {
        merged = { ...merged, ...data };
      }
    }
  }

  return Object.keys(merged).length > 0 ? merged : null;
}

function getStoredDayData(dateString: string): DailyLogEntry {
  // 1. Try localStorage
  try {
    const local = localStorage.getItem(`lifeos_daily_log_${dateString}`);
    if (local) {
      const parsed = JSON.parse(local);
      return {
        mood: parsed.mood || '',
        sleep: parsed.sleep !== undefined ? String(parsed.sleep) : '',
        focusedTime: parsed.focusedTime !== undefined ? String(parsed.focusedTime) : '',
        summary: parsed.summary || '',
        tags: Array.isArray(parsed.tags) ? parsed.tags : [],
        highlights: Array.isArray(parsed.highlights) 
          ? [parsed.highlights[0] || '', parsed.highlights[1] || '', parsed.highlights[2] || '']
          : ['', '', '']
      };
    }
  } catch (e) {
    console.error('Error reading localStorage for daily log:', e);
  }

  // 2. Fallback to static JSON file
  const [y, m, d] = dateString.split('-').map(Number);
  const data = getMonthData(y, m);

  if (data) {
    if (data[dateString]) {
      const entry = data[dateString];
      return {
        mood: entry.mood || '',
        sleep: entry.sleep !== undefined ? String(entry.sleep) : '',
        focusedTime: entry.focusedTime !== undefined ? String(entry.focusedTime) : '',
        summary: entry.summary || '',
        tags: Array.isArray(entry.tags) ? entry.tags : [],
        highlights: Array.isArray(entry.highlights)
          ? [entry.highlights[0] || '', entry.highlights[1] || '', entry.highlights[2] || '']
          : ['', '', '']
      };
    } else if (data.days && data.days[String(d)]) {
      const entry = data.days[String(d)];
      return {
        mood: entry.mood || '',
        sleep: entry.sleep?.hours ? String(entry.sleep.hours) : (entry.sleep !== undefined ? String(entry.sleep) : ''),
        focusedTime: entry.focusedTime !== undefined ? String(entry.focusedTime) : '',
        summary: entry.summary || '',
        tags: Array.isArray(entry.tags) ? entry.tags : [],
        highlights: Array.isArray(entry.highlights)
          ? [entry.highlights[0] || '', entry.highlights[1] || '', entry.highlights[2] || '']
          : ['', '', '']
      };
    }
  }

  // 3. If today and dashboard has sleep stored, initialize sleep from dashboard
  const now = new Date();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  if (dateString === todayKey) {
    const dashSleep = localStorage.getItem(`lifeos_sleep_${todayKey}`);
    if (dashSleep) {
      return { mood: '', sleep: dashSleep, focusedTime: '', summary: '', tags: [], highlights: ['', '', ''] };
    }
  }

  return { mood: '', sleep: '', focusedTime: '', summary: '', tags: [], highlights: ['', '', ''] };
}

function generateGraphData(year: number, monthIndex: number, data: any, field: 'sleep' | 'focusedTime') {
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const graphData = [];
  let total = 0;
  let count = 0;

  const now = new Date();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  for (let i = 1; i <= daysInMonth; i++) {
    const dateString = `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
    let hours = 0;

    // Check localStorage first
    try {
      const local = localStorage.getItem(`lifeos_daily_log_${dateString}`);
      if (local) {
        const parsed = JSON.parse(local);
        if (parsed && parsed[field] !== undefined && parsed[field] !== '') {
          hours = parseFloat(parsed[field]) || 0;
        }
      }
    } catch {
      // ignore
    }

    // Check dashboard sleep if today
    if (hours === 0 && dateString === todayKey && field === 'sleep') {
      const dashSleep = localStorage.getItem(`lifeos_sleep_${todayKey}`);
      if (dashSleep) {
        hours = parseFloat(dashSleep) || 0;
      }
    }

    // Fallback to static JSON file
    if (hours === 0 && data) {
      if (data[dateString] && data[dateString][field]) {
        hours = parseFloat(data[dateString][field]) || 0;
      } else if (data.days && data.days[String(i)]) {
        const dayData = data.days[String(i)];
        if (field === 'sleep' && dayData.sleep && dayData.sleep.hours) {
          hours = parseFloat(dayData.sleep.hours) || 0;
        } else if (field === 'focusedTime' && dayData.focusedTime) {
          hours = parseFloat(dayData.focusedTime) || 0;
        }
      }
    }

    graphData.push({ day: i, hours });
    if (hours > 0) {
      total += hours;
      count++;
    }
  }

  const average = count > 0 ? (total / count).toFixed(1) : "0.0";
  return { graphData, average };
}

const MOODS = [
  { id: 'great', label: 'GREAT', emoji: '😄' },
  { id: 'good', label: 'GOOD', emoji: '🙂' },
  { id: 'neutral', label: 'NEUTRAL', emoji: '😐' },
  { id: 'bad', label: 'BAD', emoji: '☹️' },
  { id: 'terrible', label: 'TERRIBLE', emoji: '😫' },
];

const MOOD_SCORES: Record<string, number> = {
  great: 5,
  good: 4,
  neutral: 3,
  bad: 2,
  terrible: 1
};

const MOOD_DISTRIBUTION_CONFIG = [
  { id: 'great', label: 'Great', emoji: '😄', barColor: 'bg-emerald-400' },
  { id: 'good', label: 'Good', emoji: '🙂', barColor: 'bg-sky-400' },
  { id: 'neutral', label: 'Neutral', emoji: '😐', barColor: 'bg-amber-400' },
  { id: 'bad', label: 'Bad', emoji: '☹️', barColor: 'bg-orange-400' },
  { id: 'terrible', label: 'Terrible', emoji: '😫', barColor: 'bg-rose-400' },
];

const AVAILABLE_TAGS = [
  '#DeepWork',
  '#Coding',
  '#Workout',
  '#Stoic',
  '#Reading',
  '#Sprint',
  '#Recovery',
  '#Reflect'
];

function MarkdownEditor({ 
  value, 
  onChange, 
  placeholder, 
  minHeight = "160px",
  onOpenZen
}: { 
  value: string; 
  onChange: (val: string) => void; 
  placeholder: string; 
  minHeight?: string; 
  onOpenZen?: () => void;
}) {
  const [isPreview, setIsPreview] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const PROMPT_TEMPLATES = [
    {
      name: 'Evening Retrospective',
      desc: 'Wins, friction & tomorrow anchor',
      template: '## Evening Retrospective\n\n### What went exceptionally well?\n- \n\n### Where did friction or inertia occur?\n- \n\n### Keystone adjustment for tomorrow:\n- '
    },
    {
      name: 'Stoic Audit',
      desc: 'Control, composure & virtues',
      template: '## Stoic Evening Audit\n\n> "Waste no more time arguing about what a good man should be. Be one." — Marcus Aurelius\n\n- **In my direct control & executed:** \n- **Outside my control & accepted with equanimity:** \n- **Mental composure score (1-10):** '
    },
    {
      name: 'Deep Work Sprint',
      desc: 'Objectives, breakthroughs & open loops',
      template: '## Deep Work Sprint Log\n\n- **Primary focus objective:** \n- **Key breakthroughs & architectural decisions:** \n- **Remaining open loops & next action:** '
    },
    {
      name: 'Micro-Gratitude',
      desc: '3 crisp daily appreciations',
      template: '## Micro-Gratitude\n\n1. \n2. \n3. '
    }
  ];

  const applyTemplate = (tpl: string) => {
    if (!value.trim()) {
      onChange(tpl);
    } else {
      onChange(value + '\n\n' + tpl);
    }
    setShowTemplates(false);
  };

  const adjustHeight = () => {
    const textarea = textareaRef.current;
    if (textarea) {
      textarea.style.height = 'auto';
      textarea.style.height = `${Math.max(textarea.scrollHeight, parseInt(minHeight))}px`;
    }
  };

  useEffect(() => {
    if (!isPreview) {
      adjustHeight();
    }
  }, [value, isPreview]);

  const insertMarkdown = (prefix: string, suffix: string = '') => {
    const textarea = textareaRef.current;
    if (!textarea) {
      onChange(value + prefix + suffix);
      return;
    }
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = value;
    const selected = text.substring(start, end);
    const replacement = prefix + selected + suffix;
    const newSummary = text.substring(0, start) + replacement + text.substring(end);
    onChange(newSummary);

    setTimeout(() => {
      textarea.focus();
      const newPos = start + prefix.length + selected.length;
      textarea.setSelectionRange(newPos, newPos);
    }, 10);
  };

  const insertTimestamp = () => {
    const now = new Date();
    const timeStr = `\n**${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}** - `;
    insertMarkdown(timeStr);
  };

  return (
    <div className="flex flex-col w-full relative group">
      {/* Top Format Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
        {/* Quick Markdown Buttons */}
        <div className="flex items-center gap-1 bg-[var(--card-surface)] border border-white/10 rounded-xl p-1">
          <button
            type="button"
            onClick={() => insertMarkdown('**', '**')}
            className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-all"
            title="Bold"
          >
            <Bold size={13} />
          </button>
          <button
            type="button"
            onClick={() => insertMarkdown('*', '*')}
            className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-all"
            title="Italic"
          >
            <Italic size={13} />
          </button>
          <button
            type="button"
            onClick={() => insertMarkdown('## ')}
            className="px-2 py-1 text-[11px] font-bold text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-all font-mono"
            title="Heading 2"
          >
            H2
          </button>
          <button
            type="button"
            onClick={() => insertMarkdown('- ')}
            className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-all"
            title="Bullet List"
          >
            <List size={13} />
          </button>
          <button
            type="button"
            onClick={() => insertMarkdown('- [ ] ')}
            className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-all"
            title="Task / Checklist"
          >
            <CheckSquare size={13} />
          </button>
          <button
            type="button"
            onClick={() => insertMarkdown('> ')}
            className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-all"
            title="Quote"
          >
            <Quote size={13} />
          </button>
          <button
            type="button"
            onClick={insertTimestamp}
            className="flex items-center gap-1 px-2 py-1 text-[10px] font-mono text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 rounded-lg transition-all font-bold"
            title="Insert Time Stamp"
          >
            <Clock size={11} />
            <span>Time</span>
          </button>

          {/* Prompt Sparks dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowTemplates(!showTemplates)}
              className="flex items-center gap-1 px-2 py-1 text-[10px] font-mono text-amber-400 hover:text-amber-300 hover:bg-amber-500/10 rounded-lg transition-all font-bold"
              title="Insert Guided Reflection Prompts"
            >
              <Sparkles size={11} />
              <span>Sparks</span>
            </button>

            {showTemplates && (
              <>
                <div 
                  className="fixed inset-0 z-20" 
                  onClick={() => setShowTemplates(false)} 
                />
                <div className="absolute left-0 mt-2 w-64 bg-[var(--card-surface)] border border-amber-500/30 rounded-2xl p-2 shadow-2xl z-30 flex flex-col gap-1">
                  <div className="px-3 py-1.5 border-b border-white/5 flex items-center justify-between">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 font-bold flex items-center gap-1.5">
                      <Sparkles size={11} />
                      Reflection Sparks
                    </span>
                  </div>
                  {PROMPT_TEMPLATES.map((pt) => (
                    <button
                      key={pt.name}
                      type="button"
                      onClick={() => applyTemplate(pt.template)}
                      className="w-full text-left p-2.5 rounded-xl hover:bg-white/5 transition-all text-xs group/item"
                    >
                      <div className="font-serif font-bold text-white group-hover/item:text-amber-300 text-xs">
                        {pt.name}
                      </div>
                      <div className="text-[10px] font-mono text-zinc-500 mt-0.5">
                        {pt.desc}
                      </div>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>

        {/* View Toggle and Zen Mode */}
        <div className="flex items-center gap-2">
          {onOpenZen && (
            <button
              type="button"
              onClick={onOpenZen}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 rounded-xl text-xs font-mono font-bold transition-all active:scale-95 shadow-sm"
              title="Open Distraction-Free Zen Writing Sanctuary"
            >
              <Maximize2 size={13} />
              <span>Zen Sanctuary</span>
            </button>
          )}

          <button 
            type="button"
            onClick={() => setIsPreview(!isPreview)}
            className={`flex items-center gap-1 px-3 py-1.5 text-xs rounded-xl font-mono border transition-all ${
              isPreview 
                ? 'bg-indigo-600 border-indigo-500 text-white' 
                : 'bg-[var(--card-surface)] border-white/10 text-zinc-400 hover:text-white hover:bg-white/5'
            }`}
            title={isPreview ? "Switch to Edit Mode" : "Switch to Markdown Preview"}
          >
            {isPreview ? <Edit2 size={12} /> : <Eye size={12} />}
            <span>{isPreview ? "Edit" : "Preview"}</span>
          </button>
        </div>
      </div>
      
      {isPreview ? (
        <div 
          className="w-full bg-[var(--card-surface)] border border-white/10 rounded-3xl p-6 text-zinc-300 transition-all text-sm leading-relaxed shadow-inner"
          style={{ minHeight }}
        >
          {value ? (
            <div className="prose prose-invert max-w-none">
              <Markdown 
                components={{
                  h1: ({node, ...props}) => <h1 className="text-2xl font-serif font-bold text-emerald-400 mt-4 mb-2 tracking-tight" {...props} />,
                  h2: ({node, ...props}) => <h2 className="text-xl font-serif font-bold text-sky-400 mt-4 mb-2 tracking-tight" {...props} />,
                  h3: ({node, ...props}) => <h3 className="text-lg font-serif font-bold text-amber-400 mt-3 mb-2 tracking-tight" {...props} />,
                  p: ({node, ...props}) => <p className="mb-4 whitespace-pre-wrap leading-relaxed text-zinc-300" {...props} />,
                  ul: ({node, ...props}) => <ul className="list-disc ml-5 mb-4 text-zinc-400 space-y-1" {...props} />,
                  ol: ({node, ...props}) => <ol className="list-decimal ml-5 mb-4 text-zinc-400 space-y-1" {...props} />,
                  li: ({node, ...props}) => <li className="pl-1" {...props} />,
                  blockquote: ({node, ...props}) => <blockquote className="border-l-2 border-amber-500/50 pl-4 italic text-zinc-400 my-4" {...props} />,
                  code: ({node, ...props}) => <code className="bg-white/10 px-1.5 py-0.5 rounded text-amber-300 font-mono text-xs" {...props} />,
                  strong: ({node, ...props}) => <strong className="text-white font-semibold" {...props} />,
                }}
              >
                {value.replace(/\\n/g, '\n').replace(/^(#{1,6})(?!#|\s)/gm, '$1 ')}
              </Markdown>
            </div>
          ) : (
            <span className="text-zinc-600 italic font-mono text-[11px] tracking-widest uppercase">Void... write archival notes to populate.</span>
          )}
        </div>
      ) : (
        <textarea
          ref={textareaRef}
          aria-label="Journal entry"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            adjustHeight();
          }}
          placeholder={placeholder}
          className="w-full bg-[var(--card-surface)] border border-white/10 rounded-3xl p-6 text-zinc-200 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500/50 focus:bg-[var(--card-surface)] transition-all resize-none text-sm leading-relaxed overflow-hidden font-sans shadow-inner"
          style={{ minHeight }}
        />
      )}
    </div>
  );
}

function StatChart({ 
  title, 
  color, 
  field, 
  selectedDate, 
  updateTrigger = 0 
}: { 
  title: string; 
  color: string; 
  field: 'sleep' | 'focusedTime'; 
  selectedDate: Date; 
  updateTrigger?: number; 
}) {
  const [monthDate, setMonthDate] = useState(() => {
    const d = new Date(selectedDate);
    d.setDate(1);
    return d;
  });

  useEffect(() => {
    const d = new Date(selectedDate);
    d.setDate(1);
    setMonthDate(d);
  }, [selectedDate]);

  const [isExpanded, setIsExpanded] = useState(false);

  const year = monthDate.getFullYear();
  const monthName = monthDate.toLocaleString('default', { month: 'long' });
  const monthIndex = monthDate.getMonth();

  // Load and calculate graph data (reacts to updateTrigger)
  const { graphData, average } = useMemo(() => {
    const monthData = getMonthData(year, monthName);
    return generateGraphData(year, monthIndex, monthData, field);
  }, [year, monthIndex, monthName, field, updateTrigger]);

  const handleMonthChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.value) {
      const [y, m] = e.target.value.split('-').map(Number);
      setMonthDate(new Date(y, m - 1, 1));
    }
  };

  const monthString = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;
  const displayMonth = `${monthName}, ${year}`;

  const chartContent = (isExpandedView: boolean) => (
    <div className="flex-1 flex flex-col h-full">
      <div className="flex items-start justify-between mb-8">
        <div>
          <h3 className={`text-white font-serif font-bold mb-1.5 ${isExpandedView ? 'text-4xl' : 'text-2xl'}`}>{title}</h3>
          <div className="flex items-baseline gap-2">
            <span className={`font-mono font-bold tracking-tighter ${isExpandedView ? 'text-6xl underline decoration-indigo-500/20' : 'text-4xl'}`} style={{ color }}>
              {average}
            </span>
            <span className={`text-zinc-500 font-mono text-[10px] tracking-widest uppercase ${isExpandedView ? 'mb-2' : ''}`}>
              Avg hours / day
            </span>
          </div>
        </div>

        <div className={`flex items-center gap-3 ${isExpandedView ? 'mr-12' : ''}`}>
          {/* Date Selector */}
          <div className={`relative flex items-center gap-3 bg-white/[0.03] border border-white/10 rounded-2xl cursor-pointer hover:bg-white/[0.08] transition-all group ${isExpandedView ? 'px-6 py-3' : 'px-4 py-2'}`}>
            <span className="text-zinc-300 text-[10px] font-mono tracking-widest uppercase group-hover:text-white transition-colors">{displayMonth}</span>
            <Calendar size={isExpandedView ? 18 : 14} className="text-zinc-400 group-hover:text-zinc-200 transition-colors" />
            <input 
              type="month" 
              value={monthString}
              onChange={handleMonthChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" 
            />
          </div>

          {/* Expand */}
          {!isExpandedView && (
            <button 
              onClick={() => setIsExpanded(true)}
              className="p-2.5 bg-white/[0.03] border border-white/10 rounded-2xl text-zinc-400 hover:text-white hover:bg-white/[0.08] transition-all"
              title="Expand Chart"
            >
              <Maximize2 size={16} />
            </button>
          )}
        </div>
      </div>

      <div className={`w-full ${isExpandedView ? 'flex-1 min-h-[400px]' : 'h-[240px]'}`}>
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={graphData} margin={isExpandedView ? { top: 20, right: 20, left: -20, bottom: 20 } : { top: 10, right: 0, left: -30, bottom: 0 }}>
            <defs>
              <linearGradient id={`color-${title.replace(/\s+/g, '')}${isExpandedView ? '-expanded' : ''}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={color} stopOpacity={0.25}/>
                <stop offset="95%" stopColor={color} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="8 8" vertical={false} stroke="#ffffff08" />
            <XAxis 
              dataKey="day" 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#71717a', fontSize: isExpandedView ? 12 : 10, fontFamily: 'monospace' }}
              dy={isExpandedView ? 15 : 10}
            />
            <YAxis 
              axisLine={false} 
              tickLine={false} 
              tick={{ fill: '#71717a', fontSize: isExpandedView ? 12 : 10, fontFamily: 'monospace' }}
              ticks={[0, 4, 8, 12]}
            />
            <Tooltip 
              contentStyle={{ backgroundColor: '#07070c', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '16px', color: '#fff', padding: isExpandedView ? '16px' : '12px', boxShadow: '0 20px 50px rgba(0,0,0,0.8)' }}
              itemStyle={{ color: '#fff', fontSize: isExpandedView ? '18px' : '14px', fontWeight: 'bold', fontFamily: 'monospace' }}
              labelStyle={{ color: '#a1a1aa', marginBottom: isExpandedView ? '8px' : '4px', fontSize: isExpandedView ? '12px' : '10px', textTransform: 'uppercase', letterSpacing: '1px' }}
              formatter={(value: number) => [`${value.toFixed(1)} hrs`, '']}
              labelFormatter={(label) => `${year}-${String(monthIndex + 1).padStart(2, '0')}-${String(label).padStart(2, '0')}`}
              cursor={{ stroke: '#ffffff15', strokeWidth: 1 }}
            />
            <Area 
              type="monotone" 
              dataKey="hours" 
              stroke={color} 
              strokeWidth={isExpandedView ? 4 : 2.5}
              fillOpacity={1} 
              fill={`url(#color-${title.replace(/\s+/g, '')}${isExpandedView ? '-expanded' : ''})`} 
              animationDuration={350}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );

  return (
    <>
      <div className="bg-transparent rounded-3xl p-6 sm:p-8 flex flex-col">
        {chartContent(false)}
      </div>

      {/* Expanded Modal */}
      <AnimatePresence>
        {isExpanded && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.2 }}
              className="bg-[var(--card-surface)] border border-white/10 rounded-3xl p-6 sm:p-10 w-full max-w-6xl shadow-2xl relative flex flex-col"
              style={{ height: '80vh' }}
            >
              <button 
                onClick={() => setIsExpanded(false)}
                className="absolute top-6 right-6 p-2.5 bg-[var(--card-surface)] border border-white/10 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors z-10"
              >
                <X size={20} />
              </button>
              
              {chartContent(true)}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

interface DailyLogProps {
  initialDate?: string | null;
}

export function DailyLog({ initialDate }: DailyLogProps) {
  const [currentDate, setCurrentDate] = useState(() => {
    if (initialDate) {
      const [y, m, d] = initialDate.split('-').map(Number);
      return new Date(y, m - 1, d);
    }
    return new Date();
  }); 
  
  // Format date to YYYY-MM-DD
  const dateString = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}-${String(currentDate.getDate()).padStart(2, '0')}`;
  
  const now = new Date();
  const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const isToday = dateString === todayKey;

  // Form State
  const [mood, setMood] = useState<string>('');
  const [sleep, setSleep] = useState('');
  const [focusedTime, setFocusedTime] = useState('');
  const [summary, setSummary] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [highlights, setHighlights] = useState<[string, string, string]>(['', '', '']);

  // UI state
  const [isAddDataOpen, setIsAddDataOpen] = useState(false);
  const [isJsonOpen, setIsJsonOpen] = useState(false);
  const [isZenOpen, setIsZenOpen] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [chartView, setChartView] = useState<'dual' | 'focus' | 'recovery'>('dual');
  const [exportScope, setExportScope] = useState<'day' | 'month'>('day');
  const [tempSleep, setTempSleep] = useState('');
  const [tempFocusedTime, setTempFocusedTime] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving' | 'idle'>('idle');
  const [updateTrigger, setUpdateTrigger] = useState(0);
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  // Avoid saving during initial date data load
  const isInitialLoad = useRef(true);

  // Update currentDate if initialDate changes from outside
  useEffect(() => {
    if (initialDate) {
      const [y, m, d] = initialDate.split('-').map(Number);
      setCurrentDate(new Date(y, m - 1, d));
    }
  }, [initialDate]);

  // Load data whenever dateString changes
  useEffect(() => {
    isInitialLoad.current = true;
    const dayData = getStoredDayData(dateString);
    setMood(dayData.mood);
    setSleep(dayData.sleep);
    setFocusedTime(dayData.focusedTime);
    setSummary(dayData.summary);
    setTags(dayData.tags || []);
    setHighlights(dayData.highlights || ['', '', '']);
    setSaveStatus('idle');

    const timer = setTimeout(() => {
      isInitialLoad.current = false;
    }, 50);

    return () => clearTimeout(timer);
  }, [dateString]);

  // Unified Save Helper
  const persistEntry = (
    newMood: string, 
    newSleep: string, 
    newFocused: string, 
    newSummary: string,
    newTags: string[] = tags,
    newHighlights: [string, string, string] = highlights
  ) => {
    if (isInitialLoad.current) return;
    setSaveStatus('saving');

    const entry: DailyLogEntry = {
      mood: newMood,
      sleep: newSleep,
      focusedTime: newFocused,
      summary: newSummary,
      tags: newTags,
      highlights: newHighlights
    };

    try {
      localStorage.setItem(`lifeos_daily_log_${dateString}`, JSON.stringify(entry));
      
      // If it's today, also sync sleep with Dashboard vitals
      if (dateString === todayKey && newSleep) {
        localStorage.setItem(`lifeos_sleep_${todayKey}`, newSleep);
      }

      setSaveStatus('saved');
      setUpdateTrigger(prev => prev + 1);
    } catch (e) {
      console.error('Failed to save daily log entry:', e);
      setSaveStatus('idle');
    }
  };

  // Auto-save debounced when fields change
  useEffect(() => {
    if (isInitialLoad.current) return;

    const handler = setTimeout(() => {
      persistEntry(mood, sleep, focusedTime, summary, tags, highlights);
    }, 400);

    return () => clearTimeout(handler);
  }, [mood, sleep, focusedTime, summary, tags, highlights]);

  const changeDate = (days: number) => {
    const newDate = new Date(currentDate);
    newDate.setDate(newDate.getDate() + days);
    setCurrentDate(newDate);
  };

  const jumpToToday = () => {
    setCurrentDate(new Date());
  };

  const adjustSleep = (delta: number) => {
    const current = parseFloat(sleep) || 0;
    const next = Math.max(0, Math.min(24, Math.round((current + delta) * 10) / 10));
    const nextStr = next === 0 ? '' : String(next);
    setSleep(nextStr);
    persistEntry(mood, nextStr, focusedTime, summary, tags, highlights);
  };

  const adjustFocusedTime = (delta: number) => {
    const current = parseFloat(focusedTime) || 0;
    const next = Math.max(0, Math.min(24, Math.round((current + delta) * 10) / 10));
    const nextStr = next === 0 ? '' : String(next);
    setFocusedTime(nextStr);
    persistEntry(mood, sleep, nextStr, summary, tags, highlights);
  };

  const toggleTag = (tag: string) => {
    const nextTags = tags.includes(tag) 
      ? tags.filter(t => t !== tag) 
      : [...tags, tag];
    setTags(nextTags);
    persistEntry(mood, sleep, focusedTime, summary, nextTags, highlights);
  };

  const updateHighlight = (index: 0 | 1 | 2, val: string) => {
    const next: [string, string, string] = [...highlights] as [string, string, string];
    next[index] = val;
    setHighlights(next);
    persistEntry(mood, sleep, focusedTime, summary, tags, next);
  };

  const handleClearDay = () => {
    try {
      localStorage.removeItem(`lifeos_daily_log_${dateString}`);
      setMood('');
      setSleep('');
      setFocusedTime('');
      setSummary('');
      setTags([]);
      setHighlights(['', '', '']);
      setSaveStatus('idle');
      setShowClearConfirm(false);
      setUpdateTrigger(prev => prev + 1);
    } catch (e) {
      console.error(e);
    }
  };

  // Generate Single Day JSON
  const generateDayJson = () => {
    const entry = {
      mood: mood || "",
      sleep: sleep || "",
      focusedTime: focusedTime || "",
      summary: summary || ""
    };
    return `"${dateString}": ${JSON.stringify(entry, null, 2)}`;
  };

  // Generate Full Month JSON
  const generateMonthJson = () => {
    const year = currentDate.getFullYear();
    const monthIndex = currentDate.getMonth();
    const monthNum = monthIndex + 1;
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const staticMonth = getMonthData(year, monthNum) || {};

    const monthObj: Record<string, any> = {};

    for (let i = 1; i <= daysInMonth; i++) {
      const dStr = `${year}-${String(monthNum).padStart(2, '0')}-${String(i).padStart(2, '0')}`;
      const dayData = getStoredDayData(dStr);
      
      // If day has any data
      if (dayData.mood || dayData.sleep || dayData.focusedTime || dayData.summary || dayData.tags?.length || dayData.highlights?.some(Boolean)) {
        monthObj[dStr] = {
          mood: dayData.mood || "",
          sleep: dayData.sleep || "",
          focusedTime: dayData.focusedTime || "",
          summary: dayData.summary || "",
          ...(dayData.tags?.length ? { tags: dayData.tags } : {}),
          ...(dayData.highlights?.some(Boolean) ? { highlights: dayData.highlights } : {})
        };
      } else if (staticMonth[dStr]) {
        monthObj[dStr] = staticMonth[dStr];
      }
    }

    return JSON.stringify(monthObj, null, 2);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    });
  };

  const downloadJsonFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getGithubUrl = (date: Date) => {
    const year = date.getFullYear();
    const monthNum = date.getMonth() + 1;
    const fullMonth = MONTH_TO_FULL_NAME[monthNum] || 'September';
    return `https://github.com/atharvahadke/LifeOS-atharva/blob/main/data/daily-log/${year}/${fullMonth}.json`;
  };

  const wordCount = summary.trim() ? summary.trim().split(/\s+/).length : 0;

  // 7-Day Horizon Strip calculation
  const weekDays = useMemo(() => {
    const curr = new Date(currentDate);
    const day = curr.getDay();
    // Monday is 1, Sunday is 0 -> adjust so Monday is first
    const diffToMonday = (day === 0 ? -6 : 1) - day;
    const monday = new Date(curr);
    monday.setDate(curr.getDate() + diffToMonday);

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      
      let hasEntry = false;
      let dayMood = '';
      try {
        const local = localStorage.getItem(`lifeos_daily_log_${dStr}`);
        if (local) {
          const p = JSON.parse(local);
          if (p.mood || p.sleep || p.focusedTime || p.summary) {
            hasEntry = true;
            dayMood = p.mood;
          }
        }
      } catch {}

      const dayName = d.toLocaleDateString('default', { weekday: 'short' });

      return {
        date: d,
        dateString: dStr,
        dayNumber: d.getDate(),
        dayName,
        isCurrent: dStr === dateString,
        isToday: dStr === todayKey,
        hasEntry,
        mood: dayMood
      };
    });
  }, [currentDate, dateString, todayKey, updateTrigger]);

  // Monthly Mood Average & Distribution
  const monthlyMoodStats = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const monthName = currentDate.toLocaleString('default', { month: 'long' });
    const shortMonth = currentDate.toLocaleString('default', { month: 'short' });

    let totalScore = 0;
    let loggedDays = 0;
    const distribution: Record<string, number> = {
      great: 0,
      good: 0,
      neutral: 0,
      bad: 0,
      terrible: 0,
    };

    for (let d = 1; d <= daysInMonth; d++) {
      const dStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      let dayMood = '';
      if (dStr === dateString) {
        dayMood = mood;
      } else {
        const dayData = getStoredDayData(dStr);
        dayMood = dayData.mood || '';
      }

      const score = MOOD_SCORES[dayMood] || 0;
      if (score > 0) {
        totalScore += score;
        loggedDays++;
        if (distribution[dayMood] !== undefined) {
          distribution[dayMood]++;
        }
      }
    }

    const averageScore = loggedDays > 0 ? totalScore / loggedDays : 0;
    const averageFormatted = loggedDays > 0 ? averageScore.toFixed(1) : '—';

    // Find dominant mood
    let dominantMood = '';
    let maxCount = 0;
    Object.entries(distribution).forEach(([mId, count]) => {
      if (count > maxCount) {
        maxCount = count;
        dominantMood = mId;
      }
    });

    const dominantMoodData = MOODS.find(m => m.id === dominantMood);

    // Qualitative status badge based on average
    let statusLabel = 'No Logs';
    let statusColor = 'text-zinc-500 border-zinc-500/20 bg-zinc-500/10';
    if (loggedDays > 0) {
      if (averageScore >= 4.2) {
        statusLabel = 'Optimal';
        statusColor = 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
      } else if (averageScore >= 3.4) {
        statusLabel = 'Favorable';
        statusColor = 'text-sky-400 border-sky-500/30 bg-sky-500/10';
      } else if (averageScore >= 2.6) {
        statusLabel = 'Equilibrium';
        statusColor = 'text-amber-400 border-amber-500/30 bg-amber-500/10';
      } else if (averageScore >= 1.8) {
        statusLabel = 'Challenging';
        statusColor = 'text-orange-400 border-orange-500/30 bg-orange-500/10';
      } else {
        statusLabel = 'Depleted';
        statusColor = 'text-rose-400 border-rose-500/30 bg-rose-500/10';
      }
    }

    return {
      year,
      monthName,
      shortMonth,
      daysInMonth,
      loggedDays,
      averageScore,
      averageFormatted,
      distribution,
      dominantMood,
      dominantMoodData,
      statusLabel,
      statusColor,
      coveragePercent: Math.round((loggedDays / daysInMonth) * 100)
    };
  }, [currentDate, dateString, mood, updateTrigger]);

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col gap-8 w-full max-w-[1600px] mx-auto pb-20 relative"
    >
      {/* Ambient background depth glows matching Dashboard */}
      <div className="absolute -top-20 left-1/2 -translate-x-1/2 w-full max-w-4xl h-96 bg-indigo-500/[0.04] blur-[140px] rounded-full pointer-events-none" />
      <div className="absolute top-80 right-0 w-80 h-80 bg-emerald-500/[0.03] blur-[120px] rounded-full pointer-events-none" />
      <div className="absolute bottom-40 left-0 w-96 h-96 bg-sky-500/[0.03] blur-[130px] rounded-full pointer-events-none" />

      {/* Zen Mode Distraction-Free Writer Modal */}
      <DailyLogZenModal
        isOpen={isZenOpen}
        onClose={() => setIsZenOpen(false)}
        summary={summary}
        onSummaryChange={(val) => {
          setSummary(val);
          persistEntry(mood, sleep, focusedTime, val, tags, highlights);
        }}
        dateString={dateString}
        moodEmoji={MOODS.find(m => m.id === mood)?.emoji}
        wordCount={wordCount}
      />

      {/* Chronicle Archives & Past Entries Modal */}
      <DailyLogArchiveModal
        isOpen={isArchiveOpen}
        onClose={() => setIsArchiveOpen(false)}
        currentSelectedDate={dateString}
        onSelectDate={(newDateStr) => {
          const [y, m, d] = newDateStr.split('-').map(Number);
          setCurrentDate(new Date(y, m - 1, d));
        }}
      />

      {/* Metrics Quick Entry Modal */}
      <AnimatePresence>
        {isAddDataOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }}
              className="bg-[var(--card-surface)] border border-white/10 rounded-[2.5rem] p-8 sm:p-10 w-full max-w-md shadow-[0_20px_50px_rgba(0,0,0,0.8)] relative overflow-hidden"
            >
              <div className="absolute -top-32 -right-32 w-64 h-64 bg-indigo-500/10 blur-[100px] rounded-full" />
              <div className="absolute -bottom-32 -left-32 w-64 h-64 bg-emerald-500/10 blur-[100px] rounded-full" />
              
              <div className="flex items-center justify-between mb-8 relative z-10">
                <div className="flex flex-col">
                  <h3 className="text-2xl sm:text-3xl font-serif font-bold text-white tracking-tight">Daily Vitals</h3>
                  <p className="text-zinc-500 font-mono text-[10px] tracking-widest uppercase mt-1">{dateString}</p>
                </div>
                <button 
                  onClick={() => setIsAddDataOpen(false)} 
                  className="p-2.5 hover:bg-white/5 rounded-2xl text-zinc-500 hover:text-white transition-all active:scale-95"
                >
                  <X size={20} />
                </button>
              </div>
              
              <div className="space-y-6 relative z-10">
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <label className="text-zinc-400 font-mono text-[10px] tracking-widest uppercase">Rest & Recovery (Sleep)</label>
                    <span className="text-indigo-400 font-mono text-xs">{tempSleep || '0'}h</span>
                  </div>
                  <div className="relative group">
                    <input 
                      type="number" 
                      step="0.5"
                      min="0"
                      max="24"
                      value={tempSleep}
                      onChange={(e) => setTempSleep(e.target.value)}
                      placeholder="7.5"
                      className="w-full bg-[var(--card-surface)] border border-white/10 rounded-2xl p-5 text-white font-serif text-2xl focus:outline-none focus:border-indigo-500/50 transition-all placeholder:text-zinc-700 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <Moon className="absolute right-5 top-1/2 -translate-y-1/2 text-zinc-600 group-focus-within:text-indigo-400 transition-colors" size={24} />
                  </div>
                </div>
                
                <div className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <label className="text-zinc-400 font-mono text-[10px] tracking-widest uppercase">Cognitive Focus (Deep Work)</label>
                    <span className="text-emerald-400 font-mono text-xs">{tempFocusedTime || '0'}h</span>
                  </div>
                  <div className="relative group">
                    <input 
                      type="number" 
                      step="0.5"
                      min="0"
                      max="24"
                      value={tempFocusedTime}
                      onChange={(e) => setTempFocusedTime(e.target.value)}
                      placeholder="4.0"
                      className="w-full bg-[var(--card-surface)] border border-white/10 rounded-2xl p-5 text-white font-serif text-2xl focus:outline-none focus:border-emerald-500/50 transition-all placeholder:text-zinc-700 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                    />
                    <Timer className="absolute right-5 top-1/2 -translate-y-1/2 text-zinc-600 group-focus-within:text-emerald-400 transition-colors" size={24} />
                  </div>
                </div>
                
                <button 
                  onClick={() => {
                    setSleep(tempSleep);
                    setFocusedTime(tempFocusedTime);
                    persistEntry(mood, tempSleep, tempFocusedTime, summary, tags, highlights);
                    setIsAddDataOpen(false);
                  }}
                  className="w-full h-14 bg-white text-black font-bold text-sm uppercase tracking-wider rounded-2xl transition-all active:scale-[0.98] shadow-2xl hover:bg-zinc-200 mt-2 flex items-center justify-center gap-2"
                >
                  <span>Save Vitals</span>
                  <CheckIcon size={18} />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* JSON Generation / Export Dialog */}
      <AnimatePresence>
        {isJsonOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 30 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 30 }}
              className="bg-[var(--card-surface)] border border-white/10 rounded-[2.5rem] p-8 sm:p-10 w-full max-w-2xl shadow-[0_20px_50px_rgba(0,0,0,0.8)] relative overflow-hidden"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex flex-col">
                  <h3 className="text-2xl sm:text-3xl font-serif font-bold text-white tracking-tight">System Export</h3>
                  <p className="text-zinc-500 font-mono text-[10px] tracking-widest uppercase mt-1">JSON Manifest</p>
                </div>
                <button 
                  onClick={() => setIsJsonOpen(false)} 
                  className="p-2.5 hover:bg-white/5 rounded-2xl text-zinc-500 hover:text-white transition-all active:scale-95"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Scope Switcher: This Day vs Full Month */}
              <div className="flex items-center gap-2 mb-5 bg-[var(--card-surface)] p-1.5 rounded-2xl border border-white/10">
                <button
                  onClick={() => setExportScope('day')}
                  className={`flex-1 py-2 rounded-xl text-xs font-mono uppercase tracking-wider font-bold transition-all ${
                    exportScope === 'day' 
                      ? 'bg-indigo-600 text-white shadow-lg' 
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Selected Day ({dateString})
                </button>
                <button
                  onClick={() => setExportScope('month')}
                  className={`flex-1 py-2 rounded-xl text-xs font-mono uppercase tracking-wider font-bold transition-all ${
                    exportScope === 'month' 
                      ? 'bg-emerald-600 text-white shadow-lg' 
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  Full Month ({currentDate.toLocaleString('default', { month: 'long', year: 'numeric' })})
                </button>
              </div>
              
              <div className="relative group">
                <pre className="relative w-full bg-[var(--card-surface)] border border-white/10 rounded-2xl p-6 text-emerald-400 font-mono text-xs overflow-x-auto max-h-[340px] leading-relaxed custom-scrollbar">
                  {exportScope === 'day' ? generateDayJson() : generateMonthJson()}
                </pre>

                <div className="absolute top-3 right-3 flex gap-2">
                  <button 
                    onClick={() => copyToClipboard(exportScope === 'day' ? generateDayJson() : generateMonthJson())}
                    className="p-2.5 bg-white/10 hover:bg-white/20 border border-white/15 text-white rounded-xl transition-all flex items-center gap-2 text-[10px] font-bold font-mono tracking-widest active:scale-95 shadow-md"
                  >
                    {isCopied ? <CheckIcon size={14} className="text-emerald-400" /> : <Copy size={14} />}
                    <span>{isCopied ? 'COPIED' : 'COPY'}</span>
                  </button>
                  {exportScope === 'month' && (
                    <button 
                      onClick={() => {
                        const monthNum = currentDate.getMonth() + 1;
                        const fullMonth = MONTH_TO_FULL_NAME[monthNum] || 'September';
                        downloadJsonFile(`${fullMonth}.json`, generateMonthJson());
                      }}
                      className="p-2.5 bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-300 rounded-xl transition-all flex items-center gap-2 text-[10px] font-bold font-mono tracking-widest active:scale-95"
                    >
                      <Download size={14} />
                      <span>DOWNLOAD</span>
                    </button>
                  )}
                </div>
              </div>
              
              <div className="mt-6 p-4 sm:p-5 bg-white/[0.03] border border-white/10 rounded-2xl flex gap-3 items-start">
                <div className="p-2.5 bg-indigo-500/10 rounded-xl text-indigo-400 shrink-0">
                  <Code size={18} />
                </div>
                <p className="text-zinc-400 text-xs font-mono leading-relaxed mt-0.5">
                  Save or copy this JSON into <span className="text-indigo-300">/data/daily-log/{currentDate.getFullYear()}/{MONTH_TO_FULL_NAME[currentDate.getMonth() + 1] || 'September'}.json</span> to archive permanently in your repository.
                </p>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Clear Day Confirmation Dialog */}
      <AnimatePresence>
        {showClearConfirm && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-[var(--card-surface)] border border-rose-500/30 rounded-3xl p-6 sm:p-8 w-full max-w-sm shadow-2xl text-center"
            >
              <div className="w-12 h-12 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mx-auto mb-4">
                <Trash2 size={24} />
              </div>
              <h4 className="text-lg font-bold text-white mb-1">Clear Entry for {dateString}?</h4>
              <p className="text-xs text-zinc-400 mb-6">This will reset your mood, metrics, tags, highlights, and notes for this date.</p>
              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowClearConfirm(false)}
                  className="flex-1 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-mono"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleClearDay}
                  className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold font-mono"
                >
                  Clear Entry
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <header className="book-date">
        <div className="book-title"><div><p className="section-kicker"><BookOpen size={15}/>Daily log</p><h1>{currentDate.toLocaleDateString('en-GB',{weekday:'long'})}</h1><p>{currentDate.toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})}</p></div>
        <div className="book-stamp" aria-hidden="true"><small>{currentDate.toLocaleDateString('en-GB',{month:'short'})}</small><strong>{String(currentDate.getDate()).padStart(2,'0')}</strong></div></div>
        <div className="book-week">{weekDays.map(wd=><button key={wd.dateString} title={wd.dateString} aria-label={wd.dateString+(wd.hasEntry?', logged':'')} aria-pressed={wd.isCurrent} onClick={()=>setCurrentDate(wd.date)}><small>{wd.dayName}</small><b>{wd.dayNumber}</b><i data-entry={wd.hasEntry}/></button>)}</div>
        <div className="book-tools"><button title="Previous day" onClick={()=>changeDate(-1)}><ChevronLeft size={17}/></button><label><Calendar size={15}/><input aria-label="Choose log date" type="date" value={dateString} onChange={e=>{if(e.target.value){const [y,m,d]=e.target.value.split('-').map(Number);setCurrentDate(new Date(y,m-1,d));}}}/></label><button title="Next day" onClick={()=>changeDate(1)}><ChevronRight size={17}/></button>{!isToday && <button onClick={jumpToToday}>Today</button>}
        <div className="book-actions"><button onClick={()=>setIsArchiveOpen(true)}><Layers size={16}/> Archive</button><a href={getGithubUrl(currentDate)} target="_blank" rel="noreferrer" title="Open month on GitHub"><Github size={16}/></a><button title="Export entry" onClick={()=>setIsJsonOpen(true)}><Code size={16}/></button></div></div>
      </header>
      <div className="book-checkin"><section className="book-mood"><h2>How did you feel?</h2><div>{MOODS.map(m=><button key={m.id} aria-pressed={mood===m.id} onClick={()=>{const next=mood===m.id?'':m.id;setMood(next);persistEntry(next,sleep,focusedTime,summary,tags,highlights);}}><b>{m.emoji}</b><small>{m.label}</small></button>)}</div></section>
        {[{name:'Sleep',value:sleep,set:setSleep,adjust:adjustSleep,icon:Moon},{name:'Focus',value:focusedTime,set:setFocusedTime,adjust:adjustFocusedTime,icon:Timer}].map(metric=><section className={'book-metric '+metric.name.toLowerCase()} key={metric.name}><h2><metric.icon size={17}/>{metric.name}</h2><div><input aria-label={metric.name+' hours'} type="number" min="0" max="24" step="0.5" placeholder="0" value={metric.value} onChange={e=>metric.set(e.target.value)}/><small>hrs</small></div><div className="book-steps">{[-0.5,0.5].map(step=><button key={step} aria-label={metric.name+' '+step+' hours'} onClick={()=>metric.adjust(step)}>{step<0?'−':'+'} ½h</button>)}</div></section>)}
      </div>
      {/* Middle Row: Archival Notes & Journaling */}
      <div className="book-editor">
        <div className="bg-[var(--card-surface)] border border-white/10 rounded-[2.5rem] sm:rounded-[3rem] p-7 sm:p-10 shadow-[0_20px_50px_rgba(0,0,0,0.8)] flex flex-col relative overflow-hidden group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/[0.03] blur-3xl rounded-full -mr-16 -mt-16 group-hover:bg-amber-500/10 transition-colors pointer-events-none" />
          
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-amber-500/10 flex items-center justify-center border border-amber-500/20 shadow-[0_0_20px_rgba(245,158,11,0.05)]">
                <Edit2 size={18} className="text-amber-400" />
              </div>
              <div className="flex flex-col">
                <h3 className="text-amber-400 font-mono text-[10px] tracking-[0.3em] uppercase font-bold">Journal</h3>
                <p className="text-zinc-500 font-mono text-[10px] tracking-tight mt-0.5">Notes for {currentDate.toLocaleDateString("en-GB",{day:"numeric",month:"long"})}</p>
              </div>
            </div>

            {/* Clear Day Action */}
            {(summary || mood || sleep || focusedTime || tags.length > 0 || highlights.some(Boolean)) && (
              <button
                type="button"
                onClick={() => setShowClearConfirm(true)}
                className="p-2.5 rounded-xl text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors flex items-center gap-1.5 text-xs font-mono cursor-pointer"
                title="Clear day's entry"
              >
                <Trash2 size={15} />
                <span className="hidden sm:inline text-[10px] uppercase tracking-wider">Clear Day</span>
              </button>
            )}
          </div>
          
          <div className="max-h-[800px] overflow-y-auto custom-scrollbar-thin">
            <MarkdownEditor 
              value={summary}
              onChange={setSummary}
              placeholder="What do you want to remember about this day?"
              minHeight="240px"
              onOpenZen={() => setIsZenOpen(true)}
            />
          </div>
          
          {/* Status & Stats Footer */}
          <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              {saveStatus === 'saving' ? (
                <span className="flex items-center gap-1.5 text-indigo-400 font-mono text-[10px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-ping" />
                  Saving to browser storage...
                </span>
              ) : (
                <span className="flex items-center gap-1.5 text-emerald-400/90 font-mono text-[10px]">
                  <Check size={12} strokeWidth={2.5} />
                  Auto-saved locally
                </span>
              )}
            </div>

            <div className="flex items-center gap-4 text-zinc-500 font-mono text-[10px]">
              <span>{wordCount} {wordCount === 1 ? 'word' : 'words'}</span>
              <span>•</span>
              <span>{summary.length} characters</span>
              <span>•</span>
              <span>~{Math.max(1, Math.ceil(wordCount / 200))} min read</span>
            </div>
          </div>
        </div>
      </div>

      <div className="book-review"><details><summary>Monthly mood breakdown</summary>            <div className="mt-6 pt-5 border-t border-white/5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3.5">
                {/* Left: Section label & Month stats */}
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400 shrink-0">
                    <Smile size={16} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-zinc-400 font-mono text-[10px] tracking-[0.25em] uppercase font-bold">
                        Monthly Mood Average
                      </span>
                      <span className={`text-[9px] font-mono font-bold px-2 py-0.5 rounded-full border transition-colors ${monthlyMoodStats.statusColor}`}>
                        {monthlyMoodStats.statusLabel}
                      </span>
                    </div>
                    <p className="text-zinc-500 font-mono text-[9px] tracking-wider mt-0.5">
                      {monthlyMoodStats.monthName} {monthlyMoodStats.year} • {monthlyMoodStats.loggedDays}/{monthlyMoodStats.daysInMonth} Days Logged ({monthlyMoodStats.coveragePercent}%)
                    </p>
                  </div>
                </div>

                {/* Right: Average Score & Dominant Mood Badge */}
                <div className="flex items-center gap-2.5 self-start sm:self-auto">
                  {monthlyMoodStats.dominantMoodData && (
                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[var(--card-surface)] border border-white/10 text-xs font-mono text-zinc-300">
                      <span className="text-sm leading-none">{monthlyMoodStats.dominantMoodData.emoji}</span>
                      <span className="text-[9px] font-bold text-zinc-400 uppercase tracking-wider">
                        {monthlyMoodStats.dominantMoodData.label}
                      </span>
                    </div>
                  )}
                  <div className="flex items-baseline gap-1.5 bg-[var(--card-surface)] border border-white/10 px-3 py-1 rounded-xl">
                    <span className="text-2xl font-serif text-white font-medium">
                      {monthlyMoodStats.averageFormatted}
                    </span>
                    <span className="text-xs text-amber-400/60 font-sans italic">/ 5.0</span>
                  </div>
                </div>
              </div>

              {/* Segmented Distribution Bar */}
              <div className="w-full bg-[var(--card-surface)] border border-white/5 rounded-full h-2 overflow-hidden flex mb-2.5">
                {monthlyMoodStats.loggedDays > 0 ? (
                  MOOD_DISTRIBUTION_CONFIG.map((m) => {
                    const count = monthlyMoodStats.distribution[m.id] || 0;
                    if (count === 0) return null;
                    const widthPct = (count / monthlyMoodStats.loggedDays) * 100;
                    return (
                      <div
                        key={m.id}
                        style={{ width: `${widthPct}%` }}
                        className={`h-full ${m.barColor} transition-all duration-500`}
                        title={`${m.label}: ${count} days (${Math.round(widthPct)}%)`}
                      />
                    );
                  })
                ) : (
                  <div className="w-full h-full bg-zinc-800/40" />
                )}
              </div>

              {/* 5-Column Mood Tally */}
              <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
                {MOODS.map((m) => {
                  const count = monthlyMoodStats.distribution[m.id] || 0;
                  const isDominant = monthlyMoodStats.dominantMood === m.id && count > 0;
                  return (
                    <div 
                      key={m.id}
                      className={`flex items-center justify-between px-2.5 py-1.5 sm:px-3 sm:py-2 rounded-xl border transition-all ${
                        isDominant 
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-300' 
                          : 'bg-[var(--card-surface)] border-white/5 text-zinc-500 hover:border-white/10'
                      }`}
                      title={`${m.label}: ${count} day(s) in ${monthlyMoodStats.monthName}`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="text-sm shrink-0">{m.emoji}</span>
                        <span className="text-[9px] font-mono uppercase tracking-wider hidden md:inline text-zinc-400 font-semibold truncate">
                          {m.label}
                        </span>
                      </div>
                      <span className={`text-xs font-mono font-bold shrink-0 ${isDominant ? 'text-amber-400' : 'text-zinc-300'}`}>
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
</details><KaizenMountainCard dateString={dateString}/></div>
      {/* Bottom Row: Data Visualization Analytics & Trends */}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-2">
          <div className="flex items-center gap-3">
            <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.8)]" />
            <span className="text-zinc-400 font-mono text-[11px] tracking-[0.3em] uppercase font-bold">
              Monthly trends
            </span>
          </div>

          {/* View Mode Toggle */}
          <div className="flex items-center gap-1 bg-[var(--card-surface)] border border-white/10 rounded-2xl p-1 shadow-inner self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setChartView('dual')}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-all flex items-center gap-1.5 cursor-pointer ${
                chartView === 'dual'
                  ? 'bg-white/10 text-white font-bold shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
              title="Show both charts"
            >
              <LayoutGrid size={13} />
              <span>Both charts</span>
            </button>
            <button
              type="button"
              onClick={() => setChartView('focus')}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-all flex items-center gap-1.5 cursor-pointer ${
                chartView === 'focus'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
              title="Focus Architecture Only"
            >
              <Timer size={13} />
              <span>Focus</span>
            </button>
            <button
              type="button"
              onClick={() => setChartView('recovery')}
              className={`px-3 py-1.5 rounded-xl text-xs font-mono transition-all flex items-center gap-1.5 cursor-pointer ${
                chartView === 'recovery'
                  ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 font-bold shadow-sm'
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
              title="Recovery Cycles Only"
            >
              <Moon size={13} />
              <span>Recovery</span>
            </button>
          </div>
        </div>

        {/* Dynamic Charts Grid */}
        <div className="book-charts grid grid-cols-1 gap-4">
          {/* Focus Chart */}
          {(chartView === 'dual' || chartView === 'focus') && (
            <div className="bg-[var(--card-surface)] border border-white/10 rounded-[2.5rem] p-4 sm:p-6 shadow-[0_20px_50px_rgba(0,0,0,0.8)] overflow-hidden group hover:border-emerald-500/20 transition-colors duration-500">
              <StatChart 
                title="Focused hours" 
                field="focusedTime"
                color="#10b981" 
                selectedDate={currentDate}
                updateTrigger={updateTrigger}
              />
            </div>
          )}

          {/* Recovery Chart */}
          {(chartView === 'dual' || chartView === 'recovery') && (
            <div className="bg-[var(--card-surface)] border border-white/10 rounded-[2.5rem] p-4 sm:p-6 shadow-[0_20px_50px_rgba(0,0,0,0.8)] overflow-hidden group hover:border-indigo-500/20 transition-colors duration-500">
              <StatChart 
                title="Sleep hours" 
                field="sleep"
                color="#6366f1" 
                selectedDate={currentDate}
                updateTrigger={updateTrigger}
              />
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
