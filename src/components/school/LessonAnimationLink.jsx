import {useParams} from 'react-router-dom';
import {Play} from 'lucide-react';
import links from '../../lib/lessonAnimationLinks.json';
export default function LessonAnimationLink({isAr}){
 const params=useParams();const id=params.lessonId||params.id;
 const href=links[id];if(!href)return null;
 return <a href={href} target="_blank" rel="noopener noreferrer" className="mx-auto flex w-full max-w-7xl items-center justify-center gap-2 border-t border-line bg-surface px-4 py-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-raised focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600" aria-label={isAr?'شاهد الشرح المتحرك — يفتح في نافذة جديدة':'Watch animated explanation — opens a new window'}><Play aria-hidden="true" className="h-4 w-4"/>{isAr?'شاهد الشرح المتحرك':'Watch animated explanation'}</a>;
}
