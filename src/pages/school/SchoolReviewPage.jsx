import BookMistakes from '../../components/school/BookMistakes';
import { useSetPageTitle } from '../../contexts/PageTitleContext';
import { useSchoolText } from './schoolText';
import ReviewQueue from './ReviewQueue';

// School review lives under School (not inside the language Review hub).
export default function SchoolReviewPage() {
  const { q } = useSchoolText();
  useSetPageTitle({ title: q('rvTitle'), backTo: '/school' });
  return (
    <div className="h-full overflow-y-auto bg-paper text-ink">
      <BookMistakes />
      <ReviewQueue />
    </div>
  );
}
