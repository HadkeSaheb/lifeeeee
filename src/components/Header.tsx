import { ArchiveMark } from './ArchiveMark';
import { Bell } from 'lucide-react';
import { GitHubSyncIndicator } from './GitHubSyncIndicator';

interface HeaderProps {
  toggleMobile: () => void;
  activeTabName: string;
  activeColorClass?: string;
  onOpenSettings?: () => void;
  onOpenNotifications?: () => void;
}

export function Header({ 
  toggleMobile, 
  activeTabName, 
  activeColorClass = 'text-[var(--text-primary)]',
  onOpenSettings,
  onOpenNotifications
}: HeaderProps) {
  return (
    <header className="life-header">
      <div className="desktop-breadcrumb"><span>Workspace</span><i>/</i>{activeTabName}</div>
      <button className="mobile-wordmark" onClick={toggleMobile} aria-label="Open section menu"><ArchiveMark/>Life—OS</button>
      <div className="header-controls">
        <GitHubSyncIndicator onOpenSettings={onOpenSettings}/>
        <button className="round-control" aria-label="Notifications" onClick={onOpenNotifications}><Bell size={17}/></button>
        <button className="avatar-control" aria-label="Open settings" onClick={onOpenSettings}>A</button>
      </div>
    </header>
  );
}
