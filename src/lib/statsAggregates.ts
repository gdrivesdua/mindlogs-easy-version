import type { Note, PeriodStatsSummary, PeriodViewBreakdown } from '../types/note';
import { computeEditorTextStats } from './textStats';

export type StatsPeriodKey = 'total' | 'today' | 'last7Days' | 'last15Days' | 'thisMonth';

export interface StatsPeriodBoundaries {
  todayStartMs: number;
  last7DaysStartMs: number;
  last15DaysStartMs: number;
  thisMonthStartMs: number;
  todayStartIso: string;
  last7DaysStartIso: string;
  last15DaysStartIso: string;
  thisMonthStartIso: string;
}

export interface PublishedAggregateMetrics {
  articles: number;
  words: number;
}

export interface PublishedAggregatesByPeriod {
  total: PublishedAggregateMetrics;
  today: PublishedAggregateMetrics;
  last7Days: PublishedAggregateMetrics;
  last15Days: PublishedAggregateMetrics;
  thisMonth: PublishedAggregateMetrics;
  draftCount: number;
}

function emptyViewBreakdown(): PeriodViewBreakdown {
  return { totalViews: 0, humanViews: 0, botViews: 0 };
}

function parseTimestampMs(raw?: string | null): number | null {
  if (!raw || typeof raw !== 'string') return null;
  const ms = Date.parse(raw);
  return Number.isFinite(ms) ? ms : null;
}

export function getStatsPeriodBoundaries(now: Date = new Date()): StatsPeriodBoundaries {
  const y = now.getFullYear();
  const m = now.getMonth();
  const d = now.getDate();

  const todayDate = new Date(y, m, d, 0, 0, 0, 0);
  const last7Date = new Date(y, m, d - 6, 0, 0, 0, 0);
  const last15Date = new Date(y, m, d - 14, 0, 0, 0, 0);
  const thisMonthDate = new Date(y, m, 1, 0, 0, 0, 0);

  return {
    todayStartMs: todayDate.getTime(),
    last7DaysStartMs: last7Date.getTime(),
    last15DaysStartMs: last15Date.getTime(),
    thisMonthStartMs: thisMonthDate.getTime(),
    todayStartIso: todayDate.toISOString(),
    last7DaysStartIso: last7Date.toISOString(),
    last15DaysStartIso: last15Date.toISOString(),
    thisMonthStartIso: thisMonthDate.toISOString(),
  };
}

export function computePeriodViewStatsFromLogs(
  logs: Array<{ viewerType: 'human' | 'bot'; viewedAt: string }>,
  boundaries: StatsPeriodBoundaries = getStatsPeriodBoundaries()
): PeriodStatsSummary {
  const summary: PeriodStatsSummary = {
    total: emptyViewBreakdown(),
    today: emptyViewBreakdown(),
    last7Days: emptyViewBreakdown(),
    last15Days: emptyViewBreakdown(),
    thisMonth: emptyViewBreakdown(),
  };

  const addHit = (bucket: PeriodViewBreakdown, viewerType: 'human' | 'bot') => {
    bucket.totalViews += 1;
    if (viewerType === 'bot') bucket.botViews += 1;
    else bucket.humanViews += 1;
  };

  for (const log of logs) {
    addHit(summary.total, log.viewerType);
    const ts = parseTimestampMs(log.viewedAt);
    if (ts === null) continue;
    if (ts >= boundaries.todayStartMs) addHit(summary.today, log.viewerType);
    if (ts >= boundaries.last7DaysStartMs) addHit(summary.last7Days, log.viewerType);
    if (ts >= boundaries.last15DaysStartMs) addHit(summary.last15Days, log.viewerType);
    if (ts >= boundaries.thisMonthStartMs) addHit(summary.thisMonth, log.viewerType);
  }

  return summary;
}

export function computePublishedArticleAggregates(
  notes: Note[],
  boundaries: StatsPeriodBoundaries = getStatsPeriodBoundaries()
): PublishedAggregatesByPeriod {
  const result: PublishedAggregatesByPeriod = {
    total: { articles: 0, words: 0 },
    today: { articles: 0, words: 0 },
    last7Days: { articles: 0, words: 0 },
    last15Days: { articles: 0, words: 0 },
    thisMonth: { articles: 0, words: 0 },
    draftCount: 0,
  };

  const addArticle = (bucket: PublishedAggregateMetrics, wordCount: number) => {
    bucket.articles += 1;
    bucket.words += wordCount;
  };

  for (const note of notes) {
    if (note.status === 'draft') {
      result.draftCount += 1;
      continue;
    }
    if (note.status !== 'published') continue;

    const wordCount = computeEditorTextStats(note.contentMd || '').words;
    addArticle(result.total, wordCount);

    const publishedTs = parseTimestampMs(note.createdAt) ?? parseTimestampMs(note.updatedAt);
    if (publishedTs === null) continue;

    if (publishedTs >= boundaries.todayStartMs) addArticle(result.today, wordCount);
    if (publishedTs >= boundaries.last7DaysStartMs) addArticle(result.last7Days, wordCount);
    if (publishedTs >= boundaries.last15DaysStartMs) addArticle(result.last15Days, wordCount);
    if (publishedTs >= boundaries.thisMonthStartMs) addArticle(result.thisMonth, wordCount);
  }

  return result;
}
