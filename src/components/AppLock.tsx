import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Delete, KeyRound } from 'lucide-react';
import { LockFrame } from './LockFrame';

const CORRECT_PIN = '2718';

export function AppLock({onUnlock}: {onUnlock: () => void}) {
  const [pin, setPin] = useState('');
  const [phase, setPhase] = useState<'ready'|'error'|'accepted'>('ready');
  const digits = useRef('');
  const busy = useRef(false);
  const timer = useRef<number | undefined>(undefined);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    heading.current?.focus();
    return () => window.clearTimeout(timer.current);
  }, []);
  const enter = useCallback((digit: string) => {
    if (busy.current) return;
    digits.current += digit;
    setPin(digits.current);
    setPhase('ready');
    if (digits.current.length < CORRECT_PIN.length) return;
    busy.current = true;
    const accepted = digits.current === CORRECT_PIN;
    setPhase(accepted ? 'accepted' : 'error');
    timer.current = window.setTimeout(() => {
      if (accepted) {
        sessionStorage.setItem('app_unlocked', 'true');
        onUnlock();
      } else {
        digits.current = '';
        setPin('');
        busy.current = false;
      }
    }, accepted ? 230 : 430);
  }, [onUnlock]);
  const erase = useCallback(() => {
    if (busy.current) return;
    digits.current = digits.current.slice(0,-1);
    setPin(digits.current);
  }, []);
  useEffect(() => {
    const keydown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
      if (/^[0-9]$/.test(e.key)) {e.preventDefault();enter(e.key);}
      else if (e.key === 'Backspace') {e.preventDefault();erase();}
    };
    window.addEventListener('keydown',keydown);
    return () => window.removeEventListener('keydown',keydown);
  },[enter,erase]);

  return <LockFrame><div className="lock-pane pin-pane" data-phase={phase}>
    <span className="lock-symbol">{phase === 'accepted' ? <Check/> : <KeyRound/>}</span>
    <h1 ref={heading} tabIndex={-1}>Enter your PIN</h1>
    <p role="status">{phase === 'accepted' ? 'Opening your archive…' : phase === 'error' ? 'Incorrect PIN. Try again.' : 'Use the keypad or your keyboard.'}</p>
    <div className="lock-slots" role="img" aria-label={pin.length+' of '+CORRECT_PIN.length+' digits entered'}>{Array.from({length:CORRECT_PIN.length},(_,i)=><span key={i} data-filled={i<pin.length}/>)}</div>
    <div className="lock-pad">{['1','2','3','4','5','6','7','8','9'].map(n=><button key={n} onClick={()=>enter(n)}>{n}</button>)}
      <span/><button onClick={()=>enter('0')}>0</button><button aria-label="Delete last digit" disabled={!pin.length} onClick={erase}><Delete size={21}/></button>
    </div>
  </div></LockFrame>;
}
