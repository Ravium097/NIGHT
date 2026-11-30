export type UpdateState = 'idle' | 'checking' | 'available' | 'current' | 'offline' | 'error' | 'unsupported' | 'applying';
export function waitForInstall(worker: ServiceWorker, timeout = 30000): Promise<void> {
  return new Promise((resolve, reject) => {
    const finish = (error?: Error) => { clearTimeout(timer); worker.removeEventListener('statechange', changed); error ? reject(error) : resolve(); };
    const changed = () => { if (worker.state === 'installed' || worker.state === 'activated') finish(); else if (worker.state === 'redundant') finish(new Error('Update installation failed.')); };
    const timer = setTimeout(() => finish(new Error('Update installation timed out.')), timeout);
    worker.addEventListener('statechange', changed); changed();
  });
}
export async function checkForUpdate(registration: ServiceWorkerRegistration, online = navigator.onLine): Promise<UpdateState> {
  if (registration.waiting) return 'available';
  if (!online) return 'offline';
  try {
    await registration.update();
    if (registration.installing) await waitForInstall(registration.installing);
    return registration.waiting ? 'available' : 'current';
  } catch { return 'error'; }
}
export async function activateUpdate(registration: ServiceWorkerRegistration, container: ServiceWorkerContainer, save: () => Promise<unknown>, reload: () => void, timeout = 15000): Promise<void> {
  const worker = registration.waiting;
  if (!worker) throw new Error('No downloaded update is ready. Check again.');
  await save();
  return new Promise((resolve, reject) => {
    const cleanup = () => { clearTimeout(timer); container.removeEventListener('controllerchange', changed); };
    const changed = () => { if (container.controller !== worker) return; cleanup(); reload(); resolve(); };
    const timer = setTimeout(() => { cleanup(); reject(new Error('Update could not activate. Close and reopen NIGHT.')); }, timeout);
    container.addEventListener('controllerchange', changed);
    try { worker.postMessage({ type: 'SKIP_WAITING' }); } catch (error) { cleanup(); reject(error); }
  });
}
