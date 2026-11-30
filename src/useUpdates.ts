import {useEffect, useRef, useState} from 'react';
import {activateUpdate, checkForUpdate, type UpdateState} from './updates';
export function useUpdates() {
  const [state, setState] = useState<UpdateState>('idle');
  const [error, setError] = useState('');
  const registration = useRef<ServiceWorkerRegistration | null>(null);
  const busy = useRef(false);
  useEffect(() => {
    if (!('serviceWorker' in navigator)) { setState('unsupported'); return; }
    let stopped = false;
    const workers = new Set<ServiceWorker>();
    const changed = () => { if (!stopped && registration.current?.waiting && !busy.current) setState('available'); };
    const found = () => { const worker = registration.current?.installing; if (worker && !workers.has(worker)) { workers.add(worker); worker.addEventListener('statechange', changed); } changed(); };
    navigator.serviceWorker.register('/sw.js', {updateViaCache:'none'}).then(r => {
      if (stopped) return;
      registration.current = r;
      r.addEventListener('updatefound', found); found();
    }).catch(() => { if (!stopped) setState('error'); });
    return () => { stopped = true; registration.current?.removeEventListener('updatefound', found); workers.forEach(w => w.removeEventListener('statechange', changed)); };
  }, []);
  async function check() {
    if (busy.current || state === 'unsupported') return;
    busy.current = true; setState('checking'); setError('');
    try {
      const r = registration.current || await navigator.serviceWorker.register('/sw.js', {updateViaCache:'none'});
      registration.current = r;
      setState(await checkForUpdate(r));
    } catch { setState(navigator.onLine ? 'error' : 'offline'); }
    finally { busy.current = false; }
  }
  async function apply(save: () => Promise<unknown>) {
    if (busy.current || !registration.current) return;
    busy.current = true; setState('applying'); setError('');
    try { await activateUpdate(registration.current, navigator.serviceWorker, save, () => location.reload()); }
    catch (e) { setError(e instanceof Error ? e.message : 'Could not update.'); setState(registration.current.waiting ? 'available' : 'error'); }
    finally { busy.current = false; }
  }
  return {state, error, check, apply};
}
