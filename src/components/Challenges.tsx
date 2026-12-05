import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Trophy,
  Plus,
  Flame,
  Calendar,
  Gift,
  Check,
  Edit2,
  Trash2,
  X,
  Sparkles,
  Clock,
  CheckCircle2,
  Award,
  Github,
  Copy,
  Download,
  Upload,
  FileCode,
  Search,
  Filter,
  CheckCheck,
  TrendingUp,
  RotateCcw,
  RefreshCw,
  Zap,
  Target,
  Sparkle
} from 'lucide-react';
import './challenge-track.css';
import initialChallengesData from '../../data/challenges.json';
import { getGitHubConfig, queueFileForSync, pushAllPendingFiles, subscribeToSync, SyncState } from '../services/githubSync';

export interface Challenge {
  id: string;
  title: string;
  description: string;
  category: 'fitness' | 'focus' | 'detox' | 'learning' | 'wealth' | 'life';
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  reward: string;
  rewardClaimed: boolean;
  completedDates: string[]; // Array of YYYY-MM-DD
  createdAt: string;
}

const STORAGE_KEY = 'lifeos_challenges_master';

const CATEGORY_STYLES: Record<
  Challenge['category'],
  { label: string; badge: string; bar: string; dot: string; glow: string; border: string; accentText: string }
> = {
  fitness: {
    label: 'Fitness',
    badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
    bar: 'bg-gradient-to-r from-emerald-500 to-teal-400',
    dot: 'bg-emerald-500',
    glow: 'rgba(16, 185, 129, 0.25)',
    border: 'hover:border-emerald-500/40',
    accentText: 'text-emerald-400',
  },
  focus: {
    label: 'Focus',
    badge: 'bg-indigo-500/10 text-indigo-400 border-indigo-500/25',
    bar: 'bg-gradient-to-r from-indigo-500 to-blue-400',
    dot: 'bg-indigo-500',
    glow: 'rgba(99, 102, 241, 0.25)',
    border: 'hover:border-indigo-500/40',
    accentText: 'text-indigo-400',
  },
  detox: {
    label: 'Detox',
    badge: 'bg-rose-500/10 text-rose-400 border-rose-500/25',
    bar: 'bg-gradient-to-r from-rose-500 to-pink-400',
    dot: 'bg-rose-500',
    glow: 'rgba(244, 63, 94, 0.25)',
    border: 'hover:border-rose-500/40',
    accentText: 'text-rose-400',
  },
  learning: {
    label: 'Learning',
    badge: 'bg-cyan-500/10 text-cyan-400 border-cyan-500/25',
    bar: 'bg-gradient-to-r from-cyan-500 to-sky-400',
    dot: 'bg-cyan-500',
    glow: 'rgba(6, 182, 212, 0.25)',
    border: 'hover:border-cyan-500/40',
    accentText: 'text-cyan-400',
  },
  wealth: {
    label: 'Wealth',
    badge: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
    bar: 'bg-gradient-to-r from-amber-500 to-yellow-400',
    dot: 'bg-amber-500',
    glow: 'rgba(245, 158, 11, 0.25)',
    border: 'hover:border-amber-500/40',
    accentText: 'text-amber-400',
  },
  life: {
    label: 'Life',
    badge: 'bg-yellow-500/10 text-yellow-400 border-yellow-500/25',
    bar: 'bg-gradient-to-r from-yellow-500 to-orange-400',
    dot: 'bg-yellow-500',
    glow: 'rgba(234, 179, 8, 0.25)',
    border: 'hover:border-yellow-500/40',
    accentText: 'text-yellow-400',
  },
};

function getTodayStr(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function addDays(dateStr: string, days: number): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

function getDateRange(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  if (!startDate || !endDate || startDate > endDate) return dates;
  let curr = startDate;
  let guard = 0;
  while (curr <= endDate && guard < 366) {
    dates.push(curr);
    curr = addDays(curr, 1);
    guard++;
  }
  return dates;
}

function formatShortDate(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function calculateStreaks(allDates: string[], completedDates: string[], todayStr: string) {
  const completedSet = new Set(completedDates);
  let bestStreak = 0;
  let running = 0;

  for (const d of allDates) {
    if (completedSet.has(d)) {
      running++;
      if (running > bestStreak) bestStreak = running;
    } else {
      running = 0;
    }
  }

  // Current streak: count backwards from today (or endDate if past)
  let currentStreak = 0;
  const relevantDates = allDates.filter((d) => d <= todayStr);
  for (let i = relevantDates.length - 1; i >= 0; i--) {
    const d = relevantDates[i];
    if (completedSet.has(d)) {
      currentStreak++;
    } else if (i === relevantDates.length - 1 && d === todayStr) {
      // Today not checked in yet — don't break yesterday's streak
      continue;
    } else {
      break;
    }
  }

  return { currentStreak, bestStreak };
}

export function Challenges() {
  const todayStr = getTodayStr();

  const [challenges, setChallenges] = useState<Challenge[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
        if (parsed && Array.isArray(parsed.challenges)) return parsed.challenges;
      }
    } catch (e) {
      console.error('Failed to load challenges from localStorage', e);
    }
    const fallback = (initialChallengesData as any)?.challenges;
    return Array.isArray(fallback) ? fallback : [];
  });

  const [filter, setFilter] = useState<'all' | 'active' | 'upcoming' | 'completed'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [quickCopied, setQuickCopied] = useState(false);
  const [celebratingId, setCelebratingId] = useState<string | null>(null);

  // GitHub Sync State
  const [syncState, setSyncState] = useState<SyncState>({
    status: 'idle',
    lastSyncedAt: null,
    lastCommitSha: null,
    lastSyncMessage: null,
    pendingFiles: [],
    errorMessage: null,
    isExampleToken: true,
  });
  const [isPushing, setIsPushing] = useState(false);
  const [pushNotice, setPushNotice] = useState<string | null>(null);

  useEffect(() => {
    return subscribeToSync(setSyncState);
  }, []);

  const ghConfig = getGitHubConfig();
  const githubUrl = `https://github.com/${ghConfig.owner || 'atharvahadke'}/${ghConfig.repo || 'LifeOS-atharva'}/blob/${ghConfig.branch || 'main'}/data/challenges.json`;

  // Form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<Challenge['category']>('focus');
  const [durationMode, setDurationMode] = useState<'preset' | 'custom'>('preset');
  const [presetDays, setPresetDays] = useState<number>(7);
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(addDays(todayStr, 6));
  const [reward, setReward] = useState('');

  // Persist to localStorage (auto-triggers GitHub sync via global interceptor)
  const saveChallenges = (newChallenges: Challenge[]) => {
    setChallenges(newChallenges);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ challenges: newChallenges }, null, 2));
    } catch (e) {
      console.error('Failed to save challenges', e);
    }
  };

  const openCreateModal = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setCategory('focus');
    setDurationMode('preset');
    setPresetDays(7);
    setStartDate(todayStr);
    setEndDate(addDays(todayStr, 6));
    setReward('');
    setIsModalOpen(true);
  };

  const openEditModal = (c: Challenge, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setEditingId(c.id);
    setTitle(c.title);
    setDescription(c.description);
    setCategory(c.category);
    setDurationMode('custom');
    setStartDate(c.startDate);
    setEndDate(c.endDate);
    setReward(c.reward);
    setIsModalOpen(true);
  };

  const handlePresetChange = (days: number) => {
    setPresetDays(days);
    setEndDate(addDays(startDate, days - 1));
  };

  const handleStartDateChange = (val: string) => {
    setStartDate(val);
    if (durationMode === 'preset' && val) {
      setEndDate(addDays(val, presetDays - 1));
    }
  };

  const handleSaveChallenge = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !startDate || !endDate || startDate > endDate) return;

    if (editingId) {
      const updated = challenges.map((c) =>
        c.id === editingId
          ? {
              ...c,
              title: title.trim(),
              description: description.trim(),
              category,
              startDate,
              endDate,
              reward: reward.trim(),
            }
          : c
      );
      saveChallenges(updated);
    } else {
      const newChallenge: Challenge = {
        id: `chal_${Date.now()}`,
        title: title.trim(),
        description: description.trim(),
        category,
        startDate,
        endDate,
        reward: reward.trim(),
        rewardClaimed: false,
        completedDates: [],
        createdAt: new Date().toISOString(),
      };
      saveChallenges([newChallenge, ...challenges]);
    }
    setIsModalOpen(false);
  };

  const handleDelete = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (confirm('Are you sure you want to delete this challenge?')) {
      saveChallenges(challenges.filter((c) => c.id !== id));
    }
  };

  const toggleDateCheckIn = (challengeId: string, dateStr: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const updated = challenges.map((c) => {
      if (c.id !== challengeId) return c;
      const exists = c.completedDates.includes(dateStr);
      const updatedDates = exists
        ? c.completedDates.filter((d) => d !== dateStr)
        : [...c.completedDates, dateStr].sort();
      return { ...c, completedDates: updatedDates };
    });
    saveChallenges(updated);
  };

  const handleClaimReward = (challengeId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCelebratingId(challengeId);
    setTimeout(() => setCelebratingId(null), 3000);

    const updated = challenges.map((c) =>
      c.id === challengeId ? { ...c, rewardClaimed: true } : c
    );
    saveChallenges(updated);
  };

  const handleManualPush = async () => {
    setIsPushing(true);
    setPushNotice('Pushing data/challenges.json to GitHub...');
    queueFileForSync('data/challenges.json');
    const success = await pushAllPendingFiles();
    setIsPushing(false);
    if (success) {
      setPushNotice('Successfully committed & pushed data/challenges.json!');
    } else {
      setPushNotice('Push failed. Check GitHub settings / PAT in header settings.');
    }
    setTimeout(() => setPushNotice(null), 4500);
  };

  const handleCopyJson = () => {
    const jsonStr = JSON.stringify({ challenges }, null, 2);
    navigator.clipboard.writeText(jsonStr).then(() => {
      setQuickCopied(true);
      setTimeout(() => setQuickCopied(false), 2000);
    });
  };

  const handleDownloadJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify({ challenges }, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', 'challenges.json');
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
        let importedList: Challenge[] = [];
        if (Array.isArray(parsed)) {
          importedList = parsed;
        } else if (parsed && Array.isArray(parsed.challenges)) {
          importedList = parsed.challenges;
        }
        if (importedList.length > 0) {
          saveChallenges(importedList);
          setIsJsonModalOpen(false);
          setPushNotice(`Imported ${importedList.length} challenges successfully!`);
          setTimeout(() => setPushNotice(null), 4000);
        } else {
          alert('Invalid format: no challenges array found.');
        }
      } catch {
        alert('Invalid JSON file format.');
      }
    };
    reader.readAsText(file);
  };

  const enrichedChallenges = useMemo(() => {
    return challenges.map((c) => {
      const allDates = getDateRange(c.startDate, c.endDate);
      const totalDays = allDates.length || 1;
      const validCompleted = c.completedDates.filter((d) => allDates.includes(d));
      const progress = Math.min(100, Math.round((validCompleted.length / totalDays) * 100));
      const { currentStreak, bestStreak } = calculateStreaks(allDates, validCompleted, todayStr);

      let status: 'active' | 'upcoming' | 'completed' = 'active';
      if (progress === 100 || c.endDate < todayStr) {
        status = 'completed';
      } else if (c.startDate > todayStr) {
        status = 'upcoming';
      }

      return {
        ...c,
        allDates,
        totalDays,
        completedCount: validCompleted.length,
        progress,
        currentStreak,
        bestStreak,
        status,
      };
    });
  }, [challenges, todayStr]);

  const filteredChallenges = useMemo(() => {
    return enrichedChallenges.filter((c) => {
      if (filter !== 'all' && c.status !== filter) return false;
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchTitle = c.title.toLowerCase().includes(q);
        const matchDesc = (c.description || '').toLowerCase().includes(q);
        const matchReward = (c.reward || '').toLowerCase().includes(q);
        if (!matchTitle && !matchDesc && !matchReward) return false;
      }
      return true;
    });
  }, [enrichedChallenges, filter, categoryFilter, searchQuery]);

  const stats = useMemo(() => {
    const totalCount = enrichedChallenges.length;
    const activeCount = enrichedChallenges.filter((c) => c.status === 'active').length;
    const completedCount = enrichedChallenges.filter((c) => c.status === 'completed').length;
    const topStreak = enrichedChallenges.reduce((max, c) => Math.max(max, c.bestStreak), 0);
    const totalCheckIns = enrichedChallenges.reduce((sum, c) => sum + c.completedCount, 0);
    const rewardsClaimed = enrichedChallenges.filter((c) => c.rewardClaimed).length;
    const totalRewards = enrichedChallenges.filter((c) => Boolean(c.reward)).length;
    const overallRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

    return {
      totalCount,
      activeCount,
      completedCount,
      topStreak,
      totalCheckIns,
      rewardsClaimed,
      totalRewards,
      overallRate,
    };
  }, [enrichedChallenges]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col gap-8 max-w-7xl mx-auto w-full pb-20 font-sans"
    >
      <header className="sprint-poster">
        <div className="sprint-lanes" aria-hidden="true">{[0,1,2,3,4,5].map(lane=><i key={lane} style={{inset:lane*12}}/>)}</div>
        <div className="sprint-poster-copy"><p><Calendar size={15}/>{new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</p>
        <h1>Challenges<span>.</span></h1><button onClick={openCreateModal}><Plus size={17}/> New challenge</button></div>
      </header>
      <section className="sprint-score" aria-label="Challenge statistics">
        {[{label:'Active challenges',value:stats.activeCount,icon:Target},{label:'Check-ins',value:stats.totalCheckIns,icon:CheckCheck},{label:'Best streak',value:stats.topStreak+'d',icon:Flame},{label:'Rewards claimed',value:stats.rewardsClaimed+'/'+stats.totalRewards,icon:Gift}].map(metric=><div key={metric.label}><metric.icon size={17}/><strong>{metric.value}</strong><small>{metric.label}</small></div>)}
      </section>
      <section className="sprint-board"><div className="sprint-heading"><h2>Your challenges</h2><details className="sprint-tools"><summary>Data tools</summary><div>
        <a href={githubUrl} target="_blank" rel="noreferrer"><Github size={15}/>GitHub</a><button onClick={handleCopyJson}><Copy size={15}/>{quickCopied?'Copied':'Copy JSON'}</button><button onClick={()=>setIsJsonModalOpen(true)}><FileCode size={15}/>Import / export</button><button disabled={isPushing} onClick={handleManualPush}><RefreshCw size={15}/>{isPushing?'Syncing…':'Sync now'}</button></div></details></div>
        {pushNotice && <p role="status">{pushNotice}</p>}
        <div className="sprint-filters"><div className="sprint-tabs" aria-label="Filter by status">{(['all','active','upcoming','completed'] as const).map(tab=><button key={tab} aria-pressed={filter===tab} onClick={()=>setFilter(tab)}>{tab==='completed'?'Finished':tab}<small>{tab==='all'?challenges.length:enrichedChallenges.filter(c=>c.status===tab).length}</small></button>)}</div>
        <div className="sprint-search"><label><Search size={16}/><input aria-label="Search challenges" placeholder="Search challenges…" value={searchQuery} onChange={e=>setSearchQuery(e.target.value)}/></label><select aria-label="Category" value={categoryFilter} onChange={e=>setCategoryFilter(e.target.value)}><option value="all">All categories</option>{Object.entries(CATEGORY_STYLES).map(([key,style])=><option key={key} value={key}>{style.label}</option>)}</select></div></div>
        <div className="sprint-cards">{filteredChallenges.map(c=>{
          const checked=c.completedDates.includes(todayStr);
          const inRange=c.allDates.includes(todayStr);
          return <article className="sprint-ticket" key={c.id} data-category={c.category}>
            <div className="sprint-card-head"><span>{(CATEGORY_STYLES[c.category] || CATEGORY_STYLES.life).label}</span><small>{c.progress===100?'Complete':c.endDate<todayStr?'Ended':c.status}</small><div><button aria-label={'Edit '+c.title} onClick={()=>openEditModal(c)}><Edit2 size={16}/></button><button aria-label={'Delete '+c.title} onClick={()=>handleDelete(c.id)}><Trash2 size={16}/></button></div></div>
            <h3>{c.title}</h3>{c.description && <p>{c.description}</p>}
            <div className="sprint-dates"><Calendar size={15}/>{formatShortDate(c.startDate)} – {formatShortDate(c.endDate)}<span><Flame size={14}/>{c.currentStreak}d streak</span></div>
            <div className="sprint-progress"><div><strong>{c.completedCount} / {c.totalDays} days</strong><b>{c.progress}%</b></div><progress value={c.completedCount} max={c.totalDays} aria-label={'Progress for '+c.title}/></div>
            {inRange && <button className="sprint-check" aria-pressed={checked} onClick={()=>toggleDateCheckIn(c.id,todayStr)}><Check size={17}/>{checked?'Checked in today':'Check in today'}</button>}
            <details className="sprint-history"><summary>Daily check-ins</summary><div>{c.allDates.map(d=><button key={d} aria-label={d} title={formatShortDate(d)} aria-current={d===todayStr?'date':undefined} aria-pressed={c.completedDates.includes(d)} onClick={()=>toggleDateCheckIn(c.id,d)}><small>{formatShortDate(d).replace(/\d+/g,'').trim()}</small>{Number(d.slice(-2))}</button>)}</div></details>
            <footer><Gift size={19}/><div><small>Reward</small><strong>{c.reward || 'Personal achievement'}</strong></div>{c.rewardClaimed?<b role="status">{celebratingId===c.id?'Just claimed!':'Claimed'}</b>:c.progress===100 && c.reward?<button onClick={()=>handleClaimReward(c.id)}>Claim reward</button>:null}</footer>
          </article>
        })}</div>
        {!filteredChallenges.length && <div className="sprint-empty"><Trophy size={26}/><h3>{challenges.length?'No matches':'Start your first challenge'}</h3><button onClick={()=>{if(!challenges.length){openCreateModal();return;}setSearchQuery('');setCategoryFilter('all');setFilter('all');}}>{challenges.length?'Clear filters':'Create challenge'}</button></div>}
      </section>
      {/* 4. CREATE / EDIT MODAL */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 16 }}
              className="relative w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-7 shadow-2xl border border-white/12 bg-[var(--card-surface)] text-white"
            >
              <div className="flex items-center justify-between mb-5 pb-4 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-yellow-500/15 border border-yellow-500/30 text-yellow-400 flex items-center justify-center">
                    <Trophy size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">
                      {editingId ? 'Edit Challenge' : 'New Challenge Sprint'}
                    </h3>
                    <p className="text-xs text-zinc-400">
                      Set clear deadlines, non-negotiable rules, and an inspiring reward.
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setIsModalOpen(false)}
                  className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveChallenge} className="space-y-4">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                    Challenge Title *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., 30 Days of Zero Sugar & 10k Steps"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-white/12 bg-white/[0.04] text-sm text-white focus:outline-none focus:border-yellow-500/60"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                    Description / Daily Rules
                  </label>
                  <textarea
                    rows={2}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="What are the non-negotiables to count a day as complete?"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-white/12 bg-white/[0.04] text-sm text-white focus:outline-none focus:border-yellow-500/60 resize-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1.5">
                    Category
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {(Object.keys(CATEGORY_STYLES) as Challenge['category'][]).map((catKey) => (
                      <button
                        type="button"
                        key={catKey}
                        onClick={() => setCategory(catKey)}
                        className={`px-3 py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer capitalize ${
                          category === catKey
                            ? CATEGORY_STYLES[catKey].badge + ' font-bold shadow-sm'
                            : 'border-white/10 text-zinc-400 bg-white/[0.02] hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        {catKey}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Duration Mode & Presets */}
                <div className="pt-1">
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                      Time Period & Dates
                    </label>
                    <div className="flex items-center gap-1 text-xs p-0.5 rounded-lg bg-white/5 border border-white/10">
                      <button
                        type="button"
                        onClick={() => setDurationMode('preset')}
                        className={`px-2.5 py-0.5 rounded-md cursor-pointer transition-colors ${
                          durationMode === 'preset'
                            ? 'bg-yellow-500/20 text-yellow-300 font-semibold'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        Presets
                      </button>
                      <button
                        type="button"
                        onClick={() => setDurationMode('custom')}
                        className={`px-2.5 py-0.5 rounded-md cursor-pointer transition-colors ${
                          durationMode === 'custom'
                            ? 'bg-yellow-500/20 text-yellow-300 font-semibold'
                            : 'text-zinc-400 hover:text-white'
                        }`}
                      >
                        Custom Dates
                      </button>
                    </div>
                  </div>

                  {durationMode === 'preset' && (
                    <div className="grid grid-cols-5 gap-2 mb-3">
                      {[
                        { label: '1 Week', days: 7 },
                        { label: '2 Weeks', days: 14 },
                        { label: '21 Days', days: 21 },
                        { label: '1 Month', days: 30 },
                        { label: '90 Days', days: 90 },
                      ].map((p) => (
                        <button
                          type="button"
                          key={p.days}
                          onClick={() => handlePresetChange(p.days)}
                          className={`py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                            presetDays === p.days
                              ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/40 font-bold'
                              : 'border-white/10 text-zinc-400 bg-white/[0.02] hover:bg-white/[0.06]'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">Start Date</label>
                      <input
                        type="date"
                        required
                        value={startDate}
                        onChange={(e) => handleStartDateChange(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-white/12 bg-white/[0.04] text-xs text-white focus:outline-none focus:border-yellow-500/60"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-zinc-400 mb-1">End Date</label>
                      <input
                        type="date"
                        required
                        min={startDate}
                        value={endDate}
                        onChange={(e) => {
                          setDurationMode('custom');
                          setEndDate(e.target.value);
                        }}
                        className="w-full px-3 py-2 rounded-xl border border-white/12 bg-white/[0.04] text-xs text-white focus:outline-none focus:border-yellow-500/60"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-zinc-400 mb-1.5 flex items-center gap-1.5">
                    <Gift size={13} className="text-yellow-400" />
                    Reward Upon Completion
                  </label>
                  <input
                    type="text"
                    value={reward}
                    onChange={(e) => setReward(e.target.value)}
                    placeholder="e.g., Buy Noise-Cancelling Headphones, Weekend Trip, New Watch"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-white/12 bg-white/[0.04] text-sm text-white focus:outline-none focus:border-yellow-500/60"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-medium text-zinc-400 hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-yellow-400 to-amber-400 hover:from-yellow-300 hover:to-amber-300 text-black font-bold text-xs transition-all cursor-pointer shadow-lg shadow-yellow-500/20"
                  >
                    {editingId ? 'Save Changes' : 'Launch Challenge'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 5. DATA SYNC / JSON MODAL */}
      <AnimatePresence>
        {isJsonModalOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsJsonModalOpen(false)}
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            />

            <motion.div
              initial={{ scale: 0.95, opacity: 0, y: 16 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 16 }}
              className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl p-6 sm:p-7 shadow-2xl border border-white/12 bg-[var(--card-surface)] text-white"
            >
              <div className="flex items-center justify-between mb-4 pb-3 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-yellow-500/15 border border-yellow-500/30 text-yellow-400 flex items-center justify-center">
                    <FileCode size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white">Challenges Data Sync</h3>
                    <p className="text-xs text-zinc-400 font-mono">Target: data/challenges.json</p>
                  </div>
                </div>
                <button
                  onClick={() => setIsJsonModalOpen(false)}
                  className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Status Banner */}
              <div className="mb-4 p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-2">
                  <span className="text-zinc-400">Sync Status:</span>
                  <span
                    className={`font-semibold uppercase ${
                      syncState.status === 'synced'
                        ? 'text-emerald-400'
                        : syncState.status === 'error'
                        ? 'text-rose-400'
                        : syncState.status === 'syncing'
                        ? 'text-amber-400'
                        : 'text-zinc-300'
                    }`}
                  >
                    {syncState.status}
                  </span>
                </div>
                {syncState.lastSyncedAt && (
                  <span className="text-zinc-500">Last Synced: {syncState.lastSyncedAt}</span>
                )}
              </div>

              {/* JSON Preview */}
              <div className="relative mb-5">
                <pre className="p-4 rounded-2xl bg-black/50 border border-white/10 text-xs font-mono text-zinc-300 max-h-64 overflow-y-auto overflow-x-auto">
                  {JSON.stringify({ challenges }, null, 2)}
                </pre>
              </div>

              {/* Toolbar Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
                <div className="flex items-center gap-2">
                  <label className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium cursor-pointer transition-colors flex items-center gap-1.5">
                    <Upload size={14} />
                    <span>Import JSON</span>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleImportJson}
                      className="hidden"
                    />
                  </label>

                  <button
                    onClick={handleDownloadJson}
                    className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium cursor-pointer transition-colors flex items-center gap-1.5"
                  >
                    <Download size={14} />
                    <span>Download</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleCopyJson}
                    className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold cursor-pointer transition-colors flex items-center gap-1.5"
                  >
                    {quickCopied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
                    <span>{quickCopied ? 'Copied' : 'Copy'}</span>
                  </button>

                  <button
                    onClick={handleManualPush}
                    disabled={isPushing}
                    className="px-4 py-2 rounded-xl bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-xs cursor-pointer transition-colors flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <RefreshCw size={13} className={isPushing ? 'animate-spin' : ''} />
                    <span>Push to GitHub</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
