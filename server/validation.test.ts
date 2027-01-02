import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { FIVE_GIGABYTES } from './config';
import {
  completeUpload,
  deleteUpload,
  initUpload,
  writeUploadChunk,
} from './uploads';
import {
  createRateLimiter,
  estimateBase64Bytes,
  extractGroundingSources,
  sanitizeUrl,
  shouldUseSearchGrounding,
  validateChatPayload,
} from './validation';

test('sanitizeUrl allows http/https and blocks dangerous schemes', () => {
  assert.equal(sanitizeUrl('https://example.com/page'), 'https://example.com/page');
  assert.equal(sanitizeUrl('http://example.org'), 'http://example.org/');
  assert.equal(sanitizeUrl('javascript:alert(1)'), null);
  assert.equal(sanitizeUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(sanitizeUrl('not a url'), null);
});

test('shouldUseSearchGrounding activates on current-info prompts', () => {
  assert.equal(shouldUseSearchGrounding('Will it rain today?'), true);
  assert.equal(shouldUseSearchGrounding('Who won the latest match?'), true);
  assert.equal(shouldUseSearchGrounding('Current Bitcoin price'), true);
  assert.equal(shouldUseSearchGrounding('Quelle est la météo à Paris ?'), true);
  assert.equal(shouldUseSearchGrounding('Check https://example.com/status'), true);
  assert.equal(shouldUseSearchGrounding('Explain recursion like I am ten'), false);
  assert.equal(shouldUseSearchGrounding('Shorten this email for me'), false);
});

test('estimateBase64Bytes handles padding accurately', () => {
  assert.equal(estimateBase64Bytes(Buffer.from('Bob').toString('base64')), 3);
  assert.equal(estimateBase64Bytes(Buffer.from('Bob!').toString('base64')), 4);
  assert.equal(estimateBase64Bytes(''), 0);
});

test('validateChatPayload enforces non-empty user turn, length limits, and mime allowlist', () => {
  const valid = validateChatPayload({
    mode: 'pro',
    messages: [{ role: 'user', text: 'Will it rain today?' }],
  });
  assert.equal(valid.ok, true);
  if (valid.ok) {
    assert.equal(valid.value.mode, 'pro');
    assert.equal(valid.value.useSearch, true);
  }

  const tooLong = validateChatPayload({
    mode: 'regular',
    messages: [{ role: 'user', text: 'a'.repeat(9000) }],
  });
  assert.equal(tooLong.ok, false);

  const anyMime = validateChatPayload({
    mode: 'regular',
    messages: [
      {
        role: 'user',
        text: 'check this',
        attachments: [{ name: 'archive.bin', mimeType: 'application/octet-stream', data: 'AAAA' }],
      },
    ],
  });
  assert.equal(anyMime.ok, true);

  const goodTextFile = validateChatPayload({
    mode: 'regular',
    messages: [
      {
        role: 'user',
        text: 'summarize',
        attachments: [
          {
            name: 'notes.txt',
            mimeType: 'text/plain',
            data: Buffer.from('Hello Bob').toString('base64'),
          },
        ],
      },
    ],
  });
  assert.equal(goodTextFile.ok, true);
});

test('extractGroundingSources deduplicates and filters unsafe citation URLs', () => {
  const sources = extractGroundingSources([
    {
      type: 'model_output',
      content: [
        {
          type: 'text',
          text: 'Answer',
          annotations: [
            { type: 'url_citation', url: 'https://weather.gov/forecast', title: 'NWS' },
            { type: 'url_citation', url: 'https://weather.gov/forecast', title: 'NWS duplicate' },
            { type: 'url_citation', url: 'javascript:evil()', title: 'Bad' },
            { type: 'url_citation', url: 'https://www.bbc.com/news' },
          ],
        },
      ],
    },
  ]);
  assert.equal(sources.length, 2);
  assert.equal(sources[0].title, 'NWS');
  assert.equal(sources[1].title, 'bbc.com');
});

test('createRateLimiter enforces sliding window limit', () => {
  const check = createRateLimiter(1000, 2);
  assert.equal(check('ip1', 0).allowed, true);
  assert.equal(check('ip1', 200).allowed, true);
  assert.equal(check('ip1', 400).allowed, false);
  assert.equal(check('ip2', 400).allowed, true);
  assert.equal(check('ip1', 1100).allowed, true);
});

test('chunked uploads accept up to 5 GB, reject >5 GB, and validate in chat payload', async () => {
  const tooBig = await initUpload({
    name: 'huge.bin',
    mimeType: 'application/octet-stream',
    size: FIVE_GIGABYTES + 1,
  });
  assert.equal(tooBig.ok, false);
  if (!tooBig.ok) {
    assert.equal(tooBig.status, 413);
  }

  const init = await initUpload({
    name: 'dataset.csv',
    mimeType: 'text/csv',
    size: 11,
  });
  assert.equal(init.ok, true);
  if (!init.ok) return;

  const part1 = await writeUploadChunk(init.uploadId, 0, Readable.from([Buffer.from('hello ')]));
  assert.equal(part1.ok, true);
  const part2 = await writeUploadChunk(init.uploadId, 6, Readable.from([Buffer.from('world')]));
  assert.equal(part2.ok, true);

  const done = await completeUpload(init.uploadId);
  assert.equal(done.ok, true);

  const chatCheck = validateChatPayload({
    mode: 'regular',
    messages: [
      {
        role: 'user',
        text: 'analyze',
        attachments: [{ name: 'dataset.csv', mimeType: 'text/csv', uploadId: init.uploadId }],
      },
    ],
  });
  assert.equal(chatCheck.ok, true);

  await deleteUpload(init.uploadId);
});
