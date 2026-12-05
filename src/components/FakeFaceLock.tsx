import { useEffect, useRef, useState } from 'react';
import { CameraOff, ScanFace } from 'lucide-react';
import { LockFrame } from './LockFrame';

export function FakeFaceLock({onBypass}: {onBypass: () => void}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [phase, setPhase] = useState<'starting'|'preview'|'ended'|'unavailable'>('starting');
  useEffect(() => {
    let active = true;
    let stream: MediaStream | undefined;
    const stop = () => { active = false; stream?.getTracks().forEach(track => track.stop()); };
    const timeout = window.setTimeout(() => {stop(); setPhase('ended');}, 4500);
    async function openCamera() {
      try {
        const camera = await navigator.mediaDevices.getUserMedia({video:{facingMode:'user'},audio:false});
        if (!active) {camera.getTracks().forEach(track => track.stop()); return;}
        stream = camera;
        if (videoRef.current) videoRef.current.srcObject = camera;
        setPhase('preview');
      } catch {
        if (active) {window.clearTimeout(timeout);setPhase('unavailable');}
      }
    }
    void openCamera();
    return () => {stop(); window.clearTimeout(timeout);};
  }, []);
  const ended = phase === 'ended' || phase === 'unavailable';
  return <LockFrame onAccess={onBypass}><div className="lock-pane scan-pane">
    <div className="scan-window" data-live={phase === 'preview'}>
      <video ref={videoRef} autoPlay muted playsInline aria-label="Front camera preview" hidden={phase !== 'preview'}/>
      {phase !== 'preview' && (phase === 'unavailable' ? <CameraOff size={42}/> : <ScanFace size={52}/>)}
      <i/><i/><i/><i/>
    </div>
    <h1>Archive locked</h1>
    <p role="status">{phase === 'starting' ? 'Opening camera…' : phase === 'preview' ? 'Camera preview active' : phase === 'unavailable' ? 'Camera unavailable' : 'Camera preview ended'}</p>
    {ended && <small>Manual entry required.</small>}
  </div></LockFrame>;
}
