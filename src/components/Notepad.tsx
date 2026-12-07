import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import Markdown from 'react-markdown';
import {
  StickyNote,
  Pin,
  Star,
  Search,
  Plus,
  Trash2,
  Edit3,
  Copy,
  Check,
  X,
  Download,
  Upload,
  RotateCcw,
  FileCode,
  LayoutGrid,
  Columns2,
  Eye,
  PenLine,
  CheckSquare,
  Square,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  AlertCircle,
  Sparkles,
  Code2,
  Archive,
  ArchiveRestore,
  Maximize2,
  Minimize2,
  Bold,
  Italic,
  Heading2,
  List,
  Quote,
  Code,
  Clock,
  CopyPlus,
  FileText,
  AlignLeft,
  Undo2,
} from 'lucide-react';
import { CollectionHeader } from './CollectionHeader';
import initialNotepadData from '../../data/notepad.json';
import './notepad-desk.css';

export type NoteCategory = 'important' | 'ideas' | 'random' | 'snippets';
export type NoteTone = 'default' | 'amber' | 'emerald' | 'sky' | 'rose' | 'violet';

export interface NoteChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  category: NoteCategory;
  pinned: boolean;
  starred: boolean;
  archived?: boolean;
  color: NoteTone;
  tags: string[];
  checklist: NoteChecklistItem[];
  createdAt: string;
  updatedAt: string;
}

export interface NotepadData {
  scratchpad: string;
  notes: NoteItem[];
}

interface NoteTemplate {
  id: string;
  label: string;
  category: NoteCategory;
  color: NoteTone;
  title: string;
  content: string;
  tags: string;
  checklist: string[];
}

const STORAGE_KEY = 'lifeos_notepad_master';

const CATEGORIES: Array<{ id: 'all' | NoteCategory; label: string; icon: React.ComponentType<{ size?: number }> }> = [
  { id: 'all', label: 'All notes', icon: StickyNote },
  { id: 'important', label: 'Important', icon: AlertCircle },
  { id: 'ideas', label: 'Ideas', icon: Lightbulb },
  { id: 'random', label: 'Random', icon: Sparkles },
  { id: 'snippets', label: 'Snippets', icon: Code2 },
];

const TONE_SWATCHES: Array<{ id: NoteTone; label: string; hex: string }> = [
  { id: 'default', label: 'Neutral', hex: '#71717a' },
  { id: 'amber', label: 'Warm Amber', hex: '#e4b644' },
  { id: 'emerald', label: 'Sage', hex: '#52b788' },
  { id: 'sky', label: 'Sky', hex: '#5aa9e6' },
  { id: 'rose', label: 'Rose', hex: '#e07a95' },
  { id: 'violet', label: 'Violet', hex: '#9b87f5' },
];

const NOTE_TEMPLATES: NoteTemplate[] = [
  {
    id: 'idea-spark',
    label: 'Idea spark',
    category: 'ideas',
    color: 'sky',
    title: 'New idea: ',
    content: '## Why it matters\n\n\n## Next tiny step\n- ',
    tags: 'idea, spark',
    checklist: [],
  },
  {
    id: 'important-list',
    label: 'Action checklist',
    category: 'important',
    color: 'amber',
    title: 'Important things to handle',
    content: 'Key context or deadline notes:',
    tags: 'priority',
    checklist: ['First step', 'Follow up', 'Confirm done'],
  },
  {
    id: 'brainstorm',
    label: 'Brain dump',
    category: 'random',
    color: 'violet',
    title: 'Thoughts & observations',
    content: '- \n- \n- ',
    tags: 'thoughts',
    checklist: [],
  },
  {
    id: 'snippet',
    label: 'Code / command',
    category: 'snippets',
    color: 'emerald',
    title: 'Snippet: ',
    content: '```\n# paste command or snippet here\n```\n\nWhen to use:',
    tags: 'snippet, reference',
    checklist: [],
  },
];

function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Just now';
  return date.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined,
  });
}

function countWords(text: string): number {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function normalizeNotepadData(raw: unknown): NotepadData {
  const fallback = initialNotepadData as NotepadData;
  if (!raw || typeof raw !== 'object') return fallback;
  const obj = raw as Partial<NotepadData>;
  const notes = Array.isArray(obj.notes)
    ? obj.notes.map((n) => ({
        id: String(n.id || `note_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`),
        title: String(n.title || 'Untitled note'),
        content: String(n.content || ''),
        category: (['important', 'ideas', 'random', 'snippets'].includes(n.category as string)
          ? n.category
          : 'random') as NoteCategory,
        pinned: Boolean(n.pinned),
        starred: Boolean(n.starred),
        archived: Boolean(n.archived),
        color: (['default', 'amber', 'emerald', 'sky', 'rose', 'violet'].includes(n.color as string)
          ? n.color
          : 'default') as NoteTone,
        tags: Array.isArray(n.tags) ? n.tags.map(String).filter(Boolean) : [],
        checklist: Array.isArray(n.checklist)
          ? n.checklist.map((c, idx) => ({
              id: String(c.id || `chk_${idx}_${Date.now()}`),
              text: String(c.text || ''),
              done: Boolean(c.done),
            }))
          : [],
        createdAt: String(n.createdAt || new Date().toISOString()),
        updatedAt: String(n.updatedAt || new Date().toISOString()),
      }))
    : fallback.notes;

  return {
    scratchpad: typeof obj.scratchpad === 'string' ? obj.scratchpad : fallback.scratchpad,
    notes,
  };
}

export function Notepad() {
  const [data, setData] = useState<NotepadData>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return normalizeNotepadData(JSON.parse(saved));
      }
    } catch (err) {
      console.error('Failed to read notepad data from localStorage:', err);
    }
    return normalizeNotepadData(initialNotepadData);
  });

  // Filters & view preferences
  const [activeCategory, setActiveCategory] = useState<'all' | NoteCategory>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [onlyStarred, setOnlyStarred] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'newest' | 'title'>('updated');
  const [viewMode, setViewMode] = useState<'grid' | 'desk'>('grid');

  // Scratchpad preferences
  const [scratchpadOpen, setScratchpadOpen] = useState(true);
  const [scratchpadRuled, setScratchpadRuled] = useState(true);
  const [scratchpadMono, setScratchpadMono] = useState(false);
  const [scratchpadCopied, setScratchpadCopied] = useState(false);
  const [scratchpadTargetCategory, setScratchpadTargetCategory] = useState<NoteCategory>('random');

  // Split Desk & Focus Mode
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(() => data.notes[0]?.id || null);
  const [deskPreview, setDeskPreview] = useState(false);
  const [deskNewChecklistText, setDeskNewChecklistText] = useState('');
  const [focusNoteId, setFocusNoteId] = useState<string | null>(null);
  const [focusViewMode, setFocusViewMode] = useState<'edit' | 'split' | 'preview'>('split');

  // Modals
  const [isEditorModalOpen, setIsEditorModalOpen] = useState(false);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [isJsonModalOpen, setIsJsonModalOpen] = useState(false);

  // Feedback & Undo Delete
  const [quickCopied, setQuickCopied] = useState(false);
  const [copiedNoteId, setCopiedNoteId] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [deletedUndo, setDeletedUndo] = useState<{ note: NoteItem; index: number } | null>(null);

  // Modal Form states
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState<NoteCategory>('random');
  const [formColor, setFormColor] = useState<NoteTone>('default');
  const [formContent, setFormContent] = useState('');
  const [formTags, setFormTags] = useState('');
  const [formPinned, setFormPinned] = useState(false);
  const [formStarred, setFormStarred] = useState(false);
  const [formChecklist, setFormChecklist] = useState<NoteChecklistItem[]>([]);
  const [formChecklistInput, setFormChecklistInput] = useState('');
  const [formPreviewMarkdown, setFormPreviewMarkdown] = useState(false);

  const scratchpadRef = useRef<HTMLTextAreaElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const deskTextareaRef = useRef<HTMLTextAreaElement>(null);
  const focusTextareaRef = useRef<HTMLTextAreaElement>(null);
  const modalTextareaRef = useRef<HTMLTextAreaElement>(null);
  const undoTimerRef = useRef<number | null>(null);

  const persistData = useCallback((next: NotepadData) => {
    setData(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next, null, 2));
    } catch (err) {
      console.error('Failed to save notepad data:', err);
    }
  }, []);

  // Keyboard shortcuts: '/' or Cmd/Ctrl+K -> focus search; 'n' -> new note; 'Escape' -> close overlays
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.key === 'Escape') {
        if (focusNoteId) {
          setFocusNoteId(null);
          return;
        }
        if (isEditorModalOpen) {
          setIsEditorModalOpen(false);
          return;
        }
        if (isJsonModalOpen) {
          setIsJsonModalOpen(false);
          return;
        }
      }

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
        return;
      }

      if (!isTyping && e.key === '/') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (!isTyping && e.key.toLowerCase() === 'n' && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        openNewNoteModal();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusNoteId, isEditorModalOpen, isJsonModalOpen]);

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    };
  }, []);

  // Markdown formatting helper for any textarea
  const insertMarkdownAt = (
    textarea: HTMLTextAreaElement | null,
    currentText: string,
    onChange: (next: string) => void,
    prefix: string,
    suffix: string = ''
  ) => {
    if (!textarea) {
      onChange(currentText + prefix + suffix);
      return;
    }
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const selected = currentText.substring(start, end);
    const replacement = prefix + selected + suffix;
    const nextText = currentText.substring(0, start) + replacement + currentText.substring(end);
    onChange(nextText);
    requestAnimationFrame(() => {
      textarea.focus();
      const cursor = start + prefix.length + selected.length;
      textarea.setSelectionRange(cursor, cursor);
    });
  };

  const insertTimestampAt = (
    textarea: HTMLTextAreaElement | null,
    currentText: string,
    onChange: (next: string) => void
  ) => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const stamp = `${currentText && !currentText.endsWith('\n') ? '\n' : ''}[${hh}:${mm}] `;
    insertMarkdownAt(textarea, currentText, onChange, stamp);
  };

  // Scratchpad handlers
  const handleScratchpadChange = (value: string) => {
    persistData({ ...data, scratchpad: value });
  };

  const handleClearScratchpad = () => {
    persistData({ ...data, scratchpad: '' });
    scratchpadRef.current?.focus();
  };

  const handleCopyScratchpad = () => {
    if (!data.scratchpad.trim()) return;
    navigator.clipboard?.writeText(data.scratchpad).then(() => {
      setScratchpadCopied(true);
      setTimeout(() => setScratchpadCopied(false), 1800);
    });
  };

  const handlePromoteScratchpadToNote = () => {
    const trimmed = data.scratchpad.trim();
    if (!trimmed) return;
    const lines = trimmed.split('\n').map((l) => l.trim()).filter(Boolean);
    const firstLine = lines[0]?.replace(/^#+\s*/, '') || 'Quick note';
    const inferredTitle = firstLine.length > 56 ? `${firstLine.slice(0, 56)}…` : firstLine;
    const now = new Date().toISOString();
    const newNote: NoteItem = {
      id: `note_${Date.now()}`,
      title: inferredTitle,
      content: trimmed,
      category: scratchpadTargetCategory,
      pinned: scratchpadTargetCategory === 'important',
      starred: false,
      color: scratchpadTargetCategory === 'important' ? 'amber' : 'default',
      tags: ['quick-capture'],
      checklist: [],
      createdAt: now,
      updatedAt: now,
    };
    const nextNotes = [newNote, ...data.notes];
    persistData({ scratchpad: '', notes: nextNotes });
    setShowArchived(false);
    setActiveCategory('all');
    setSelectedNoteId(newNote.id);
  };

  // Counts & Tag Index
  const counts = useMemo(() => {
    const byCat: Record<'all' | NoteCategory, number> = {
      all: 0,
      important: 0,
      ideas: 0,
      random: 0,
      snippets: 0,
    };
    let pinned = 0;
    let starred = 0;
    let archived = 0;
    let totalWords = countWords(data.scratchpad);

    for (const n of data.notes) {
      if (n.archived) {
        archived++;
        continue;
      }
      byCat.all++;
      byCat[n.category] = (byCat[n.category] || 0) + 1;
      if (n.pinned) pinned++;
      if (n.starred) starred++;
      totalWords += countWords(n.content) + countWords(n.title);
    }
    return { byCat, pinned, starred, archived, totalWords };
  }, [data.notes, data.scratchpad]);

  const availableTags = useMemo(() => {
    const tagMap = new Map<string, number>();
    for (const n of data.notes) {
      if (Boolean(n.archived) !== showArchived) continue;
      for (const tag of n.tags) {
        tagMap.set(tag, (tagMap.get(tag) || 0) + 1);
      }
    }
    return Array.from(tagMap.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 14);
  }, [data.notes, showArchived]);

  // Filtered and sorted notes
  const filteredNotes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = data.notes.filter((note) => {
      if (Boolean(note.archived) !== showArchived) return false;
      if (!showArchived && activeCategory !== 'all' && note.category !== activeCategory) return false;
      if (onlyStarred && !note.starred) return false;
      if (selectedTag && !note.tags.includes(selectedTag)) return false;
      if (!q) return true;
      return (
        note.title.toLowerCase().includes(q) ||
        note.content.toLowerCase().includes(q) ||
        note.tags.some((t) => t.toLowerCase().includes(q)) ||
        note.checklist.some((c) => c.text.toLowerCase().includes(q))
      );
    });

    list.sort((a, b) => {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'newest') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

    return list;
  }, [data.notes, showArchived, activeCategory, onlyStarred, selectedTag, searchQuery, sortBy]);

  const pinnedNotes = useMemo(() => filteredNotes.filter((n) => n.pinned), [filteredNotes]);
  const unpinnedNotes = useMemo(() => filteredNotes.filter((n) => !n.pinned), [filteredNotes]);

  useEffect(() => {
    if (viewMode === 'desk' && filteredNotes.length > 0) {
      if (!selectedNoteId || !filteredNotes.some((n) => n.id === selectedNoteId)) {
        setSelectedNoteId(filteredNotes[0].id);
      }
    }
  }, [viewMode, filteredNotes, selectedNoteId]);

  const activeDeskNote = useMemo(
    () => data.notes.find((n) => n.id === selectedNoteId) || null,
    [data.notes, selectedNoteId]
  );

  const focusNote = useMemo(
    () => data.notes.find((n) => n.id === focusNoteId) || null,
    [data.notes, focusNoteId]
  );

  // Open create/edit modal
  const openNewNoteModal = (presetCategory?: NoteCategory) => {
    setEditingNoteId(null);
    setFormTitle('');
    setFormCategory(presetCategory || (activeCategory === 'all' ? 'random' : activeCategory));
    setFormColor('default');
    setFormContent('');
    setFormTags(selectedTag || '');
    setFormPinned(false);
    setFormStarred(false);
    setFormChecklist([]);
    setFormChecklistInput('');
    setFormPreviewMarkdown(false);
    setIsEditorModalOpen(true);
  };

  const openFromTemplate = (tpl: NoteTemplate) => {
    setEditingNoteId(null);
    setFormTitle(tpl.title);
    setFormCategory(tpl.category);
    setFormColor(tpl.color);
    setFormContent(tpl.content);
    setFormTags(tpl.tags);
    setFormPinned(false);
    setFormStarred(false);
    setFormChecklist(
      tpl.checklist.map((text, idx) => ({
        id: `chk_${Date.now()}_${idx}`,
        text,
        done: false,
      }))
    );
    setFormChecklistInput('');
    setFormPreviewMarkdown(false);
    setIsEditorModalOpen(true);
  };

  const openEditNoteModal = (note: NoteItem) => {
    setEditingNoteId(note.id);
    setFormTitle(note.title);
    setFormCategory(note.category);
    setFormColor(note.color || 'default');
    setFormContent(note.content);
    setFormTags(note.tags.join(', '));
    setFormPinned(note.pinned);
    setFormStarred(note.starred);
    setFormChecklist(note.checklist ? note.checklist.map((c) => ({ ...c })) : []);
    setFormChecklistInput('');
    setFormPreviewMarkdown(false);
    setIsEditorModalOpen(true);
  };

  const handleSaveModalNote = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = formTitle.trim() || 'Untitled note';
    const cleanTags = formTags
      .split(',')
      .map((t) => t.trim().replace(/^#/, ''))
      .filter(Boolean);
    const now = new Date().toISOString();

    if (editingNoteId) {
      const updatedNotes = data.notes.map((n) =>
        n.id === editingNoteId
          ? {
              ...n,
              title: cleanTitle,
              category: formCategory,
              color: formColor,
              content: formContent,
              tags: cleanTags,
              pinned: formPinned,
              starred: formStarred,
              checklist: formChecklist,
              updatedAt: now,
            }
          : n
      );
      persistData({ ...data, notes: updatedNotes });
      setSelectedNoteId(editingNoteId);
    } else {
      const newNote: NoteItem = {
        id: `note_${Date.now()}`,
        title: cleanTitle,
        content: formContent,
        category: formCategory,
        pinned: formPinned,
        starred: formStarred,
        archived: false,
        color: formColor,
        tags: cleanTags,
        checklist: formChecklist,
        createdAt: now,
        updatedAt: now,
      };
      persistData({ ...data, notes: [newNote, ...data.notes] });
      setShowArchived(false);
      setSelectedNoteId(newNote.id);
    }

    setIsEditorModalOpen(false);
  };

  // Inline note mutations
  const togglePin = (id: string) => {
    const updated = data.notes.map((n) => (n.id === id ? { ...n, pinned: !n.pinned } : n));
    persistData({ ...data, notes: updated });
  };

  const toggleStar = (id: string) => {
    const updated = data.notes.map((n) => (n.id === id ? { ...n, starred: !n.starred } : n));
    persistData({ ...data, notes: updated });
  };

  const toggleArchive = (id: string) => {
    const updated = data.notes.map((n) =>
      n.id === id ? { ...n, archived: !n.archived, pinned: false } : n
    );
    persistData({ ...data, notes: updated });
    if (focusNoteId === id) setFocusNoteId(null);
  };

  const duplicateNote = (note: NoteItem) => {
    const now = new Date().toISOString();
    const copy: NoteItem = {
      ...note,
      id: `note_${Date.now()}`,
      title: `${note.title} (copy)`,
      pinned: false,
      checklist: note.checklist.map((c, idx) => ({ ...c, id: `chk_${Date.now()}_${idx}` })),
      createdAt: now,
      updatedAt: now,
    };
    persistData({ ...data, notes: [copy, ...data.notes] });
    setSelectedNoteId(copy.id);
  };

  const toggleChecklistItem = (noteId: string, itemId: string) => {
    const now = new Date().toISOString();
    const updated = data.notes.map((n) => {
      if (n.id !== noteId) return n;
      return {
        ...n,
        updatedAt: now,
        checklist: n.checklist.map((c) => (c.id === itemId ? { ...c, done: !c.done } : c)),
      };
    });
    persistData({ ...data, notes: updated });
  };

  const updateNoteField = <K extends keyof NoteItem>(noteId: string, field: K, value: NoteItem[K]) => {
    const now = new Date().toISOString();
    const updated = data.notes.map((n) =>
      n.id === noteId ? { ...n, [field]: value, updatedAt: now } : n
    );
    persistData({ ...data, notes: updated });
  };

  const handleAddDeskChecklistItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDeskNote || !deskNewChecklistText.trim()) return;
    const nextItem: NoteChecklistItem = {
      id: `chk_${Date.now()}`,
      text: deskNewChecklistText.trim(),
      done: false,
    };
    updateNoteField(activeDeskNote.id, 'checklist', [...activeDeskNote.checklist, nextItem]);
    setDeskNewChecklistText('');
  };

  const handleDeleteNote = (id: string) => {
    const idx = data.notes.findIndex((n) => n.id === id);
    if (idx === -1) return;
    const removed = data.notes[idx];
    const updated = data.notes.filter((n) => n.id !== id);
    persistData({ ...data, notes: updated });

    if (selectedNoteId === id) {
      setSelectedNoteId(updated[0]?.id || null);
    }
    if (focusNoteId === id) {
      setFocusNoteId(null);
    }

    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
    setDeletedUndo({ note: removed, index: idx });
    undoTimerRef.current = window.setTimeout(() => {
      setDeletedUndo(null);
    }, 5500);
  };

  const handleUndoDelete = () => {
    if (!deletedUndo) return;
    const nextNotes = [...data.notes];
    const insertAt = Math.min(deletedUndo.index, nextNotes.length);
    nextNotes.splice(insertAt, 0, deletedUndo.note);
    persistData({ ...data, notes: nextNotes });
    setSelectedNoteId(deletedUndo.note.id);
    setDeletedUndo(null);
    if (undoTimerRef.current) window.clearTimeout(undoTimerRef.current);
  };

  const handleCopyNoteText = (note: NoteItem) => {
    const checklistLines =
      note.checklist.length > 0
        ? '\n\n' + note.checklist.map((c) => `- [${c.done ? 'x' : ' '}] ${c.text}`).join('\n')
        : '';
    const text = `# ${note.title}\n\n${note.content}${checklistLines}`.trim();
    navigator.clipboard?.writeText(text).then(() => {
      setCopiedNoteId(note.id);
      setTimeout(() => setCopiedNoteId(null), 1800);
    });
  };

  const handleDownloadMarkdown = (note: NoteItem) => {
    const checklistLines =
      note.checklist.length > 0
        ? '\n\n## Checklist\n' + note.checklist.map((c) => `- [${c.done ? 'x' : ' '}] ${c.text}`).join('\n')
        : '';
    const tagsLine = note.tags.length > 0 ? `\n\nTags: ${note.tags.map((t) => `#${t}`).join(' ')}` : '';
    const md = `# ${note.title}\n\n${note.content}${checklistLines}${tagsLine}\n`;
    const slug = note.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') || 'note';
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slug}.md`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  // Modal checklist helpers
  const handleAddFormChecklist = () => {
    if (!formChecklistInput.trim()) return;
    setFormChecklist((prev) => [
      ...prev,
      { id: `chk_${Date.now()}_${prev.length}`, text: formChecklistInput.trim(), done: false },
    ]);
    setFormChecklistInput('');
  };

  // JSON data tools
  const handleCopyJson = () => {
    navigator.clipboard?.writeText(JSON.stringify(data, null, 2)).then(() => {
      setQuickCopied(true);
      setTimeout(() => setQuickCopied(false), 1800);
    });
  };

  const handleDownloadJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(data, null, 2));
    const anchor = document.createElement('a');
    anchor.setAttribute('href', dataStr);
    anchor.setAttribute('download', 'notepad.json');
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || ''));
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.notes)) {
          setImportError('Invalid notepad.json format: expected a "notes" array.');
          return;
        }
        persistData(normalizeNotepadData(parsed));
        setIsJsonModalOpen(false);
      } catch {
        setImportError('Could not parse JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const handleResetBaseline = () => {
    persistData(normalizeNotepadData(initialNotepadData));
    setIsJsonModalOpen(false);
  };

  const scratchpadWordCount = useMemo(() => countWords(data.scratchpad), [data.scratchpad]);

  const resetFilters = () => {
    setActiveCategory('all');
    setSelectedTag(null);
    setOnlyStarred(false);
    setShowArchived(false);
    setSearchQuery('');
  };

  const hasActiveFilters = Boolean(searchQuery || activeCategory !== 'all' || onlyStarred || selectedTag || showArchived);

  const renderFormatBar = (
    textareaRef: React.RefObject<HTMLTextAreaElement | null>,
    text: string,
    onChange: (next: string) => void
  ) => (
    <div className="notepad-format-bar" role="toolbar" aria-label="Markdown formatting">
      <button type="button" title="Bold" onClick={() => insertMarkdownAt(textareaRef.current, text, onChange, '**', '**')}>
        <Bold size={13} />
      </button>
      <button type="button" title="Italic" onClick={() => insertMarkdownAt(textareaRef.current, text, onChange, '*', '*')}>
        <Italic size={13} />
      </button>
      <button type="button" title="Heading" onClick={() => insertMarkdownAt(textareaRef.current, text, onChange, '## ')}>
        <Heading2 size={13} />
      </button>
      <button type="button" title="Bullet list" onClick={() => insertMarkdownAt(textareaRef.current, text, onChange, '- ')}>
        <List size={13} />
      </button>
      <button type="button" title="Quote" onClick={() => insertMarkdownAt(textareaRef.current, text, onChange, '> ')}>
        <Quote size={13} />
      </button>
      <button type="button" title="Inline code" onClick={() => insertMarkdownAt(textareaRef.current, text, onChange, '`', '`')}>
        <Code size={13} />
      </button>
      <button type="button" title="Insert timestamp" onClick={() => insertTimestampAt(textareaRef.current, text, onChange)}>
        <Clock size={13} />
      </button>
    </div>
  );

  const renderNoteCard = (note: NoteItem) => {
    const isCopied = copiedNoteId === note.id;
    const completedChecks = note.checklist.filter((c) => c.done).length;
    const checklistPct = note.checklist.length > 0 ? Math.round((completedChecks / note.checklist.length) * 100) : 0;
    const words = countWords(note.content);

    return (
      <article key={note.id} className="notepad-card" data-tone={note.color || 'default'}>
        <div className="notepad-card-meta">
          <div className="notepad-card-kicker">
            <strong>{note.category}</strong>
            <span aria-hidden="true">·</span>
            <span>{formatRelativeDate(note.updatedAt)}</span>
            {words > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{words}w</span>
              </>
            )}
          </div>

          <div className="notepad-card-actions">
            <button
              type="button"
              className="notepad-icon-btn"
              data-active={note.pinned}
              onClick={() => togglePin(note.id)}
              title={note.pinned ? 'Unpin note' : 'Pin note'}
              aria-label={note.pinned ? 'Unpin note' : 'Pin note'}
            >
              <Pin size={14} className={note.pinned ? 'fill-current' : ''} />
            </button>
            <button
              type="button"
              className="notepad-icon-btn"
              data-active={note.starred}
              onClick={() => toggleStar(note.id)}
              title={note.starred ? 'Remove star' : 'Star as important'}
              aria-label={note.starred ? 'Remove star' : 'Star as important'}
            >
              <Star size={14} className={note.starred ? 'fill-current' : ''} />
            </button>
            <button
              type="button"
              className="notepad-icon-btn"
              onClick={() => setFocusNoteId(note.id)}
              title="Open focus writer"
              aria-label="Open focus writer"
            >
              <Maximize2 size={14} />
            </button>
            <button
              type="button"
              className="notepad-icon-btn"
              onClick={() => handleCopyNoteText(note)}
              title="Copy note"
              aria-label="Copy note"
            >
              {isCopied ? <Check size={14} /> : <Copy size={14} />}
            </button>
            <button
              type="button"
              className="notepad-icon-btn"
              onClick={() => duplicateNote(note)}
              title="Duplicate note"
              aria-label="Duplicate note"
            >
              <CopyPlus size={14} />
            </button>
            <button
              type="button"
              className="notepad-icon-btn"
              onClick={() => toggleArchive(note.id)}
              title={note.archived ? 'Restore from archive' : 'Archive note'}
              aria-label={note.archived ? 'Restore from archive' : 'Archive note'}
            >
              {note.archived ? <ArchiveRestore size={14} /> : <Archive size={14} />}
            </button>
            <button
              type="button"
              className="notepad-icon-btn danger"
              onClick={() => handleDeleteNote(note.id)}
              title="Delete note"
              aria-label="Delete note"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        <button
          type="button"
          className="notepad-card-title"
          onClick={() => openEditNoteModal(note)}
        >
          {note.title}
        </button>

        {note.content.trim() && (
          <div className="notepad-card-body" onClick={() => openEditNoteModal(note)}>
            <Markdown>{note.content}</Markdown>
          </div>
        )}

        {note.checklist.length > 0 && (
          <div className="notepad-card-checklist">
            <div className="notepad-check-progress" aria-hidden="true">
              <div style={{ width: `${checklistPct}%` }} />
            </div>
            {note.checklist.slice(0, 4).map((item) => (
              <button
                key={item.id}
                type="button"
                className="notepad-check-row"
                data-done={item.done}
                onClick={() => toggleChecklistItem(note.id, item.id)}
              >
                {item.done ? (
                  <CheckSquare size={15} className="shrink-0 mt-0.5 text-emerald-500" />
                ) : (
                  <Square size={15} className="shrink-0 mt-0.5 text-[var(--sub)]" />
                )}
                <span>{item.text}</span>
              </button>
            ))}
            {note.checklist.length > 4 && (
              <button
                type="button"
                onClick={() => openEditNoteModal(note)}
                className="text-left text-[11px] font-mono text-[var(--sub)] hover:underline pt-1"
              >
                +{note.checklist.length - 4} more items ({completedChecks}/{note.checklist.length} done)
              </button>
            )}
          </div>
        )}

        <div className="notepad-card-foot">
          <div className="notepad-tag-line">
            {note.tags.length > 0 ? (
              note.tags.map((tag, idx) => (
                <React.Fragment key={tag}>
                  {idx > 0 && <span aria-hidden="true">·</span>}
                  <button
                    type="button"
                    onClick={() => setSelectedTag((prev) => (prev === tag ? null : tag))}
                  >
                    #{tag}
                  </button>
                </React.Fragment>
              ))
            ) : (
              <button type="button" onClick={() => openEditNoteModal(note)} className="inline-flex items-center gap-1">
                <Edit3 size={11} />
                <span>Edit</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 font-mono tabular-nums text-[11px]">
            {note.checklist.length > 0 && (
              <span>
                {completedChecks}/{note.checklist.length} done
              </span>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <div className="collection-page notepad-room flex flex-col max-w-7xl mx-auto w-full pb-20">
      <CollectionHeader
        title="Notepad"
        subtitle="A fast pocket pad for random thoughts, sparks, and things worth keeping close."
        action="New note"
        onAdd={() => openNewNoteModal()}
        file="notepad"
        copied={quickCopied}
        onCopy={handleCopyJson}
        onSync={() => setIsJsonModalOpen(true)}
      >
        <div className="notepad-pad-card">
          <div className="notepad-pad-kicker">
            <span>Pocket Pad</span>
            <span>{counts.totalWords} words</span>
          </div>
          <div className="notepad-pad-stats">
            <div>
              <strong>{counts.byCat.all}</strong>
              <span>Notes</span>
            </div>
            <div>
              <strong>{counts.pinned}</strong>
              <span>Pinned</span>
            </div>
            <div>
              <strong>{counts.starred}</strong>
              <span>Starred</span>
            </div>
          </div>
          <div className="notepad-pad-actions">
            <button
              type="button"
              className="notepad-pad-action"
              onClick={() => {
                setScratchpadOpen(true);
                requestAnimationFrame(() => scratchpadRef.current?.focus());
              }}
            >
              <PenLine size={14} />
              <span>Jot now</span>
              <ArrowUpRight size={14} />
            </button>
            <span className="text-[11px] font-mono text-[#5b5030]">Press N for new</span>
          </div>
        </div>
      </CollectionHeader>

      {/* Instant Scratchpad */}
      <section className="notepad-scratchpad" aria-label="Quick scratchpad">
        <div className="notepad-scratchpad-head">
          <div className="notepad-scratchpad-title">
            <PenLine size={17} />
            <h2>Quick Scratchpad</h2>
            <span className="notepad-scratchpad-meta">
              {scratchpadWordCount} {scratchpadWordCount === 1 ? 'word' : 'words'} · Auto-saved
            </span>
          </div>

          <div className="notepad-scratchpad-actions">
            {scratchpadOpen && (
              <>
                <button
                  type="button"
                  className="notepad-btn-ghost"
                  onClick={() => setScratchpadRuled((p) => !p)}
                  title="Toggle ruled lines"
                >
                  <AlignLeft size={13} />
                  <span>{scratchpadRuled ? 'Ruled' : 'Plain'}</span>
                </button>
                <button
                  type="button"
                  className="notepad-btn-ghost"
                  onClick={() => setScratchpadMono((p) => !p)}
                  title="Toggle monospace font"
                >
                  <Code size={13} />
                  <span>{scratchpadMono ? 'Mono' : 'Sans'}</span>
                </button>
                <button
                  type="button"
                  className="notepad-btn-ghost"
                  onClick={() => insertTimestampAt(scratchpadRef.current, data.scratchpad, handleScratchpadChange)}
                  title="Insert current time"
                >
                  <Clock size={13} />
                  <span>Time</span>
                </button>
                <button
                  type="button"
                  className="notepad-btn-ghost"
                  disabled={!data.scratchpad.trim()}
                  onClick={handleCopyScratchpad}
                >
                  {scratchpadCopied ? <Check size={13} /> : <Copy size={13} />}
                  <span>{scratchpadCopied ? 'Copied' : 'Copy'}</span>
                </button>
              </>
            )}

            <select
              className="notepad-select"
              style={{ minHeight: '34px', fontSize: '12px', padding: '0 8px' }}
              value={scratchpadTargetCategory}
              onChange={(e) => setScratchpadTargetCategory(e.target.value as NoteCategory)}
              aria-label="Category for saved scratchpad note"
            >
              <option value="random">Random</option>
              <option value="ideas">Ideas</option>
              <option value="important">Important</option>
              <option value="snippets">Snippets</option>
            </select>

            <button
              type="button"
              className="notepad-btn-primary"
              disabled={!data.scratchpad.trim()}
              onClick={handlePromoteScratchpadToNote}
            >
              <Plus size={14} />
              <span>Save as Note</span>
            </button>
            <button
              type="button"
              className="notepad-btn-ghost"
              disabled={!data.scratchpad.trim()}
              onClick={handleClearScratchpad}
            >
              <Trash2 size={13} />
              <span>Clear</span>
            </button>
            <button
              type="button"
              className="notepad-btn-ghost"
              aria-expanded={scratchpadOpen}
              onClick={() => setScratchpadOpen((prev) => !prev)}
            >
              {scratchpadOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              <span>{scratchpadOpen ? 'Hide' : 'Open'}</span>
            </button>
          </div>
        </div>

        {scratchpadOpen && (
          <div className="notepad-scratchpad-body">
            <textarea
              ref={scratchpadRef}
              className={`notepad-scratchpad-area ${scratchpadRuled ? 'is-ruled' : ''} ${scratchpadMono ? 'is-mono' : ''}`}
              value={data.scratchpad}
              onChange={(e) => handleScratchpadChange(e.target.value)}
              placeholder="Dump random thoughts, URLs, phone numbers, quick ideas, or reminders here..."
              aria-label="Scratchpad text"
            />
          </div>
        )}
      </section>

      {/* Quick Templates */}
      <div className="notepad-template-bar" aria-label="Quick templates">
        <span className="notepad-template-label">Templates</span>
        {NOTE_TEMPLATES.map((tpl) => (
          <button
            key={tpl.id}
            type="button"
            className="notepad-template-btn"
            onClick={() => openFromTemplate(tpl)}
          >
            <FileText size={13} />
            <span>{tpl.label}</span>
          </button>
        ))}
      </div>

      {/* Filters & Controls */}
      <section className="notepad-toolbar" aria-label="Filter and organize notes">
        <div className="notepad-toolbar-top">
          <div className="notepad-tabs" role="group" aria-label="Note categories">
            {CATEGORIES.map((cat) => {
              const Icon = cat.icon;
              return (
                <button
                  key={cat.id}
                  type="button"
                  className="notepad-tab-btn"
                  aria-pressed={!showArchived && activeCategory === cat.id}
                  onClick={() => {
                    setShowArchived(false);
                    setActiveCategory(cat.id);
                  }}
                >
                  <Icon size={15} />
                  <span>{cat.label}</span>
                  <span className="notepad-tab-count">{counts.byCat[cat.id]}</span>
                </button>
              );
            })}
            <button
              type="button"
              className="notepad-tab-btn"
              aria-pressed={showArchived}
              onClick={() => setShowArchived((prev) => !prev)}
            >
              <Archive size={15} />
              <span>Archive</span>
              <span className="notepad-tab-count">{counts.archived}</span>
            </button>
          </div>

          <div className="notepad-view-toggle" role="group" aria-label="Layout mode">
            <button
              type="button"
              aria-pressed={viewMode === 'grid'}
              onClick={() => setViewMode('grid')}
            >
              <LayoutGrid size={14} />
              <span>Cards</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'desk'}
              onClick={() => setViewMode('desk')}
            >
              <Columns2 size={14} />
              <span>Split Desk</span>
            </button>
          </div>
        </div>

        <div className="notepad-controls-row">
          <label className="notepad-search">
            <Search size={16} />
            <input
              ref={searchInputRef}
              type="search"
              placeholder="Search titles, text, tags, or checklists…"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search notes"
            />
            <span className="notepad-kbd">/</span>
          </label>

          <button
            type="button"
            className="notepad-tab-btn"
            style={{
              border: '1px solid var(--edge)',
              background: onlyStarred ? 'var(--gold)' : 'var(--panel)',
              color: onlyStarred ? '#241f11' : 'var(--ink)',
            }}
            aria-pressed={onlyStarred}
            onClick={() => setOnlyStarred((prev) => !prev)}
          >
            <Star size={14} className={onlyStarred ? 'fill-current' : ''} />
            <span>Starred</span>
          </button>

          <select
            className="notepad-select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'updated' | 'newest' | 'title')}
            aria-label="Sort notes"
          >
            <option value="updated">Recently edited</option>
            <option value="newest">Newest created</option>
            <option value="title">Title A–Z</option>
          </select>
        </div>

        {availableTags.length > 0 && (
          <div className="notepad-tag-strip" aria-label="Filter by tag">
            <span className="notepad-template-label">Tags</span>
            {availableTags.map(([tag, count]) => (
              <button
                key={tag}
                type="button"
                className="notepad-tag-link"
                aria-pressed={selectedTag === tag}
                onClick={() => setSelectedTag((prev) => (prev === tag ? null : tag))}
              >
                #{tag} ({count})
              </button>
            ))}
            {selectedTag && (
              <button
                type="button"
                onClick={() => setSelectedTag(null)}
                className="text-xs text-[var(--sub)] hover:text-[var(--ink)] underline ml-1"
              >
                Clear tag
              </button>
            )}
          </div>
        )}
      </section>

      {/* Empty State */}
      {filteredNotes.length === 0 ? (
        <div className="shelf-empty">
          <StickyNote size={26} />
          <h2>
            {hasActiveFilters
              ? showArchived && !searchQuery && !onlyStarred && !selectedTag
                ? 'No archived notes yet'
                : 'No matching notes'
              : 'Your notepad is empty'}
          </h2>
          <p>
            {hasActiveFilters
              ? 'Try clearing filters or switching back to active notes.'
              : 'Capture your first idea, reminder, or random thought.'}
          </p>
          <button
            type="button"
            onClick={hasActiveFilters ? resetFilters : () => openNewNoteModal()}
          >
            {hasActiveFilters ? 'Reset filters' : 'Create first note'}
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="flex flex-col gap-6">
          {pinnedNotes.length > 0 && (
            <section aria-label="Pinned notes">
              <div className="notepad-section-header">
                <h3>Pinned</h3>
                <span>{pinnedNotes.length}</span>
                <i aria-hidden="true" />
              </div>
              <div className="notepad-grid">{pinnedNotes.map(renderNoteCard)}</div>
            </section>
          )}

          {unpinnedNotes.length > 0 && (
            <section aria-label="All notes">
              {pinnedNotes.length > 0 && (
                <div className="notepad-section-header">
                  <h3>Notes</h3>
                  <span>{unpinnedNotes.length}</span>
                  <i aria-hidden="true" />
                </div>
              )}
              <div className="notepad-grid">{unpinnedNotes.map(renderNoteCard)}</div>
            </section>
          )}
        </div>
      ) : (
        /* Split Desk View */
        <div className="notepad-desk">
          <div className="notepad-desk-list" role="list" aria-label="Notes index">
            {filteredNotes.map((note) => (
              <button
                key={note.id}
                type="button"
                className="notepad-desk-item"
                aria-current={activeDeskNote?.id === note.id ? 'true' : undefined}
                onClick={() => setSelectedNoteId(note.id)}
              >
                <div className="flex items-center justify-between gap-2">
                  <strong>{note.title}</strong>
                  {note.pinned && <Pin size={12} className="shrink-0 text-[var(--gold-ink)]" />}
                </div>
                <p>{note.content || (note.checklist.length ? `${note.checklist.length} checklist items` : 'Empty note')}</p>
                <span>
                  {note.category} · {formatRelativeDate(note.updatedAt)} · {countWords(note.content)}w
                </span>
              </button>
            ))}
          </div>

          {activeDeskNote ? (
            <div className="notepad-desk-editor">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    className="notepad-select"
                    style={{ minHeight: '34px', fontSize: '12px' }}
                    value={activeDeskNote.category}
                    onChange={(e) =>
                      updateNoteField(activeDeskNote.id, 'category', e.target.value as NoteCategory)
                    }
                    aria-label="Note category"
                  >
                    <option value="important">Important</option>
                    <option value="ideas">Ideas</option>
                    <option value="random">Random</option>
                    <option value="snippets">Snippets</option>
                  </select>

                  <div className="flex items-center gap-1.5 px-2">
                    {TONE_SWATCHES.map((swatch) => (
                      <button
                        key={swatch.id}
                        type="button"
                        onClick={() => updateNoteField(activeDeskNote.id, 'color', swatch.id)}
                        title={swatch.label}
                        aria-label={`Color ${swatch.label}`}
                        className="w-4 h-4 rounded-full border transition-transform"
                        style={{
                          backgroundColor: swatch.hex,
                          borderColor: activeDeskNote.color === swatch.id ? 'var(--ink)' : 'transparent',
                          transform: activeDeskNote.color === swatch.id ? 'scale(1.2)' : 'scale(1)',
                        }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-1 flex-wrap">
                  <button
                    type="button"
                    className="notepad-btn-ghost"
                    onClick={() => setDeskPreview((prev) => !prev)}
                  >
                    {deskPreview ? <PenLine size={13} /> : <Eye size={13} />}
                    <span>{deskPreview ? 'Edit' : 'Preview'}</span>
                  </button>
                  <button
                    type="button"
                    className="notepad-icon-btn"
                    onClick={() => setFocusNoteId(activeDeskNote.id)}
                    title="Focus mode"
                    aria-label="Open focus writer"
                  >
                    <Maximize2 size={15} />
                  </button>
                  <button
                    type="button"
                    className="notepad-icon-btn"
                    data-active={activeDeskNote.pinned}
                    onClick={() => togglePin(activeDeskNote.id)}
                    title="Pin"
                  >
                    <Pin size={15} className={activeDeskNote.pinned ? 'fill-current' : ''} />
                  </button>
                  <button
                    type="button"
                    className="notepad-icon-btn"
                    data-active={activeDeskNote.starred}
                    onClick={() => toggleStar(activeDeskNote.id)}
                    title="Star"
                  >
                    <Star size={15} className={activeDeskNote.starred ? 'fill-current' : ''} />
                  </button>
                  <button
                    type="button"
                    className="notepad-icon-btn"
                    onClick={() => handleCopyNoteText(activeDeskNote)}
                    title="Copy note"
                  >
                    {copiedNoteId === activeDeskNote.id ? <Check size={15} /> : <Copy size={15} />}
                  </button>
                  <button
                    type="button"
                    className="notepad-icon-btn"
                    onClick={() => handleDownloadMarkdown(activeDeskNote)}
                    title="Download as Markdown"
                  >
                    <Download size={15} />
                  </button>
                  <button
                    type="button"
                    className="notepad-icon-btn"
                    onClick={() => toggleArchive(activeDeskNote.id)}
                    title={activeDeskNote.archived ? 'Restore' : 'Archive'}
                  >
                    {activeDeskNote.archived ? <ArchiveRestore size={15} /> : <Archive size={15} />}
                  </button>
                  <button
                    type="button"
                    className="notepad-icon-btn danger"
                    onClick={() => handleDeleteNote(activeDeskNote.id)}
                    title="Delete note"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              <input
                type="text"
                className="notepad-editor-title"
                value={activeDeskNote.title}
                onChange={(e) => updateNoteField(activeDeskNote.id, 'title', e.target.value)}
                placeholder="Note title…"
                aria-label="Note title"
              />

              {!deskPreview &&
                renderFormatBar(deskTextareaRef, activeDeskNote.content, (next) =>
                  updateNoteField(activeDeskNote.id, 'content', next)
                )}

              {deskPreview ? (
                <div className="notepad-markdown-preview">
                  <Markdown>{activeDeskNote.content || '*Nothing written yet.*'}</Markdown>
                </div>
              ) : (
                <textarea
                  ref={deskTextareaRef}
                  className="notepad-editor-textarea"
                  value={activeDeskNote.content}
                  onChange={(e) => updateNoteField(activeDeskNote.id, 'content', e.target.value)}
                  placeholder="Write freely — supports Markdown formatting…"
                  aria-label="Note content"
                />
              )}

              {/* Desk Checklist */}
              <div className="pt-3 border-t border-[var(--edge)] space-y-2">
                <div className="flex items-center justify-between text-xs text-[var(--sub)]">
                  <span className="font-mono uppercase tracking-wider">Checklist</span>
                  <span className="font-mono tabular-nums">
                    {activeDeskNote.checklist.filter((c) => c.done).length}/{activeDeskNote.checklist.length}
                  </span>
                </div>

                {activeDeskNote.checklist.map((item) => (
                  <div key={item.id} className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      className="notepad-check-row flex-1"
                      data-done={item.done}
                      onClick={() => toggleChecklistItem(activeDeskNote.id, item.id)}
                    >
                      {item.done ? (
                        <CheckSquare size={15} className="shrink-0 mt-0.5 text-emerald-500" />
                      ) : (
                        <Square size={15} className="shrink-0 mt-0.5 text-[var(--sub)]" />
                      )}
                      <span>{item.text}</span>
                    </button>
                    <button
                      type="button"
                      className="notepad-icon-btn danger"
                      onClick={() =>
                        updateNoteField(
                          activeDeskNote.id,
                          'checklist',
                          activeDeskNote.checklist.filter((c) => c.id !== item.id)
                        )
                      }
                      aria-label="Remove checklist item"
                    >
                      <X size={13} />
                    </button>
                  </div>
                ))}

                <form onSubmit={handleAddDeskChecklistItem} className="flex gap-2 pt-1">
                  <input
                    type="text"
                    className="notepad-input"
                    style={{ padding: '7px 11px', fontSize: '13px' }}
                    value={deskNewChecklistText}
                    onChange={(e) => setDeskNewChecklistText(e.target.value)}
                    placeholder="Add a checklist item…"
                  />
                  <button type="submit" className="notepad-btn-ghost">
                    <Plus size={14} />
                    <span>Add</span>
                  </button>
                </form>
              </div>

              {/* Tags & Word stats line */}
              <div className="pt-3 border-t border-[var(--edge)] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                  <span className="text-xs font-mono text-[var(--sub)]">Tags:</span>
                  <input
                    type="text"
                    className="flex-1 bg-transparent text-xs font-mono text-[var(--ink)] outline-none"
                    value={activeDeskNote.tags.join(', ')}
                    onChange={(e) =>
                      updateNoteField(
                        activeDeskNote.id,
                        'tags',
                        e.target.value
                          .split(',')
                          .map((t) => t.trim().replace(/^#/, ''))
                          .filter(Boolean)
                      )
                    }
                    placeholder="comma-separated tags…"
                  />
                </div>
                <span className="text-xs font-mono tabular-nums text-[var(--sub)]">
                  {countWords(activeDeskNote.content)} words · Edited {formatRelativeDate(activeDeskNote.updatedAt)}
                </span>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* Full-Screen Focus / Zen Writer Overlay */}
      {focusNote && (
        <div className="notepad-focus-overlay" role="dialog" aria-modal="true" aria-label="Focus Writer">
          <div className="notepad-focus-head">
            <div className="flex items-center gap-3">
              <span className="text-xs font-mono uppercase tracking-widest text-[var(--sub)]">
                {focusNote.category}
              </span>
              <span aria-hidden="true" className="text-[var(--sub)]">·</span>
              <span className="text-xs font-mono tabular-nums text-[var(--sub)]">
                {countWords(focusNote.content)} words · {Math.max(1, Math.ceil(countWords(focusNote.content) / 200))} min read
              </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {renderFormatBar(focusTextareaRef, focusNote.content, (next) =>
                updateNoteField(focusNote.id, 'content', next)
              )}

              <div className="notepad-view-toggle" role="group" aria-label="Focus layout">
                <button type="button" aria-pressed={focusViewMode === 'edit'} onClick={() => setFocusViewMode('edit')}>
                  <PenLine size={13} />
                  <span>Write</span>
                </button>
                <button type="button" aria-pressed={focusViewMode === 'split'} onClick={() => setFocusViewMode('split')}>
                  <Columns2 size={13} />
                  <span>Split</span>
                </button>
                <button type="button" aria-pressed={focusViewMode === 'preview'} onClick={() => setFocusViewMode('preview')}>
                  <Eye size={13} />
                  <span>Read</span>
                </button>
              </div>

              <button
                type="button"
                className="notepad-btn-ghost"
                onClick={() => handleDownloadMarkdown(focusNote)}
              >
                <Download size={13} />
                <span>.md</span>
              </button>

              <button
                type="button"
                className="notepad-btn-primary"
                onClick={() => setFocusNoteId(null)}
              >
                <Minimize2 size={13} />
                <span>Done (Esc)</span>
              </button>
            </div>
          </div>

          <div className="notepad-focus-canvas">
            <div className="notepad-focus-inner mb-5">
              <input
                type="text"
                className="notepad-editor-title"
                style={{ fontSize: 'clamp(26px, 3vw, 38px)' }}
                value={focusNote.title}
                onChange={(e) => updateNoteField(focusNote.id, 'title', e.target.value)}
                placeholder="Note title…"
                aria-label="Note title"
              />
            </div>

            {focusViewMode === 'split' ? (
              <div className="notepad-focus-split">
                <textarea
                  ref={focusTextareaRef}
                  className="notepad-editor-textarea"
                  style={{ minHeight: '62vh' }}
                  value={focusNote.content}
                  onChange={(e) => updateNoteField(focusNote.id, 'content', e.target.value)}
                  placeholder="Write without distractions…"
                  autoFocus
                />
                <div className="notepad-markdown-preview border-l border-[var(--edge)] pl-6">
                  <Markdown>{focusNote.content || '*Preview updates live as you type.*'}</Markdown>
                </div>
              </div>
            ) : focusViewMode === 'preview' ? (
              <div className="notepad-focus-inner">
                <div className="notepad-markdown-preview">
                  <Markdown>{focusNote.content || '*Nothing written yet.*'}</Markdown>
                </div>
              </div>
            ) : (
              <div className="notepad-focus-inner">
                <textarea
                  ref={focusTextareaRef}
                  className="notepad-editor-textarea"
                  style={{ minHeight: '62vh' }}
                  value={focusNote.content}
                  onChange={(e) => updateNoteField(focusNote.id, 'content', e.target.value)}
                  placeholder="Write without distractions…"
                  autoFocus
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Create / Edit Note Modal */}
      {isEditorModalOpen && (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setIsEditorModalOpen(false)}
        >
          <div
            className="notepad-modal-surface w-full max-w-2xl p-6 sm:p-7 shadow-2xl max-h-[90dvh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 mb-5 border-b border-[var(--edge)]">
              <h3 className="m-0">{editingNoteId ? 'Edit Note' : 'New Note'}</h3>
              <button
                type="button"
                onClick={() => setIsEditorModalOpen(false)}
                className="notepad-icon-btn"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSaveModalNote} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[var(--sub)] mb-1.5">
                  Title
                </label>
                <input
                  type="text"
                  className="notepad-input"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="Give this thought a clear headline…"
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[var(--sub)] mb-1.5">
                    Category
                  </label>
                  <select
                    className="notepad-input"
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as NoteCategory)}
                  >
                    <option value="important">Important</option>
                    <option value="ideas">Ideas</option>
                    <option value="random">Random</option>
                    <option value="snippets">Snippets</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-mono uppercase tracking-wider text-[var(--sub)] mb-1.5">
                    Card Accent &amp; Flags
                  </label>
                  <div className="flex items-center justify-between gap-2 min-h-[44px] px-3 rounded-xl border border-[var(--edge)] bg-[var(--paper)]">
                    <div className="flex items-center gap-1.5">
                      {TONE_SWATCHES.map((sw) => (
                        <button
                          key={sw.id}
                          type="button"
                          onClick={() => setFormColor(sw.id)}
                          title={sw.label}
                          className="w-5 h-5 rounded-full border-2 transition-transform"
                          style={{
                            backgroundColor: sw.hex,
                            borderColor: formColor === sw.id ? 'var(--ink)' : 'transparent',
                            transform: formColor === sw.id ? 'scale(1.15)' : 'scale(1)',
                          }}
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        className="notepad-icon-btn"
                        data-active={formPinned}
                        onClick={() => setFormPinned((p) => !p)}
                        title="Pin to top"
                      >
                        <Pin size={15} className={formPinned ? 'fill-current' : ''} />
                      </button>
                      <button
                        type="button"
                        className="notepad-icon-btn"
                        data-active={formStarred}
                        onClick={() => setFormStarred((s) => !s)}
                        title="Star as important"
                      >
                        <Star size={15} className={formStarred ? 'fill-current' : ''} />
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-mono uppercase tracking-wider text-[var(--sub)]">
                    Note Content · {countWords(formContent)} words
                  </label>
                  <button
                    type="button"
                    className="text-xs font-mono text-[var(--sub)] hover:text-[var(--ink)] flex items-center gap-1"
                    onClick={() => setFormPreviewMarkdown((p) => !p)}
                  >
                    {formPreviewMarkdown ? <PenLine size={12} /> : <Eye size={12} />}
                    <span>{formPreviewMarkdown ? 'Edit' : 'Preview'}</span>
                  </button>
                </div>

                {!formPreviewMarkdown && (
                  <div className="mb-2">
                    {renderFormatBar(modalTextareaRef, formContent, setFormContent)}
                  </div>
                )}

                {formPreviewMarkdown ? (
                  <div className="notepad-input notepad-markdown-preview min-h-[150px]">
                    <Markdown>{formContent || '*Nothing written yet.*'}</Markdown>
                  </div>
                ) : (
                  <textarea
                    ref={modalTextareaRef}
                    rows={6}
                    className="notepad-input"
                    value={formContent}
                    onChange={(e) => setFormContent(e.target.value)}
                    placeholder="Write anything — random ideas, reminders, links, quotes, or quick notes…"
                  />
                )}
              </div>

              {/* Checklist builder */}
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[var(--sub)] mb-1.5">
                  Checklist Items (Optional)
                </label>
                {formChecklist.length > 0 && (
                  <div className="space-y-1.5 mb-2">
                    {formChecklist.map((chk) => (
                      <div
                        key={chk.id}
                        className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg border border-[var(--edge)] bg-[var(--paper)]"
                      >
                        <button
                          type="button"
                          className="notepad-check-row flex-1"
                          data-done={chk.done}
                          onClick={() =>
                            setFormChecklist((prev) =>
                              prev.map((item) => (item.id === chk.id ? { ...item, done: !item.done } : item))
                            )
                          }
                        >
                          {chk.done ? (
                            <CheckSquare size={15} className="shrink-0 mt-0.5 text-emerald-500" />
                          ) : (
                            <Square size={15} className="shrink-0 mt-0.5 text-[var(--sub)]" />
                          )}
                          <span>{chk.text}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setFormChecklist((prev) => prev.filter((item) => item.id !== chk.id))
                          }
                          className="notepad-icon-btn danger"
                          aria-label="Remove item"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="flex gap-2">
                  <input
                    type="text"
                    className="notepad-input"
                    value={formChecklistInput}
                    onChange={(e) => setFormChecklistInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddFormChecklist();
                      }
                    }}
                    placeholder="Add checklist item and press Enter…"
                  />
                  <button type="button" className="notepad-btn-ghost" onClick={handleAddFormChecklist}>
                    <Plus size={14} />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[var(--sub)] mb-1.5">
                  Tags (comma-separated)
                </label>
                <input
                  type="text"
                  className="notepad-input"
                  value={formTags}
                  onChange={(e) => setFormTags(e.target.value)}
                  placeholder="e.g. ideas, work, weekend"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--edge)]">
                <button
                  type="button"
                  onClick={() => setIsEditorModalOpen(false)}
                  className="notepad-btn-ghost"
                >
                  Cancel
                </button>
                <button type="submit" className="notepad-btn-primary px-5 py-2.5 min-h-[40px]">
                  {editingNoteId ? 'Save Changes' : 'Save Note'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* JSON Sync & Backup Modal */}
      {isJsonModalOpen && (
        <div
          className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
          onClick={() => setIsJsonModalOpen(false)}
        >
          <div
            className="notepad-modal-surface w-full max-w-lg p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-[var(--edge)]">
              <div className="flex items-center gap-2.5">
                <FileCode size={20} />
                <h3 className="m-0">Notepad Backup &amp; JSON</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsJsonModalOpen(false)}
                className="notepad-icon-btn"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            <p className="text-sm text-[var(--sub)]">
              Notes are saved locally in your browser and synced to{' '}
              <code className="font-mono text-xs">data/notepad.json</code> when GitHub sync is active.
            </p>

            {importError && (
              <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 text-xs">
                {importError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button type="button" onClick={handleCopyJson} className="notepad-btn-ghost justify-center py-2.5">
                {quickCopied ? <Check size={15} /> : <Copy size={15} />}
                <span>{quickCopied ? 'Copied JSON' : 'Copy JSON'}</span>
              </button>

              <button type="button" onClick={handleDownloadJson} className="notepad-btn-ghost justify-center py-2.5">
                <Download size={15} />
                <span>Download notepad.json</span>
              </button>

              <label className="notepad-btn-ghost justify-center py-2.5 cursor-pointer">
                <Upload size={15} />
                <span>Import JSON</span>
                <input type="file" accept=".json,application/json" onChange={handleImportJson} className="hidden" />
              </label>

              <button type="button" onClick={handleResetBaseline} className="notepad-btn-ghost justify-center py-2.5">
                <RotateCcw size={15} />
                <span>Reset to Baseline</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Undo Delete Toast */}
      {deletedUndo && (
        <div className="notepad-toast" role="status" aria-live="polite">
          <span>Deleted “{deletedUndo.note.title}”</span>
          <button type="button" onClick={handleUndoDelete} className="notepad-btn-primary">
            <Undo2 size={13} />
            <span>Undo</span>
          </button>
          <button
            type="button"
            onClick={() => setDeletedUndo(null)}
            className="notepad-icon-btn"
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
