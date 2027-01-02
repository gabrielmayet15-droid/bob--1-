import test from 'node:test';
import assert from 'node:assert/strict';
import {
  extractWeatherLocation,
  isSafePublicUrl,
  parseDuckDuckGoHtml,
} from './webSearch.ts';

test('isSafePublicUrl allows public http/https and blocks localhost/private IPs', () => {
  assert.equal(isSafePublicUrl('https://open-meteo.com/en/docs'), 'https://open-meteo.com/en/docs');
  assert.equal(isSafePublicUrl('http://localhost:3000/api'), null);
  assert.equal(isSafePublicUrl('http://127.0.0.1:8080'), null);
  assert.equal(isSafePublicUrl('http://192.168.1.1'), null);
  assert.equal(isSafePublicUrl('http://10.0.0.1'), null);
  assert.equal(isSafePublicUrl('http://169.254.169.254/latest/meta-data'), null);
});

test('extractWeatherLocation extracts city names from weather queries', () => {
  assert.equal(extractWeatherLocation('What is the weather in Paris today?'), 'Paris');
  assert.equal(extractWeatherLocation('Forecast for New York tomorrow'), 'New York');
  assert.equal(extractWeatherLocation('météo à Lyon'), 'Lyon');
  assert.equal(extractWeatherLocation('weather'), null);
});

test('parseDuckDuckGoHtml extracts titles, unwrapped URLs, and snippets', () => {
  const sampleHtml = `
    <div class="result">
      <a class="result__a" href="//duckduckgo.com/l/?uddg=https%3A%2F%2Fwww.bbc.com%2Fnews&rut=123">BBC News - Home</a>
      <a class="result__snippet">Breaking news and analysis from around the world.</a>
    </div>
    <div class="result">
      <a class="result__a" href="http://127.0.0.1/secret">Local Secret</a>
      <a class="result__snippet">Should be blocked</a>
    </div>
  `;
  const results = parseDuckDuckGoHtml(sampleHtml);
  assert.equal(results.length, 1);
  assert.equal(results[0].title, 'BBC News - Home');
  assert.equal(results[0].url, 'https://www.bbc.com/news');
  assert.equal(results[0].snippet, 'Breaking news and analysis from around the world.');
});
