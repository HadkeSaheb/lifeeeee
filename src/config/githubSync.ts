/**
 * Life-OS GitHub Automatic Synchronization Configuration
 * 
 * Instructions:
 * 1. Generate a GitHub Personal Access Token (Fine-grained or Classic with `repo` scope).
 *    Link: https://github.com/settings/tokens?type=beta
 *    Repository Permissions: "Contents" -> Read and write.
 * 2. Replace the example token below with your real GitHub PAT.
 * 3. You can also update or override these credentials anytime inside the Settings modal.
 */

export interface GitHubConfig {
  token: string;
  owner: string;
  repo: string;
  branch: string;
  autoSyncEnabled: boolean;
  syncDebounceMs: number;
}

export const GITHUB_CONFIG: GitHubConfig = {
  // ⬇️ REPLACE THIS EXAMPLE TOKEN WITH YOUR REAL GITHUB PERSONAL ACCESS TOKEN (PAT)
  token: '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',
  
  // Your GitHub account username
  owner: 'atharvahadke',
  
  // Your GitHub repository name
  repo: 'LifeOSV3.0',
  
  // Target git branch (usually 'main' or 'master')
  branch: 'main',
  
  // Automatically push to GitHub after making changes in Life-OS
  autoSyncEnabled: true,
  
  // Wait 4 seconds after your last change before committing (batches rapid clicks)
  syncDebounceMs: 4000,
};
