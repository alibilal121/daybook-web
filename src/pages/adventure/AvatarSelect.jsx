// AvatarSelect.jsx — retired.
// Picking a character happens inline on /adventure/avatar.
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function AvatarSelect() {
  const nav = useNavigate();
  useEffect(() => {
    nav('/adventure/avatar', { replace: true });
  }, [nav]);
  return null;
}
