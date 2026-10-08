import { createContext, useContext } from 'react';

const Ctx = createContext(null);

export function PushProvider({ children }) {
  // TEMPORARILY DISABLED — was crashing login flow
  // Will re-enable after login is confirmed working.
  return <Ctx.Provider value={{ token: null, status: 'disabled', register: () => {} }}>{children}</Ctx.Provider>;
}

export const usePush = () => useContext(Ctx) || { token: null, status: 'disabled', register: () => {} };
