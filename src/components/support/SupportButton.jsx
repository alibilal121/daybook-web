import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../api/client';

let infoCache = null;
const OPEN_EVENT = 'erydu:open-support';

/** Opens the support panel from anywhere (the side menu "Support" item). */
export function openSupport() { window.dispatchEvent(new Event(OPEN_EVENT)); }

/** Support settings from the server (cached); `enabled` is false until the owner turns Support on. */
export function useSupportInfo() {
  const [info, setInfo] = useState(infoCache);
  useEffect(() => {
    if (infoCache) return;
    api.get('/support/info').then((r) => { infoCache = r.data; setInfo(r.data); }).catch(() => {});
  }, []);
  return info;
}

/** Listens for openSupport() and goes to the Support screen. Renders nothing itself. */
export default function SupportButton() {
  const nav = useNavigate();
  useEffect(() => {
    const go = () => nav('/support');
    window.addEventListener(OPEN_EVENT, go);
    return () => window.removeEventListener(OPEN_EVENT, go);
  }, [nav]);
  return null;
}
