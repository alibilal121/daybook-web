import { Link } from 'react-router-dom';
import { Crown } from 'lucide-react';
import { useLocale } from '../../contexts/LocaleContext';
export default function MockExamProNotice() {
  const { t } = useLocale();
  return <section className="mx-auto my-12 max-w-lg rounded-2xl border border-zinc-200 bg-white p-6 text-center dark:border-zinc-700 dark:bg-zinc-900">
    <Crown aria-hidden="true" className="mx-auto mb-4 text-amber-500" size={36}/>
    <h1 className="text-xl font-bold">{t('school.mockPro.title')}</h1>
    <p className="mt-3 text-sm text-zinc-500">{t('school.mockPro.description')}</p>
    <div className="mt-6 flex flex-wrap justify-center gap-3">
      <Link to="/pro" className="rounded-xl bg-emerald-600 px-5 py-3 font-bold text-white">{t('school.mockPro.upgrade')}</Link>
      <Link to="/school/exam-history" className="rounded-xl border border-zinc-300 px-5 py-3">{t('school.mockPro.history')}</Link>
    </div>
  </section>;
}
