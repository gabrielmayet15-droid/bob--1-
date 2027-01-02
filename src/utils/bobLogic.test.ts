import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeEyeTargetOffset,
  deriveChatTitle,
  formatFileSize,
  isChristmasSeason,
  isEasterSeason,
  isHalloweenSeason,
  isSleepyAfterIdle,
  isSummerSeason,
  isThemeAdminEmail,
  isWinterSeason,
  resolveActiveThemes,
  safeParseSessions,
  sanitizeExternalUrl,
  WHY_BOB_REASONS,
} from './bobLogic';

test('computeEyeTargetOffset looks down when listening and tracks pointer smoothly', () => {
  const rect = { left: 100, top: 100, width: 200, height: 200 };
  assert.deepEqual(computeEyeTargetOffset(rect, { x: 0, y: 0 }, true), { x: 0, y: 6.8 });
  assert.deepEqual(computeEyeTargetOffset(rect, null, false), { x: 0, y: 0 });
  const right = computeEyeTargetOffset(rect, { x: 9999, y: 200 }, false, 10, 8);
  assert.equal(right.x, 10);
  assert.equal(right.y, 0);
});

test('isSleepyAfterIdle switches after 2 minutes of inactivity', () => {
  assert.equal(isSleepyAfterIdle(0, 119_999), false);
  assert.equal(isSleepyAfterIdle(0, 120_000), true);
});

test('deriveChatTitle trims cleanly on word boundaries', () => {
  assert.equal(deriveChatTitle('   '), 'New chat');
  assert.equal(deriveChatTitle('Short title'), 'Short title');
  const long = deriveChatTitle('Please explain how sourdough fermentation works in ten seconds');
  assert.ok(long.endsWith('…'));
  assert.ok(long.length <= 43);
});

test('safeParseSessions discards malformed entries and strips unsafe URLs', () => {
  assert.deepEqual(safeParseSessions('not json'), []);
  const sessions = safeParseSessions(
    JSON.stringify([
      {
        id: 'c1',
        title: 'Weather',
        createdAt: 1,
        updatedAt: 5,
        messages: [
          {
            id: 'm1',
            role: 'assistant',
            text: 'Yes, rain later.',
            createdAt: 2,
            sources: [
              { title: 'Good', url: 'https://example.com' },
              { title: 'Bad', url: 'javascript:alert(1)' },
            ],
          },
        ],
      },
      { id: 'c2', title: 'Newer', createdAt: 10, updatedAt: 20, messages: [] },
      { bogus: true },
    ]),
  );
  assert.equal(sessions.length, 2);
  assert.equal(sessions[0].id, 'c2');
  assert.equal(sessions[1].messages[0].sources?.length, 1);
});

test('formatFileSize and sanitizeExternalUrl handle edge cases', () => {
  assert.equal(formatFileSize(512), '512 B');
  assert.equal(formatFileSize(2048), '2 KB');
  assert.equal(formatFileSize(1_572_864), '1.5 MB');
  assert.equal(formatFileSize(5 * 1024 * 1024 * 1024), '5.00 GB');
  assert.equal(sanitizeExternalUrl('javascript:void(0)'), null);
  assert.equal(sanitizeExternalUrl('https://bob.example/'), 'https://bob.example/');
});

test('WHY_BOB_REASONS contains exactly 40 reasons ending with IT\'S JUST BOB', () => {
  assert.equal(WHY_BOB_REASONS.length, 40);
  assert.equal(WHY_BOB_REASONS[39], "IT'S JUST BOB");
});

test('isWinterSeason is active from December 1 through January 20 inclusive', () => {
  assert.equal(isWinterSeason(new Date(2026, 10, 30, 23, 59)), false); // Nov 30
  assert.equal(isWinterSeason(new Date(2026, 11, 1, 0, 0)), true); // Dec 1
  assert.equal(isWinterSeason(new Date(2026, 11, 25, 12, 0)), true); // Dec 25
  assert.equal(isWinterSeason(new Date(2026, 11, 31, 23, 59)), true); // Dec 31
  assert.equal(isWinterSeason(new Date(2027, 0, 1, 12, 0)), true); // Jan 1
  assert.equal(isWinterSeason(new Date(2027, 0, 20, 23, 59)), true); // Jan 20
  assert.equal(isWinterSeason(new Date(2027, 0, 21, 0, 0)), false); // Jan 21
  assert.equal(isWinterSeason(new Date(2027, 6, 15, 12, 0)), false); // Jul 15
});

test('isChristmasSeason is active from December 20 through December 31 inclusive', () => {
  assert.equal(isChristmasSeason(new Date(2026, 11, 19, 23, 59)), false); // Dec 19
  assert.equal(isChristmasSeason(new Date(2026, 11, 20, 0, 0)), true); // Dec 20
  assert.equal(isChristmasSeason(new Date(2026, 11, 25, 12, 0)), true); // Dec 25
  assert.equal(isChristmasSeason(new Date(2026, 11, 31, 23, 59)), true); // Dec 31
  assert.equal(isChristmasSeason(new Date(2027, 0, 1, 12, 0)), false); // Jan 1
  assert.equal(isChristmasSeason(new Date(2027, 0, 15, 12, 0)), false); // Jan 15
});

test('isEasterSeason is active throughout April', () => {
  assert.equal(isEasterSeason(new Date(2027, 2, 31, 23, 59)), false); // Mar 31
  assert.equal(isEasterSeason(new Date(2027, 3, 1, 0, 0)), true); // Apr 1
  assert.equal(isEasterSeason(new Date(2027, 3, 15, 12, 0)), true); // Apr 15
  assert.equal(isEasterSeason(new Date(2027, 3, 30, 23, 59)), true); // Apr 30
  assert.equal(isEasterSeason(new Date(2027, 4, 1, 0, 0)), false); // May 1
});

test('isSummerSeason is active from June 21 through September 22 inclusive', () => {
  assert.equal(isSummerSeason(new Date(2027, 5, 20, 23, 59)), false); // Jun 20
  assert.equal(isSummerSeason(new Date(2027, 5, 21, 0, 0)), true); // Jun 21
  assert.equal(isSummerSeason(new Date(2027, 6, 15, 12, 0)), true); // Jul 15
  assert.equal(isSummerSeason(new Date(2027, 7, 10, 12, 0)), true); // Aug 10
  assert.equal(isSummerSeason(new Date(2027, 8, 22, 23, 59)), true); // Sep 22
  assert.equal(isSummerSeason(new Date(2027, 8, 23, 0, 0)), false); // Sep 23
});

test('isHalloweenSeason is active from October 20 through November 10 inclusive', () => {
  assert.equal(isHalloweenSeason(new Date(2027, 9, 19, 23, 59)), false); // Oct 19
  assert.equal(isHalloweenSeason(new Date(2027, 9, 20, 0, 0)), true); // Oct 20
  assert.equal(isHalloweenSeason(new Date(2027, 9, 31, 18, 0)), true); // Oct 31
  assert.equal(isHalloweenSeason(new Date(2027, 10, 1, 12, 0)), true); // Nov 1
  assert.equal(isHalloweenSeason(new Date(2027, 10, 10, 23, 59)), true); // Nov 10
  assert.equal(isHalloweenSeason(new Date(2027, 10, 11, 0, 0)), false); // Nov 11
});

test('isThemeAdminEmail matches devg.course.ai@gmail.com case-insensitively', () => {
  assert.equal(isThemeAdminEmail('devg.course.ai@gmail.com'), true);
  assert.equal(isThemeAdminEmail('  DEVG.COURSE.AI@gmail.com '), true);
  assert.equal(isThemeAdminEmail('other@gmail.com'), false);
  assert.equal(isThemeAdminEmail(null), false);
  assert.equal(isThemeAdminEmail(undefined), false);
});

test('resolveActiveThemes respects explicit overrides and falls back to calendar in auto mode', () => {
  const summerDate = new Date(2027, 6, 15, 12, 0);
  assert.deepEqual(resolveActiveThemes('auto', summerDate), {
    isWinter: false,
    isChristmas: false,
    isEaster: false,
    isSummer: true,
    isHalloween: false,
  });
  assert.deepEqual(resolveActiveThemes('default', summerDate), {
    isWinter: false,
    isChristmas: false,
    isEaster: false,
    isSummer: false,
    isHalloween: false,
  });
  assert.deepEqual(resolveActiveThemes('christmas', summerDate), {
    isWinter: true,
    isChristmas: true,
    isEaster: false,
    isSummer: false,
    isHalloween: false,
  });
  assert.deepEqual(resolveActiveThemes('halloween', summerDate), {
    isWinter: false,
    isChristmas: false,
    isEaster: false,
    isSummer: false,
    isHalloween: true,
  });
});
