import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractWeatherLocation,
  isResultRelevant,
  isSafePublicUrl,
  parseRssItems,
} from './webSearch.ts';

test('isSafePublicUrl allows only secure https:// public URLs and blocks http/localhost/private IPs', () => {
  assert.equal(isSafePublicUrl('https://open-meteo.com/en/docs'), 'https://open-meteo.com/en/docs');
  assert.equal(isSafePublicUrl('http://example.com/insecure'), null);
  assert.equal(isSafePublicUrl('https://localhost:3000/api'), null);
  assert.equal(isSafePublicUrl('https://127.0.0.1:8080'), null);
  assert.equal(isSafePublicUrl('https://192.168.1.1'), null);
  assert.equal(isSafePublicUrl('https://10.0.0.1'), null);
  assert.equal(isSafePublicUrl('https://169.254.169.254/latest/meta-data'), null);
});

test('extractWeatherLocation extracts city names from weather queries', () => {
  assert.equal(extractWeatherLocation('What is the weather in Paris today?'), 'Paris');
  assert.equal(extractWeatherLocation('Forecast for New York tomorrow'), 'New York');
  assert.equal(extractWeatherLocation('météo à Lyon'), 'Lyon');
  assert.equal(extractWeatherLocation('weather'), null);
});

test('isResultRelevant rejects irrelevant song/movie results for weather/news queries', () => {
  assert.equal(
    isResultRelevant(
      'What is the weather in London?',
      'London Weather - Song by Example Band | Spotify',
      'Listen to the album track on Spotify',
      'https://open.spotify.com/track/123',
    ),
    false,
  );
  assert.equal(
    isResultRelevant(
      'What is the weather in London?',
      'London Forecast - BBC Weather',
      '14 day weather forecast for London, UK',
      'https://www.bbc.com/weather/2643743',
    ),
    true,
  );
});

test('parseRssItems extracts secure https:// results and filters out insecure http:// links', () => {
  const sampleRss = `
    <rss version="2.0"><channel>
      <item>
        <title>BBC Weather - Paris</title>
        <link>https://www.bbc.com/weather/2988507</link>
        <description>Latest weather forecast for Paris.</description>
      </item>
      <item>
        <title>Insecure Site</title>
        <link>http://insecure.example.com/page</link>
        <description>Should be skipped because not https.</description>
      </item>
    </channel></rss>
  `;
  const items = parseRssItems(sampleRss);
  assert.equal(items.length, 1);
  assert.equal(items[0].title, 'BBC Weather - Paris');
  assert.equal(items[0].url, 'https://www.bbc.com/weather/2988507');
  assert.equal(items[0].snippet, 'Latest weather forecast for Paris.');
});
