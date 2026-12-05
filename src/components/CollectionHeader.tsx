import { useRef, type ReactNode } from 'react';
import { Check, ChevronDown, Copy, FileCode, Github, Plus, RefreshCw } from 'lucide-react';
import './collections.css';

interface HeaderProps {
  title: string;
  subtitle: string;
  action: string;
  onAdd: () => void;
  file: string;
  copied: boolean;
  onCopy: () => void;
  onSync: () => void;
  onRoll?: () => void;
  children: ReactNode;
}

export function CollectionHeader({title, subtitle, action, onAdd, file, copied, onCopy, onSync, onRoll, children}: HeaderProps) {
  const menu = useRef<HTMLDetailsElement>(null);
  const closeMenu = () => { if (menu.current) menu.current.open = false; };
  return (
    <header className="collection-head">
      <div className="collection-intro">
        <h1>{title}</h1>
        <p>{subtitle}</p>
        <div className="collection-actions">
          <button type="button" className="collection-add" onClick={onAdd}><Plus size={17}/>{action}</button>
          <details ref={menu} className="collection-tools" onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) closeMenu(); }} onKeyDown={e => { if (e.key === 'Escape') { closeMenu(); menu.current?.querySelector('summary')?.focus(); } }}>
            <summary>Data tools <ChevronDown size={14}/></summary>
            <div className="collection-menu">
              <button type="button" onClick={onCopy}>{copied ? <Check/> : <Copy/>}{copied ? 'Copied' : 'Copy JSON'}</button>
              <button type="button" onClick={() => { closeMenu(); onSync(); }}><FileCode/>Sync &amp; backup</button>
              {onRoll && <button type="button" onClick={() => {closeMenu(); onRoll();}}><RefreshCw/>Generate 6M JSON</button>}
              <a href={`https://github.com/atharvahadke/LifeOS-atharva/blob/main/data/${file}.json`} target="_blank" rel="noreferrer" onClick={closeMenu}><Github/>Open source file</a>
            </div>
          </details>
        </div>
      </div>
      {children}
    </header>
  );
}
