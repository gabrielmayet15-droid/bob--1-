import { sanitizeUrl, type GroundingSource } from './validation.ts';

const FETCH_TIMEOUT_MS = 5000;
const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36';

const WEATHER_QUERY_REGEX =
  /\b(weather|forecast|temperature|rain|raining|snow|humidity|wind|météo|meteo|temps|pluie|tempo|pioggia|clima|lluvia|tiempo|天気|気温|雨|天气|气温|下雨)\b/i;

const NEWS_QUERY_REGEX =
  /\b(news|headline|headlines|breaking|latest|today|yesterday|this week|actualités|notizie|noticias|ニュース|新闻)\b/i;

const ENTERTAINMENT_NOISE_REGEX =
  /\b(song|lyrics|album|single|track|spotify|soundcloud|apple music|youtube music|music video|imdb|rotten tomatoes|movie|film|tv series|episode|soundtrack|band|singer|rapper)\b/i;

const STOP_WORDS = new Set([
  'the', 'is', 'are', 'was', 'were', 'a', 'an', 'and', 'or', 'of', 'in', 'on', 'at', 'to', 'for',
  'with', 'by', 'from', 'what', 'which', 'who', 'whom', 'where', 'when', 'why', 'how', 'can',
  'could', 'would', 'should', 'will', 'do', 'does', 'did', 'tell', 'me', 'about', 'find', 'search',
  'look', 'up', 'check', 'website', 'internet', 'online', 'today', 'now', 'current', 'latest',
  'quel', 'quelle', 'est', 'les', 'des', 'une', 'pour', 'dans', 'avec', 'sur',
]);

const URL_REGEX = /https:\/\/[^\s<>"{}|\\^`[\]]+/gi;

export interface WebSearchResult {
  contextText: string;
  sources: GroundingSource[];
}

export interface WebSearchOptions {
  excludeDomains?: string[];
}

export function getHostname(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '').toLowerCase();
  } catch {
    return rawUrl.toLowerCase();
  }
}

/**
 * Only allows secure public HTTPS URLs and blocks localhost, private IPs, and metadata endpoints.
 */
export function isSafePublicUrl(rawUrl: string): string | null {
  const safe = sanitizeUrl(rawUrl);
  if (!safe) return null;
  try {
    const parsed = new URL(safe);
    if (parsed.protocol !== 'https:') {
      return null;
    }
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

function isDomainExcluded(url: string, excludeDomains: Set<string>): boolean {
  if (excludeDomains.size === 0) return false;
  const host = getHostname(url);
  for (const excluded of excludeDomains) {
    const clean = excluded.toLowerCase().replace(/^www\./, '');
    if (host === clean || host.endsWith(`.${clean}`)) {
      return true;
    }
  }
  return false;
}

function decodeXmlAndHtml(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_m, code) => String.fromCharCode(Number(code)));
}

function stripHtml(html: string): string {
  return decodeXmlAndHtml(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style[\s\S]*?<\/style>/gi, ' ')
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  );
}

function extractKeywords(query: string): string[] {
  return query
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
}

export function isResultRelevant(
  query: string,
  title: string,
  snippet: string,
  url: string,
): boolean {
  const combined = `${title} ${snippet} ${url}`.toLowerCase();
  const userWantsEntertainment = ENTERTAINMENT_NOISE_REGEX.test(query);

  // Reject song/movie/album hits when user is asking for weather or non-entertainment topics
  if (!userWantsEntertainment && ENTERTAINMENT_NOISE_REGEX.test(combined)) {
    if (WEATHER_QUERY_REGEX.test(query) || NEWS_QUERY_REGEX.test(query)) {
      return false;
    }
  }

  const keywords = extractKeywords(query);
  if (keywords.length === 0) return true;

  let matches = 0;
  for (const kw of keywords) {
    if (combined.includes(kw)) {
      matches += 1;
    }
  }

  return matches >= 1;
}

export function extractWeatherLocation(query: string): string | null {
  const prepMatch = query.match(
    /(?:^|\s)(?:in|at|for|of|à|a|en|nel|nella)\s+([A-ZÀ-ÿ][a-zA-ZÀ-ÿ\s,'-]{1,40}?)(?:\?|$|\s+(?:today|tomorrow|tonight|this week|right now|now|demain|aujourd'hui|oggi|domani|hoy|mañana)\b)/i,
  );
  if (prepMatch?.[1]) {
    const cleaned = prepMatch[1].trim().replace(/[?.!,;:]+$/, '');
    if (cleaned.length >= 2) return cleaned;
  }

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

async function fetchWeatherOpenMeteo(location: string): Promise<WebSearchResult | null> {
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

async function fetchWeatherWttrIn(location: string): Promise<WebSearchResult | null> {
  try {
    const url = `https://wttr.in/${encodeURIComponent(location)}?format=j1`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      current_condition?: Array<{
        temp_C?: string;
        FeelsLikeC?: string;
        humidity?: string;
        windspeedKmph?: string;
        weatherDesc?: Array<{ value?: string }>;
      }>;
      nearest_area?: Array<{
        areaName?: Array<{ value?: string }>;
        country?: Array<{ value?: string }>;
      }>;
    };
    const cur = data.current_condition?.[0];
    if (!cur) return null;
    const area = data.nearest_area?.[0]?.areaName?.[0]?.value || location;
    const country = data.nearest_area?.[0]?.country?.[0]?.value || '';
    const desc = cur.weatherDesc?.[0]?.value || 'Unknown';
    const pageUrl = `https://wttr.in/${encodeURIComponent(location)}`;

    return {
      contextText:
        `Website searched: wttr.in (${pageUrl})\n` +
        `Location: ${[area, country].filter(Boolean).join(', ')}\n` +
        `Current: ${desc}, ${cur.temp_C ?? '?'}°C (feels like ${cur.FeelsLikeC ?? '?'}°C), humidity ${cur.humidity ?? '?'}%, wind ${cur.windspeedKmph ?? '?'} km/h.`,
      sources: [
        {
          title: `wttr.in Weather (${area})`,
          url: pageUrl,
        },
      ],
    };
  } catch {
    return null;
  }
}

export async function fetchSecureWebsite(rawUrl: string): Promise<{
  url: string;
  title: string;
  excerpt: string;
} | null> {
  const safeUrl = isSafePublicUrl(rawUrl);
  if (!safeUrl) return null;
  try {
    const res = await fetch(safeUrl, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'text/html,application/xhtml+xml,text/plain,application/json' },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const contentType = res.headers.get('content-type') || '';
    if (
      !contentType.includes('text/') &&
      !contentType.includes('json') &&
      !contentType.includes('xml') &&
      !contentType.includes('xhtml')
    ) {
      return null;
    }
    const rawBody = await res.text();
    const titleMatch = rawBody.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch?.[1] ? stripHtml(titleMatch[1]).slice(0, 90) : getHostname(safeUrl);
    const excerpt = stripHtml(rawBody).slice(0, 2200);
    if (!excerpt) return null;
    return { url: safeUrl, title: title || getHostname(safeUrl), excerpt };
  } catch {
    return null;
  }
}

export interface RssItem {
  title: string;
  url: string;
  snippet: string;
}

export function parseRssItems(xml: string): RssItem[] {
  const items: RssItem[] = [];
  const seen = new Set<string>();
  const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
  let match: RegExpExecArray | null;

  while ((match = itemRegex.exec(xml)) !== null && items.length < 10) {
    const block = match[1];
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
    const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/i);
    const descMatch = block.match(/<description>([\s\S]*?)<\/description>/i);
    const sourceMatch = block.match(/<source[^>]*url="([^"]+)"[^>]*>([\s\S]*?)<\/source>/i);

    const title = titleMatch ? stripHtml(titleMatch[1]).slice(0, 100) : '';
    const snippet = descMatch ? stripHtml(descMatch[1]).slice(0, 260) : '';
    const rawLink = linkMatch ? decodeXmlAndHtml(linkMatch[1]).trim() : '';
    const sourceUrl = sourceMatch ? decodeXmlAndHtml(sourceMatch[1]).trim() : '';

    const candidateUrl = isSafePublicUrl(rawLink) ?? isSafePublicUrl(sourceUrl);
    if (!candidateUrl || seen.has(candidateUrl)) continue;
    seen.add(candidateUrl);

    items.push({
      title: title || getHostname(candidateUrl),
      url: candidateUrl,
      snippet,
    });
  }

  return items;
}

async function searchBingRss(
  query: string,
  excludeDomains: Set<string>,
): Promise<WebSearchResult | null> {
  try {
    const url = `https://www.bing.com/search?q=${encodeURIComponent(query)}&format=rss`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/rss+xml, application/xml, text/xml' },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const xml = await res.text();
    const items = parseRssItems(xml).filter(
      (item) =>
        !isDomainExcluded(item.url, excludeDomains) &&
        isResultRelevant(query, item.title, item.snippet, item.url),
    );
    if (items.length === 0) return null;

    // Fetch actual content from top 2 secure websites in parallel
    const topItems = items.slice(0, 4);
    const fetchedPages = await Promise.all(topItems.slice(0, 2).map((item) => fetchSecureWebsite(item.url)));

    const sources: GroundingSource[] = [];
    const contextLines: string[] = [];

    for (let i = 0; i < topItems.length; i++) {
      const item = topItems[i];
      const page = fetchedPages[i];
      sources.push({
        title: page?.title || item.title,
        url: item.url,
      });
      const detail = page?.excerpt ? `\n   Page excerpt: ${page.excerpt.slice(0, 900)}` : '';
      contextLines.push(
        `${i + 1}. ${item.title} (website: ${getHostname(item.url)} — ${item.url})\n   ${item.snippet}${detail}`,
      );
    }

    return {
      contextText: contextLines.join('\n'),
      sources,
    };
  } catch {
    return null;
  }
}

async function searchGoogleNewsRss(
  query: string,
  excludeDomains: Set<string>,
): Promise<WebSearchResult | null> {
  try {
    const url = `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en-US&gl=US&ceid=US:en`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/rss+xml, application/xml, text/xml' },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const xml = await res.text();

    const itemRegex = /<item>([\s\S]*?)<\/item>/gi;
    const results: Array<{ title: string; url: string; publisher: string; pubDate: string }> = [];
    const seen = new Set<string>();
    let match: RegExpExecArray | null;

    while ((match = itemRegex.exec(xml)) !== null && results.length < 5) {
      const block = match[1];
      const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
      const sourceMatch = block.match(/<source[^>]*url="([^"]+)"[^>]*>([\s\S]*?)<\/source>/i);
      const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/i);
      const dateMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i);

      const title = titleMatch ? stripHtml(titleMatch[1]).slice(0, 100) : '';
      const publisherUrl = sourceMatch ? isSafePublicUrl(decodeXmlAndHtml(sourceMatch[1]).trim()) : null;
      const articleUrl = linkMatch ? isSafePublicUrl(decodeXmlAndHtml(linkMatch[1]).trim()) : null;
      const publisher = sourceMatch ? stripHtml(sourceMatch[2]).slice(0, 50) : '';
      const pubDate = dateMatch ? stripHtml(dateMatch[1]).slice(0, 35) : '';

      const targetUrl = publisherUrl || articleUrl;
      if (!targetUrl || seen.has(targetUrl) || isDomainExcluded(targetUrl, excludeDomains)) continue;
      if (!isResultRelevant(query, title, publisher, targetUrl)) continue;

      seen.add(targetUrl);
      results.push({ title, url: targetUrl, publisher: publisher || getHostname(targetUrl), pubDate });
    }

    if (results.length === 0) return null;

    return {
      contextText: results
        .map(
          (r, i) =>
            `${i + 1}. ${r.title} (website: ${r.publisher} — ${r.url}${r.pubDate ? `, ${r.pubDate}` : ''})`,
        )
        .join('\n'),
      sources: results.map((r) => ({
        title: `${r.publisher}: ${r.title}`.slice(0, 90),
        url: r.url,
      })),
    };
  } catch {
    return null;
  }
}

async function searchDuckDuckGoApi(
  query: string,
  excludeDomains: Set<string>,
): Promise<WebSearchResult | null> {
  try {
    const url = `https://api.duckduckgo.com/?q=${encodeURIComponent(query)}&format=json&no_html=1&skip_disambig=1`;
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      Heading?: string;
      AbstractText?: string;
      AbstractURL?: string;
      AbstractSource?: string;
      RelatedTopics?: Array<{ Text?: string; FirstURL?: string }>;
    };

    const sources: GroundingSource[] = [];
    const lines: string[] = [];

    const abstractUrl = data.AbstractURL ? isSafePublicUrl(data.AbstractURL) : null;
    if (
      abstractUrl &&
      data.AbstractText &&
      !isDomainExcluded(abstractUrl, excludeDomains) &&
      isResultRelevant(query, data.Heading || '', data.AbstractText, abstractUrl)
    ) {
      sources.push({
        title: data.Heading || data.AbstractSource || getHostname(abstractUrl),
        url: abstractUrl,
      });
      lines.push(
        `1. ${data.Heading || data.AbstractSource} (website: ${getHostname(abstractUrl)} — ${abstractUrl})\n   ${data.AbstractText}`,
      );
    }

    for (const topic of data.RelatedTopics ?? []) {
      if (sources.length >= 4) break;
      const topicUrl = topic.FirstURL ? isSafePublicUrl(topic.FirstURL) : null;
      if (!topicUrl || !topic.Text || isDomainExcluded(topicUrl, excludeDomains)) continue;
      if (!isResultRelevant(query, '', topic.Text, topicUrl)) continue;
      sources.push({ title: topic.Text.slice(0, 70), url: topicUrl });
      lines.push(`${sources.length}. (website: ${getHostname(topicUrl)} — ${topicUrl}) ${topic.Text.slice(0, 220)}`);
    }

    if (sources.length === 0) return null;
    return { contextText: lines.join('\n'), sources };
  } catch {
    return null;
  }
}

async function searchWikipedia(
  query: string,
  excludeDomains: Set<string>,
): Promise<WebSearchResult | null> {
  if (isDomainExcluded('https://en.wikipedia.org', excludeDomains)) return null;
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
    const items = (data.query?.search ?? []).filter((item) => {
      const cleanSnippet = stripHtml(item.snippet);
      return isResultRelevant(query, item.title, cleanSnippet, 'https://en.wikipedia.org');
    });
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
    const page = await fetchSecureWebsite(raw);
    if (!page) continue;
    sources.push({ title: page.title, url: page.url });
    snippets.push(`Website: ${getHostname(page.url)} (${page.url})\nTitle: ${page.title}\nContent excerpt: ${page.excerpt}`);
  }

  if (sources.length === 0) return null;
  return {
    contextText: snippets.join('\n\n'),
    sources,
  };
}

export async function fetchInternetContext(
  query: string,
  options: WebSearchOptions = {},
): Promise<WebSearchResult> {
  const excludeDomains = new Set((options.excludeDomains ?? []).map((d) => d.toLowerCase()));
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

  // 1. Direct secure HTTPS URLs in the query
  addResult(await fetchDirectUrls(query));

  // 2. Weather queries: try Open-Meteo, then wttr.in, then Bing weather search
  if (WEATHER_QUERY_REGEX.test(query)) {
    const location = extractWeatherLocation(query);
    if (location) {
      let weatherRes: WebSearchResult | null = null;
      if (!isDomainExcluded('https://open-meteo.com', excludeDomains)) {
        weatherRes = await fetchWeatherOpenMeteo(location);
      }
      if (!weatherRes && !isDomainExcluded('https://wttr.in', excludeDomains)) {
        weatherRes = await fetchWeatherWttrIn(location);
      }
      addResult(weatherRes);
    }
  }

  // 3. Multi-website open web search (Bing RSS -> Google News RSS -> DuckDuckGo API -> Wikipedia last resort)
  if (sections.length === 0) {
    const bingRes = await searchBingRss(query, excludeDomains);
    addResult(bingRes);
  }

  if (sections.length === 0) {
    const newsRes = await searchGoogleNewsRss(query, excludeDomains);
    addResult(newsRes);
  }

  if (sections.length === 0) {
    const ddgRes = await searchDuckDuckGoApi(query, excludeDomains);
    addResult(ddgRes);
  }

  if (sections.length === 0) {
    const wikiRes = await searchWikipedia(query, excludeDomains);
    addResult(wikiRes);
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
