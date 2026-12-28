import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeEyeTargetOffset,
  deriveChatTitle,
  formatFileSize,
  isSleepyAfterIdle,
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
  assert.equal(sanitizeExternalUrl('javascript:void(0)'), null);
  assert.equal(sanitizeExternalUrl('https://bob.example/'), 'https://bob.example/');
});

test('WHY_BOB_REASONS contains exactly 40 reasons ending with IT\'S JUST BOB', () => {
  assert.equal(WHY_BOB_REASONS.length, 40);
  assert.equal(WHY_BOB_REASONS[39], "IT'S JUST BOB");
});
