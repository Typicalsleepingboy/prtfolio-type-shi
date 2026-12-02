import { dbQuery } from './db';

export type ContributionLevel = 0 | 1 | 2 | 3 | 4;

export interface GitHubContributionDay {
  date: string;
  count: number;
  level: ContributionLevel;
  label: string;
}

export interface GitHubMonthLabel {
  label: string;
  weekIndex: number;
}

export interface GitHubActivityData {
  username: string;
  totalContributions: number;
  weeks: Array<Array<GitHubContributionDay | null>>;
  monthLabels: GitHubMonthLabel[];
  startDate: string;
  endDate: string;
}

interface CacheEntry {
  data: GitHubActivityData;
  fetchedAtMs: number;
}

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const FETCH_TIMEOUT_MS = 5_000;
const VALID_USERNAME_PATTERN = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const memoryCache = new Map<string, CacheEntry>();
const inFlightFetches = new Map<string, Promise<GitHubActivityData | null>>();

function formatUtcDate(dateIso: string): string {
  const date = new Date(`${dateIso}T00:00:00Z`);
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

function buildDayLabel(count: number, dateIso: string): string {
  const formatted = formatUtcDate(dateIso);
  if (count === 0) {
    return `No contributions on ${formatted}`;
  }
  const unit = count === 1 ? 'contribution' : 'contributions';
  return `${count.toLocaleString('en-US')} ${unit} on ${formatted}`;
}

function parseContributionCalendar(html: string, username: string): GitHubActivityData | null {
  const tooltipMap = new Map<string, string>();
  const tooltipRegex = /<tool-tip[^>]*\bfor="([^"]+)"[^>]*>([\s\S]*?)<\/tool-tip>/g;
  for (const match of html.matchAll(tooltipRegex)) {
    const id = match[1];
    const text = match[2].replace(/\s+/g, ' ').trim();
    tooltipMap.set(id, text);
  }

  const rawDays: Array<{ date: string; count: number; level: ContributionLevel }> = [];
  const cellRegex = /<td\b([^>]*\bContributionCalendar-day\b[^>]*)>/g;
  for (const match of html.matchAll(cellRegex)) {
    const attrs = match[1];
    const date = attrs.match(/\bdata-date="(\d{4}-\d{2}-\d{2})"/)?.[1];
    const id = attrs.match(/\bid="([^"]+)"/)?.[1];
    const levelRaw = attrs.match(/\bdata-level="([0-4])"/)?.[1];
    if (!date || !levelRaw) continue;

    const tip = id ? tooltipMap.get(id) ?? '' : '';
    const countMatch = tip.match(/^(\d[\d,]*)\s+contribution/i);
    const count = countMatch ? Number.parseInt(countMatch[1].replace(/,/g, ''), 10) : 0;
    const level = Number.parseInt(levelRaw, 10) as ContributionLevel;
    rawDays.push({ date, count, level });
  }

  if (rawDays.length < 300) {
    return null;
  }

  rawDays.sort((a, b) => a.date.localeCompare(b.date));

  const weeks: Array<Array<GitHubContributionDay | null>> = [];
  let currentWeek: Array<GitHubContributionDay | null> = Array(7).fill(null);

  for (const item of rawDays) {
    const dayOfWeek = new Date(`${item.date}T00:00:00Z`).getUTCDay();
    if (dayOfWeek === 0 && currentWeek.some((cell) => cell !== null)) {
      weeks.push(currentWeek);
      currentWeek = Array(7).fill(null);
    }
    currentWeek[dayOfWeek] = {
      date: item.date,
      count: item.count,
      level: item.level,
      label: buildDayLabel(item.count, item.date),
    };
  }

  if (currentWeek.some((cell) => cell !== null)) {
    weeks.push(currentWeek);
  }

  const monthLabels: GitHubMonthLabel[] = [];
  let lastLabelWeek = -4;

  weeks.forEach((week, weekIndex) => {
    if (weekIndex > weeks.length - 3) return;
    const monthStartDay = week.find(
      (cell): cell is GitHubContributionDay => cell !== null && cell.date.endsWith('-01')
    );
    if (monthStartDay) {
      const monthIndex = Number.parseInt(monthStartDay.date.slice(5, 7), 10) - 1;
      if (monthIndex >= 0 && monthIndex <= 11 && weekIndex - lastLabelWeek >= 3) {
        monthLabels.push({
          label: SHORT_MONTHS[monthIndex],
          weekIndex,
        });
        lastLabelWeek = weekIndex;
      }
      return;
    }

    if (weekIndex === 0) {
      const firstValid = week.find((cell): cell is GitHubContributionDay => cell !== null);
      if (!firstValid) return;
      const monthIndex = Number.parseInt(firstValid.date.slice(5, 7), 10) - 1;
      const dayOfMonth = Number.parseInt(firstValid.date.slice(8, 10), 10);
      if (monthIndex >= 0 && monthIndex <= 11 && dayOfMonth <= 15) {
        monthLabels.push({
          label: SHORT_MONTHS[monthIndex],
          weekIndex: 0,
        });
        lastLabelWeek = 0;
      }
    }
  });

  const headingMatch = html.match(/([\d,]+)\s+contributions?\s+in\s+the\s+last\s+year/i);
  const parsedHeadingTotal = headingMatch
    ? Number.parseInt(headingMatch[1].replace(/,/g, ''), 10)
    : Number.NaN;
  const computedSum = rawDays.reduce((acc, day) => acc + day.count, 0);
  const totalContributions = Number.isFinite(parsedHeadingTotal)
    ? parsedHeadingTotal
    : computedSum;

  return {
    username,
    totalContributions,
    weeks,
    monthLabels,
    startDate: rawDays[0].date,
    endDate: rawDays[rawDays.length - 1].date,
  };
}

function isValidCachedPayload(value: unknown): value is GitHubActivityData {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Partial<GitHubActivityData>;
  return (
    typeof candidate.username === 'string' &&
    typeof candidate.totalContributions === 'number' &&
    Array.isArray(candidate.weeks) &&
    candidate.weeks.length > 0 &&
    Array.isArray(candidate.monthLabels) &&
    typeof candidate.startDate === 'string' &&
    typeof candidate.endDate === 'string'
  );
}

async function readDbCache(normalizedKey: string): Promise<CacheEntry | null> {
  try {
    const result = await dbQuery<{ payload_json: string; fetched_at: Date }>(
      `SELECT payload_json, fetched_at
       FROM github_activity_cache
       WHERE username = $1
       LIMIT 1`,
      [normalizedKey]
    );
    const row = result.rows[0];
    if (!row) return null;
    const parsed: unknown = JSON.parse(row.payload_json);
    if (!isValidCachedPayload(parsed)) return null;
    const fetchedDate = row.fetched_at instanceof Date ? row.fetched_at : new Date(row.fetched_at);
    return {
      data: parsed,
      fetchedAtMs: fetchedDate.getTime(),
    };
  } catch {
    return null;
  }
}

async function writeDbCache(normalizedKey: string, data: GitHubActivityData): Promise<void> {
  try {
    await dbQuery(
      `INSERT INTO github_activity_cache (username, payload_json, fetched_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (username)
       DO UPDATE SET payload_json = EXCLUDED.payload_json, fetched_at = NOW()`,
      [normalizedKey, JSON.stringify(data)]
    );
  } catch {
    return;
  }
}

async function fetchFromGitHub(username: string): Promise<GitHubActivityData | null> {
  const url = `https://github.com/users/${encodeURIComponent(username)}/contributions`;
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'nightshifguy-portfolio/1.0',
        Accept: 'text/html',
        'X-Requested-With': 'XMLHttpRequest',
      },
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const html = await response.text();
    return parseContributionCalendar(html, username);
  } catch {
    return null;
  }
}

export async function clearGitHubActivityCache(username: string): Promise<void> {
  const key = username.trim().toLowerCase();
  if (!key) return;
  memoryCache.delete(key);
  try {
    await dbQuery('DELETE FROM github_activity_cache WHERE username = $1', [key]);
  } catch {
    return;
  }
}

export async function getGitHubActivity(username: string): Promise<GitHubActivityData | null> {
  const trimmed = username.trim();
  if (!VALID_USERNAME_PATTERN.test(trimmed)) {
    return null;
  }

  const key = trimmed.toLowerCase();
  const now = Date.now();

  const memEntry = memoryCache.get(key);
  if (memEntry && now - memEntry.fetchedAtMs < CACHE_TTL_MS) {
    return memEntry.data;
  }

  const dbEntry = await readDbCache(key);
  if (dbEntry && now - dbEntry.fetchedAtMs < CACHE_TTL_MS) {
    memoryCache.set(key, dbEntry);
    return dbEntry.data;
  }

  const staleFallback = memEntry?.data ?? dbEntry?.data ?? null;

  const existingRefresh = inFlightFetches.get(key);
  if (existingRefresh) {
    return (await existingRefresh) ?? staleFallback;
  }

  const refreshPromise = (async () => {
    const fresh = await fetchFromGitHub(trimmed);
    if (fresh) {
      memoryCache.set(key, { data: fresh, fetchedAtMs: Date.now() });
      await writeDbCache(key, fresh);
      return fresh;
    }
    return null;
  })().finally(() => {
    inFlightFetches.delete(key);
  });

  inFlightFetches.set(key, refreshPromise);
  const freshData = await refreshPromise;
  return freshData ?? staleFallback;
}
