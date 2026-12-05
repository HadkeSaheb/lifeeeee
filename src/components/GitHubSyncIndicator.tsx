/**
 * GitHub Sync Indicator Component
 */

import { useState, useEffect } from 'react';
import { subscribeToSync, pushAllPendingFiles, SyncState, getGitHubConfig } from '../services/githubSync';
import { GitBranch, RefreshCw, CheckCircle2, AlertCircle, KeyRound, ExternalLink } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface GitHubSyncIndicatorProps {
  onOpenSettings?: () => void;
}

export function GitHubSyncIndicator({ onOpenSettings }: GitHubSyncIndicatorProps) {
  const [syncState, setSyncState] = useState<SyncState>({
    status: 'idle',
    lastSyncedAt: null,
    lastCommitSha: null,
    lastSyncMessage: null,
    pendingFiles: [],
    errorMessage: null,
    isExampleToken: true,
  });
  const [showTooltip, setShowTooltip] = useState(false);
  const [isManualSyncing, setIsManualSyncing] = useState(false);

  useEffect(() => {
    return subscribeToSync(setSyncState);
  }, []);

  const config = getGitHubConfig();

  const handleManualSync = async (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsManualSyncing(true);
    await pushAllPendingFiles();
    setIsManualSyncing(false);
  };

  const isSyncing = syncState.status === 'syncing' || isManualSyncing;

  return (
    <div className="relative">
      <button type="button" aria-expanded={showTooltip} aria-label="GitHub sync status"
        onClick={() => setShowTooltip(prev => !prev)}
        className="flex items-center gap-2 px-2.5 py-1.5 rounded-full border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-xs font-mono transition-all cursor-pointer select-none group"
        title="GitHub Automatic Synchronization"
      >
        {/* Status Dot / Icon */}
        {isSyncing ? (
          <RefreshCw size={13} className="text-amber-400 animate-spin" />
        ) : syncState.status === 'error' ? (
          <AlertCircle size={13} className="text-rose-400" />
        ) : syncState.isExampleToken ? (
          <KeyRound size={13} className="text-amber-400" />
        ) : (
          <CheckCircle2 size={13} className="text-emerald-400" />
        )}

        {/* Status Label */}
        <span className="hidden sm:inline text-zinc-300 group-hover:text-white transition-colors">
          {isSyncing ? (
            'Syncing...'
          ) : syncState.status === 'pending' ? (
            `Queued (${syncState.pendingFiles.length})`
          ) : syncState.isExampleToken ? (
            'Local mode'
          ) : syncState.lastCommitSha ? (
            `Synced (#${syncState.lastCommitSha})`
          ) : (
            'GitHub Sync'
          )}
        </span>

        <GitBranch size={12} className="text-zinc-500 opacity-70 group-hover:opacity-100" />
      </button>

      {/* Floating Info Popover */}
      <AnimatePresence>
        {showTooltip && (
          <>
            <div 
              className="fixed inset-0 z-40" 
              onClick={() => setShowTooltip(false)} 
            />
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.95 }}
              transition={{ duration: 0.15 }}
              className="sync-popover absolute right-0 mt-2 w-72 p-4 rounded-2xl bg-zinc-900/95 backdrop-blur-xl border border-white/10 shadow-2xl z-50 text-left font-sans"
            >
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-white/10 flex items-center justify-center text-white">
                    <GitBranch size={13} />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white tracking-wide">GitHub Auto-Sync</h4>
                    <p className="text-[10px] text-zinc-400 font-mono">{config.owner}/{config.repo}:{config.branch}</p>
                  </div>
                </div>

                <a 
                  href={`https://github.com/${config.owner}/${config.repo}`}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/5 transition-colors"
                  title="Open Repository"
                >
                  <ExternalLink size={13} />
                </a>
              </div>

              {/* Status Details */}
              <div className="space-y-2 mb-3 text-xs">
                {syncState.isExampleToken ? (
                  <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-300 text-[11px] leading-relaxed">
                    <p className="font-semibold mb-1 flex items-center gap-1.5">
                      <KeyRound size={12} />
                      Example Token Active
                    </p>
                    <p className="text-amber-200/80">
                      Auto-push logic is ready and tested. To push real commits, paste your token in <code className="font-mono bg-black/40 px-1 py-0.5 rounded text-amber-200">src/config/githubSync.ts</code> or in Settings.
                    </p>
                  </div>
                ) : syncState.errorMessage ? (
                  <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[11px] leading-relaxed">
                    <p className="font-semibold mb-1">Sync Error</p>
                    <p className="text-rose-200/80">{syncState.errorMessage}</p>
                  </div>
                ) : (
                  <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-[11px] leading-relaxed">
                    <p className="font-semibold flex items-center gap-1.5">
                      <CheckCircle2 size={12} />
                      Connected & Auto-Pushing
                    </p>
                    <p className="text-emerald-200/80 mt-1">
                      {syncState.lastSyncMessage || 'All local edits are automatically pushed to your repository.'}
                    </p>
                  </div>
                )}

                {syncState.lastSyncedAt && (
                  <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-1">
                    <span>Last Push:</span>
                    <span className="font-mono text-zinc-200">{syncState.lastSyncedAt}</span>
                  </div>
                )}
                {syncState.pendingFiles.length > 0 && (
                  <div className="flex items-center justify-between text-[11px] text-zinc-400">
                    <span>Queued Files:</span>
                    <span className="font-mono text-amber-300">{syncState.pendingFiles.length} file(s)</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={handleManualSync}
                  disabled={isSyncing}
                  className="py-1.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-mono font-medium transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw size={12} className={isSyncing ? 'animate-spin' : ''} />
                  <span>Push Now</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setShowTooltip(false);
                    onOpenSettings?.();
                  }}
                  className="py-1.5 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-mono font-medium transition-colors cursor-pointer text-center"
                >
                  Configure
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
