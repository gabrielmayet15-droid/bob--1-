import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatRelativeTime,
  getTranslations,
  LANGUAGE_OPTIONS,
  TRANSLATIONS,
} from './i18n.ts';
import type { SiteLanguage } from '../types.ts';

const EXPECTED_LANGUAGES: SiteLanguage[] = ['en', 'fr', 'it', 'es', 'zh', 'ja'];
const EXPECTED_VIDEO_IDS = [
  'trailer-1',
  'trailer-2',
  'trailer-3',
  'trailer-4',
  'trailer-5',
  'story-1',
  'story-2',
  'story-3',
  'story-4',
  'story-5',
  'real-story-1',
];

test('LANGUAGE_OPTIONS exposes English plus French, Italian, Spanish, Chinese, and Japanese', () => {
  const codes = LANGUAGE_OPTIONS.map((opt) => opt.code);
  assert.deepEqual(codes, EXPECTED_LANGUAGES);
});

test('all supported languages have complete translations, 4 chips, 4 trailer sections, 11 videos, and 40 reasons', () => {
  for (const lang of EXPECTED_LANGUAGES) {
    const t = TRANSLATIONS[lang];
    assert.ok(t, `Missing translation bundle for ${lang}`);
    assert.ok(t.landing.headline.trim().length > 0);
    assert.ok(t.landing.subtitle.trim().length > 0);
    assert.equal(t.landing.suggestionChips.length, 4);
    assert.ok(t.whyBob.reusedBLabel.trim().length > 0);
    assert.ok(t.whyBob.liveSearchUnavailableLabel.trim().length > 0);
    assert.ok(t.whyBob.liveSearchUnavailableQuote.trim().length > 0);
    assert.equal(t.whyBob.trailerSections.length, 4);
    assert.equal(t.whyBob.reasons.length, 40);

    for (const videoId of EXPECTED_VIDEO_IDS) {
      const video = t.whyBob.videos[videoId];
      assert.ok(video, `Missing video ${videoId} for ${lang}`);
      assert.ok(video.badge.trim().length > 0);
      assert.ok(video.title.trim().length > 0);
      assert.ok(video.subtitle.trim().length > 0);
    }

    assert.equal(getTranslations(lang), t);
  }
});

test('formatRelativeTime returns localized strings for recent timestamps', () => {
  const now = Date.now();
  assert.equal(formatRelativeTime(now - 10_000, 'fr'), 'À l’instant');
  assert.equal(formatRelativeTime(now - 10_000, 'it'), 'Proprio ora');
  assert.equal(formatRelativeTime(now - 10_000, 'es'), 'Ahora mismo');
  assert.equal(formatRelativeTime(now - 10_000, 'zh'), '刚刚');
  assert.equal(formatRelativeTime(now - 10_000, 'ja'), 'たった今');
});
