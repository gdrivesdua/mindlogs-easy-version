import type {
  AdminSession,
  DevLogConfig,
  Note,
  ThemePaletteId,
} from '../types/note';
import { extractPublicExcerpt, extractPublicImages, countLockedBlocks } from './markdown';
import { getLocalDateKey, getPreviousDateKey } from './writingPrompts';

export const TEEN_PROGRESS_STORAGE_KEY = 'mindlog_teen_progress_v1';
export const NOTE_MOODS_STORAGE_KEY = 'mindlog_note_moods_v1';
export const NOTE_REACTIONS_STORAGE_KEY = 'mindlog_note_reactions_v1';
export const TEEN_PROGRESS_EVENT = 'mindlog-teen-progress-updated';
export const MAX_NON_WRITING_XP_PER_DAY = 40;

export interface WriterMoodDef {
  id: string;
  emoji: string;
  labelId: string;
  labelEn: string;
  defaultTag: string;
}

export const WRITING_MOODS: WriterMoodDef[] = [
  { id: 'bahagia', emoji: '😊', labelId: 'Bahagia', labelEn: 'Happy', defaultTag: 'cerita' },
  { id: 'seru', emoji: '⚡', labelId: 'Seru', labelEn: 'Excited', defaultTag: 'seru' },
  { id: 'ide', emoji: '💡', labelId: 'Penuh Ide', labelEn: 'Inspired', defaultTag: 'ide' },
  { id: 'curhat', emoji: '💭', labelId: 'Curhat', labelEn: 'Reflective', defaultTag: 'jurnal' },
  { id: 'cerita', emoji: '📖', labelId: 'Cerita', labelEn: 'Story', defaultTag: 'cerita' },
  { id: 'belajar', emoji: '📚', labelId: 'Belajar', labelEn: 'Learning', defaultTag: 'belajar' },
];

export const REACTION_EMOJI_OPTIONS = ['❤️', '🔥', '👏', '🤩', '💡'] as const;
export type ReactionEmoji = (typeof REACTION_EMOJI_OPTIONS)[number];

export interface WriterLevelInfo {
  level: number;
  minXp: number;
  nextXp: number | null;
  titleId: string;
  titleEn: string;
}

export const WRITER_LEVELS: WriterLevelInfo[] = [
  { level: 1, minXp: 0, nextXp: 100, titleId: 'Penulis Baru', titleEn: 'Fresh Writer' },
  { level: 2, minXp: 100, nextXp: 250, titleId: 'Pencatat Aktif', titleEn: 'Active Chronicler' },
  { level: 3, minXp: 250, nextXp: 450, titleId: 'Pencerita Seru', titleEn: 'Story Builder' },
  { level: 4, minXp: 450, nextXp: 750, titleId: 'Kreator Hebat', titleEn: 'Creative Maker' },
  { level: 5, minXp: 750, nextXp: 1200, titleId: 'Bintang Muda', titleEn: 'Rising Star' },
  { level: 6, minXp: 1200, nextXp: null, titleId: 'Kreator Legenda', titleEn: 'Legend Creator' },
];

export interface WriterBadgeDef {
  id: string;
  emoji: string;
  nameId: string;
  nameEn: string;
  descId: string;
  descEn: string;
}

export const WRITER_BADGES: WriterBadgeDef[] = [
  {
    id: 'first-publish',
    emoji: '🚀',
    nameId: 'Langkah Pertama',
    nameEn: 'First Launch',
    descId: 'Terbitkan tulisan pertamamu',
    descEn: 'Publish your very first note',
  },
  {
    id: 'streak-3',
    emoji: '🔥',
    nameId: 'Api Semangat 3 Hari',
    nameEn: '3-Day Streak',
    descId: 'Menulis aktif 3 hari berturut-turut',
    descEn: 'Stay active writing 3 days in a row',
  },
  {
    id: 'visual-architect',
    emoji: '🧩',
    nameId: 'Arsitek Blok Visual',
    nameEn: 'Block Architect',
    descId: 'Gunakan minimal 3 variasi blok & Pratinjau Langsung',
    descEn: 'Use 3+ visual blocks and Live Preview',
  },
  {
    id: 'mood-explorer',
    emoji: '🎨',
    nameId: 'Penjelajah Topik & Mood',
    nameEn: 'Mood & Topic Explorer',
    descId: 'Beri tag & mood di 3+ catatan',
    descEn: 'Add mood and topic tags on 3+ notes',
  },
  {
    id: 'secret-keeper',
    emoji: '🔐',
    nameId: 'Penjaga Rahasia',
    nameEn: 'Secret Keeper',
    descId: 'Buat atau buka Catatan Rahasia pertamamu',
    descEn: 'Create or unlock your first Secret Note',
  },
  {
    id: 'readers-10',
    emoji: '👀',
    nameId: '10 Pembaca Pertama',
    nameEn: 'First 10 Readers',
    descId: 'Tulisanmu dibaca oleh 10 pembaca manusia',
    descEn: 'Reach 10 human readers across your notes',
  },
  {
    id: 'popular-100',
    emoji: '🌟',
    nameId: 'Publikasi Populer',
    nameEn: 'Popular Publication',
    descId: 'Raih 100 pembaca manusia di tulisanmu!',
    descEn: 'Reach 100 human readers on your writing!',
  },
  {
    id: 'pro-graduate',
    emoji: '🎓',
    nameId: 'Lulusan Mode Pro',
    nameEn: 'Pro Graduate',
    descId: 'Lulus 5 syarat Mode Easy & kuis kesiapan',
    descEn: 'Pass all 5 Mode Easy milestones & readiness quiz',
  },
];

export interface TeenProgressState {
  xp: number;
  dailyNonWritingXpDate: string;
  dailyNonWritingXpAmount: number;
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string;
  activeDaysHistory: string[];
  livePreviewUseCount: number;
  templateUseCount: number;
  promptUseCount: number;
  completedPromptDates: string[];
  reEditPublishedCount: number;
  secretBlockCreateCount: number;
  secretBlockUnlockCount: number;
  proQuizPassed: boolean;
  proGateUnlocked: boolean;
  unlockedBadges: string[];
  celebratedMilestones: string[];
}

export function createDefaultTeenProgress(): TeenProgressState {
  return {
    xp: 0,
    dailyNonWritingXpDate: '',
    dailyNonWritingXpAmount: 0,
    currentStreak: 0,
    longestStreak: 0,
    lastActiveDate: '',
    activeDaysHistory: [],
    livePreviewUseCount: 0,
    templateUseCount: 0,
    promptUseCount: 0,
    completedPromptDates: [],
    reEditPublishedCount: 0,
    secretBlockCreateCount: 0,
    secretBlockUnlockCount: 0,
    proQuizPassed: false,
    proGateUnlocked: false,
    unlockedBadges: [],
    celebratedMilestones: [],
  };
}

export function getTeenProgress(): TeenProgressState {
  const defaults = createDefaultTeenProgress();
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(TEEN_PROGRESS_STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<TeenProgressState>;
    const merged: TeenProgressState = {
      ...defaults,
      ...parsed,
      activeDaysHistory: Array.isArray(parsed.activeDaysHistory)
        ? Array.from(new Set(parsed.activeDaysHistory.filter((d) => typeof d === 'string'))).slice(-90)
        : [],
      completedPromptDates: Array.isArray(parsed.completedPromptDates)
        ? Array.from(new Set(parsed.completedPromptDates.filter((d) => typeof d === 'string'))).slice(-60)
        : [],
      unlockedBadges: Array.isArray(parsed.unlockedBadges)
        ? Array.from(new Set(parsed.unlockedBadges.filter((b) => typeof b === 'string')))
        : [],
      celebratedMilestones: Array.isArray(parsed.celebratedMilestones)
        ? Array.from(new Set(parsed.celebratedMilestones.filter((m) => typeof m === 'string')))
        : [],
    };
    return merged;
  } catch {
    return defaults;
  }
}

export function getEffectiveDisplayStreak(progress: TeenProgressState): number {
  if (!progress.lastActiveDate || progress.currentStreak <= 0) return 0;
  const today = getLocalDateKey();
  const yesterday = getPreviousDateKey(today);
  if (progress.lastActiveDate === today || progress.lastActiveDate === yesterday) {
    return progress.currentStreak;
  }
  return 0;
}

export function saveTeenProgress(next: TeenProgressState): TeenProgressState {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(TEEN_PROGRESS_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(TEEN_PROGRESS_EVENT, { detail: next }));
    } catch {
      // ignore quota/private mode errors
    }
  }
  return next;
}

export function getWriterLevel(xp: number): {
  current: WriterLevelInfo;
  progressPct: number;
  xpToNext: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  let current = WRITER_LEVELS[0];
  for (const lvl of WRITER_LEVELS) {
    if (safeXp >= lvl.minXp) {
      current = lvl;
    }
  }
  if (current.nextXp === null) {
    return { current, progressPct: 100, xpToNext: 0 };
  }
  const span = Math.max(1, current.nextXp - current.minXp);
  const progressPct = Math.min(100, Math.round(((safeXp - current.minXp) / span) * 100));
  const xpToNext = Math.max(0, current.nextXp - safeXp);
  return { current, progressPct, xpToNext };
}

function applyStreakForToday(prev: TeenProgressState): TeenProgressState {
  const today = getLocalDateKey();
  const yesterday = getPreviousDateKey(today);
  const activeHistory = prev.activeDaysHistory.includes(today)
    ? prev.activeDaysHistory
    : [...prev.activeDaysHistory, today].slice(-90);

  let nextStreak = prev.currentStreak;
  if (prev.lastActiveDate === today) {
    nextStreak = Math.max(1, prev.currentStreak);
  } else if (prev.lastActiveDate === yesterday) {
    nextStreak = Math.max(1, prev.currentStreak + 1);
  } else {
    nextStreak = 1;
  }

  return {
    ...prev,
    currentStreak: nextStreak,
    longestStreak: Math.max(prev.longestStreak, nextStreak),
    lastActiveDate: today,
    activeDaysHistory: activeHistory,
  };
}

function awardCappedNonWritingXp(prev: TeenProgressState, delta: number): TeenProgressState {
  const today = getLocalDateKey();
  const usedToday = prev.dailyNonWritingXpDate === today ? prev.dailyNonWritingXpAmount : 0;
  const remaining = Math.max(0, MAX_NON_WRITING_XP_PER_DAY - usedToday);
  const granted = Math.min(remaining, Math.max(0, delta));
  return {
    ...prev,
    xp: prev.xp + granted,
    dailyNonWritingXpDate: today,
    dailyNonWritingXpAmount: usedToday + granted,
  };
}

export interface ProgressActionOutcome {
  progress: TeenProgressState;
  xpEarned: number;
  leveledUpTo: WriterLevelInfo | null;
  newlyUnlockedBadges: WriterBadgeDef[];
  shouldCelebrate: boolean;
}

export function recordWritingSaveProgress(opts: {
  isEditing: boolean;
  wasAlreadyPublished: boolean;
  status: 'published' | 'draft';
  usedPromptDate?: string | null;
  wordCount: number;
}): ProgressActionOutcome {
  const prev = getTeenProgress();
  const prevLevel = getWriterLevel(prev.xp).current.level;

  let next = applyStreakForToday(prev);
  let xpEarned = 0;

  if (opts.status === 'published') {
    if (opts.isEditing && opts.wasAlreadyPublished) {
      xpEarned = opts.wordCount >= 40 ? 25 : 12;
      next = {
        ...next,
        xp: next.xp + xpEarned,
        reEditPublishedCount: next.reEditPublishedCount + 1,
      };
    } else {
      xpEarned = opts.wordCount >= 80 ? 60 : 35;
      next = {
        ...next,
        xp: next.xp + xpEarned,
      };
    }
  } else {
    xpEarned = 15;
    next = {
      ...next,
      xp: next.xp + xpEarned,
    };
  }

  if (
    opts.usedPromptDate &&
    !next.completedPromptDates.includes(opts.usedPromptDate)
  ) {
    xpEarned += 20;
    next = {
      ...next,
      xp: next.xp + 20,
      completedPromptDates: [...next.completedPromptDates, opts.usedPromptDate].slice(-60),
    };
  }

  const nextLevel = getWriterLevel(next.xp).current;
  const leveledUpTo = nextLevel.level > prevLevel ? nextLevel : null;

  const badgeAdditions: string[] = [];
  if (opts.status === 'published' && !next.unlockedBadges.includes('first-publish')) {
    badgeAdditions.push('first-publish');
  }
  if (next.currentStreak >= 3 && !next.unlockedBadges.includes('streak-3')) {
    badgeAdditions.push('streak-3');
  }
  if (badgeAdditions.length > 0) {
    next = {
      ...next,
      unlockedBadges: [...next.unlockedBadges, ...badgeAdditions],
    };
  }

  const newlyUnlockedBadges = WRITER_BADGES.filter((b) => badgeAdditions.includes(b.id));
  saveTeenProgress(next);

  return {
    progress: next,
    xpEarned,
    leveledUpTo,
    newlyUnlockedBadges,
    shouldCelebrate:
      opts.status === 'published' || Boolean(leveledUpTo) || newlyUnlockedBadges.length > 0,
  };
}

export type MicroProgressActionKind =
  | 'preview'
  | 'template'
  | 'prompt'
  | 'secret-create'
  | 'secret-unlock'
  | 'reaction';

export function recordMicroProgressAction(kind: MicroProgressActionKind): TeenProgressState {
  const prev = getTeenProgress();
  let next = prev;

  switch (kind) {
    case 'preview':
      next = awardCappedNonWritingXp(
        { ...prev, livePreviewUseCount: prev.livePreviewUseCount + 1 },
        5
      );
      break;
    case 'template':
      next = awardCappedNonWritingXp(
        { ...prev, templateUseCount: prev.templateUseCount + 1 },
        8
      );
      break;
    case 'prompt':
      next = awardCappedNonWritingXp(
        { ...prev, promptUseCount: prev.promptUseCount + 1 },
        8
      );
      break;
    case 'secret-create':
      next = awardCappedNonWritingXp(
        {
          ...prev,
          secretBlockCreateCount: prev.secretBlockCreateCount + 1,
          unlockedBadges: prev.unlockedBadges.includes('secret-keeper')
            ? prev.unlockedBadges
            : [...prev.unlockedBadges, 'secret-keeper'],
        },
        15
      );
      break;
    case 'secret-unlock':
      next = awardCappedNonWritingXp(
        {
          ...prev,
          secretBlockUnlockCount: prev.secretBlockUnlockCount + 1,
          unlockedBadges: prev.unlockedBadges.includes('secret-keeper')
            ? prev.unlockedBadges
            : [...prev.unlockedBadges, 'secret-keeper'],
        },
        10
      );
      break;
    case 'reaction':
      next = awardCappedNonWritingXp(prev, 2);
      break;
  }

  return saveTeenProgress(next);
}

// ============================================================================
// Client-side Mood Storage (Zero DB Schema Change)
// ============================================================================
export function getAllNoteMoods(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(NOTE_MOODS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, string>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getNoteMood(note: Pick<Note, 'slug' | 'tags'>): WriterMoodDef | null {
  const stored = getAllNoteMoods()[note.slug];
  if (stored) {
    const found = WRITING_MOODS.find((m) => m.id === stored);
    if (found) return found;
  }
  const lowerTags = (note.tags || []).map((t) => t.toLowerCase());
  for (const mood of WRITING_MOODS) {
    if (lowerTags.includes(mood.id) || lowerTags.includes(`mood-${mood.id}`)) {
      return mood;
    }
  }
  return null;
}

export function setNoteMood(slug: string, moodId: string | null): void {
  if (typeof window === 'undefined' || !slug) return;
  try {
    const current = getAllNoteMoods();
    if (!moodId) {
      delete current[slug];
    } else {
      current[slug] = moodId;
    }
    window.localStorage.setItem(NOTE_MOODS_STORAGE_KEY, JSON.stringify(current));
    window.dispatchEvent(new CustomEvent(TEEN_PROGRESS_EVENT));
  } catch {
    // ignore
  }
}

// ============================================================================
// Client-side Emoji Reactions (Zero DB Schema Change)
// ============================================================================
export interface NoteReactionSummary {
  counts: Record<ReactionEmoji, number>;
  userReacted: ReactionEmoji[];
  total: number;
}

interface StoredReactionItem {
  counts: Partial<Record<ReactionEmoji, number>>;
  userReacted: ReactionEmoji[];
}

function getStoredReactionMap(): Record<string, StoredReactionItem> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(NOTE_REACTIONS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, StoredReactionItem>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function getNoteReactions(slug: string): NoteReactionSummary {
  const item = getStoredReactionMap()[slug];
  const counts: Record<ReactionEmoji, number> = {
    '❤️': Number(item?.counts?.['❤️'] || 0),
    '🔥': Number(item?.counts?.['🔥'] || 0),
    '👏': Number(item?.counts?.['👏'] || 0),
    '🤩': Number(item?.counts?.['🤩'] || 0),
    '💡': Number(item?.counts?.['💡'] || 0),
  };
  const userReacted = Array.isArray(item?.userReacted)
    ? item.userReacted.filter((e): e is ReactionEmoji =>
        (REACTION_EMOJI_OPTIONS as readonly string[]).includes(e)
      )
    : [];
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  return { counts, userReacted, total };
}

export function toggleNoteReaction(slug: string, emoji: ReactionEmoji): NoteReactionSummary {
  const map = getStoredReactionMap();
  const current = map[slug] || { counts: {}, userReacted: [] };
  const already = current.userReacted.includes(emoji);

  const nextUserReacted = already
    ? current.userReacted.filter((e) => e !== emoji)
    : [...current.userReacted, emoji];

  const prevCount = Number(current.counts?.[emoji] || 0);
  const nextCount = already ? Math.max(0, prevCount - 1) : prevCount + 1;

  map[slug] = {
    counts: {
      ...current.counts,
      [emoji]: nextCount,
    },
    userReacted: nextUserReacted,
  };

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(NOTE_REACTIONS_STORAGE_KEY, JSON.stringify(map));
    } catch {
      // ignore
    }
  }

  if (!already) {
    recordMicroProgressAction('reaction');
  }

  return getNoteReactions(slug);
}

// ============================================================================
// Visual Block Analysis (for Mode Easy mastery)
// ============================================================================
export type VisualBlockKind =
  | 'heading'
  | 'bold'
  | 'italic'
  | 'quote'
  | 'bullet'
  | 'checklist'
  | 'callout'
  | 'image'
  | 'secret';

export function detectUsedVisualBlocks(notes: Note[]): Set<VisualBlockKind> {
  const used = new Set<VisualBlockKind>();
  for (const note of notes) {
    const md = note.contentMd || '';
    if (/^#{2,4}\s+\S/m.test(md)) used.add('heading');
    if (/\*\*[^*\n]+\*\*/.test(md)) used.add('bold');
    if (/(?:^|[^*])\*[^*\n]+\*(?:[^*]|$)/.test(md)) used.add('italic');
    if (/^>\s+\S/m.test(md)) used.add('quote');
    if (/^[-*+]\s+(?!\[[ xX]\])\S/m.test(md)) used.add('bullet');
    if (/^[-*+]\s+\[[ xX]\]\s+\S/m.test(md)) used.add('checklist');
    if (/^>\s*\*\*(?:Info|Tips|Catatan|Note|Penting)/im.test(md)) used.add('callout');
    if (extractPublicImages(md).length > 0) used.add('image');
    if (countLockedBlocks(md) > 0) used.add('secret');
  }
  return used;
}

// ============================================================================
// Unlockable Theme Palettes
// ============================================================================
export const STARTER_PALETTE_IDS = new Set<ThemePaletteId>([
  'ceria',
  'pop',
  'mint',
  'peach',
  'lavender',
  'professional',
  'youthful',
  'modern',
  'geeky',
  'feminist',
  'macho',
  'superman-1',
  'wordpress',
]);

export interface PaletteUnlockStatus {
  unlocked: boolean;
  requirementId: string;
  requirementEn: string;
}

export function getPaletteUnlockStatus(
  paletteId: ThemePaletteId,
  progress: TeenProgressState,
  proGateUnlocked: boolean
): PaletteUnlockStatus {
  if (proGateUnlocked || STARTER_PALETTE_IDS.has(paletteId)) {
    return { unlocked: true, requirementId: 'Tersedia', requirementEn: 'Unlocked' };
  }
  const lvl = getWriterLevel(progress.xp).current.level;
  const streak = Math.max(progress.longestStreak, getEffectiveDisplayStreak(progress));

  if (paletteId === 'superman-2' || paletteId === 'superman-3') {
    const ok = lvl >= 2;
    return {
      unlocked: ok,
      requirementId: 'Buka di Level 2',
      requirementEn: 'Unlock at Level 2',
    };
  }
  if (paletteId === 'somewhere-in-time' || paletteId === 'seventh-son' || paletteId === 'powerslave') {
    const ok = streak >= 3 || lvl >= 3;
    return {
      unlocked: ok,
      requirementId: 'Streak 3 hari atau Level 3',
      requirementEn: '3-day streak or Level 3',
    };
  }
  if (paletteId === 'live-after-death' || paletteId === 'the-trooper' || paletteId === 'final-frontier') {
    const ok = lvl >= 3;
    return {
      unlocked: ok,
      requirementId: 'Buka di Level 3',
      requirementEn: 'Unlock at Level 3',
    };
  }
  const ok = lvl >= 4 || progress.unlockedBadges.length >= 4;
  return {
    unlocked: ok,
    requirementId: 'Level 4 atau 4 Lencana',
    requirementEn: 'Level 4 or 4 Badges',
  };
}

// ============================================================================
// Popularity Milestones (Mode Easy Human Readers Motivation)
// ============================================================================
export interface PopularityMilestoneStep {
  target: number;
  titleId: string;
  titleEn: string;
  emoji: string;
  reached: boolean;
}

export const POPULARITY_MILESTONE_TARGETS: Array<{
  target: number;
  titleId: string;
  titleEn: string;
  emoji: string;
}> = [
  { target: 10, titleId: '10 Pembaca Pertama', titleEn: 'First 10 Readers', emoji: '🌱' },
  { target: 50, titleId: '50 Pembaca Aktif', titleEn: '50 Active Readers', emoji: '🔥' },
  { target: 100, titleId: 'Publikasi Populer!', titleEn: 'Popular Publication!', emoji: '🌟' },
  { target: 250, titleId: '250 Penggemar Tulisan', titleEn: '250 Loyal Readers', emoji: '🏆' },
  { target: 500, titleId: 'Bintang Muda 500!', titleEn: '500 Rising Star!', emoji: '👑' },
];

export function evaluatePopularityMilestones(humanViews: number): {
  humanViews: number;
  steps: PopularityMilestoneStep[];
  nextMilestone: PopularityMilestoneStep | null;
  progressToNextPct: number;
} {
  const safeViews = Math.max(0, Math.floor(humanViews));
  const steps: PopularityMilestoneStep[] = POPULARITY_MILESTONE_TARGETS.map((m) => ({
    ...m,
    reached: safeViews >= m.target,
  }));
  const nextMilestone = steps.find((s) => !s.reached) || null;
  const prevTarget = (() => {
    if (!nextMilestone) return 500;
    const idx = steps.findIndex((s) => s.target === nextMilestone.target);
    return idx > 0 ? steps[idx - 1].target : 0;
  })();
  const progressToNextPct = nextMilestone
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(((safeViews - prevTarget) / Math.max(1, nextMilestone.target - prevTarget)) * 100)
        )
      )
    : 100;

  return {
    humanViews: safeViews,
    steps,
    nextMilestone,
    progressToNextPct,
  };
}

// ============================================================================
// Sync Computed Badges (from Notes + Human Views + Gate 1)
// ============================================================================
export function syncComputedWriterBadges(
  notes: Note[],
  humanViews: number,
  proGateUnlocked: boolean
): TeenProgressState {
  const prev = getTeenProgress();
  const additions: string[] = [];

  const publishedCount = notes.filter((n) => n.status === 'published').length;
  const usedBlocks = detectUsedVisualBlocks(notes);
  const taggedNotesCount = notes.filter((n) => (n.tags || []).length >= 1).length;
  const hasSecret =
    notes.some((n) => countLockedBlocks(n.contentMd) > 0) ||
    prev.secretBlockCreateCount > 0 ||
    prev.secretBlockUnlockCount > 0;

  if (publishedCount >= 1 && !prev.unlockedBadges.includes('first-publish')) {
    additions.push('first-publish');
  }
  if (
    Math.max(prev.longestStreak, getEffectiveDisplayStreak(prev)) >= 3 &&
    !prev.unlockedBadges.includes('streak-3')
  ) {
    additions.push('streak-3');
  }
  if (
    usedBlocks.size >= 3 &&
    prev.livePreviewUseCount >= 1 &&
    !prev.unlockedBadges.includes('visual-architect')
  ) {
    additions.push('visual-architect');
  }
  if (taggedNotesCount >= 3 && !prev.unlockedBadges.includes('mood-explorer')) {
    additions.push('mood-explorer');
  }
  if (hasSecret && !prev.unlockedBadges.includes('secret-keeper')) {
    additions.push('secret-keeper');
  }
  if (humanViews >= 10 && !prev.unlockedBadges.includes('readers-10')) {
    additions.push('readers-10');
  }
  if (humanViews >= 100 && !prev.unlockedBadges.includes('popular-100')) {
    additions.push('popular-100');
  }
  if (proGateUnlocked && !prev.unlockedBadges.includes('pro-graduate')) {
    additions.push('pro-graduate');
  }

  if (additions.length === 0) return prev;
  return saveTeenProgress({
    ...prev,
    unlockedBadges: [...prev.unlockedBadges, ...additions],
  });
}

// ============================================================================
// GATE 1: 5-Parameter Measured Evaluation + 3-Question Readiness Quiz
// ============================================================================
export interface ProGatePillar {
  id: 'consistency' | 'visual-blocks' | 'organization' | 'privacy-identity' | 'level-quiz';
  titleId: string;
  titleEn: string;
  summaryId: string;
  summaryEn: string;
  currentLabelId: string;
  currentLabelEn: string;
  progressPct: number;
  passed: boolean;
}

export interface ProReadinessEvaluation {
  pillars: ProGatePillar[];
  passedCount: number;
  params1to4Met: boolean;
  allFiveMet: boolean;
  quizPassed: boolean;
  proGateUnlocked: boolean;
  isDeveloperBypass: boolean;
  levelInfo: ReturnType<typeof getWriterLevel>;
  streakDays: number;
  activeDaysCount: number;
  publishedCleanCount: number;
  distinctBlocksCount: number;
}

export function isDeveloperBackendSession(session: AdminSession | null | undefined): boolean {
  if (!session) return false;
  return session.method === 'github-pat' || session.method === 'd1-secret';
}

export function evaluateProReadiness(
  notes: Note[],
  config: DevLogConfig,
  progress: TeenProgressState,
  session?: AdminSession | null
): ProReadinessEvaluation {
  const isDeveloperBypass = isDeveloperBackendSession(session);
  const levelInfo = getWriterLevel(progress.xp);

  // 1. Konsistensi: >= 5 published notes (>= 80 clean words each) + >= 3-day streak OR >= 5 active days
  const publishedCleanCount = notes.filter((n) => {
    if (n.status !== 'published') return false;
    const words = extractPublicExcerpt(n.contentMd, 50_000)
      .split(/\s+/)
      .filter(Boolean).length;
    return words >= 80;
  }).length;
  const bestStreak = Math.max(progress.longestStreak, getEffectiveDisplayStreak(progress));
  const activeDaysCount = progress.activeDaysHistory.length;
  const streakOrActiveOk = bestStreak >= 3 || activeDaysCount >= 5;
  const consistencyPassed = publishedCleanCount >= 5 && streakOrActiveOk;
  const consistencyPct = Math.round(
    (Math.min(1, publishedCleanCount / 5) * 0.65 +
      Math.min(1, Math.max(bestStreak / 3, activeDaysCount / 5)) * 0.35) *
      100
  );

  // 2. Penguasaan Editor Visual: >= 3 distinct visual block types + >= 2 uses of Live Preview / Templates / Daily Prompts
  const usedBlocks = detectUsedVisualBlocks(notes);
  const distinctBlocksCount = usedBlocks.size;
  const interactiveToolUses =
    progress.livePreviewUseCount + progress.templateUseCount + progress.promptUseCount;
  const visualPassed = distinctBlocksCount >= 3 && interactiveToolUses >= 2;
  const visualPct = Math.round(
    (Math.min(1, distinctBlocksCount / 3) * 0.6 + Math.min(1, interactiveToolUses / 2) * 0.4) * 100
  );

  // 3. Organisasi & Revisi: >= 3 notes tagged across >= 2 distinct topics + >= 1 re-edit of published note
  const taggedNotes = notes.filter((n) => (n.tags || []).length >= 1);
  const distinctTopics = new Set(
    notes.flatMap((n) => (n.tags || []).map((t) => t.trim().toLowerCase()).filter(Boolean))
  ).size;
  const orgPassed =
    taggedNotes.length >= 3 && distinctTopics >= 2 && progress.reEditPublishedCount >= 1;
  const orgPct = Math.round(
    (Math.min(1, taggedNotes.length / 3) * 0.4 +
      Math.min(1, distinctTopics / 2) * 0.3 +
      Math.min(1, progress.reEditPublishedCount / 1) * 0.3) *
      100
  );

  // 4. Privasi & Identitas: >= 1 Catatan Rahasia created/unlocked + customized title/logo & author + palette set
  const hasSecretNote =
    notes.some((n) => countLockedBlocks(n.contentMd) > 0) ||
    progress.secretBlockCreateCount >= 1 ||
    progress.secretBlockUnlockCount >= 1;
  const cleanTitle = (config.site.logoText || config.site.title || '').trim();
  const cleanAuthor = (config.site.author || '').trim();
  const profileCustomized =
    Boolean(cleanTitle) &&
    cleanTitle.toLowerCase() !== 'mind log' &&
    Boolean(cleanAuthor) &&
    cleanAuthor.toLowerCase() !== 'developer owner';
  const privacyPassed = hasSecretNote && profileCustomized;
  const privacyPct = Math.round(
    ((hasSecretNote ? 0.5 : 0) + (profileCustomized ? 0.5 : 0)) * 100
  );

  // 5. Level & Kematangan: Level >= 3 (>= 250 XP) + Quiz passed
  const levelOk = levelInfo.current.level >= 3;
  const quizPassed = progress.proQuizPassed;
  const levelQuizPassed = levelOk && quizPassed;
  const levelQuizPct = Math.round(
    (Math.min(1, progress.xp / 250) * 0.6 + (quizPassed ? 0.4 : 0)) * 100
  );

  const pillars: ProGatePillar[] = [
    {
      id: 'consistency',
      titleId: '1. Konsistensi Menulis',
      titleEn: '1. Writing Consistency',
      summaryId: 'Terbitkan min. 5 tulisan (≥ 80 kata) dan capai streak 3 hari atau 5 hari aktif.',
      summaryEn: 'Publish at least 5 notes (≥ 80 words) and reach a 3-day streak or 5 active days.',
      currentLabelId: `${publishedCleanCount}/5 tulisan · Streak ${bestStreak}/3 hari`,
      currentLabelEn: `${publishedCleanCount}/5 notes · ${bestStreak}/3 day streak`,
      progressPct: consistencyPct,
      passed: consistencyPassed,
    },
    {
      id: 'visual-blocks',
      titleId: '2. Penguasaan Editor Visual',
      titleEn: '2. Visual Editor Mastery',
      summaryId: 'Pakai min. 3 jenis blok visual berbeda dan coba Pratinjau Langsung / Template ≥ 2x.',
      summaryEn: 'Use 3+ distinct visual blocks and try Live Preview / Templates at least 2 times.',
      currentLabelId: `${distinctBlocksCount}/3 blok · ${interactiveToolUses}/2 pratinjau/template`,
      currentLabelEn: `${distinctBlocksCount}/3 blocks · ${interactiveToolUses}/2 preview/templates`,
      progressPct: visualPct,
      passed: visualPassed,
    },
    {
      id: 'organization',
      titleId: '3. Organisasi & Revisi',
      titleEn: '3. Organization & Revision',
      summaryId: 'Beri tag pada 3+ tulisan di ≥ 2 topik berbeda, lalu perbaiki 1 tulisan terbit.',
      summaryEn: 'Tag 3+ notes across ≥ 2 topics and re-edit at least 1 published note.',
      currentLabelId: `${taggedNotes.length}/3 tag (${distinctTopics}/2 topik) · ${progress.reEditPublishedCount}/1 revisi`,
      currentLabelEn: `${taggedNotes.length}/3 tagged (${distinctTopics}/2 topics) · ${progress.reEditPublishedCount}/1 edits`,
      progressPct: orgPct,
      passed: orgPassed,
    },
    {
      id: 'privacy-identity',
      titleId: '4. Privasi & Identitas Ruang',
      titleEn: '4. Privacy & Studio Identity',
      summaryId: 'Buat/buka 1 Catatan Rahasia dan atur Nama Blog + Nama Penulis di Pengaturan.',
      summaryEn: 'Create/unlock 1 Secret Note and personalize your Blog Name + Writer Name in Settings.',
      currentLabelId: `${hasSecretNote ? 'Rahasia ✓' : 'Rahasia 0/1'} · ${profileCustomized ? 'Profil ✓' : 'Lengkapi Profil'}`,
      currentLabelEn: `${hasSecretNote ? 'Secret ✓' : 'Secret 0/1'} · ${profileCustomized ? 'Profile ✓' : 'Set Profile'}`,
      progressPct: privacyPct,
      passed: privacyPassed,
    },
    {
      id: 'level-quiz',
      titleId: '5. Level 3 & Kuis Kesiapan Pro',
      titleEn: '5. Level 3 & Pro Readiness Quiz',
      summaryId: 'Capai Level 3 (250 XP) dan jawab benar semua 3 soal Kuis Kesiapan Mode Pro.',
      summaryEn: 'Reach Level 3 (250 XP) and pass the 3-question Pro Readiness Quiz.',
      currentLabelId: `Lv.${levelInfo.current.level} (${progress.xp}/250 XP) · ${quizPassed ? 'Kuis Lulus ✓' : 'Kuis Belum'}`,
      currentLabelEn: `Lv.${levelInfo.current.level} (${progress.xp}/250 XP) · ${quizPassed ? 'Quiz Passed ✓' : 'Quiz Pending'}`,
      progressPct: levelQuizPct,
      passed: levelQuizPassed,
    },
  ];

  const passedCount = pillars.filter((p) => p.passed).length;
  const params1to4Met =
    consistencyPassed && visualPassed && orgPassed && privacyPassed;
  const allFiveMet = params1to4Met && levelQuizPassed;
  const proGateUnlocked = Boolean(progress.proGateUnlocked || allFiveMet || isDeveloperBypass);

  return {
    pillars,
    passedCount,
    params1to4Met,
    allFiveMet,
    quizPassed,
    proGateUnlocked,
    isDeveloperBypass,
    levelInfo,
    streakDays: bestStreak,
    activeDaysCount,
    publishedCleanCount,
    distinctBlocksCount,
  };
}

export interface ProQuizQuestion {
  id: string;
  questionId: string;
  questionEn: string;
  optionsId: string[];
  optionsEn: string[];
  correctIndex: number;
}

export const PRO_READINESS_QUIZ: ProQuizQuestion[] = [
  {
    id: 'quiz-secret',
    questionId: 'Kalau kamu mengunci bagian tulisan pakai "Catatan Rahasia", siapa yang bisa melihat isinya di mesin pencari?',
    questionEn: 'When you lock part of a note using "Secret Note", who can read the locked content in search engines?',
    optionsId: [
      'Google dan semua pengunjung langsung bisa membacanya',
      'Terkunci aman dengan sandimu dan tidak masuk ke ringkasan publik atau pencarian',
      'Otomatis terhapus setelah 24 jam',
    ],
    optionsEn: [
      'Google and every visitor can read it right away',
      'Safely locked with your passcode and excluded from public summaries or search',
      'Automatically deleted after 24 hours',
    ],
    correctIndex: 1,
  },
  {
    id: 'quiz-structure',
    questionId: 'Apa kebiasaan terbaik agar artikelmu nyaman dibaca dan rapi untuk pembaca maupun Mode Pro?',
    questionEn: 'What is the best habit to keep articles readable for both readers and Pro Mode?',
    optionsId: [
      'Menulis semua teks dalam satu paragraf super panjang tanpa subjudul',
      'Memakai satu judul utama, subjudul terstruktur, dan paragraf yang mudah dipindai',
      'Menempelkan kode acak di bagian atas artikel',
    ],
    optionsEn: [
      'Write everything in one giant paragraph with no subheadings',
      'Use one main title, clear subheadings, and easy-to-scan paragraphs',
      'Paste random script code at the top of every article',
    ],
    correctIndex: 1,
  },
  {
    id: 'quiz-pro-safety',
    questionId: 'Di Mode Pro terdapat pengaturan kode iklan dan skrip kustom. Kapan kode tersebut boleh diaktifkan untuk publik?',
    questionEn: 'Pro Mode includes ad code and custom script settings. When should those codes be enabled publicly?',
    optionsId: [
      'Hanya saat sudah punya bukti kode resmi yang valid (bukan contoh/dummy) dan aman',
      'Langsung aktifkan pakai angka acak seperti 123456 supaya terlihat keren',
      'Setiap kali membuat catatan harian biasa',
    ],
    optionsEn: [
      'Only when you have real verified official codes (no dummy placeholders) and safe markup',
      'Turn them on immediately with random numbers like 123456 so it looks fancy',
      'Every time you write a casual daily note',
    ],
    correctIndex: 0,
  },
];

export function markProQuizPassedAndUnlock(): TeenProgressState {
  const prev = getTeenProgress();
  const next: TeenProgressState = {
    ...prev,
    proQuizPassed: true,
    proGateUnlocked: true,
    xp: prev.xp + 50,
    unlockedBadges: prev.unlockedBadges.includes('pro-graduate')
      ? prev.unlockedBadges
      : [...prev.unlockedBadges, 'pro-graduate'],
  };
  return saveTeenProgress(next);
}

export function getEffectiveProMode(proGateUnlocked: boolean): boolean {
  if (!proGateUnlocked) return false;
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem('devlog_settings_experience_mode') === 'advanced';
  } catch {
    return false;
  }
}

export function setRequestedExperienceMode(
  mode: 'newbie' | 'advanced',
  proGateUnlocked: boolean
): 'newbie' | 'advanced' {
  const safeMode: 'newbie' | 'advanced' =
    mode === 'advanced' && proGateUnlocked ? 'advanced' : 'newbie';
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem('devlog_settings_experience_mode', safeMode);
      window.localStorage.setItem('devlog_editor_experience_mode', safeMode);
      window.dispatchEvent(new CustomEvent(TEEN_PROGRESS_EVENT));
    } catch {
      // ignore
    }
  }
  return safeMode;
}
