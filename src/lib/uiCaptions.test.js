import test from 'node:test';
import assert from 'node:assert/strict';
import { uiText } from './uiText.js';

test('dynamic wager, notification and activity captions translate without changing lesson titles', () => {
  assert.equal(uiText('Bet 50 gems — win 100', 'ar'), 'راهن بـ 50 جوهرة واربح 100');
  assert.equal(uiText('Earned 20 XP', 'ar'), 'حصل على 20 نقطة خبرة');
  assert.equal(uiText('Completed "Hello and Goodbye"', 'ar'), 'أكمل «Hello and Goodbye»');
  assert.equal(uiText('Notifications (28 unread)', 'ar'), 'الإشعارات (28 غير مقروءة)');
  assert.equal(uiText('Bet 50 gems — win 100', 'en'), 'Bet 50 gems — win 100');
  assert.equal(uiText(undefined, 'ar'), undefined);
});
