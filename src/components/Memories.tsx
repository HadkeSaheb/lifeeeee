import { CollectionHeader } from "./CollectionHeader";
import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Camera, 
  MapPin, 
  Calendar, 
  Tag, 
  Search, 
  Plus, 
  Filter, 
  Image as ImageIcon, 
  Heart, 
  Share2, 
  Maximize2, 
  Github, 
  FileCode, 
  Copy, 
  Download, 
  Upload, 
  Check, 
  X, 
  Sparkles, 
  Trash2, 
  RotateCcw, 
  Compass, 
  Clock, 
  ArrowUpDown,
  ExternalLink,
  Info
} from 'lucide-react';
import defaultMemoriesData from '@/data/memories.json';

export interface Memory {
  id: string;
  date: string;
  title: string;
  description: string;
  category: string;
  tags: string[];
  image: string;
  location: string;
  isFavorite?: boolean;
}

const STORAGE_KEY = 'lifeos_memories_master';

const DEFAULT_CATEGORIES = ['All', 'Travel', 'Friends', 'Family', 'School', 'Milestone', 'Personal'];

export function Memories() {
  // Master state initialized from localStorage with fallback to default JSON
  const [memories, setMemories] = useState<Memory[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && Array.isArray(parsed.memories)) {
          return parsed.memories;
        } else if (Array.isArray(parsed)) {
          return parsed;
        }
      }
    } catch (err) {
      console.error('Failed to load memories from localStorage:', err);
    }
    return defaultMemoriesData.memories || [];
  });

  // Filter & Search states
  const [filter, setFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [sortOrder, setSortOrder] = useState<'newest' | 'oldest'>('newest');

  // Modals state
  const [selectedMemory, setSelectedMemory] = useState<Memory | null>(null);
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);

  // Quick feedback copy states
  const [isCopied, setIsCopied] = useState(false);
  const [quickCopied, setQuickCopied] = useState(false);
  const [storyCopied, setStoryCopied] = useState(false);

  // Add Memory Form State
  const [formTitle, setFormTitle] = useState('');
  const [formDate, setFormDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [formCategory, setFormCategory] = useState('Travel');
  const [formCustomCategory, setFormCustomCategory] = useState('');
  const [formLocation, setFormLocation] = useState('');
  const [formImageUrl, setFormImageUrl] = useState('');
  const [formTags, setFormTags] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [imagePreviewError, setImagePreviewError] = useState(false);
  const [formValidationError, setFormValidationError] = useState<string | null>(null);

  // Image load error tracker for cards
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // Central persistence handler
  const saveMemories = (updatedList: Memory[]) => {
    setMemories(updatedList);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ memories: updatedList }, null, 2));
    } catch (e) {
      console.error('Failed to save memories:', e);
    }
  };

  // Categories with dynamic count
  const allCategories = useMemo(() => {
    const dynamic = new Set<string>();
    memories.forEach(m => {
      if (m.category) dynamic.add(m.category);
    });
    DEFAULT_CATEGORIES.forEach(c => {
      if (c !== 'All') dynamic.add(c);
    });
    return ['All', ...Array.from(dynamic)];
  }, [memories]);

  // Statistics calculation
  const stats = useMemo(() => {
    const total = memories.length;
    const uniqueLocations = new Set(memories.map(m => m.location.trim().toLowerCase()).filter(Boolean)).size;
    const favoritesCount = memories.filter(m => m.isFavorite).length;
    
    const years = memories
      .map(m => new Date(m.date).getFullYear())
      .filter(y => !isNaN(y));
    const minYear = years.length > 0 ? Math.min(...years) : new Date().getFullYear();
    const maxYear = years.length > 0 ? Math.max(...years) : new Date().getFullYear();
    const yearSpan = minYear === maxYear ? `${minYear}` : `${minYear} – ${maxYear}`;

    return { total, uniqueLocations, favoritesCount, yearSpan };
  }, [memories]);

  // Filter and sort memories
  const filteredMemories = useMemo(() => {
    return memories
      .filter(memory => {
        const matchesCategory = filter === 'All' || memory.category.toLowerCase() === filter.toLowerCase();
        const matchesFavorites = !onlyFavorites || !!memory.isFavorite;
        
        const q = searchQuery.toLowerCase().trim();
        const matchesSearch = !q || 
          memory.title.toLowerCase().includes(q) || 
          memory.description.toLowerCase().includes(q) ||
          memory.location.toLowerCase().includes(q) ||
          (memory.tags && memory.tags.some(tag => tag.toLowerCase().includes(q)));

        return matchesCategory && matchesFavorites && matchesSearch;
      })
      .sort((a, b) => {
        const dateA = new Date(a.date).getTime() || 0;
        const dateB = new Date(b.date).getTime() || 0;
        return sortOrder === 'newest' ? dateB - dateA : dateA - dateB;
      });
  }, [memories, filter, onlyFavorites, searchQuery, sortOrder]);

  // Toggle favorite
  const handleToggleFavorite = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const updated = memories.map(m => {
      if (m.id === id) {
        const nextFav = !m.isFavorite;
        return { ...m, isFavorite: nextFav };
      }
      return m;
    });
    saveMemories(updated);
    if (selectedMemory && selectedMemory.id === id) {
      setSelectedMemory(prev => prev ? { ...prev, isFavorite: !prev.isFavorite } : null);
    }
  };

  // Delete memory
  const handleDeleteMemory = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (confirm('Are you sure you want to delete this memory from your archive?')) {
      const updated = memories.filter(m => m.id !== id);
      saveMemories(updated);
      if (selectedMemory && selectedMemory.id === id) {
        setSelectedMemory(null);
      }
    }
  };

  // Open Add Memory modal with clean defaults
  const handleOpenAddModal = () => {
    setFormTitle('');
    setFormDate(new Date().toISOString().split('T')[0]);
    setFormCategory('Travel');
    setFormCustomCategory('');
    setFormLocation('');
    setFormImageUrl('');
    setFormTags('');
    setFormDescription('');
    setImagePreviewError(false);
    setFormValidationError(null);
    setIsAddModalOpen(true);
  };

  // Submit Add Memory form
  const handleSaveNewMemory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      setFormValidationError('Please enter a memory title.');
      return;
    }
    if (!formImageUrl.trim()) {
      setFormValidationError('Please enter a valid Image URL (e.g. https://...). Local files are not used.');
      return;
    }
    if (!formImageUrl.trim().startsWith('http://') && !formImageUrl.trim().startsWith('https://')) {
      setFormValidationError('Image URL must begin with http:// or https://');
      return;
    }
    if (!formDescription.trim()) {
      setFormValidationError('Please write a brief description or memory notes.');
      return;
    }

    const finalCategory = formCategory === 'Other' && formCustomCategory.trim() 
      ? formCustomCategory.trim() 
      : formCategory;

    const parsedTags = formTags
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);

    const numericIds = memories.map(m => Number(m.id)).filter(n => !isNaN(n));
    const nextId = numericIds.length > 0 ? String(Math.max(...numericIds) + 1) : String(Date.now());

    const newMemory: Memory = {
      id: nextId,
      title: formTitle.trim(),
      date: formDate.trim() || new Date().toISOString().split('T')[0],
      category: finalCategory || 'Personal',
      location: formLocation.trim() || 'Undisclosed Location',
      image: formImageUrl.trim(),
      tags: parsedTags.length > 0 ? parsedTags : ['memory'],
      description: formDescription.trim(),
      isFavorite: false
    };

    const updated = [newMemory, ...memories];
    saveMemories(updated);
    setIsAddModalOpen(false);
  };

  // JSON helpers
  const generateJsonString = () => {
    return JSON.stringify({ memories }, null, 2);
  };

  const handleCopyJson = () => {
    navigator.clipboard.writeText(generateJsonString()).then(() => {
      setIsCopied(true);
      setQuickCopied(true);
      setTimeout(() => {
        setIsCopied(false);
        setQuickCopied(false);
      }, 2200);
    });
  };

  const handleDownloadJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(generateJsonString());
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `memories.json`);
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
        if (parsed && Array.isArray(parsed.memories)) {
          saveMemories(parsed.memories);
          setIsJsonModalOpen(false);
          alert('Memories successfully imported and synced!');
        } else if (Array.isArray(parsed)) {
          saveMemories(parsed);
          setIsJsonModalOpen(false);
          alert('Memories successfully imported and synced!');
        } else {
          alert('Invalid format: JSON file must contain a "memories" array.');
        }
      } catch (err) {
        alert('Invalid JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const handleResetToDefault = () => {
    if (confirm('Reset memories back to baseline data/memories.json? All local additions will be replaced.')) {
      saveMemories(defaultMemoriesData.memories || []);
      setIsJsonModalOpen(false);
    }
  };

  const handleCopyStory = (story: string) => {
    navigator.clipboard.writeText(story).then(() => {
      setStoryCopied(true);
      setTimeout(() => setStoryCopied(false), 2000);
    });
  };

  return (
    <div className="collection-page album-page flex flex-col gap-8 max-w-7xl mx-auto w-full pb-20">
      <CollectionHeader title="Memories" subtitle="People, places and stories from your life." action="Add memory"
        onAdd={handleOpenAddModal} file="memories" copied={quickCopied}
        onCopy={handleCopyJson} onSync={() => setIsJsonModalOpen(true)}>
        <div className="album-strip">
          <div className="film-cells" aria-hidden="true">{Array.from({length: 3}, (_, i) => {
            const memory = memories[i];
            return <div key={i}><Camera size={24}/>{memory?.image && !brokenImages[memory.id] && <img alt="" loading="lazy" src={memory.image} referrerPolicy="no-referrer" onError={() => setBrokenImages(prev => ({...prev, [memory.id]: true}))}/>}</div>;
          })}</div>
          <div className="album-caption"><b>{stats.total} moments</b><span>{stats.yearSpan}</span></div>
          <small>{stats.uniqueLocations} places · {stats.favoritesCount} favorites</small>
        </div>
      </CollectionHeader>

      {/* 2. SEARCH & INTERACTIVE FILTER BAR */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        {/* Search Bar */}
        <div className="relative flex-1 max-w-md group">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400 group-hover:text-purple-400 transition-colors" size={17} />
          <input 
            type="text" 
            aria-label="Search memories" placeholder="Search stories, titles, locations or tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-10 py-2.5 bg-[var(--card-surface)] border border-white/10 rounded-2xl text-xs sm:text-sm text-white placeholder-zinc-500 focus:outline-none focus:border-purple-500/60 transition-all shadow-inner"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-white p-1"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Filter Controls: Favorites Toggle & Sort */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            aria-pressed={onlyFavorites}
              onClick={() => setOnlyFavorites(!onlyFavorites)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all border cursor-pointer ${
              onlyFavorites 
                ? 'bg-rose-500/20 border-rose-500/50 text-rose-300 shadow-md shadow-rose-500/10' 
                : 'bg-white/5 border-white/10 text-zinc-400 hover:text-white hover:bg-white/10'
            }`}
            title="Filter by favorite stories"
          >
            <Heart size={14} fill={onlyFavorites ? 'currentColor' : 'none'} className={onlyFavorites ? 'text-rose-400' : ''} />
            <span>Favorites</span>
          </button>

          <button
            onClick={() => setSortOrder(prev => prev === 'newest' ? 'oldest' : 'newest')}
            className="px-3.5 py-2 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-xs font-semibold text-zinc-300 flex items-center gap-2 transition-all cursor-pointer"
            title="Toggle Sort Order"
          >
            <ArrowUpDown size={14} className="text-purple-400" />
            <span>{sortOrder === 'newest' ? 'Newest First' : 'Oldest First'}</span>
          </button>
        </div>
      </div>

      {/* Category Pills Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin scrollbar-thumb-white/10">
        <div className="p-1 px-2.5 border border-white/10 bg-white/5 rounded-xl flex items-center gap-1.5 shrink-0">
          <Filter size={13} className="text-zinc-400" />
          <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest leading-none">Category</span>
        </div>
        {allCategories.map((cat) => {
          const count = cat === 'All' 
            ? memories.length 
            : memories.filter(m => m.category?.toLowerCase() === cat.toLowerCase()).length;

          const isSelected = filter.toLowerCase() === cat.toLowerCase();
          return (
            <button
              key={cat}
              aria-pressed={isSelected}
              onClick={() => setFilter(cat)}
              className={`px-3.5 py-1.5 text-xs font-mono uppercase tracking-wider rounded-xl border transition-all whitespace-nowrap flex items-center gap-2 cursor-pointer ${
                isSelected 
                  ? 'bg-purple-500/20 border-purple-500/50 text-purple-300 shadow-sm' 
                  : 'bg-[var(--card-surface)] border-white/10 text-zinc-400 hover:text-zinc-200 hover:border-white/20'
              }`}
            >
              <span>{cat}</span>
              <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-purple-500/40 text-white' : 'bg-white/5 text-zinc-500'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* 3. MEMORIES GRID */}
      <div className="album-grid grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredMemories.map((memory, idx) => {
          const isImageBroken = brokenImages[memory.id];
          return (
            <motion.div
              key={memory.id}
              layoutId={`memory-${memory.id}`}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, delay: Math.min(idx, 4) * 0.025 }}
              className="album-print group relative bg-[var(--card-surface)] border border-white/10 rounded-3xl overflow-hidden cursor-pointer hover:border-purple-500/40 transition-all shadow-xl hover:shadow-2xl hover:shadow-purple-500/10 flex flex-col"
              onClick={() => setSelectedMemory(memory)}
            >
              {/* Image Container with 4/5 Aspect Ratio */}
              <div className="album-photo aspect-[4/5] overflow-hidden relative bg-zinc-950 flex items-center justify-center">
                {!isImageBroken ? (
                  <img 
                    src={memory.image} 
                    alt={memory.title}
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenImages(prev => ({ ...prev, [memory.id]: true }))}
                    className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-108"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-zinc-900 via-purple-950/30 to-black">
                    <ImageIcon size={40} className="text-purple-400/50 mb-3" />
                    <span className="text-xs font-serif text-zinc-300 font-bold">{memory.title}</span>
                    <span className="text-[10px] text-zinc-500 font-mono mt-1">Image URL unavailable</span>
                  </div>
                )}

                {/* Dark gradient vignettes for optical legibility */}
                <div className="absolute inset-0 bg-gradient-to-t from-[#0a0a0f] via-[#0a0a0f]/40 to-transparent opacity-85 group-hover:opacity-75 transition-opacity" />

                {/* Top Action Overlay (Heart, Maximize, Delete) */}
                <div className="absolute top-4 right-4 flex items-center gap-2 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                  <button 
                    type="button"
                    onClick={(e) => handleToggleFavorite(memory.id, e)}
                    className={`p-2 rounded-full backdrop-blur-md border transition-all cursor-pointer ${
                      memory.isFavorite 
                        ? 'bg-rose-500/30 border-rose-500/60 text-rose-300' 
                        : 'bg-black/50 border-white/15 text-white hover:text-rose-400 hover:bg-black/80'
                    }`}
                    title={memory.isFavorite ? 'Remove from favorites' : 'Mark as favorite'}
                  >
                    <Heart size={15} fill={memory.isFavorite ? 'currentColor' : 'none'} />
                  </button>

                  <button 
                    type="button"
                    onClick={() => setSelectedMemory(memory)}
                    className="p-2 bg-black/50 backdrop-blur-md border border-white/15 rounded-full text-white hover:bg-purple-600 transition-colors cursor-pointer"
                    title="View Full Details"
                  >
                    <Maximize2 size={15} />
                  </button>

                  <button 
                    type="button"
                    onClick={(e) => handleDeleteMemory(memory.id, e)}
                    className="p-2 bg-black/50 backdrop-blur-md border border-white/15 rounded-full text-zinc-400 hover:text-rose-400 hover:bg-rose-500/20 transition-colors cursor-pointer"
                    title="Delete Memory"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>

                </div>
                {/* Print caption */}
                <div className="album-details flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 bg-purple-500/90 text-black text-[10px] font-bold rounded-lg uppercase tracking-wider shadow-sm">
                      {memory.category}
                    </span>
                    <span className="text-[11px] text-zinc-300 font-mono flex items-center gap-1">
                      <Calendar size={11} className="text-purple-300" />
                      {new Date(memory.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </span>
                  </div>

                  <h3 className="text-lg sm:text-xl font-serif font-bold text-white group-hover:text-purple-300 transition-colors line-clamp-1">
                    <button type="button" onClick={e => { e.stopPropagation(); setSelectedMemory(memory); }}>{memory.title}</button>
                  </h3>

                  {memory.location && (
                    <div className="flex items-center gap-1.5 text-zinc-300 text-xs font-medium">
                      <MapPin size={13} className="text-purple-400 shrink-0" />
                      <span className="truncate">{memory.location}</span>
                    </div>
                  )}

                  <p className="text-xs text-zinc-400 font-light line-clamp-2 leading-relaxed mt-0.5">
                    {memory.description}
                  </p>

                  {/* Tags */}
                  {memory.tags && memory.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {memory.tags.slice(0, 3).map((tag, tIdx) => (
                        <span key={tIdx} className="text-[9px] font-mono px-2 py-0.5 rounded-md bg-white/10 text-zinc-300 border border-white/5">
                          #{tag}
                        </span>
                      ))}
                      {memory.tags.length > 3 && (
                        <span className="text-[9px] font-mono px-1.5 py-0.5 rounded-md bg-white/5 text-zinc-400">
                          +{memory.tags.length - 3}
                        </span>
                      )}
                    </div>
                  )}
                </div>
            </motion.div>
          );
        })}

        {filteredMemories.length === 0 && (
          <div className="col-span-full py-20 text-center border border-dashed border-white/10 rounded-3xl bg-white/[0.02] flex flex-col items-center justify-center p-8">
            <div className="w-16 h-16 rounded-2xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 mb-4">
              <Camera size={28} />
            </div>
            <h3 className="text-xl font-serif text-white font-bold mb-1">No Moments Found</h3>
            <p className="text-zinc-400 text-sm max-w-sm mb-6">
              {searchQuery || filter !== 'All' || onlyFavorites
                ? 'No memories match your active filters or search term.'
                : 'Your experiential archive is empty. Begin archiving your favorite life moments!'}
            </p>
            <button
              onClick={handleOpenAddModal}
              className="px-5 py-2.5 bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg flex items-center gap-2 cursor-pointer"
            >
              <Plus size={16} />
              <span>Archive Your First Memory</span>
            </button>
          </div>
        )}
      </div>

      {/* 4. MODAL: ADD NEW MEMORY (WITH DIRECT IMAGE URL) */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-[var(--card-surface)] border border-white/15 rounded-3xl p-6 sm:p-8 w-full max-w-2xl shadow-2xl relative my-8"
            >
              <div className="flex items-center justify-between mb-5 pb-3 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center border border-purple-500/30">
                    <Camera size={20} />
                  </div>
                  <div>
                    <h3 className="text-xl font-serif font-bold text-white">Add memory</h3>
                    <p className="text-xs text-zinc-400">Save a photo and the story behind it.</p>
                  </div>
                </div>
                <button 
                  aria-label="Close dialog"
                  onClick={() => setIsAddModalOpen(false)}
                  className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <X size={20} />
                </button>
              </div>

              {/* Informational Policy Notice on Image URL */}
              <div className="p-3.5 rounded-2xl bg-purple-950/40 border border-purple-500/30 mb-5 flex items-start gap-3 text-xs text-purple-200">
                <Info size={18} className="text-purple-400 shrink-0 mt-0.5" />
                <div className="leading-relaxed">
                  Paste a direct image link to include a photo in your memory.
                </div>
              </div>

              {formValidationError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-semibold mb-4">
                  {formValidationError}
                </div>
              )}

              <form onSubmit={handleSaveNewMemory} className="flex flex-col gap-4">
                {/* Title & Date */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                      Memory Title *
                    </label>
                    <input 
                      type="text"
                      placeholder="e.g. Kashmir Trip, 10th Grade Farewell..."
                      value={formTitle}
                      onChange={(e) => setFormTitle(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-black/50 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-purple-500 transition-colors"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                      Date *
                    </label>
                    <input 
                      type="date"
                      value={formDate}
                      onChange={(e) => setFormDate(e.target.value)}
                      className="w-full px-3 py-2.5 bg-black/50 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-purple-500 transition-colors font-mono"
                      required
                    />
                  </div>
                </div>

                {/* Category & Location */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                      Category
                    </label>
                    <select
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-black/50 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-purple-500 transition-colors"
                    >
                      <option value="Travel">Travel</option>
                      <option value="Friends">Friends</option>
                      <option value="Family">Family</option>
                      <option value="School">School</option>
                      <option value="Milestone">Milestone</option>
                      <option value="Personal">Personal</option>
                      <option value="Other">Other (Custom)</option>
                    </select>
                  </div>

                  {formCategory === 'Other' ? (
                    <div>
                      <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                        Custom Category Name *
                      </label>
                      <input 
                        type="text"
                        placeholder="e.g. Concerts, College, Fitness"
                        value={formCustomCategory}
                        onChange={(e) => setFormCustomCategory(e.target.value)}
                        className="w-full px-3.5 py-2.5 bg-black/50 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-purple-500 transition-colors"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                        Location / Destination
                      </label>
                      <div className="relative">
                        <MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                        <input 
                          type="text"
                          placeholder="e.g. Kashmir, SVN, Mumbai, Goa"
                          value={formLocation}
                          onChange={(e) => setFormLocation(e.target.value)}
                          className="w-full pl-9 pr-3.5 py-2.5 bg-black/50 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-purple-500 transition-colors"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* If Other Category is selected, show location below */}
                {formCategory === 'Other' && (
                  <div>
                    <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                      Location / Destination
                    </label>
                    <div className="relative">
                      <MapPin size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500" />
                      <input 
                        type="text"
                        placeholder="e.g. Kashmir, SVN, Mumbai, Goa"
                        value={formLocation}
                        onChange={(e) => setFormLocation(e.target.value)}
                        className="w-full pl-9 pr-3.5 py-2.5 bg-black/50 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-purple-500 transition-colors"
                      />
                    </div>
                  </div>
                )}

                {/* Image URL Input */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-mono uppercase tracking-wider text-zinc-400">
                      Image URL (Direct Web Link) *
                    </label>
                    <span className="text-[10px] text-purple-400 font-mono">No local files</span>
                  </div>
                  <input 
                    type="url"
                    placeholder="https://i.ibb.co/... or https://images.unsplash.com/..."
                    value={formImageUrl}
                    onChange={(e) => {
                      setFormImageUrl(e.target.value);
                      setImagePreviewError(false);
                    }}
                    className="w-full px-3.5 py-2.5 bg-black/50 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-purple-500 transition-colors font-mono"
                    required
                  />

                  {/* Live Image URL Preview */}
                  {formImageUrl.trim() && (
                    <div className="mt-3 p-3 rounded-2xl bg-black/40 border border-white/10 flex items-center gap-4">
                      <div className="w-20 h-20 rounded-xl overflow-hidden bg-zinc-900 shrink-0 border border-white/10 relative">
                        {!imagePreviewError ? (
                          <img 
                            src={formImageUrl.trim()} 
                            alt="Preview"
                            referrerPolicy="no-referrer"
                            onError={() => setImagePreviewError(true)}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center p-1 text-center bg-rose-950/30">
                            <X size={16} className="text-rose-400" />
                            <span className="text-[9px] text-rose-300 mt-1">Failed</span>
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <span className="text-[11px] font-mono text-zinc-400 uppercase tracking-wider block">
                          URL Image Preview
                        </span>
                        <p className="text-xs text-zinc-300 truncate mt-0.5 font-mono">
                          {formImageUrl.trim()}
                        </p>
                        <p className="text-[11px] text-zinc-400 mt-1">
                          {imagePreviewError 
                            ? '⚠️ URL could not be loaded. Please ensure the link is direct and publicly accessible.' 
                            : '✓ Valid link ready to archive.'}
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                {/* Tags (comma separated) */}
                <div>
                  <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                    Tags (Comma-separated)
                  </label>
                  <input 
                    type="text"
                    placeholder="e.g. school, 10A, friends, nostalgia"
                    value={formTags}
                    onChange={(e) => setFormTags(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-black/50 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-purple-500 transition-colors"
                  />
                </div>

                {/* Full Description / Story */}
                <div>
                  <label className="text-xs font-mono uppercase tracking-wider text-zinc-400 block mb-1.5">
                    Memory Story & Details *
                  </label>
                  <textarea 
                    rows={4}
                    placeholder="Write down the memories, moments, funny jokes, quotes, or story of what happened..."
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-black/50 border border-white/10 rounded-xl text-sm text-white focus:outline-none focus:border-purple-500 transition-colors leading-relaxed"
                    required
                  />
                </div>

                {/* Modal Footer Buttons */}
                <div className="flex items-center justify-end gap-3 pt-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => setIsAddModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl text-xs font-semibold text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-gradient-to-r from-purple-500 to-indigo-600 hover:from-purple-400 hover:to-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-purple-500/20 flex items-center gap-2 cursor-pointer"
                  >
                    <Plus size={16} strokeWidth={2.5} />
                    <span>Archive Memory</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 5. MODAL: JSON SYNC & BACKUP (MATCHING OTHER SECTIONS) */}
      <AnimatePresence>
        {isJsonModalOpen && (
          <div className="fixed inset-0 z-[160] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-[var(--card-surface)] border border-white/15 rounded-3xl p-6 sm:p-8 w-full max-w-2xl shadow-2xl relative"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-400 flex items-center justify-center border border-purple-500/20">
                    <FileCode size={20} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Memories Data Source Sync</h3>
                    <p className="text-xs text-zinc-400 font-mono mt-0.5">Target: data/memories.json</p>
                  </div>
                </div>
                <button 
                  aria-label="Close dialog"
                  onClick={() => setIsJsonModalOpen(false)} 
                  className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 mb-4">
                <button 
                  onClick={handleCopyJson}
                  className="flex items-center gap-2 px-4 py-2.5 bg-purple-500 hover:bg-purple-400 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer"
                >
                  {isCopied ? <Check size={14} strokeWidth={2.8} /> : <Copy size={14} />}
                  {isCopied ? 'COPIED TO CLIPBOARD' : 'COPY JSON'}
                </button>

                <button 
                  onClick={handleDownloadJson}
                  className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-zinc-200 rounded-xl text-xs font-semibold transition-all border border-white/10 cursor-pointer"
                >
                  <Download size={14} />
                  DOWNLOAD FILE
                </button>

                <label className="flex items-center gap-2 px-4 py-2.5 bg-white/10 hover:bg-white/15 text-zinc-200 rounded-xl text-xs font-semibold transition-all border border-white/10 cursor-pointer">
                  <Upload size={14} />
                  IMPORT FILE
                  <input 
                    type="file" 
                    accept=".json" 
                    onChange={handleImportJson} 
                    className="hidden" 
                  />
                </label>

                <button 
                  onClick={handleResetToDefault}
                  className="flex items-center gap-2 px-4 py-2.5 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 rounded-xl text-xs font-semibold transition-all border border-rose-500/30 ml-auto cursor-pointer"
                  title="Reset to default data/memories.json"
                >
                  <RotateCcw size={14} />
                  RESET DEFAULT
                </button>
              </div>

              <pre className="w-full bg-zinc-950/90 text-purple-300 font-mono text-xs rounded-2xl p-5 overflow-x-auto max-h-[340px] border border-white/10 leading-relaxed shadow-inner">
                {generateJsonString()}
              </pre>

              <div className="flex items-center justify-between text-zinc-400 text-xs mt-4">
                <p>Changes persist in local browser storage and can be committed to GitHub.</p>
                <a
                  href="https://github.com/atharvahadke/Life-OS/edit/main/data/memories.json"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-purple-400 hover:text-purple-300 font-medium flex items-center gap-1 cursor-pointer"
                >
                  <Github size={13} />
                  <span>Edit on GitHub</span>
                </a>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* 6. MODAL: DETAILED STORY & FULL-SIZE VIEW */}
      <AnimatePresence>
        {selectedMemory && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 md:p-8">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/90 backdrop-blur-xl cursor-pointer"
              onClick={() => setSelectedMemory(null)}
            />
            
            <motion.div 
              layoutId={`memory-${selectedMemory.id}`}
              className="relative w-full max-w-5xl bg-[var(--card-surface)] rounded-[2.5rem] overflow-hidden border border-white/15 shadow-2xl flex flex-col md:flex-row max-h-[90vh] z-10"
            >
              {/* Left/Top: High-Res Photo View */}
              <div className="w-full md:w-1/2 h-72 md:h-auto overflow-hidden relative bg-black flex items-center justify-center">
                {!brokenImages[selectedMemory.id] ? (
                  <img 
                    src={selectedMemory.image} 
                    alt={selectedMemory.title}
                    referrerPolicy="no-referrer"
                    onError={() => setBrokenImages(prev => ({ ...prev, [selectedMemory.id]: true }))}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-zinc-900 to-black">
                    <ImageIcon size={48} className="text-purple-400/40 mb-3" />
                    <p className="text-white font-serif text-lg font-bold">{selectedMemory.title}</p>
                    <p className="text-zinc-500 font-mono text-xs mt-1">Image URL broken or inaccessible</p>
                  </div>
                )}

                {/* Direct image link pill */}
                <a
                  href={selectedMemory.image}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute bottom-4 left-4 px-3 py-1.5 rounded-xl bg-black/60 backdrop-blur-md border border-white/15 text-zinc-300 hover:text-white text-xs font-mono flex items-center gap-1.5 transition-colors"
                  title="Open full size image in new tab"
                >
                  <ExternalLink size={12} />
                  <span>View Full Image</span>
                </a>
              </div>

              {/* Right: Story Details & Metadata */}
              <div className="flex-1 p-6 sm:p-8 md:p-10 overflow-y-auto flex flex-col">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <div className="flex items-center gap-1.5 px-3 py-1 bg-purple-500/15 border border-purple-500/30 rounded-full text-purple-300 text-xs font-bold uppercase tracking-wider">
                      <Camera size={13} />
                      <span>{selectedMemory.category}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-zinc-400 text-xs font-mono">
                      <Calendar size={13} className="text-purple-400" />
                      <span>{new Date(selectedMemory.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}</span>
                    </div>
                  </div>

                  <button 
                    aria-label="Close dialog"
                  onClick={() => setSelectedMemory(null)}
                    className="p-2 rounded-full hover:bg-white/10 transition-colors text-zinc-400 hover:text-white cursor-pointer"
                  >
                    <X size={20} />
                  </button>
                </div>

                <h2 className="text-2xl sm:text-3xl md:text-4xl font-serif font-bold text-white mb-3 leading-tight">
                  {selectedMemory.title}
                </h2>

                {selectedMemory.location && (
                  <div className="flex items-center gap-2 text-zinc-300 text-sm mb-6">
                    <MapPin size={16} className="text-purple-400 shrink-0" />
                    <span>{selectedMemory.location}</span>
                  </div>
                )}

                {/* Story Body */}
                <div className="p-4 sm:p-5 rounded-2xl bg-black/40 border border-white/5 mb-6">
                  <p className="text-zinc-200 leading-relaxed text-sm sm:text-base font-light whitespace-pre-wrap">
                    {selectedMemory.description}
                  </p>
                </div>

                <div className="mt-auto pt-4 border-t border-white/10 flex flex-col gap-5">
                  {/* Tags */}
                  {selectedMemory.tags && selectedMemory.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {selectedMemory.tags.map(tag => (
                        <span key={tag} className="flex items-center gap-1 px-3 py-1 bg-zinc-900 border border-white/10 rounded-lg text-zinc-300 text-[10px] font-mono uppercase tracking-wider">
                          <Tag size={11} className="text-purple-400" />
                          <span>{tag}</span>
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Actions Bar */}
                  <div className="flex items-center justify-between gap-3">
                    <button 
                      onClick={() => handleToggleFavorite(selectedMemory.id)}
                      className={`flex-1 py-3 px-4 rounded-xl font-semibold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer ${
                        selectedMemory.isFavorite 
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-500/50' 
                          : 'bg-white/5 hover:bg-white/10 text-white border border-white/10'
                      }`}
                    >
                      <Heart size={16} fill={selectedMemory.isFavorite ? 'currentColor' : 'none'} className={selectedMemory.isFavorite ? 'text-rose-400' : ''} />
                      <span>{selectedMemory.isFavorite ? 'HEARTED MOMENT' : 'FAVORITE'}</span>
                    </button>

                    <button 
                      onClick={() => handleCopyStory(selectedMemory.description)}
                      className="py-3 px-4 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-white text-xs font-semibold transition-all flex items-center gap-2 cursor-pointer"
                      title="Copy Story Text"
                    >
                      {storyCopied ? <Check size={16} className="text-emerald-400" /> : <Share2 size={16} />}
                      <span>{storyCopied ? 'Copied' : 'Copy Story'}</span>
                    </button>

                    <button 
                      onClick={() => handleDeleteMemory(selectedMemory.id)}
                      className="py-3 px-4 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 rounded-xl text-rose-300 text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer"
                      title="Delete this memory"
                    >
                      <Trash2 size={16} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
