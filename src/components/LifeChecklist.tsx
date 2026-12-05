import { CollectionHeader } from "./CollectionHeader";
import { useState, useMemo, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Check, Plus, Target, Globe, Heart, Book, Zap, Star, Trash2, 
  Github, Gamepad2, Tv, Copy, Download, Upload, Edit2, X, 
  Sparkles, FileCode, Search, CheckCircle2, Trophy, Compass,
  Flame, Award, Calendar, ChevronRight, Filter, LayoutGrid,
  ListFilter, ShieldCheck, CheckCheck, BookmarkCheck, ArrowUpRight,
  RefreshCw, AlertCircle
} from 'lucide-react';
import './goal-journal.css';
import defaultChecklistData from '../../data/life-checklist.json';
import { queueFileForSync, pushAllPendingFiles, subscribeToSync, SyncState, getGitHubConfig } from '../services/githubSync';

export type Category = 
  | 'Travel' 
  | 'Career' 
  | 'Health' 
  | 'Skills' 
  | 'Experiences' 
  | 'Milestone'
  | 'Lifestyle'
  | 'Hobby'
  | 'Entertainment';

export interface ChecklistItem {
  id: string;
  title: string;
  category: Category;
  completed: boolean;
  notes?: string;
  targetDate?: string;
}

export const CATEGORY_THEMES: Record<Category, {
  color: string;
  badge: string;
  borderHover: string;
  glow: string;
  accentBg: string;
  progressGradient: string;
}> = {
  Travel: {
    color: 'text-sky-400',
    badge: 'text-sky-300 bg-sky-500/10 border-sky-500/25',
    borderHover: 'hover:border-sky-500/40',
    glow: 'rgba(56, 189, 248, 0.25)',
    accentBg: 'bg-sky-500/10',
    progressGradient: 'from-sky-500 to-blue-600'
  },
  Career: {
    color: 'text-purple-400',
    badge: 'text-purple-300 bg-purple-500/10 border-purple-500/25',
    borderHover: 'hover:border-purple-500/40',
    glow: 'rgba(192, 132, 252, 0.25)',
    accentBg: 'bg-purple-500/10',
    progressGradient: 'from-purple-500 to-indigo-600'
  },
  Health: {
    color: 'text-emerald-400',
    badge: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/25',
    borderHover: 'hover:border-emerald-500/40',
    glow: 'rgba(52, 211, 153, 0.25)',
    accentBg: 'bg-emerald-500/10',
    progressGradient: 'from-emerald-500 to-teal-600'
  },
  Skills: {
    color: 'text-amber-400',
    badge: 'text-amber-300 bg-amber-500/10 border-amber-500/25',
    borderHover: 'hover:border-amber-500/40',
    glow: 'rgba(251, 191, 36, 0.25)',
    accentBg: 'bg-amber-500/10',
    progressGradient: 'from-amber-500 to-orange-600'
  },
  Experiences: {
    color: 'text-rose-400',
    badge: 'text-rose-300 bg-rose-500/10 border-rose-500/25',
    borderHover: 'hover:border-rose-500/40',
    glow: 'rgba(251, 113, 133, 0.25)',
    accentBg: 'bg-rose-500/10',
    progressGradient: 'from-rose-500 to-pink-600'
  },
  Milestone: {
    color: 'text-cyan-400',
    badge: 'text-cyan-300 bg-cyan-500/10 border-cyan-500/25',
    borderHover: 'hover:border-cyan-500/40',
    glow: 'rgba(34, 211, 238, 0.25)',
    accentBg: 'bg-cyan-500/10',
    progressGradient: 'from-cyan-500 to-blue-600'
  },
  Lifestyle: {
    color: 'text-pink-400',
    badge: 'text-pink-300 bg-pink-500/10 border-pink-500/25',
    borderHover: 'hover:border-pink-500/40',
    glow: 'rgba(244, 114, 182, 0.25)',
    accentBg: 'bg-pink-500/10',
    progressGradient: 'from-pink-500 to-rose-600'
  },
  Hobby: {
    color: 'text-yellow-400',
    badge: 'text-yellow-300 bg-yellow-500/10 border-yellow-500/25',
    borderHover: 'hover:border-yellow-500/40',
    glow: 'rgba(250, 204, 21, 0.25)',
    accentBg: 'bg-yellow-500/10',
    progressGradient: 'from-yellow-500 to-amber-600'
  },
  Entertainment: {
    color: 'text-indigo-400',
    badge: 'text-indigo-300 bg-indigo-500/10 border-indigo-500/25',
    borderHover: 'hover:border-indigo-500/40',
    glow: 'rgba(129, 140, 248, 0.25)',
    accentBg: 'bg-indigo-500/10',
    progressGradient: 'from-indigo-500 to-purple-600'
  },
};

export const CATEGORY_ICONS: Record<Category, any> = {
  Travel: Globe,
  Career: Target,
  Health: Heart,
  Skills: Book,
  Experiences: Zap,
  Milestone: Star,
  Lifestyle: Sparkles,
  Hobby: Gamepad2,
  Entertainment: Tv,
};

const ALL_CATEGORIES: Category[] = [
  'Travel',
  'Career',
  'Health',
  'Skills',
  'Experiences',
  'Milestone',
  'Lifestyle',
  'Hobby',
  'Entertainment'
];

const STORAGE_KEY = 'lifeos_checklist_master';

export function LifeChecklist() {
  // Load checklist items from localStorage or fallback to default json
  const [items, setItems] = useState<ChecklistItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed?.items)) {
          return parsed.items;
        } else if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return (defaultChecklistData.items || []) as ChecklistItem[];
  });

  const [filter, setFilter] = useState<'All' | 'Active' | 'Completed'>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const editor = useRef<HTMLDialogElement>(null);

  // Modals state
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [quickCopied, setQuickCopied] = useState(false);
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

  useEffect(() => {
    if (isItemModalOpen) editor.current?.showModal();
  }, [isItemModalOpen]);

  // Form state for creating/editing item
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState<Category>('Experiences');
  const [formNotes, setFormNotes] = useState('');

  // Persistence helper
  const saveChecklistItems = (newItems: ChecklistItem[]) => {
    setItems(newItems);
    try {
      const payload = { items: newItems };
      const serialized = JSON.stringify(payload, null, 2);
      localStorage.setItem(STORAGE_KEY, serialized);
      localStorage.setItem('life_checklist_items', serialized);
      queueFileForSync('data/life-checklist.json');
    } catch (e) {
      console.error(e);
    }
  };

  const handlePushToGitHub = async () => {
    setIsPushing(true);
    setPushNotice(null);
    try {
      queueFileForSync('data/life-checklist.json');
      const success = await pushAllPendingFiles();
      const cfg = getGitHubConfig();
      if (success) {
        setPushNotice(cfg.token && !cfg.token.includes('example') 
          ? 'Successfully committed and pushed to GitHub!' 
          : 'Verified changes! (Note: Replace example token in Settings to push live to GitHub)');
      } else {
        setPushNotice('Push failed: Please verify your GitHub token and repository access.');
      }
    } catch (err: any) {
      setPushNotice(`Error: ${err?.message || 'Sync failed'}`);
    } finally {
      setIsPushing(false);
    }
  };

  const completedCount = items.filter(i => i.completed).length;
  const totalCount = items.length;
  const progress = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);

  // Category breakdown stats
  const categoryStats = useMemo(() => {
    return ALL_CATEGORIES.map(cat => {
      const catItems = items.filter(i => i.category === cat);
      const done = catItems.filter(i => i.completed).length;
      return {
        category: cat,
        total: catItems.length,
        completed: done,
        pct: catItems.length > 0 ? Math.round((done / catItems.length) * 100) : 0,
      };
    }).filter(s => s.total > 0);
  }, [items]);

  // Filtered items based on tab status, category selection, and search query
  const filteredItems = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return items.filter(item => {
      if (filter === 'Active' && item.completed) return false;
      if (filter === 'Completed' && !item.completed) return false;
      if (categoryFilter !== 'All' && item.category !== categoryFilter) return false;
      if (q) {
        const matchesTitle = item.title.toLowerCase().includes(q);
        const matchesCat = item.category.toLowerCase().includes(q);
        const matchesNotes = item.notes ? item.notes.toLowerCase().includes(q) : false;
        return matchesTitle || matchesCat || matchesNotes;
      }
      return true;
    });
  }, [items, filter, categoryFilter, searchQuery]);

  const toggleItem = (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item) return;
    setAnnouncement(item.title + (item.completed ? ' moved to active goals.' : ' completed.'));

    const updated = items.map(i => 
      i.id === id ? { ...i, completed: !i.completed } : i
    );
    saveChecklistItems(updated);
  };

  const deleteItem = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (confirm('Delete this goal from your life checklist?')) {
      const updated = items.filter(item => item.id !== id);
      saveChecklistItems(updated);
      return true;
    }
    return false;
  };

  const handleOpenCreateModal = (preselectedCat?: Category) => {
    setEditingItemId(null);
    setFormTitle('');
    setFormNotes('');
    setFormCategory(preselectedCat || (categoryFilter !== 'All' ? (categoryFilter as Category) : 'Experiences'));
    setIsItemModalOpen(true);
  };

  const handleOpenEditModal = (item: ChecklistItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingItemId(item.id);
    setFormTitle(item.title);
    setFormCategory(item.category);
    setFormNotes(item.notes || '');
    setIsItemModalOpen(true);
  };

  const handleSaveItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) return;

    if (editingItemId) {
      const updated = items.map(item => {
        if (item.id === editingItemId) {
          return {
            ...item,
            title: formTitle.trim(),
            category: formCategory,
            notes: formNotes.trim() ? formNotes.trim() : undefined,
          };
        }
        return item;
      });
      saveChecklistItems(updated);
    } else {
      const numericIds = items.map(i => Number(i.id)).filter(n => !isNaN(n));
      const nextId = numericIds.length > 0 ? String(Math.max(...numericIds) + 1) : String(Date.now());

      const newItem: ChecklistItem = {
        id: nextId,
        title: formTitle.trim(),
        category: formCategory,
        completed: false,
        notes: formNotes.trim() ? formNotes.trim() : undefined,
      };
      saveChecklistItems([newItem, ...items]);
    }

    setIsItemModalOpen(false);
  };

  const generateJson = () => {
    return JSON.stringify({ items }, null, 2);
  };

  const handleCopyJson = () => {
    navigator.clipboard.writeText(generateJson()).then(() => {
      setQuickCopied(true);
      setIsCopied(true);
      setTimeout(() => {
        setQuickCopied(false);
        setIsCopied(false);
      }, 2000);
    });
  };

  const downloadJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(generateJson());
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `life-checklist.json`);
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
        if (parsed && Array.isArray(parsed.items)) {
          saveChecklistItems(parsed.items);
          setIsJsonModalOpen(false);
        } else if (Array.isArray(parsed)) {
          saveChecklistItems(parsed);
          setIsJsonModalOpen(false);
        } else {
          alert('Invalid format: JSON must contain an "items" array.');
        }
      } catch (err) {
        alert('Invalid JSON file format.');
      }
    };
    reader.readAsText(file);
  };

  const counts = {All: totalCount, Active: totalCount - completedCount, Completed: completedCount};
  const clearFilters = () => {setFilter('All'); setCategoryFilter('All'); setSearchQuery('');};
  return (
    <div className="collection-page goal-journal">
      <CollectionHeader title="Life Checklist" subtitle="Places to go, skills to learn, things to do." action="Add goal"
        onAdd={() => handleOpenCreateModal()} file="life-checklist" copied={quickCopied}
        onCopy={handleCopyJson} onSync={() => setIsJsonModalOpen(true)}>
        <div className="milestone-ticket">
          <div className="ticket-ring" role="progressbar" aria-label="Goals completed" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100} style={{background: `conic-gradient(#426848 ${progress}%, #c5d3af 0)`}}><b>{progress}%</b></div>
          <div><span className="print-label">Overall progress</span><strong>{completedCount} of {totalCount}</strong><small>completed · {totalCount - completedCount} to go</small></div>
        </div>
      </CollectionHeader>
      <div className="goal-layout">
        <nav className="goal-index" aria-label="Filter goals by category">
          <button aria-pressed={categoryFilter === 'All'} onClick={()=>setCategoryFilter('All')}><LayoutGrid/><span>All categories</span><small>{totalCount}</small></button>
          {categoryStats.map(stat => {
            const Icon = CATEGORY_ICONS[stat.category];
            return <button key={stat.category} aria-pressed={categoryFilter === stat.category} onClick={()=>setCategoryFilter(stat.category)}>
              <Icon/><span>{stat.category}</span><small aria-label={stat.completed+' of '+stat.total+' completed'}>{stat.completed}/{stat.total}</small></button>;
          })}
        </nav>
        <section className="goal-content" aria-label="Goals">
          <div className="goal-heading"><h2>{categoryFilter === 'All' ? 'Your goals' : categoryFilter}</h2><label><Search size={17}/><input type="search" aria-label="Search goals" placeholder="Search goals or notes…" value={searchQuery} onChange={e=>setSearchQuery(e.target.value)}/></label></div>
          <div className="goal-switch" aria-label="Goal status">{(['All','Active','Completed'] as const).map(status=>{
            const count = categoryFilter === 'All' ? counts[status] : items.filter(item=>item.category===categoryFilter && (status==='All' || item.completed===(status==='Completed'))).length;
            return <button key={status} aria-pressed={filter===status} onClick={()=>setFilter(status)}>{status}<small>{count}</small></button>;
          })}</div>
          <div className="goal-rows">{filteredItems.map(item=>{
            const Icon = CATEGORY_ICONS[item.category] || Target;
            return <article className="goal-row" data-category={item.category} key={item.id} data-done={item.completed}>
              <span className="goal-emblem" aria-hidden="true"><Icon size={24}/></span>
              <button className="goal-check" aria-label={'Mark '+item.title+' as '+(item.completed?'active':'complete')} aria-pressed={item.completed} onClick={()=>toggleItem(item.id)}><span>{item.completed && <Check size={16}/>}</span></button>
              <div className="goal-text"><small>{item.category}</small><h3>{item.title}</h3>{item.notes && <p>{item.notes}</p>}{item.targetDate && <small><Calendar size={13}/>{item.targetDate}</small>}</div>
              <button className="goal-edit" aria-label={'Edit '+item.title} title="Edit goal" onClick={e=>handleOpenEditModal(item,e)}><Edit2 size={16}/></button>
            </article>;
          })}</div>
          {!filteredItems.length && <div className="goal-empty"><Compass size={28}/><h3>{totalCount?'No matching goals':'What would you like to do?'}</h3><button onClick={totalCount?clearFilters:()=>handleOpenCreateModal()}>{totalCount?'Clear filters':'Add your first goal'}</button></div>}
        </section>
      </div>
      <span className="sr-only" role="status">{announcement}</span>
      {isItemModalOpen && <dialog className="goal-editor" ref={editor} aria-labelledby="goal-editor-title" onCancel={()=>setIsItemModalOpen(false)}>
        <form onSubmit={handleSaveItem}>
          <header><h2 id="goal-editor-title">{editingItemId?'Edit goal':'Add goal'}</h2><button type="button" aria-label="Close dialog" onClick={()=>setIsItemModalOpen(false)}><X size={20}/></button></header>
          <label>Goal<input autoFocus required value={formTitle} onChange={e=>setFormTitle(e.target.value)} placeholder="What do you want to do?"/></label>
          <label>Category<select value={formCategory} onChange={e=>setFormCategory(e.target.value as Category)}>{ALL_CATEGORIES.map(cat=><option key={cat}>{cat}</option>)}</select></label>
          <label>Notes (optional)<textarea rows={3} value={formNotes} onChange={e=>setFormNotes(e.target.value)} placeholder="A detail you want to remember…"/></label>
          <footer>{editingItemId && <button type="button" className="goal-remove" onClick={()=>{if(deleteItem(editingItemId))setIsItemModalOpen(false);}}><Trash2 size={15}/>Delete</button>}<button type="button" onClick={()=>setIsItemModalOpen(false)}>Cancel</button><button type="submit" disabled={!formTitle.trim()}>Save goal</button></footer>
        </form>
      </dialog>}
      {/* FULL JSON SYNC MODAL */}
      <AnimatePresence>
        {isJsonModalOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-[var(--card-surface)] border border-white/15 rounded-3xl p-6 sm:p-8 w-full max-w-2xl shadow-2xl relative"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 text-purple-300 flex items-center justify-center">
                    <FileCode size={20} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Life Checklist Sync & Export</h3>
                    <p className="text-xs text-zinc-400 font-mono mt-0.5">
                      Choose a category and describe your goal.
                    </p>
                  </div>
                </div>
                <button 
                  aria-label="Close dialog"
                  onClick={() => setIsJsonModalOpen(false)} 
                  className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 mb-4">
                <button 
                  onClick={handlePushToGitHub}
                  disabled={isPushing}
                  className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-cyan-400 to-blue-500 hover:from-cyan-300 hover:to-blue-400 disabled:opacity-50 text-black rounded-xl text-xs font-bold shadow-md shadow-cyan-500/20 transition-all cursor-pointer"
                  title="Push data/life-checklist.json directly to GitHub repository"
                >
                  {isPushing ? (
                    <RefreshCw size={14} className="animate-spin text-black" />
                  ) : (
                    <Github size={14} className="text-black" />
                  )}
                  <span>{isPushing ? 'PUSHING TO GITHUB...' : 'PUSH TO GITHUB'}</span>
                </button>

                <button 
                  onClick={handleCopyJson}
                  className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-white rounded-xl text-xs font-semibold border border-white/10 transition-all"
                >
                  {isCopied ? <Check size={14} strokeWidth={2.8} className="text-emerald-400" /> : <Copy size={14} />}
                  <span>{isCopied ? 'COPIED TO CLIPBOARD' : 'COPY JSON'}</span>
                </button>

                <button 
                  onClick={downloadJson}
                  className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-zinc-200 rounded-xl text-xs font-semibold transition-all border border-white/10"
                >
                  <Download size={14} />
                  DOWNLOAD FILE
                </button>

                <label className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-zinc-200 rounded-xl text-xs font-semibold transition-all border border-white/10 cursor-pointer">
                  <Upload size={14} />
                  <span>IMPORT JSON</span>
                  <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
                </label>
              </div>

              {pushNotice && (
                <div className={`p-3 rounded-xl mb-4 text-xs flex items-center gap-2.5 border ${
                  pushNotice.includes('Success') 
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300' 
                    : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                }`}>
                  {pushNotice.includes('Success') ? (
                    <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                  ) : (
                    <AlertCircle size={16} className="text-amber-400 shrink-0" />
                  )}
                  <span>{pushNotice}</span>
                </div>
              )}
              
              <div className="relative group">
                <pre className="w-full bg-zinc-950/90 text-cyan-300 font-mono text-xs rounded-2xl p-5 overflow-x-auto max-h-[340px] border border-white/10 leading-relaxed shadow-inner">
                  {generateJson()}
                </pre>
              </div>
              
              <p className="text-zinc-400 text-xs mt-4">
                Changes persist automatically in local storage. Use the copy button to commit updates to your repository on GitHub.
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
