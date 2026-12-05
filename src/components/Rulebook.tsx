import './rulebook-reader.css';
import { CollectionHeader } from "./CollectionHeader";
import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Book, Shield, Zap, Heart, Star, ChevronDown, 
  Key, Target, Clock, AlertTriangle, Search, Info,
  Wallet, Users, Brain, Github, Bitcoin, Dumbbell, ChartSpline, BrainCircuit,
  Plus, Copy, Check, Download, Upload, Trash2, Edit2, X, Sparkles, FileCode
} from 'lucide-react';
import defaultRulebookData from '../../data/rulebook.json';

const ICON_MAP: Record<string, any> = {
  Shield,
  Zap,
  Heart,
  Star,
  Target,
  Clock,
  Key,
  AlertTriangle,
  Wallet,
  Users,
  Brain,
  Dumbbell,
  ChartSpline,
  BrainCircuit,
  Bitcoin
};

interface Rule {
  id: string | number;
  categoryId: string | number;
  title: string;
  description: string;
  points?: string[];
}

interface Category {
  id: string | number;
  name: string;
  icon: string;
}

const STORAGE_KEY = 'lifeos_rulebook_master';

export function Rulebook() {
  // Load categories and rules with localStorage persistence, fallback to rulebook.json
  const [categories] = useState<Category[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.categories) && parsed.categories.length > 0) {
          return parsed.categories;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return (defaultRulebookData?.categories || []) as Category[];
  });

  const [rules, setRules] = useState<Rule[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.rules)) {
          return parsed.rules;
        }
      }
    } catch (e) {
      console.error(e);
    }
    return (defaultRulebookData?.rules || []) as Rule[];
  });

  const [activeCategory, setActiveCategory] = useState<string>(() => {
    return categories.length > 0 ? String(categories[0].id) : 'finance';
  });
  const [expandedIndex, setExpandedIndex] = useState<number | null>(0);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal states
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [quickCopied, setQuickCopied] = useState(false);

  // New/Edit Rule form state
  const [editingRuleId, setEditingRuleId] = useState<string | number | null>(null);
  const [formCategoryId, setFormCategoryId] = useState<string>(activeCategory);
  const [formTitle, setFormTitle] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formPoints, setFormPoints] = useState<string[]>(['']);

  // Persist rulebook updates
  const saveRulebookData = (newRules: Rule[]) => {
    setRules(newRules);
    try {
      const payload = {
        categories,
        rules: newRules
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload, null, 2));
    } catch (e) {
      console.error(e);
    }
  };

  // Find current category data
  const activeCategoryData = categories.find(c => String(c.id) === activeCategory) || 
                             categories[0] || 
                             { name: 'Rules', icon: 'Shield', id: '' };

  // Filter rules directly in the render cycle
  const query = searchQuery.toLowerCase().trim();
  const categoryRules = rules.filter(r => String(r.categoryId) === activeCategory);
  
  const filteredRules = query 
    ? categoryRules.filter(rule => 
        rule.title.toLowerCase().includes(query) || 
        rule.description.toLowerCase().includes(query)
      )
    : categoryRules;

  // JSON generation
  const generateJson = () => {
    return JSON.stringify({
      categories,
      rules
    }, null, 2);
  };

  // Quick copy JSON to clipboard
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
    downloadAnchor.setAttribute("download", `rulebook.json`);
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
        if (parsed && Array.isArray(parsed.rules)) {
          saveRulebookData(parsed.rules);
          setIsJsonModalOpen(false);
        } else if (Array.isArray(parsed)) {
          saveRulebookData(parsed);
          setIsJsonModalOpen(false);
        } else {
          alert('Invalid format: JSON must contain a "rules" array.');
        }
      } catch (err) {
        alert('Invalid JSON file format.');
      }
    };
    reader.readAsText(file);
  };

  // Open modal to create a new rule
  const handleOpenCreateModal = () => {
    setEditingRuleId(null);
    setFormCategoryId(activeCategory || (categories[0] ? String(categories[0].id) : 'finance'));
    setFormTitle('');
    setFormDescription('');
    setFormPoints(['']);
    setIsRuleModalOpen(true);
  };

  // Open modal to edit an existing rule
  const handleOpenEditModal = (rule: Rule, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingRuleId(rule.id);
    setFormCategoryId(String(rule.categoryId));
    setFormTitle(rule.title);
    setFormDescription(rule.description);
    setFormPoints(rule.points && rule.points.length > 0 ? [...rule.points] : ['']);
    setIsRuleModalOpen(true);
  };

  // Delete a rule
  const handleDeleteRule = (ruleId: string | number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Are you sure you want to delete this rule? It will be removed from your rulebook.')) {
      const updated = rules.filter(r => String(r.id) !== String(ruleId));
      saveRulebookData(updated);
      setExpandedIndex(null);
    }
  };

  // Save Rule Submit
  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim() || !formDescription.trim()) return;

    const cleanedPoints = formPoints
      .map(p => p.trim())
      .filter(p => p.length > 0);

    if (editingRuleId !== null) {
      // Edit mode
      const updated = rules.map(r => {
        if (String(r.id) === String(editingRuleId)) {
          return {
            ...r,
            categoryId: formCategoryId,
            title: formTitle.trim(),
            description: formDescription.trim(),
            ...(cleanedPoints.length > 0 ? { points: cleanedPoints } : { points: undefined })
          };
        }
        return r;
      });
      saveRulebookData(updated);
    } else {
      // Create mode: compute next numeric ID or random timestamp
      const maxNumericId = rules.reduce((max, r) => {
        const num = Number(r.id);
        return !isNaN(num) && num > max ? num : max;
      }, 0);

      const newId = maxNumericId > 0 ? String(maxNumericId + 1) : `rule_${Date.now()}`;

      const newRule: Rule = {
        id: newId,
        categoryId: formCategoryId,
        title: formTitle.trim(),
        description: formDescription.trim(),
        ...(cleanedPoints.length > 0 ? { points: cleanedPoints } : undefined)
      };

      saveRulebookData([...rules, newRule]);
      // Switch to category where rule was added
      setActiveCategory(formCategoryId);
      setExpandedIndex(0);
    }

    setIsRuleModalOpen(false);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.08
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 12 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="collection-page rules-page flex flex-col gap-8 pb-20">
      <CollectionHeader title="Rulebook" subtitle="The principles you live by." action="New rule"
        onAdd={handleOpenCreateModal} file="rulebook" copied={quickCopied}
        onCopy={handleCopyJson} onSync={() => setIsJsonModalOpen(true)}>
        <div className="rb-book" aria-hidden="true"><Book size={30}/><strong>Personal<br/>principles</strong><small>{categories.length} chapters · {rules.length} rules</small></div>
      </CollectionHeader>
      <nav className="rb-index" aria-label="Rulebook chapters">
        {categories.map(cat => {
          const Icon = ICON_MAP[cat.icon] || Shield;
          const id = String(cat.id);
          const count = rules.filter(rule => String(rule.categoryId) === id).length;
          return <button key={id} aria-pressed={activeCategory === id} onClick={() => {
            setActiveCategory(id); setExpandedIndex(null); setSearchQuery('');
          }}><Icon size={21}/><span>{cat.name}</span><small>{count}</small></button>;
        })}
      </nav>
      <section className="rb-reader" aria-label={activeCategoryData.name}>
        <div className="rb-toolbar">
          <div><span className="rb-caption">{categoryRules.length} {categoryRules.length === 1 ? 'principle' : 'principles'}</span><h2>{activeCategoryData.name}</h2></div>
          <label><Search size={17}/><input type="search" aria-label="Search this chapter" placeholder="Search this chapter…" value={searchQuery} onChange={e => {setSearchQuery(e.target.value); setExpandedIndex(null);}}/></label>
        </div>
        {filteredRules.map((rule, idx) => {
          const open = expandedIndex === idx;
          return <article key={rule.id} className="rb-entry" data-open={open}>
            <button className="rb-toggle" aria-expanded={open} onClick={() => setExpandedIndex(open ? null : idx)}>
              <small>{String(categoryRules.indexOf(rule)+1).padStart(2,'0')}</small><strong>{rule.title}</strong><ChevronDown size={19}/>
            </button>
            {open && <div className="rb-detail"><p>{rule.description}</p>
              {!!rule.points?.length && <ul>{rule.points.map((point,i) => <li key={i}>{point}</li>)}</ul>}
              <div><button onClick={e => handleOpenEditModal(rule,e)}><Edit2 size={15}/>Edit rule</button><button onClick={e => handleDeleteRule(rule.id,e)}><Trash2 size={15}/>Delete</button></div>
            </div>}
          </article>;
        })}
        {!filteredRules.length && <div className="rb-empty"><p>{searchQuery ? 'No rules match this search.' : 'This chapter has no rules yet.'}</p>
          <button onClick={searchQuery ? () => setSearchQuery('') : handleOpenCreateModal}>{searchQuery ? 'Clear search' : 'Add the first rule'}</button></div>}
      </section>

      {/* CREATE / EDIT RULE MODAL */}
      <AnimatePresence>
        {isRuleModalOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-white dark:bg-[var(--card-surface)] border border-zinc-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 w-full max-w-lg shadow-2xl overflow-hidden relative"
            >
              <div className="flex items-center justify-between pb-4 border-b border-zinc-100 dark:border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center font-bold">
                    <Sparkles size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-zinc-900 dark:text-white">
                      {editingRuleId ? 'Edit Protocol' : 'Create New Protocol'}
                    </h3>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono">
                      Target: data/rulebook.json
                    </p>
                  </div>
                </div>
                <button
                  aria-label="Close dialog"
                  onClick={() => setIsRuleModalOpen(false)}
                  className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveRule} className="flex flex-col gap-4 mt-5">
                {/* Category Select */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1.5">
                    Category
                  </label>
                  <select
                    value={formCategoryId}
                    onChange={(e) => setFormCategoryId(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 capitalize"
                  >
                    {categories.map(c => (
                      <option key={String(c.id)} value={String(c.id)}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Title */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1.5">
                    Rule Title
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 1-Minute Rule, Never Settle at Less..."
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                  />
                </div>

                {/* Description */}
                <div>
                  <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider mb-1.5">
                    Core Directive / Description
                  </label>
                  <textarea
                    rows={3}
                    required
                    placeholder="Write the core philosophy or actionable directive..."
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className="w-full bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 rounded-xl px-4 py-2.5 text-sm text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 resize-none"
                  />
                </div>

                {/* Bullet points (optional) */}
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 uppercase tracking-wider">
                      Actionable Steps (Optional)
                    </label>
                    <button
                      type="button"
                      onClick={() => setFormPoints([...formPoints, ''])}
                      className="text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline flex items-center gap-1"
                    >
                      <Plus size={12} /> Add step
                    </button>
                  </div>
                  <div className="flex flex-col gap-2 max-h-32 overflow-y-auto pr-1">
                    {formPoints.map((point, index) => (
                      <div key={index} className="flex items-center gap-2">
                        <input
                          type="text"
                          placeholder={`Step ${index + 1}`}
                          value={point}
                          onChange={(e) => {
                            const copy = [...formPoints];
                            copy[index] = e.target.value;
                            setFormPoints(copy);
                          }}
                          className="flex-1 bg-zinc-50 dark:bg-zinc-900 border border-zinc-200 dark:border-white/10 rounded-xl px-3 py-1.5 text-xs text-zinc-900 dark:text-white placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500"
                        />
                        {formPoints.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setFormPoints(formPoints.filter((_, i) => i !== index))}
                            className="p-1.5 text-zinc-400 hover:text-red-500 rounded-lg"
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Form Actions */}
                <div className="flex items-center justify-end gap-3 mt-4 pt-4 border-t border-zinc-100 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setIsRuleModalOpen(false)}
                    className="px-4 py-2 text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-white/5 rounded-xl transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 bg-orange-500 hover:bg-orange-600 active:scale-95 text-white rounded-xl text-xs font-bold transition-all shadow-md shadow-orange-500/20 flex items-center gap-1.5"
                  >
                    <Check size={14} />
                    <span>{editingRuleId ? 'Save Changes' : 'Add Protocol'}</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* FULL JSON SYNC MODAL */}
      <AnimatePresence>
        {isJsonModalOpen && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 15 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 15 }}
              className="bg-white dark:bg-[var(--card-surface)] border border-zinc-200 dark:border-white/10 rounded-3xl p-6 sm:p-8 w-full max-w-2xl shadow-2xl"
            >
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-xl font-bold text-zinc-900 dark:text-white">Rulebook Data Sync</h3>
                  <p className="text-xs text-zinc-500 dark:text-zinc-400 font-mono mt-0.5">
                    Target: data/rulebook.json
                  </p>
                </div>
                <button 
                  aria-label="Close dialog"
                  onClick={() => setIsJsonModalOpen(false)} 
                  className="p-2 rounded-xl text-zinc-400 hover:text-zinc-700 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-white/5 transition-colors"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="flex flex-wrap gap-2 mb-4">
                <button 
                  onClick={handleCopyJson}
                  className="flex items-center gap-2 px-3.5 py-2 bg-orange-500 hover:bg-orange-600 text-white rounded-xl text-xs font-semibold shadow-sm transition-all"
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
                <pre className="w-full bg-zinc-950 text-orange-400 font-mono text-xs rounded-2xl p-5 overflow-x-auto max-h-[340px] border border-zinc-800 leading-relaxed">
                  {generateJson()}
                </pre>
              </div>
              
              <p className="text-zinc-500 dark:text-zinc-400 text-xs mt-4">
                Changes made here persist immediately in your browser cache. Use the copy or download feature to commit them to your repository on GitHub.
              </p>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

