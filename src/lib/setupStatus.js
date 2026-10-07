// New-user setup status from the server (school mode, weekly word goal, whether setup is finished).
// One shared copy so the router gate, the sidebar and Settings never disagree.
import { useEffect, useState } from 'react';
import api from '../api/client';

let cache = null;
let inflight = null;
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn(cache));

export function refreshSetupStatus() {
  inflight = api.get('/onboarding/status')
    .then((r) => { cache = r.data; })
    .catch(() => { cache = cache || { setupComplete: true, schoolMode: null }; }) // never lock someone out because the check failed
    .finally(() => { inflight = null; emit(); });
  return inflight;
}

export function patchSetupStatus(patch) {
  cache = { ...(cache || {}), ...patch };
  emit();
}

export function useSetupStatus() {
  const [status, setStatus] = useState(cache);
  useEffect(() => {
    listeners.add(setStatus);
    if (!cache && !inflight) refreshSetupStatus();
    return () => { listeners.delete(setStatus); };
  }, []);
  return status; // null while loading
}

/** School is hidden only when the learner said they are not in school; unset keeps today's behaviour. */
export const schoolHidden = (status) => status?.schoolMode === 'none';
