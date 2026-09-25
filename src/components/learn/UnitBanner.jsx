import { BookOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../ui/Button';

import { useLocale } from '../../contexts/LocaleContext';
export function UnitBanner({ title, description, onClickContinue, showContinue = true }) {
  const { t } = useLocale();
  const nav = useNavigate();

  return (
    <div className="flex w-full items-center justify-between rounded-xl bg-green-500 p-5 text-white">
      <div className="space-y-2.5">
        <h3 className="text-2xl font-extrabold">{title}</h3>
        <p className="text-lg font-bold opacity-95">{description}</p>
      </div>

      {showContinue && (
        <Button
          size="lg"
          variant="secondary"
          className="hidden border-2 border-b-4 active:border-b-2 xl:flex"
          onClick={onClickContinue || (() => nav('/lesson'))}
        >
          <BookOpen className="mr-2 h-5 w-5" />{t('auto.continue')}</Button>
      )}
    </div>
  );
}
