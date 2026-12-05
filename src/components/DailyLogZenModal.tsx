import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  X, 
  Edit2, 
  Eye, 
  Columns, 
  Bold, 
  Italic, 
  List, 
  CheckSquare, 
  Quote, 
  Code, 
  Clock, 
  Copy, 
  Check, 
  Sparkles
} from 'lucide-react';
import Markdown from 'react-markdown';

interface DailyLogZenModalProps {
  isOpen: boolean;
  onClose: () => void;
  summary: string;
  onSummaryChange: (val: string) => void;
  dateString: string;
  moodEmoji?: string;
  wordCount: number;
}

export function DailyLogZenModal({
  isOpen,
  onClose,
  summary,
  onSummaryChange,
  dateString,
  moodEmoji,
  wordCount
}: DailyLogZenModalProps) {
  const [viewMode, setViewMode] = useState<'edit' | 'split' | 'preview'>('split');
  const [isCopied, setIsCopied] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const insertMarkdown = (prefix: string, suffix: string = '') => {
    const textarea = textareaRef.current;
    if (!textarea) {
      onSummaryChange(summary + prefix + suffix);
      return;
    }
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = summary;
    const selected = text.substring(start, end);
    const replacement = prefix + selected + suffix;
    const newSummary = text.substring(0, start) + replacement + text.substring(end);
    onSummaryChange(newSummary);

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

  const copyNotes = () => {
    navigator.clipboard.writeText(summary);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const readingTime = Math.max(1, Math.ceil(wordCount / 200));

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[120] flex flex-col bg-[var(--card-surface)] text-zinc-100 overflow-hidden">
        {/* Subtle Ambient Lighting */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-indigo-500/[0.04] blur-[140px] rounded-full pointer-events-none" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-emerald-500/[0.03] blur-[140px] rounded-full pointer-events-none" />

        {/* Top Header Bar */}
        <div className="relative z-10 px-6 py-4 md:px-10 border-b border-white/10 flex flex-wrap items-center justify-between gap-4 bg-[var(--card-surface)]/90 backdrop-blur-xl">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-400">
              <Sparkles size={16} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-serif font-bold text-white tracking-tight">Zen Archival Sanctuary</h2>
                {moodEmoji && <span className="text-lg">{moodEmoji}</span>}
              </div>
              <p className="text-zinc-500 font-mono text-[10px] tracking-widest uppercase">{dateString}</p>
            </div>
          </div>

          {/* Center Format Tools */}
          <div className="hidden sm:flex items-center gap-1 bg-[var(--card-surface)] border border-white/10 rounded-xl p-1">
            <button
              type="button"
              onClick={() => insertMarkdown('**', '**')}
              className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-all"
              title="Bold"
            >
              <Bold size={14} />
            </button>
            <button
              type="button"
              onClick={() => insertMarkdown('*', '*')}
              className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-all"
              title="Italic"
            >
              <Italic size={14} />
            </button>
            <button
              type="button"
              onClick={() => insertMarkdown('## ')}
              className="px-2 py-1 text-xs font-bold text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-all"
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
              <List size={14} />
            </button>
            <button
              type="button"
              onClick={() => insertMarkdown('- [ ] ')}
              className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-all"
              title="Checklist Item"
            >
              <CheckSquare size={14} />
            </button>
            <button
              type="button"
              onClick={() => insertMarkdown('> ')}
              className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-all"
              title="Blockquote"
            >
              <Quote size={14} />
            </button>
            <button
              type="button"
              onClick={() => insertMarkdown('`', '`')}
              className="p-1.5 text-zinc-400 hover:text-white hover:bg-white/5 rounded-lg transition-all"
              title="Inline Code"
            >
              <Code size={14} />
            </button>
            <button
              type="button"
              onClick={insertTimestamp}
              className="flex items-center gap-1 px-2 py-1 text-[10px] font-mono text-indigo-400 hover:text-indigo-300 hover:bg-indigo-500/10 rounded-lg transition-all"
              title="Insert Current Timestamp"
            >
              <Clock size={12} />
              <span>Time</span>
            </button>
          </div>

          {/* Right Actions: View Modes & Close */}
          <div className="flex items-center gap-3">
            {/* View Mode Switcher */}
            <div className="flex items-center bg-[var(--card-surface)] border border-white/10 rounded-xl p-1">
              <button
                type="button"
                onClick={() => setViewMode('edit')}
                className={`p-1.5 rounded-lg text-xs font-mono flex items-center gap-1 transition-all ${
                  viewMode === 'edit' ? 'bg-indigo-600 text-white shadow' : 'text-zinc-400 hover:text-white'
                }`}
                title="Editor only"
              >
                <Edit2 size={13} />
                <span className="hidden md:inline">Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={`p-1.5 rounded-lg text-xs font-mono flex items-center gap-1 transition-all ${
                  viewMode === 'split' ? 'bg-indigo-600 text-white shadow' : 'text-zinc-400 hover:text-white'
                }`}
                title="Side by Side Split"
              >
                <Columns size={13} />
                <span className="hidden md:inline">Split</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('preview')}
                className={`p-1.5 rounded-lg text-xs font-mono flex items-center gap-1 transition-all ${
                  viewMode === 'preview' ? 'bg-indigo-600 text-white shadow' : 'text-zinc-400 hover:text-white'
                }`}
                title="Preview only"
              >
                <Eye size={13} />
                <span className="hidden md:inline">Preview</span>
              </button>
            </div>

            <button
              type="button"
              onClick={copyNotes}
              className="p-2 bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 rounded-xl text-xs flex items-center gap-1.5 transition-all"
              title="Copy notes to clipboard"
            >
              {isCopied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
              <span className="hidden sm:inline font-mono">{isCopied ? 'Copied' : 'Copy'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 bg-white/5 hover:bg-rose-500/20 border border-white/10 hover:border-rose-500/30 text-zinc-400 hover:text-rose-300 rounded-xl transition-all"
              title="Close Zen Mode (Esc)"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Workspace Body */}
        <div className="relative z-10 flex-1 flex overflow-hidden">
          {/* Edit Pane */}
          {(viewMode === 'edit' || viewMode === 'split') && (
            <div className={`flex flex-col h-full ${viewMode === 'split' ? 'w-1/2 border-r border-white/10' : 'w-full'}`}>
              <textarea
                ref={textareaRef}
                value={summary}
                onChange={(e) => onSummaryChange(e.target.value)}
                placeholder="Unleash your mind. Write freely without distraction..."
                autoFocus
                className="w-full h-full bg-transparent p-6 md:p-10 text-zinc-200 placeholder:text-zinc-700 outline-none resize-none font-sans text-base md:text-lg leading-relaxed selection:bg-indigo-500/30 custom-scrollbar-thin"
              />
            </div>
          )}

          {/* Preview Pane */}
          {(viewMode === 'preview' || viewMode === 'split') && (
            <div className={`h-full overflow-y-auto p-6 md:p-10 bg-[var(--card-surface)]/50 ${viewMode === 'split' ? 'w-1/2' : 'w-full'} custom-scrollbar-thin`}>
              {summary ? (
                <div className="prose prose-invert max-w-2xl mx-auto">
                  <Markdown
                    components={{
                      h1: ({node, ...props}) => <h1 className="text-3xl font-serif font-bold text-emerald-400 mt-6 mb-3 tracking-tight border-b border-white/5 pb-2" {...props} />,
                      h2: ({node, ...props}) => <h2 className="text-2xl font-serif font-bold text-sky-400 mt-5 mb-2.5 tracking-tight" {...props} />,
                      h3: ({node, ...props}) => <h3 className="text-xl font-serif font-bold text-amber-400 mt-4 mb-2 tracking-tight" {...props} />,
                      p: ({node, ...props}) => <p className="mb-4 whitespace-pre-wrap leading-relaxed text-zinc-300 text-base" {...props} />,
                      ul: ({node, ...props}) => <ul className="list-disc ml-5 mb-4 text-zinc-300 space-y-1.5" {...props} />,
                      ol: ({node, ...props}) => <ol className="list-decimal ml-5 mb-4 text-zinc-300 space-y-1.5" {...props} />,
                      li: ({node, ...props}) => <li className="pl-1" {...props} />,
                      blockquote: ({node, ...props}) => <blockquote className="border-l-2 border-indigo-500/60 pl-4 italic text-zinc-400 my-4" {...props} />,
                      code: ({node, ...props}) => <code className="bg-white/10 px-1.5 py-0.5 rounded text-amber-300 font-mono text-sm" {...props} />,
                      strong: ({node, ...props}) => <strong className="text-white font-semibold" {...props} />,
                    }}
                  >
                    {summary.replace(/\\n/g, '\n').replace(/^(#{1,6})(?!#|\s)/gm, '$1 ')}
                  </Markdown>
                </div>
              ) : (
                <div className="h-full flex items-center justify-center text-zinc-600 font-mono text-xs uppercase tracking-widest">
                  Live Markdown preview will appear here
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Statistics */}
        <div className="relative z-10 px-6 py-3 md:px-10 border-t border-white/10 bg-[var(--card-surface)]/90 flex items-center justify-between text-zinc-500 font-mono text-xs">
          <div className="flex items-center gap-4">
            <span>{wordCount} {wordCount === 1 ? 'word' : 'words'}</span>
            <span>•</span>
            <span>{summary.length} characters</span>
            <span>•</span>
            <span>~{readingTime} min read</span>
          </div>
          <span className="text-[10px] text-zinc-600 uppercase tracking-widest hidden sm:inline">
            Press ESC to exit Zen mode
          </span>
        </div>
      </div>
    </AnimatePresence>
  );
}
