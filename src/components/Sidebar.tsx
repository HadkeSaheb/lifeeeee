import { useEffect } from 'react';
import { ArchiveMark } from './ArchiveMark';
import { 
  BookOpen, 
  CheckCircle, 
  ListTodo, 
  Book, 
  Settings, 
  ChevronLeft, 
  ChevronRight, 
  X, 
  LayoutDashboard, 
  Compass, 
  Wallet, 
  Camera,
  Brain,
  Trophy,
  StickyNote
} from 'lucide-react';

export const navItems = [
  { name: 'Dashboard', icon: LayoutDashboard, id: 'dashboard', color: 'text-blue-400', bg: 'bg-blue-400/10', indicator: 'bg-blue-400' },
  { name: 'Daily Log', icon: BookOpen, id: 'daily-log', color: 'text-green-400', bg: 'bg-green-400/10', indicator: 'bg-green-400' },
  { name: 'Habit Tracker', icon: CheckCircle, id: 'habit-tracker', color: 'text-emerald-400', bg: 'bg-emerald-400/10', indicator: 'bg-emerald-400' },
  { name: 'Challenges', icon: Trophy, id: 'challenges', color: 'text-yellow-400', bg: 'bg-yellow-400/10', indicator: 'bg-yellow-400' },
  { name: 'Planning', icon: Compass, id: 'planning', color: 'text-indigo-400', bg: 'bg-indigo-400/10', indicator: 'bg-indigo-400' },
  { name: 'Wealth', icon: Wallet, id: 'wealth', color: 'text-amber-400', bg: 'bg-amber-400/10', indicator: 'bg-amber-400' },
  { name: 'Memories', icon: Camera, id: 'memories', color: 'text-purple-400', bg: 'bg-purple-400/10', indicator: 'bg-purple-400' },
  { name: 'Life Checklist', icon: ListTodo, id: 'life-checklist', color: 'text-cyan-400', bg: 'bg-cyan-400/10', indicator: 'bg-cyan-400' },
  { name: 'Rulebook', icon: Book, id: 'rulebook', color: 'text-orange-400', bg: 'bg-orange-400/10', indicator: 'bg-orange-400' },
  { name: 'Knowledge Vault', icon: Brain, id: 'knowledge-vault', color: 'text-rose-400', bg: 'bg-rose-400/10', indicator: 'bg-rose-400' },
  { name: 'Notepad', icon: StickyNote, id: 'notepad', color: 'text-amber-300', bg: 'bg-amber-300/10', indicator: 'bg-amber-300' },
];

interface SidebarProps {
  isCollapsed: boolean;
  setIsCollapsed: (val: boolean) => void;
  isMobileOpen: boolean;
  setIsMobileOpen: (val: boolean) => void;
  activeTab: string;
  setActiveTab: (val: string) => void;
  onSettingsClick?: () => void;
}

export function Sidebar({ 
  isCollapsed, 
  setIsCollapsed, 
  isMobileOpen, 
  setIsMobileOpen,
  activeTab,
  setActiveTab,
  onSettingsClick
}: SidebarProps) {
  
  useEffect(() => {
    if (!isMobileOpen) return;
    const close = (event: KeyboardEvent) => { if (event.key === 'Escape') setIsMobileOpen(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [isMobileOpen, setIsMobileOpen]);

  function links(compact: boolean, mobile = false) {
    return <>
      <div className="rail-head"><ArchiveMark/>{!compact && <b>Life—OS</b>}
        {mobile && <button className="round-control" onClick={() => setIsMobileOpen(false)} aria-label="Close menu"><X size={19}/></button>}
      </div>
      <nav className="rail-links" aria-label="Life-OS sections">
        {navItems.map((item, index) => <div key={item.id}>
          {(index === 0 || index === 5) && <div className="rail-group">{!compact && (index === 0 ? 'Workspace' : 'Collections')}</div>}
          <button className="rail-item" title={item.name} aria-label={item.name} aria-current={activeTab === item.id ? 'page' : undefined}
            onClick={() => {setActiveTab(item.id); setIsMobileOpen(false);}}>
            <item.icon size={19}/>{!compact && <span>{item.name}</span>}
          </button>
        </div>)}
      </nav>
      <div className="rail-foot"><button className="rail-item" aria-label="Settings" title="Settings" onClick={() => {setIsMobileOpen(false); onSettingsClick?.();}}><Settings size={19}/>{!compact && 'Settings'}</button>
      {!mobile && <button className="rail-item" aria-label={compact ? 'Expand sidebar' : 'Collapse sidebar'} onClick={() => setIsCollapsed(!compact)}>{compact ? <ChevronRight size={18}/> : <><ChevronLeft size={18}/>Collapse</>}</button>}</div>
    </>;
  }

  return <>
    <aside className={'life-rail' + (isCollapsed ? ' compact' : '')}>{links(isCollapsed)}</aside>
    {isMobileOpen && <div className="rail-overlay"><button aria-label="Dismiss menu" className="rail-scrim" onClick={() => setIsMobileOpen(false)}/><aside className="rail-drawer">{links(false, true)}</aside></div>}
  </>;
}
