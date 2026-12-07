/**
 * Life-OS GitHub Automatic Push Synchronization Service
 */

import { GITHUB_CONFIG, GitHubConfig } from '../config/githubSync';

// Eager load all static JSON files in the workspace for fallback/merging
const allStaticData = import.meta.glob('../../data/**/*.json', { eager: true });

export type SyncStatus = 'idle' | 'pending' | 'syncing' | 'synced' | 'example_mode' | 'error';

export interface SyncState {
  status: SyncStatus;
  lastSyncedAt: string | null;
  lastCommitSha: string | null;
  lastSyncMessage: string | null;
  pendingFiles: string[];
  errorMessage: string | null;
  isExampleToken: boolean;
}

const STORAGE_SETTINGS_KEY = 'lifeos_github_config_override';
const SYNC_STATE_KEY = 'lifeos_github_sync_state';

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

export const MONTH_NAME_TO_NUM: Record<string, number> = {
  jan: 1, january: 1,
  feb: 2, february: 2,
  mar: 3, march: 3,
  apr: 4, april: 4,
  may: 5,
  jun: 6, june: 6,
  jul: 7, july: 7,
  aug: 8, august: 8,
  sep: 9, sept: 9, september: 9,
  oct: 10, october: 10,
  nov: 11, november: 11,
  dec: 12, december: 12,
};

export function parseDailyLogPath(filePath: string): { year: number; monthNum: number; monthName: string; shortMonth: string } | null {
  const match = filePath.match(/^data\/(?:daily-log\/)?(\d{4})\/([^/]+)\.json$/);
  if (!match) return null;
  const year = parseInt(match[1], 10);
  const rawMonth = match[2].toLowerCase();
  const monthNum = MONTH_NAME_TO_NUM[rawMonth];
  if (!monthNum) return null;
  const shortMonth = MONTH_TO_SHORT_NAME[monthNum] || rawMonth;
  const monthName = MONTH_TO_FULL_NAME[monthNum] || new Date(year, monthNum - 1, 1).toLocaleString('default', { month: 'long' });
  return { year, monthNum, monthName, shortMonth };
}

export function getDailyLogPathForDate(dateStr: string): string {
  const parts = dateStr.split('-');
  if (parts.length >= 2) {
    const year = parts[0];
    const monthNum = parseInt(parts[1], 10);
    const fullMonth = MONTH_TO_FULL_NAME[monthNum] || 'September';
    return `data/daily-log/${year}/${fullMonth}.json`;
  }
  return 'data/daily-log/2026/September.json';
}

// Load merged configuration (code config + any localStorage overrides)
export function getGitHubConfig(): GitHubConfig {
  try {
    const saved = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return { ...GITHUB_CONFIG, ...parsed };
    }
  } catch (e) {
    console.error('Failed to read github config override', e);
  }
  return GITHUB_CONFIG;
}

export function saveGitHubConfig(newConfig: Partial<GitHubConfig>) {
  try {
    const current = getGitHubConfig();
    const updated = { ...current, ...newConfig };
    localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(updated));
    notifyStateChange();
    return updated;
  } catch (e) {
    console.error('Failed to save github config override', e);
    return getGitHubConfig();
  }
}

// Map localStorage key to repository file path
export function mapStorageKeyToFilePath(key: string): string | null {
  if (key === 'lifeos_habits_master') return 'data/habit.json';
  if (key === 'lifeos_planning_master') return 'data/planning.json';
  if (key === 'lifeos_rulebook_master') return 'data/rulebook.json';
  if (key === 'lifeos_knowledge_vault_master') return 'data/vault.json';
  if (key === 'lifeos_wealth_master') return 'data/wealth.json';
  if (key === 'lifeos_checklist_master' || key === 'life_checklist_items') return 'data/life-checklist.json';
  if (key === 'lifeos_memories_master') return 'data/memories.json';
  if (key === 'lifeos_challenges_master') return 'data/challenges.json';
  if (key === 'lifeos_strategic_goals_2026') return 'data/strategic-goals.json';
  if (key === 'lifeos_notepad_master') return 'data/notepad.json';
  if (key.startsWith('lifeos_daily_log_')) {
    const dateStr = key.replace('lifeos_daily_log_', '');
    return getDailyLogPathForDate(dateStr);
  }
  return null;
}

// Convert string to Base64 safely with UTF-8 support
export function utf8ToBase64(str: string): string {
  return btoa(
    encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (_, p1) =>
      String.fromCharCode(parseInt(p1, 16))
    )
  );
}

// Current in-memory sync state
let syncState: SyncState = {
  status: 'idle',
  lastSyncedAt: null,
  lastCommitSha: null,
  lastSyncMessage: null,
  pendingFiles: [],
  errorMessage: null,
  isExampleToken: true,
};

// Initialize state from storage if exists
try {
  const savedState = localStorage.getItem(SYNC_STATE_KEY);
  if (savedState) {
    syncState = { ...syncState, ...JSON.parse(savedState) };
    if (Array.isArray(syncState.pendingFiles)) {
      const cleaned = new Set<string>();
      for (const pf of syncState.pendingFiles) {
        const legacyMatch = pf.match(/^data\/(?:daily-log\/)?(\d{4})-(\d{2})-(\d{2})\.json$/);
        if (legacyMatch) {
          const mNum = parseInt(legacyMatch[2], 10);
          const fullMonth = MONTH_TO_FULL_NAME[mNum] || 'September';
          cleaned.add(`data/daily-log/${legacyMatch[1]}/${fullMonth}.json`);
        } else {
          const parsed = parseDailyLogPath(pf);
          if (parsed) {
            const fullMonth = MONTH_TO_FULL_NAME[parsed.monthNum] || parsed.monthName;
            cleaned.add(`data/daily-log/${parsed.year}/${fullMonth}.json`);
          } else {
            const noDailyLogPrefixMatch = pf.match(/^data\/(\d{4})\/([^/]+)\.json$/);
            if (noDailyLogPrefixMatch) {
              cleaned.add(`data/daily-log/${noDailyLogPrefixMatch[1]}/${noDailyLogPrefixMatch[2]}.json`);
            } else {
              cleaned.add(pf);
            }
          }
        }
      }
      syncState.pendingFiles = Array.from(cleaned);
    }
  }
} catch {
  // fallback
}

// Notify subscribers of state changes
type SyncListener = (state: SyncState) => void;
const listeners = new Set<SyncListener>();

export function subscribeToSync(listener: SyncListener): () => void {
  listeners.add(listener);
  listener(syncState);
  return () => {
    listeners.delete(listener);
  };
}

function notifyStateChange() {
  const config = getGitHubConfig();
  syncState.isExampleToken = !config.token || config.token.startsWith('ghp_example') || config.token.includes('example');
  
  try {
    localStorage.setItem(SYNC_STATE_KEY, JSON.stringify(syncState));
  } catch {
    // ignore
  }

  listeners.forEach(fn => {
    try {
      fn({ ...syncState });
    } catch (e) {
      console.error(e);
    }
  });

  window.dispatchEvent(new CustomEvent('lifeos_github_sync_updated', { detail: syncState }));
}

// Retrieve file SHA from GitHub Contents API
async function getGitHubFileSha(owner: string, repo: string, filePath: string, branch: string, token: string): Promise<string | null> {
  try {
    const url = `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}?ref=${encodeURIComponent(branch)}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token.trim()}`,
        'Accept': 'application/vnd.github+json',
      }
    });

    if (res.status === 200) {
      const data = await res.json();
      return data.sha || null;
    }
    return null;
  } catch (err) {
    console.warn(`[GitHub Sync] Could not fetch SHA for ${filePath}`, err);
    return null;
  }
}

// Retrieve file raw text content from GitHub Contents API
async function getGitHubFileContent(owner: string, repo: string, filePath: string, branch: string, token: string): Promise<string | null> {
  try {
    const url = `https://api.github.com/repos/${owner}/${repo}/contents/${filePath}?ref=${encodeURIComponent(branch)}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token.trim()}`,
        'Accept': 'application/vnd.github+json',
      }
    });

    if (res.status === 200) {
      const data = await res.json();
      if (data.content && data.encoding === 'base64') {
        const binary = atob(data.content.replace(/\s/g, ''));
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
          bytes[i] = binary.charCodeAt(i);
        }
        return new TextDecoder().decode(bytes);
      }
    }
    return null;
  } catch {
    return null;
  }
}

// Build complete monthly JSON object keyed by YYYY-MM-DD
export async function buildMonthlyLogJson(filePath: string): Promise<string> {
  const parsedPath = parseDailyLogPath(filePath);
  const monthEntries: Record<string, any> = {};

  if (!parsedPath) {
    return '{}';
  }

  const { year, monthNum, monthName, shortMonth } = parsedPath;

  // 1. Check static data from project bundle
  const candidateKeys = [
    `../../data/daily-log/${year}/${shortMonth}.json`,
    `../../data/daily-log/${year}/${monthName}.json`,
    `../../data/daily-log/${year}/${monthName.toLowerCase()}.json`,
    `../../data/${year}/${shortMonth}.json`,
    `../../data/${year}/${monthName}.json`,
    `../../data/${year}/${monthName.toLowerCase()}.json`,
  ];

  for (const c of candidateKeys) {
    const mod = (allStaticData as Record<string, any>)[c];
    if (mod) {
      const data = mod.default || mod;
      if (data && typeof data === 'object') {
        Object.assign(monthEntries, data);
      }
    }
  }

  // 2. Fetch existing file from GitHub if configured
  const config = getGitHubConfig();
  if (config.token && !config.token.startsWith('ghp_example') && !config.token.includes('example')) {
    try {
      const remoteJson = await getGitHubFileContent(config.owner, config.repo, filePath, config.branch, config.token);
      if (remoteJson) {
        const parsedRemote = JSON.parse(remoteJson);
        if (parsedRemote && typeof parsedRemote === 'object') {
          Object.assign(monthEntries, parsedRemote);
        }
      }
    } catch {
      // Ignore remote fetch errors
    }
  }

  // 3. Overlay all local entries stored in localStorage for this month
  const daysInMonth = new Date(year, monthNum, 0).getDate();
  const mPrefix = `${year}-${String(monthNum).padStart(2, '0')}-`;
  
  for (let d = 1; d <= daysInMonth; d++) {
    const dStr = `${mPrefix}${String(d).padStart(2, '0')}`;
    const local = localStorage.getItem(`lifeos_daily_log_${dStr}`);
    if (local) {
      try {
        const val = JSON.parse(local);
        const hasData = Boolean(
          val.mood ||
          (val.sleep !== undefined && String(val.sleep).trim() !== '') ||
          (val.focusedTime !== undefined && String(val.focusedTime).trim() !== '') ||
          val.summary ||
          (Array.isArray(val.tags) && val.tags.length > 0) ||
          (Array.isArray(val.highlights) && val.highlights.some(Boolean))
        );
        if (hasData) {
          monthEntries[dStr] = val;
        } else {
          delete monthEntries[dStr];
        }
      } catch {
        // ignore parse error
      }
    }
  }

  // 4. Sort keys chronologically
  const sorted: Record<string, any> = {};
  for (const dateKey of Object.keys(monthEntries).sort()) {
    sorted[dateKey] = monthEntries[dateKey];
  }

  return JSON.stringify(sorted, null, 2);
}

// Commit a single file to GitHub repository
export async function pushFileToGitHub(filePath: string, jsonContent: string, commitMsg?: string): Promise<{ success: boolean; sha?: string; error?: string }> {
  const config = getGitHubConfig();

  // If example token, simulate successful commit
  if (!config.token || config.token.startsWith('ghp_example') || config.token.includes('example')) {
    console.log(`[GitHub Sync (Demo)] Example token detected. Simulated commit for: ${filePath}`);
    const mockSha = 'sim-' + Math.random().toString(36).substring(2, 9);
    return { success: true, sha: mockSha };
  }

  try {
    // 1. Fetch current file SHA if exists
    const currentSha = await getGitHubFileSha(config.owner, config.repo, filePath, config.branch, config.token);

    // 2. Prepare PUT request
    const message = commitMsg || `chore(lifeos): auto-update ${filePath} [${new Date().toISOString()}]`;
    const body: Record<string, any> = {
      message,
      content: utf8ToBase64(jsonContent),
      branch: config.branch,
    };

    if (currentSha) {
      body.sha = currentSha;
    }

    const url = `https://api.github.com/repos/${config.owner}/${config.repo}/contents/${filePath}`;
    const response = await fetch(url, {
      method: 'PUT',
      headers: {
        'Authorization': `Bearer ${config.token.trim()}`,
        'Accept': 'application/vnd.github+json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      const msg = errData.message || `GitHub returned HTTP ${response.status}`;
      return { success: false, error: msg };
    }

    const data = await response.json();
    const commitSha = data.commit?.sha?.substring(0, 7) || 'updated';
    return { success: true, sha: commitSha };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network request failed' };
  }
}

// Queue of files waiting to be synced
let debounceTimer: any = null;
const filesPendingSync = new Set<string>();

export function queueFileForSync(filePath: string) {
  const config = getGitHubConfig();
  if (!config.autoSyncEnabled) return;

  filesPendingSync.add(filePath);
  syncState.pendingFiles = Array.from(filesPendingSync);
  syncState.status = 'pending';
  notifyStateChange();

  if (debounceTimer) {
    clearTimeout(debounceTimer);
  }

  debounceTimer = setTimeout(() => {
    pushAllPendingFiles();
  }, config.syncDebounceMs || 4000);
}

// Push all queued/dirty files
export async function pushAllPendingFiles(): Promise<boolean> {
  const config = getGitHubConfig();
  const filePaths = Array.from(filesPendingSync);

  // If no specific files in queue, gather all modified master keys and daily logs
  if (filePaths.length === 0) {
    const keysToCheck = [
      'lifeos_habits_master',
      'lifeos_planning_master',
      'lifeos_rulebook_master',
      'lifeos_knowledge_vault_master',
      'lifeos_wealth_master',
      'lifeos_checklist_master',
      'life_checklist_items',
      'lifeos_memories_master',
      'lifeos_challenges_master',
      'lifeos_strategic_goals_2026',
      'lifeos_notepad_master',
    ];
    for (const k of keysToCheck) {
      if (localStorage.getItem(k)) {
        const fp = mapStorageKeyToFilePath(k);
        if (fp && !filePaths.includes(fp)) filePaths.push(fp);
      }
    }
    // Also check for any daily log entries in localStorage
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('lifeos_daily_log_')) {
          const fp = mapStorageKeyToFilePath(key);
          if (fp && !filePaths.includes(fp)) filePaths.push(fp);
        }
      }
    } catch {
      // ignore
    }
  }

  if (filePaths.length === 0) {
    syncState.status = 'synced';
    syncState.lastSyncMessage = 'Everything up to date';
    notifyStateChange();
    return true;
  }

  syncState.status = 'syncing';
  syncState.errorMessage = null;
  notifyStateChange();

  const isExample = !config.token || config.token.startsWith('ghp_example') || config.token.includes('example');
  let pushedCount = 0;
  let lastSha = '';

  // Clean up any legacy single-day files or short month files from the set
  const currentPending = Array.from(filesPendingSync);
  for (const p of currentPending) {
    const legacyDayMatch = p.match(/^data\/(?:daily-log\/)?(\d{4})-(\d{2})-(\d{2})\.json$/);
    if (legacyDayMatch) {
      filesPendingSync.delete(p);
      const mNum = parseInt(legacyDayMatch[2], 10);
      const fullMonth = MONTH_TO_FULL_NAME[mNum] || 'September';
      filesPendingSync.add(`data/daily-log/${legacyDayMatch[1]}/${fullMonth}.json`);
    } else {
      const parsedDaily = parseDailyLogPath(p);
      if (parsedDaily) {
        const fullMonth = MONTH_TO_FULL_NAME[parsedDaily.monthNum] || parsedDaily.monthName;
        const targetPath = `data/daily-log/${parsedDaily.year}/${fullMonth}.json`;
        if (p !== targetPath) {
          filesPendingSync.delete(p);
          filesPendingSync.add(targetPath);
        }
      } else {
        const legacyWithoutDailyLog = p.match(/^data\/(\d{4})\/([^/]+)\.json$/);
        if (legacyWithoutDailyLog) {
          filesPendingSync.delete(p);
          filesPendingSync.add(`data/daily-log/${legacyWithoutDailyLog[1]}/${legacyWithoutDailyLog[2]}.json`);
        }
      }
    }
  }

  for (let filePath of filePaths) {
    // Intercept legacy single-day paths and remap to proper monthly path
    const legacyDayMatch = filePath.match(/^data\/(?:daily-log\/)?(\d{4})-(\d{2})-(\d{2})\.json$/);
    if (legacyDayMatch) {
      filesPendingSync.delete(filePath);
      const mNum = parseInt(legacyDayMatch[2], 10);
      const fullMonth = MONTH_TO_FULL_NAME[mNum] || 'September';
      filePath = `data/daily-log/${legacyDayMatch[1]}/${fullMonth}.json`;
      filesPendingSync.add(filePath);
    } else {
      const parsedDaily = parseDailyLogPath(filePath);
      if (parsedDaily) {
        const fullMonth = MONTH_TO_FULL_NAME[parsedDaily.monthNum] || parsedDaily.monthName;
        const targetPath = `data/daily-log/${parsedDaily.year}/${fullMonth}.json`;
        if (filePath !== targetPath) {
          filesPendingSync.delete(filePath);
          filePath = targetPath;
          filesPendingSync.add(filePath);
        }
      } else {
        const legacyWithoutDailyLog = filePath.match(/^data\/(\d{4})\/([^/]+)\.json$/);
        if (legacyWithoutDailyLog) {
          filesPendingSync.delete(filePath);
          filePath = `data/daily-log/${legacyWithoutDailyLog[1]}/${legacyWithoutDailyLog[2]}.json`;
          filesPendingSync.add(filePath);
        }
      }
    }

    let contentToPush: string | null = null;

    if (filePath === 'data/habit.json') contentToPush = localStorage.getItem('lifeos_habits_master');
    else if (filePath === 'data/planning.json') contentToPush = localStorage.getItem('lifeos_planning_master');
    else if (filePath === 'data/rulebook.json') contentToPush = localStorage.getItem('lifeos_rulebook_master');
    else if (filePath === 'data/vault.json') contentToPush = localStorage.getItem('lifeos_knowledge_vault_master');
    else if (filePath === 'data/wealth.json') contentToPush = localStorage.getItem('lifeos_wealth_master');
    else if (filePath === 'data/life-checklist.json') {
      const raw = localStorage.getItem('lifeos_checklist_master') || localStorage.getItem('life_checklist_items');
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            contentToPush = JSON.stringify({ items: parsed }, null, 2);
          } else if (parsed && Array.isArray(parsed.items)) {
            contentToPush = JSON.stringify({ items: parsed.items }, null, 2);
          } else {
            contentToPush = raw;
          }
        } catch {
          contentToPush = raw;
        }
      }
    }
    else if (filePath === 'data/memories.json') contentToPush = localStorage.getItem('lifeos_memories_master');
    else if (filePath === 'data/challenges.json') contentToPush = localStorage.getItem('lifeos_challenges_master');
    else if (filePath === 'data/strategic-goals.json') contentToPush = localStorage.getItem('lifeos_strategic_goals_2026');
    else if (filePath === 'data/notepad.json') contentToPush = localStorage.getItem('lifeos_notepad_master');
    else if (parseDailyLogPath(filePath)) {
      contentToPush = await buildMonthlyLogJson(filePath);
    }

    if (contentToPush) {
      // Format cleanly before committing
      try {
        const parsed = JSON.parse(contentToPush);
        contentToPush = JSON.stringify(parsed, null, 2);
      } catch {
        // use as is
      }

      const res = await pushFileToGitHub(filePath, contentToPush);
      if (res.success) {
        pushedCount++;
        lastSha = res.sha || 'success';
        filesPendingSync.delete(filePath);
      } else {
        syncState.status = 'error';
        syncState.errorMessage = `Error pushing ${filePath}: ${res.error}`;
        notifyStateChange();
        return false;
      }
    } else {
      filesPendingSync.delete(filePath);
    }
  }

  syncState.pendingFiles = Array.from(filesPendingSync);
  syncState.status = isExample ? 'example_mode' : 'synced';
  syncState.lastSyncedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  syncState.lastCommitSha = lastSha;
  syncState.lastSyncMessage = isExample 
    ? `Demo mode: Verified ${pushedCount} file(s). Replace token in src/config/githubSync.ts to push live.`
    : `Synced ${pushedCount} file(s) to ${config.owner}/${config.repo} (#${lastSha})`;

  notifyStateChange();
  return true;
}

// Global browser storage interceptor
// Automatically queues sync whenever ANY lifeos master key is written to localStorage
if (typeof window !== 'undefined') {
  try {
    const origSetItem = localStorage.setItem.bind(localStorage);
    localStorage.setItem = function(key: string, value: string) {
      origSetItem(key, value);
      const targetFilePath = mapStorageKeyToFilePath(key);
      if (targetFilePath) {
        queueFileForSync(targetFilePath);
      }
    };
  } catch (err) {
    console.error('Failed to attach storage interceptor', err);
  }
}
