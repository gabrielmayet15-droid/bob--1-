import { sanitizeUrl, type GroundingSource } from './validation.ts';

const FETCH_TIMEOUT_MS = 5000;
const USER_AGENT = 'BobAI/1.0 (+https://github.com/bob-ai)';

const WEATHER_QUERY_REGEX =
  /\b(weather|forecast|temperature|rain|raining|snow|humidity|wind|météo|meteo|temps|pluie|tempo|pioggia|clima|lluvia|tiempo|天気|気温|雨|天气|气温|下雨)\b/i;

const URL_REGEX = /https?:\/\/[^\s<>"{}|\\^`[\]]+/gi;

export interface WebSearchResult {
  contextText: string;
  sources: GroundingSource[];
}

function getHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
}

export function isSafePublicUrl(rawUrl: string): string | null {
  const safe = sanitizeUrl(rawUrl);
  if (!safe) return null;
  try {
    const parsed = new URL(safe);
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      /^169\.254\./.test(host)
    ) {
      return null;
    }
    return safe;
  } catch {
    return null;
  }
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)));
}

function stripHtml(html: string): string {
  return decodeHtmlEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  );
}

export function extractWeatherLocation(query: string): string | null {
  // Match patterns like "weather in Paris", "forecast for New York", "météo à Lyon", "clima en Madrid"
  const prepMatch = query.match(
    /(?:^|\s)(?:in|at|for|of|à|a|en|nel|nella)\s+([A-ZÀ-ÿ][a-zA-ZÀ-ÿ\s,'-]{1,40}?)(?:\?|$|\s+(?:today|tomorrow|tonight|this week|right now|now|demain|aujourd'hui|oggi|domani|hoy|mañana)\b)/i,
  );
  if (prepMatch?.[1]) {
    const cleaned = prepMatch[1].trim().replace(/[?.!,;:]+$/, '');
    if (cleaned.length >= 2) return cleaned;
  }

  // Fallback: remove weather/time words and see if a place name remains
  const stripped = query
    .replace(WEATHER_QUERY_REGEX, ' ')
    .replace(
      /(?:^|\s)(?:what|is|the|how|will|it|be|like|today|tomorrow|tonight|now|right|this|week|current|currently|check|tell|me|whats|what's|quel|quelle|est|la|le|il|fait|che|fa|cual|cuál|el|en|de|du|des|for|in|at|on|à|please)(?=\s|$|[?!.,])/gi,
      ' ',
    )
    .replace(/[?!.,;:()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (stripped.length >= 2 && stripped.length <= 45) {
    return stripped;
  }
  return null;
}

const WEATHER_CODE_LABELS: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snow',
  73: 'Moderate snow',
  75: 'Heavy snow',
  80: 'Slight rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  95: 'Thunderstorm',
};

async function fetchWeatherForLocation(location: string): Promise<WebSearchResult | null> {
  try {
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(location)}&count=1&language=en&format=json`;
    const geoRes = await fetch(geoUrl, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!geoRes.ok) return null;
    const geoData = (await geoRes.json()) as {
      results?: Array<{
        name: string;
        country?: string;
        admin1?: string;
        latitude: number;
        longitude: number;
        timezone?: string;
      }>;
    };
    const place = geoData.results?.[0];
    if (!place) return null;

    const forecastUrl =
      `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}` +
      `&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max` +
      `&timezone=auto&forecast_days=3`;

    const weatherRes = await fetch(forecastUrl, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!weatherRes.ok) return null;
    const weather = (await weatherRes.json()) as {
      current?: {
        temperature_2m?: number;
        apparent_temperature?: number;
        relative_humidity_2m?: number;
        precipitation?: number;
        weather_code?: number;
        wind_speed_10m?: number;
        time?: string;
      };
      daily?: {
        time?: string[];
        weather_code?: number[];
        temperature_2m_max?: number[];
        temperature_2m_min?: number[];
        precipitation_probability_max?: number[];
      };
    };

    const placeLabel = [place.name, place.admin1, place.country].filter(Boolean).join(', ');
    const cur = weather.current;
    const curDesc =
      cur?.weather_code !== undefined
        ? WEATHER_CODE_LABELS[cur.weather_code] ?? `Code ${cur.weather_code}`
        : 'Unknown';

    const lines: string[] = [
      `Website searched: Open-Meteo (https://open-meteo.com/)`,
      `Location: ${placeLabel}`,
    ];
    if (cur) {
      lines.push(
        `Current (${cur.time ?? 'now'}): ${curDesc}, ${cur.temperature_2m ?? '?'}°C (feels like ${cur.apparent_temperature ?? '?'}°C), humidity ${cur.relative_humidity_2m ?? '?'}%, wind ${cur.wind_speed_10m ?? '?'} km/h, precipitation ${cur.precipitation ?? 0} mm.`,
      );
    }
    if (weather.daily?.time && weather.daily.time.length > 0) {
      const days = weather.daily.time.map((day, idx) => {
        const code = weather.daily?.weather_code?.[idx];
        const desc = code !== undefined ? WEATHER_CODE_LABELS[code] ?? `Code ${code}` : '';
        const min = weather.daily?.temperature_2m_min?.[idx] ?? '?';
        const max = weather.daily?.temperature_2m_max?.[idx] ?? '?';
        const rainProb = weather.daily?.precipitation_probability_max?.[idx];
        return `${day}: ${desc}, ${min}°C–${max}°C${rainProb !== undefined ? `, rain chance ${rainProb}%` : ''}`;
      });
      lines.push(`3-day forecast: ${days.join(' | ')}`);
    }

    return {
      contextText: lines.join('\n'),
      sources: [
        {
          title: `Open-Meteo Weather (${place.name})`,
          url: `https://open-meteo.com/`,
        },
      ],
    };
  } catch {
    return null;
  }
}

export function parseDuckDuckGoHtml(html: string): Array<{ title: string; url: string; snippet: string }> {
  const results: Array<{ title: string; url: string; snippet: string }> = [];
  const seen = new Set<string>();

  // DuckDuckGo HTML result links use class="result__a"
  const linkRegex = /<a[^>]+class="[^"]*result__a[^"]*"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  const snippetRegex = /<a[^>]+class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>|<div[^>]+class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/div>/gi;

  const snippets: string[] = [];
  let sMatch: RegExpExecArray | null;
  while ((sMatch = snippetRegex.exec(html)) !== null) {
    snippets.push(stripHtml(sMatch[1] || sMatch[2] || ''));
  }

  let match: RegExpExecArray | null;
  let idx = 0;
  while ((match = linkRegex.exec(html)) !== null && results.length < 5) {
    let rawHref = decodeHtmlEntities(match[1]);
    // DuckDuckGo wraps URLs in //duckduckgo.com/l/?uddg=<encoded>
    if (rawHref.includes('uddg=')) {
      try {
        const full = rawHref.startsWith('//') ? `https:${rawHref}` : rawHref;
        const uddg = new URL(full).searchParams.get('uddg');
        if (uddg) rawHref = uddg;
      } catch {
        // keep rawHref
      }
    } else if (rawHref.startsWith('//')) {
      rawHref = `https:${rawHref}`;
    }

    const safeUrl = isSafePublicUrl(rawHref);
    const title = stripHtml(match[2]).slice(0, 90);
    const snippet = snippets[idx] ?? '';
    idx += 1;

    if (!safeUrl || seen.has(safeUrl)) continue;
    seen.add(safeUrl);
    results.push({
      title: title || getHostname(safeUrl),
      url: safeUrl,
      snippet: snippet.slice(0, 260),
    });
  }

  return results;
}

async function searchDuckDuckGo(query: string): Promise<WebSearchResult | null> {
  try {
    const searchUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const res = await fetch(searchUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        Accept: 'text/html',
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const html = await res.text();
    const parsed = parseDuckDuckGoHtml(html);
    if (parsed.length === 0) return null;

    const sources: GroundingSource[] = parsed.map((item) => ({
      title: item.title,
      url: item.url,
    }));
    const contextLines = parsed.map(
      (item, i) =>
        `${i + 1}. [${item.title}](${item.url}) (website: ${getHostname(item.url)})\n   ${item.snippet}`,
    );

    return {
      contextText: contextLines.join('\n'),
      sources,
    };
  } catch {
    return null;
  }
}

async function searchWikipedia(query: string): Promise<WebSearchResult | null> {
  try {
    const apiUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=3&format=json&utf8=1`;
    const res = await fetch(apiUrl, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      query?: { search?: Array<{ title: string; snippet: string }> };
    };
    const items = data.query?.search ?? [];
    if (items.length === 0) return null;

    const sources: GroundingSource[] = items.map((item) => ({
      title: `${item.title} - Wikipedia`,
      url: `https://en.wikipedia.org/wiki/${encodeURIComponent(item.title.replace(/\s+/g, '_'))}`,
    }));
    const contextLines = items.map(
      (item, i) =>
        `${i + 1}. ${item.title} (website: en.wikipedia.org — ${sources[i].url})\n   ${stripHtml(item.snippet)}`,
    );

    return {
      contextText: contextLines.join('\n'),
      sources,
    };
  } catch {
    return null;
  }
}

async function fetchDirectUrls(query: string): Promise<WebSearchResult | null> {
  const matches = query.match(URL_REGEX);
  if (!matches || matches.length === 0) return null;

  const sources: GroundingSource[] = [];
  const snippets: string[] = [];

  for (const raw of matches.slice(0, 2)) {
    const safeUrl = isSafePublicUrl(raw);
    if (!safeUrl) continue;
    try {
      const res = await fetch(safeUrl, {
        headers: { 'User-Agent': USER_AGENT },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!res.ok) continue;
      const contentType = res.headers.get('content-type') || '';
      if (!contentType.includes('text/') && !contentType.includes('json') && !contentType.includes('xml')) {
        continue;
      }
      const rawBody = await res.text();
      const titleMatch = rawBody.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      const title = titleMatch?.[1] ? stripHtml(titleMatch[1]).slice(0, 90) : getHostname(safeUrl);
      const text = stripHtml(rawBody).slice(0, 2500);
      sources.push({ title, url: safeUrl });
      snippets.push(`Website: ${getHostname(safeUrl)} (${safeUrl})\nTitle: ${title}\nContent excerpt: ${text}`);
    } catch {
      // ignore failed URL fetch
    }
  }

  if (sources.length === 0) return null;
  return {
    contextText: snippets.join('\n\n'),
    sources,
  };
}

export async function fetchInternetContext(query: string): Promise<WebSearchResult> {
  const allSources: GroundingSource[] = [];
  const seenUrls = new Set<string>();
  const sections: string[] = [];

  const addResult = (res: WebSearchResult | null) => {
    if (!res) return;
    if (res.contextText) sections.push(res.contextText);
    for (const src of res.sources) {
      if (!seenUrls.has(src.url)) {
        seenUrls.add(src.url);
        allSources.push(src);
      }
    }
  };

  // 1. If the user provided a specific URL, fetch it directly
  const directRes = await fetchDirectUrls(query);
  addResult(directRes);

  // 2. If it's a weather query, try Open-Meteo for live weather data
  if (WEATHER_QUERY_REGEX.test(query)) {
    const location = extractWeatherLocation(query);
    if (location) {
      const weatherRes = await fetchWeatherForLocation(location);
      addResult(weatherRes);
    }
  }

  // 3. Run general web search if we don't have results yet (or to enrich non-URL queries)
  if (sections.length === 0) {
    const ddgRes = await searchDuckDuckGo(query);
    if (ddgRes) {
      addResult(ddgRes);
    } else {
      const wikiRes = await searchWikipedia(query);
      addResult(wikiRes);
    }
  }

  if (sections.length === 0) {
    return { contextText: '', sources: [] };
  }

  return {
    contextText:
      `[Live internet search results — cite the exact website(s) you used in your reply]\n` +
      sections.join('\n\n') +
      `\n[End of live internet search results]`,
    sources: allSources.slice(0, 6),
  };
}
