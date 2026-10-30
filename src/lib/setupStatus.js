// New-user setup status from the server (school mode, weekly word goal, whether setup is finished).
// One shared copy so the router gate, the sidebar and Settings never disagree.
import { useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from '../contexts/AuthContext';

let cache = null;
let inflight = null;
let cachedToken = null;
let requestVersion = 0;
const listeners = new Set();
const emit = () => listeners.forEach((fn) => fn(cache));

export function refreshSetupStatus() {
  const token = localStorage.getItem('token');
  if (token !== cachedToken) {
    cachedToken = token;
    cache = null;
  }
  const generation = ++requestVersion;
  inflight = api.get('/onboarding/status')
    .then((r) => {
      if (generation === requestVersion && cachedToken === token) cache = r.data;
    })
    .catch(() => {
      // A network error is not proof that onboarding is incomplete.
      if (generation === requestVersion && cachedToken === token) {
        cache = cache || { setupComplete: true, schoolMode: null };
      }
    })
    .finally(() => {
      if (generation === requestVersion) {
        inflight = null;
        emit();
      }
    });
  return inflight;
}

export function patchSetupStatus(patch) {
  cache = { ...(cache || {}), ...patch };
  emit();
}

export function useSetupStatus() {
  const { token } = useAuth();
  const [status, setStatus] = useState(() =>
    token && token === cachedToken ? cache : null
  );
  useEffect(() => {
    if (token !== cachedToken) {
      requestVersion++; // Ignore in-flight results belonging to old accounts.
      cachedToken = token;
      cache = null;
      inflight = null;
      emit();
    }
    if (!token) {
      setStatus(null);
      return;
    }
    listeners.add(setStatus);
    setStatus(cache);
    if (!cache && !inflight) refreshSetupStatus();
    return () => { listeners.delete(setStatus); };
  }, [token]);
  return status;
}

/** School is hidden only when the learner said they are not in school; unset keeps today's behaviour. */
export const schoolHidden = (status) => status?.schoolMode === 'none';
