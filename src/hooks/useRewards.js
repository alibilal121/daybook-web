// src/hooks/useRewards.js
// ─────────────────────────────────────────────────────────────
// Loads the unified rewards config once per session.
// Every user-facing XP/gem preview reads from here so the app
// always shows the same numbers the backend awards.
// ─────────────────────────────────────────────────────────────
import { useState, useEffect } from 'react';
import api from '../api/client';

let CACHE = null;
let FETCH_PROMISE = null;

async function fetchRewards() {
  if (CACHE) return CACHE;
  if (!FETCH_PROMISE) {
    FETCH_PROMISE = api.get('/rewards/config')
      .then((r) => r.data || {})
      .catch(() => ({}))
      .then((d) => {
        CACHE = d;
        return d;
      });
  }
  return FETCH_PROMISE;
}

export function useRewards() {
  const [rewards, setRewards] = useState(CACHE || {});

  useEffect(() => {
    if (CACHE) { setRewards(CACHE); return; }
    fetchRewards().then(setRewards);
  }, []);

  const get = (key, fallback = 0) => {
    if (!rewards || typeof rewards !== 'object') return fallback;
    const v = rewards[key];
    return v == null ? fallback : v;
  };

  return { raw: rewards, get, loaded: !!CACHE };
}

// Non-hook accessor for callbacks / non-component code.
export async function getRewardsConfig() {
  return fetchRewards();
}

export function getRewardSync(key, fallback = 0) {
  if (!CACHE) return fallback;
  const v = CACHE[key];
  return v == null ? fallback : v;
}
