import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '../ui/Button';

export function Header({ title }) {
  return (
    <div className="sticky top-0 z-30 mb-5 flex items-center justify-between border-b-2 border-line bg-surface pb-3 pt-3">
      <Link to="/learn">
        <Button size="sm" variant="ghost">
          <ArrowLeft className="h-5 w-5 stroke-2 text-slate" />
        </Button>
      </Link>

      <h1 className="text-lg font-extrabold text-ink">{title}</h1>
      <div className="w-9" aria-hidden />
    </div>
  );
}
