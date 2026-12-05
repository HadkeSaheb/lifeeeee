import type { ReactNode } from 'react';
import { LockKeyhole } from 'lucide-react';
import { ArchiveMark } from './ArchiveMark';
import './lock-room.css';

export function LockFrame({children,onAccess}: {children: ReactNode; onAccess?: () => void}) {
  const brand = <><ArchiveMark/><span>Life—OS</span></>;
  return <main className="lock-room"><header className="lock-mast">
    {onAccess ? <button className="lock-brand" aria-label="Secure Access" onClick={onAccess}>{brand}</button> : <div className="lock-brand">{brand}</div>}
    <span className="lock-state"><LockKeyhole size={14}/>Locked</span>
  </header><div className="lock-center"><section className="lock-pass">
    <aside className="lock-landscape"><span>Personal archive</span><h2>Atharva’s<br/>Life—OS.</h2></aside>
    {children}
  </section></div></main>;
}
