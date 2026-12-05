/**
 * GitHub Auto-Push Configuration Section in Settings
 */

import { useState, useEffect } from 'react';
import { 
  getGitHubConfig, 
  saveGitHubConfig, 
  pushAllPendingFiles, 
  subscribeToSync, 
  SyncState 
} from '../services/githubSync';
import { 
  GitBranch, 
  RefreshCw, 
  Check, 
  KeyRound, 
  ExternalLink, 
  Save, 
  Eye, 
  EyeOff, 
  FolderGit2, 
  CheckCircle2, 
  AlertCircle 
} from 'lucide-react';

interface GitHubSettingsSectionProps {
  theme: 'dark' | 'light';
}

export function GitHubSettingsSection({ theme }: GitHubSettingsSectionProps) {
  const [config, setConfig] = useState(getGitHubConfig);
  const [tokenInput, setTokenInput] = useState(config.token);
  const [ownerInput, setOwnerInput] = useState(config.owner);
  const [repoInput, setRepoInput] = useState(config.repo);
  const [branchInput, setBranchInput] = useState(config.branch);
  const [autoSync, setAutoSync] = useState(config.autoSyncEnabled);
  
  const [showToken, setShowToken] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncFeedback, setSyncFeedback] = useState<string | null>(null);

  const [syncState, setSyncState] = useState<SyncState>({
    status: 'idle',
    lastSyncedAt: null,
    lastCommitSha: null,
    lastSyncMessage: null,
    pendingFiles: [],
    errorMessage: null,
    isExampleToken: true,
  });

  useEffect(() => {
    return subscribeToSync(setSyncState);
  }, []);

  const handleSave = (e?: React.FormEvent) => {
    e?.preventDefault();
    const updated = saveGitHubConfig({
      token: tokenInput.trim(),
      owner: ownerInput.trim(),
      repo: repoInput.trim(),
      branch: branchInput.trim(),
      autoSyncEnabled: autoSync,
    });
    setConfig(updated);
    setIsSaved(true);
    setTimeout(() => setIsSaved(false), 2000);
  };

  const handleManualPush = async () => {
    handleSave();
    setIsSyncing(true);
    setSyncFeedback(null);
    const success = await pushAllPendingFiles();
    setIsSyncing(false);
    if (success) {
      setSyncFeedback('Successfully synced changes!');
    } else {
      setSyncFeedback('Sync encountered an error.');
    }
    setTimeout(() => setSyncFeedback(null), 4000);
  };

  const isExample = !tokenInput || tokenInput.startsWith('ghp_example') || tokenInput.includes('example');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <label className={`text-xs font-mono uppercase tracking-widest block ${theme === 'dark' ? 'text-zinc-500' : 'text-zinc-600'}`}>
          GitHub Auto-Push
        </label>
        <span className={`text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full flex items-center gap-1 ${
          isExample 
            ? 'bg-amber-500/15 text-amber-400 border border-amber-500/30' 
            : 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
        }`}>
          {isExample ? (
            <>
              <KeyRound size={11} />
              Example Token
            </>
          ) : (
            <>
              <CheckCircle2 size={11} />
              Live Connected
            </>
          )}
        </span>
      </div>

      {/* Overview Card */}
      <div className={`p-4 rounded-2xl border ${theme === 'dark' ? 'bg-zinc-800/40 border-white/10' : 'bg-zinc-50 border-zinc-200'}`}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <FolderGit2 size={16} className="text-indigo-400" />
            <span className={`text-xs font-bold font-mono ${theme === 'dark' ? 'text-white' : 'text-zinc-900'}`}>
              {ownerInput}/{repoInput}
            </span>
          </div>
          <span className="text-[11px] font-mono text-zinc-400">
            branch: <strong className={theme === 'dark' ? 'text-zinc-200' : 'text-zinc-800'}>{branchInput}</strong>
          </span>
        </div>

        <p className={`text-xs leading-relaxed mb-3 ${theme === 'dark' ? 'text-zinc-400' : 'text-zinc-600'}`}>
          {isExample ? (
            <>
              Configured with an <strong>example token</strong>. Edits are simulated and ready to auto-push as soon as you replace the token.
            </>
          ) : (
            <>
              Changes across your habits, plans, rulebook, wealth, and notes are automatically committed directly to your repository.
            </>
          )}
        </p>

        {syncState.lastSyncedAt && (
          <div className="flex items-center justify-between text-[11px] text-zinc-400 pt-2 border-t border-white/5">
            <span>Last Push:</span>
            <span className="font-mono text-zinc-200">{syncState.lastSyncedAt} ({syncState.lastCommitSha ? `#${syncState.lastCommitSha}` : 'ok'})</span>
          </div>
        )}
      </div>

      {/* Auto-Push Toggle */}
      <div className={`p-3.5 rounded-2xl border flex items-center justify-between ${theme === 'dark' ? 'bg-zinc-800/20 border-white/5' : 'bg-zinc-50/50 border-zinc-200'}`}>
        <div>
          <p className={`text-xs font-bold ${theme === 'dark' ? 'text-zinc-200' : 'text-zinc-800'}`}>
            Auto-Push on Changes
          </p>
          <p className="text-[11px] text-zinc-400">
            Automatically commits 4 seconds after editing
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            const next = !autoSync;
            setAutoSync(next);
            saveGitHubConfig({ autoSyncEnabled: next });
          }}
          className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer ${
            autoSync ? 'bg-indigo-600 justify-end' : 'bg-zinc-700 justify-start'
          }`}
        >
          <div className="w-4 h-4 rounded-full bg-white shadow-md" />
        </button>
      </div>

      {/* Credentials Form */}
      <form onSubmit={handleSave} className="space-y-3">
        {/* Token Input */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className={`text-[11px] font-mono font-medium ${theme === 'dark' ? 'text-zinc-400' : 'text-zinc-600'}`}>
              Personal Access Token (PAT)
            </label>
            <a
              href="https://github.com/settings/tokens?type=beta"
              target="_blank"
              rel="noreferrer"
              className="text-[10px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-mono"
            >
              <span>Get Token</span>
              <ExternalLink size={10} />
            </a>
          </div>

          <div className="relative flex items-center">
            <input
              type={showToken ? 'text' : 'password'}
              value={tokenInput}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="ghp_xxxxxxxxxxxx"
              className={`w-full py-2 pl-3 pr-16 rounded-xl text-xs font-mono border focus:outline-none transition-all ${
                theme === 'dark' 
                  ? 'bg-black/50 border-white/10 text-zinc-200 focus:border-indigo-500' 
                  : 'bg-white border-zinc-300 text-zinc-800 focus:border-indigo-500'
              }`}
            />
            <button
              type="button"
              onClick={() => setShowToken(!showToken)}
              className="absolute right-2 p-1 text-zinc-400 hover:text-white transition-colors cursor-pointer"
            >
              {showToken ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
          <p className="text-[10px] text-zinc-500 mt-1">
            Can also be set in <code className="font-mono text-zinc-400">src/config/githubSync.ts</code>
          </p>
        </div>

        {/* Repository & Branch Inputs */}
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className={`text-[10px] font-mono block mb-1 ${theme === 'dark' ? 'text-zinc-400' : 'text-zinc-600'}`}>
              Username / Owner
            </label>
            <input
              type="text"
              value={ownerInput}
              onChange={(e) => setOwnerInput(e.target.value)}
              className={`w-full py-1.5 px-2.5 rounded-xl text-xs font-mono border focus:outline-none ${
                theme === 'dark' ? 'bg-black/50 border-white/10 text-zinc-200 focus:border-indigo-500' : 'bg-white border-zinc-300 text-zinc-800'
              }`}
            />
          </div>
          <div>
            <label className={`text-[10px] font-mono block mb-1 ${theme === 'dark' ? 'text-zinc-400' : 'text-zinc-600'}`}>
              Repository Name
            </label>
            <input
              type="text"
              value={repoInput}
              onChange={(e) => setRepoInput(e.target.value)}
              className={`w-full py-1.5 px-2.5 rounded-xl text-xs font-mono border focus:outline-none ${
                theme === 'dark' ? 'bg-black/50 border-white/10 text-zinc-200 focus:border-indigo-500' : 'bg-white border-zinc-300 text-zinc-800'
              }`}
            />
          </div>
        </div>

        {/* Save & Push Buttons */}
        <div className="grid grid-cols-2 gap-2 pt-2">
          <button
            type="submit"
            className={`py-2 px-3 rounded-xl text-xs font-mono font-semibold flex items-center justify-center gap-1.5 border transition-all cursor-pointer ${
              isSaved 
                ? 'bg-emerald-600 text-white border-emerald-500' 
                : theme === 'dark'
                  ? 'bg-white/5 hover:bg-white/10 text-zinc-300 border-white/10'
                  : 'bg-zinc-100 hover:bg-zinc-200 text-zinc-800 border-zinc-300'
            }`}
          >
            {isSaved ? <Check size={13} /> : <Save size={13} />}
            <span>{isSaved ? 'Saved' : 'Save Config'}</span>
          </button>

          <button
            type="button"
            onClick={handleManualPush}
            disabled={isSyncing}
            className="py-2 px-3 rounded-xl text-xs font-mono font-bold uppercase tracking-wider bg-indigo-600 hover:bg-indigo-500 text-white transition-all shadow-md flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw size={13} className={isSyncing ? 'animate-spin' : ''} />
            <span>{isSyncing ? 'Pushing...' : 'Push Now'}</span>
          </button>
        </div>

        {syncFeedback && (
          <p className="text-[11px] font-mono text-center text-indigo-400 pt-1">
            {syncFeedback}
          </p>
        )}
      </form>
    </div>
  );
}
