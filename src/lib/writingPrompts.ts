export interface DailyPromptItem {
  id: string;
  titleId: string;
  titleEn: string;
  promptId: string;
  promptEn: string;
  suggestedMood: string;
  suggestedTags: string[];
  starterId: string;
  starterEn: string;
}

export interface StarterTemplateItem {
  id: string;
  emoji: string;
  nameId: string;
  nameEn: string;
  descId: string;
  descEn: string;
  moodId: string;
  suggestedTags: string[];
  titlePlaceholderId: string;
  titlePlaceholderEn: string;
  contentId: string;
  contentEn: string;
}

export const DAILY_WRITING_PROMPTS: DailyPromptItem[] = [
  {
    id: 'prompt-weekend-highlight',
    titleId: 'Momen Paling Seru Minggu Ini',
    titleEn: 'Best Moment of This Week',
    promptId:
      'Ceritakan satu kejadian paling seru atau lucu yang kamu alami minggu ini. Apa yang bikin momen itu susah dilupakan?',
    promptEn:
      'Tell the story of one exciting or funny moment from this week. What made it unforgettable?',
    suggestedMood: 'seru',
    suggestedTags: ['cerita', 'harian'],
    starterId: `## Apa yang Terjadi?\n\nHari ini aku ingin cerita tentang momen yang bikin senyum-senyum sendiri...\n\n## Kenapa Ini Berkesan?\n\n- Hal paling lucu: \n- Pelajaran yang aku dapat: \n\n> "Hari biasa bisa jadi spesial kalau kita mau menceritakannya."`,
    starterEn: `## What Happened?\n\nToday I want to write about a moment that made my whole week brighter...\n\n## Why It Stuck With Me\n\n- Funniest part: \n- One thing I learned: \n\n> "Even an ordinary day turns special once you write it down."`,
  },
  {
    id: 'prompt-fav-game-or-movie',
    titleId: 'Review Jujur Game atau Film Favorit',
    titleEn: 'Honest Review: Favorite Game or Movie',
    promptId:
      'Kalau temanmu minta rekomendasi game, anime, atau film terbaik versi kamu sekarang, mana yang kamu pilih dan kenapa?',
    promptEn:
      'If a friend asked for your top game, anime, or movie recommendation right now, what would you pick and why?',
    suggestedMood: 'ide',
    suggestedTags: ['review', 'hobi'],
    starterId: `## Pilihan Utama Aku\n\nJudul: **Tulis judulnya di sini**\n\n## 3 Alasan Wajib Coba\n\n1. Ceritanya bikin penasaran\n2. Visual dan musiknya keren\n3. Seru dibahas bareng teman\n\n## Nilai Versi Aku\n\n- Skor: **9/10**\n- Cocok buat yang suka: `,
    starterEn: `## My Top Pick\n\nTitle: **Write the title here**\n\n## 3 Reasons to Try It\n\n1. The story hooks you right away\n2. Awesome visuals and soundtrack\n3. Fun to talk about with friends\n\n## My Rating\n\n- Score: **9/10**\n- Best for fans of: `,
  },
  {
    id: 'prompt-new-skill',
    titleId: 'Skill Baru yang Lagi Dipelajari',
    titleEn: 'A New Skill I Am Learning',
    promptId:
      'Lagi belajar hal baru apa belakangan ini? Bisa menggambar, ngoding, main gitar, masak, atau trik belajar cepat!',
    promptEn:
      'What new skill are you practicing lately? Drawing, coding, guitar, cooking, or a smart study trick!',
    suggestedMood: 'belajar',
    suggestedTags: ['belajar', 'tips'],
    starterId: `## Lagi Belajar Apa?\n\nMinggu ini aku mulai mencoba hal baru yaitu...\n\n## Bagian Tersulit vs Terseru\n\n- **Yang bikin pusing:** \n- **Yang paling seru:** \n\n## Target Kecil Besok\n\n- [ ] Latihan 15 menit\n- [ ] Catat progres hari ke-2`,
    starterEn: `## What Am I Learning?\n\nThis week I started practicing a brand new skill...\n\n## Hardest vs. Funniest Part\n\n- **Tricky part:** \n- **Best part:** \n\n## Tiny Goal for Tomorrow\n\n- [ ] Practice for 15 minutes\n- [ ] Log day 2 progress`,
  },
  {
    id: 'prompt-playlist-mood',
    titleId: '3 Lagu yang Menggambarkan Harimu',
    titleEn: '3 Songs That Match Your Day',
    promptId:
      'Pilih 3 lagu yang paling sering kamu putar minggu ini dan jelaskan kapan lagu itu paling pas didengarkan.',
    promptEn:
      'Pick 3 songs on repeat this week and describe the exact mood or moment each one fits.',
    suggestedMood: 'bahagia',
    suggestedTags: ['musik', 'playlist'],
    starterId: `## Soundtrack Hari Ini\n\n1. **Lagu Pembuka Pagi** — Bikin semangat bangun.\n2. **Lagu Fokus Ngerjain Tugas** — Biar tenang tapi tetap jalan.\n3. **Lagu Santai Sore** — Pas banget buat istirahat.\n\n> Musik bikin suasana catatan jadi lebih hidup!`,
    starterEn: `## Today's Soundtrack\n\n1. **Morning Starter Track** — Instant energy boost.\n2. **Homework Focus Track** — Calm rhythm without distractions.\n3. **Evening Chill Track** — Perfect for unwinding.\n\n> Good music turns any memory into a scene.`,
  },
  {
    id: 'prompt-secret-goal',
    titleId: 'Rencana Rahasia Bulan Depan',
    titleEn: 'Secret Goal for Next Month',
    promptId:
      'Punya target pribadi atau kejutan yang belum mau diceritakan ke semua orang? Tulis di sini dan kunci bagian rahasianya!',
    promptEn:
      'Have a personal goal or surprise you are not ready to share with everyone? Write it down and lock the secret part!',
    suggestedMood: 'curhat',
    suggestedTags: ['jurnal', 'target'],
    starterId: `## Target Terbuka Aku\n\nBulan ini aku ingin jadi lebih konsisten menulis dan mencoba hal kreatif baru.\n\n## Daftar Langkah Kecil\n\n- [ ] Siapkan ide tulisan setiap akhir pekan\n- [ ] Rapikan catatan belajar\n\n*Tip: Klik tombol **Catatan Rahasia** di toolbar untuk mengunci impian rahasiamu!*`,
    starterEn: `## My Public Goal\n\nThis month I want to stay consistent with writing and explore new creative ideas.\n\n## Small Steps\n\n- [ ] Collect story ideas every weekend\n- [ ] Organize study notes\n\n*Tip: Click **Secret Note** in the toolbar to lock your private dream!*`,
  },
  {
    id: 'prompt-unpopular-opinion',
    titleId: 'Pendapat Unik Versi Kamu',
    titleEn: 'A Fun Hot Take of Yours',
    promptId:
      'Tulis satu pendapat ringan yang menurutmu benar tapi teman-temanmu sering beda pendapat (contoh: es krim enakan dimakan pas hujan!).',
    promptEn:
      'Share one fun harmless opinion you stand by even when friends disagree (like eating ice cream on rainy days!).',
    suggestedMood: 'cerita',
    suggestedTags: ['opini', 'seru'],
    starterId: `## Pendapat Unik Aku\n\nMenurutku, **tulis pendapatmu di sini** itu sebenarnya ide yang jenius.\n\n## Buktinya:\n\n- Alasan pertama\n- Alasan kedua\n\nKamu tim setuju atau tim beda pendapat?`,
    starterEn: `## My Fun Hot Take\n\nI honestly believe **write your take here** is actually a great idea.\n\n## Here Is Why:\n\n- Reason one\n- Reason two\n\nAre you on my team or do you disagree?`,
  },
];

export const STARTER_TEMPLATES: StarterTemplateItem[] = [
  {
    id: 'tpl-daily-story',
    emoji: '📖',
    nameId: 'Cerita Harian',
    nameEn: 'Daily Story',
    descId: 'Curhat seru tentang hari ini dengan subjudul rapi.',
    descEn: 'Fun daily story with clean sections and quote.',
    moodId: 'bahagia',
    suggestedTags: ['cerita', 'harian'],
    titlePlaceholderId: 'Hari Ini Seru Banget Karena...',
    titlePlaceholderEn: 'Today Was Awesome Because...',
    contentId: `## Awal Cerita\n\nHari ini dimulai dengan suasana yang santai, tapi tiba-tiba ada kejadian menarik...\n\n## Bagian Paling Berkesan\n\nYang paling bikin aku ingat terus adalah:\n\n- Momen pertama yang bikin kaget\n- Hal kecil yang bikin senang\n\n> "Setiap hari punya cerita kecil yang layak disimpan."\n\n## Kesimpulan Singkat\n\nBesok aku ingin mencoba hal baru lagi dan menulis kelanjutannya di sini!`,
    contentEn: `## How It Started\n\nThe day started pretty calm, and then something unexpected happened...\n\n## Best Part of the Day\n\nWhat stood out most to me was:\n\n- The surprise moment\n- One small win that made me smile\n\n> "Every ordinary day hides a story worth keeping."\n\n## Quick Wrap-Up\n\nTomorrow I want to try something new and write part two here!`,
  },
  {
    id: 'tpl-review',
    emoji: '🎮',
    nameId: 'Review Game / Film',
    nameEn: 'Game / Movie Review',
    descId: 'Ulas game, anime, buku, atau film favoritmu.',
    descEn: 'Review your favorite game, anime, book, or movie.',
    moodId: 'seru',
    suggestedTags: ['review', 'hobi'],
    titlePlaceholderId: 'Review Jujur: [Nama Game atau Film]',
    titlePlaceholderEn: 'Honest Review: [Game or Movie Title]',
    contentId: `## Kenalan Dulu\n\nAku baru saja selesai mencoba/menonton judul ini dan rasanya wajib banget dibahas!\n\n## Hal yang Paling Keren\n\n- **Cerita & Dunia:** Bikin penasaran dari awal sampai akhir.\n- **Karakter Favorit:** Punya sifat unik dan dialog yang seru.\n\n## Checklist Penilaian\n\n- [x] Seru dimainkan / ditonton ulang\n- [x] Layak direkomendasikan ke teman\n\n## Skor Akhir\n\nAku kasih nilai **9/10** karena seru banget buat mengisi waktu luang.`,
    contentEn: `## First Impressions\n\nI just finished playing/watching this and had to write down my thoughts!\n\n## What Stood Out\n\n- **World & Story:** Kept me hooked from start to finish.\n- **Favorite Character:** Fun personality and memorable lines.\n\n## Quick Checklist\n\n- [x] Worth replaying / rewatching\n- [x] Easy to recommend to friends\n\n## Final Score\n\nI rate it **9/10** for pure fun and creativity.`,
  },
  {
    id: 'tpl-howto',
    emoji: '🛠️',
    nameId: 'Tutorial Singkat',
    nameEn: 'Quick How-To Guide',
    descId: 'Bagikan cara mudah atau tips belajar favorit.',
    descEn: 'Share simple step-by-step tips or study tricks.',
    moodId: 'belajar',
    suggestedTags: ['tutorial', 'belajar'],
    titlePlaceholderId: 'Cara Mudah [Topik Tips Kamu]',
    titlePlaceholderEn: 'Easy Guide: How to [Your Topic]',
    contentId: `## Kenapa Tips Ini Berguna?\n\nDulu aku sering bingung waktu mulai, tapi setelah tahu trik ini semuanya jadi jauh lebih cepat.\n\n## Langkah-Langkah Praktis\n\n1. Siapkan bahan atau catatan dasarnya dulu.\n2. Kerjakan satu bagian kecil selama 15 menit tanpa distraksi.\n3. Cek hasilnya dan simpan hal penting yang berhasil.\n\n> **Info Penting:** Jangan takut salah di percobaan pertama — semua kreator hebat juga mulai dari latihan!`,
    contentEn: `## Why This Trick Works\n\nI used to get stuck right at the start, until I tried these simple steps.\n\n## Step-by-Step\n\n1. Gather your basic tools or notes first.\n2. Focus on one small chunk for 15 minutes.\n3. Review what worked and save your best trick.\n\n> **Pro Tip:** Mistakes on the first try are totally normal — every creator starts by practicing!`,
  },
  {
    id: 'tpl-top-list',
    emoji: '✨',
    nameId: 'Daftar Hal Seru',
    nameEn: 'Fun Top List',
    descId: 'Buat daftar rekomendasi lagu, tempat, atau ide.',
    descEn: 'Build a top list of songs, snacks, apps, or ideas.',
    moodId: 'ide',
    suggestedTags: ['daftar', 'rekomendasi'],
    titlePlaceholderId: '5 Hal Paling Seru Tentang...',
    titlePlaceholderEn: 'Top 5 Coolest Things About...',
    contentId: `## Daftar Pilihan Versi Aku\n\nIni dia daftar hal-hal yang lagi paling aku suka minggu ini:\n\n## 1. Pilihan Pertama\nJelaskan singkat kenapa ini masuk peringkat atas.\n\n## 2. Pilihan Kedua\nApa hal unik yang bikin ini beda dari yang lain?\n\n## 3. Target Selanjutnya\n\n- [ ] Coba ide baru minggu depan\n- [ ] Tanya rekomendasi teman`,
    contentEn: `## My Personal Picks\n\nHere is my current list of favorites from this week:\n\n## 1. First Pick\nWrite why this made the top of your list.\n\n## 2. Second Pick\nWhat makes this one special or underrated?\n\n## 3. Next Up\n\n- [ ] Try one new idea next week\n- [ ] Ask friends for their favorites`,
  },
  {
    id: 'tpl-secret-diary',
    emoji: '🔒',
    nameId: 'Catatan Rahasia',
    nameEn: 'Secret Diary',
    descId: 'Bagian depan bisa dibaca umum, isi rahasia dikunci!',
    descEn: 'Public intro on top, secret reflection locked safely!',
    moodId: 'curhat',
    suggestedTags: ['jurnal', 'rahasia'],
    titlePlaceholderId: 'Catatan Rahasia: Pikiran Hari Ini',
    titlePlaceholderEn: 'Secret Journal: Thoughts Today',
    contentId: `## Bagian Terbuka\n\nHari ini banyak hal berjalan di kepalaku. Bagian ini boleh dibaca siapa saja sebagai pembuka cerita.\n\n## Pesan Untuk Diri Sendiri\n\n> Pelan-pelan saja, yang penting terus bergerak maju dan tetap jadi diri sendiri.\n\n*(Blok di bawah ini cocok kamu isi lewat tombol **Catatan Rahasia** di toolbar agar hanya bisa dibuka pakai sandi!)*`,
    contentEn: `## Public Intro\n\nA lot happened today, and this opening part is safe for anyone to read.\n\n## Note to Future Me\n\n> Take it one step at a time, stay curious, and keep creating.\n\n*(Use the **Secret Note** button on the toolbar to add a locked section only you can open!)*`,
  },
];

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt);
}

export function getDailyPromptForDate(dateKey = getLocalDateKey(), offset = 0): DailyPromptItem {
  const num = Number(dateKey.replace(/-/g, '')) || 1;
  const len = DAILY_WRITING_PROMPTS.length;
  const idx = (((num + offset) % len) + len) % len;
  return DAILY_WRITING_PROMPTS[idx] || DAILY_WRITING_PROMPTS[0];
}

export interface EasySparkCard {
  id: 'spark-random-week' | 'spark-obsessed-media' | 'spark-secret-confession' | 'spark-daily-quest';
  emoji: string;
  tone: 'sky' | 'violet' | 'amber' | 'emerald';
  headlineId: string;
  headlineEn: string;
  sublineId: string;
  sublineEn: string;
  privateNoteLabelId?: string;
  privateNoteLabelEn?: string;
  isSecretPrivate?: boolean;
  isDailyQuest?: boolean;
  suggestedMood: string;
  suggestedTags: string[];
  starterId: string;
  starterEn: string;
}

export const EASY_SPARK_CARDS: EasySparkCard[] = [
  {
    id: 'spark-random-week',
    emoji: '🤪',
    tone: 'sky',
    headlineId: 'Cerita paling random minggu ini…',
    headlineEn: 'Most random story this week…',
    sublineId: 'Kejadian lucu atau tak terduga yang masih kebayang.',
    sublineEn: 'A funny or unexpected moment still stuck in your head.',
    suggestedMood: 'seru',
    suggestedTags: ['cerita', 'harian'],
    starterId: 'Minggu ini ada satu momen paling random yang bikin aku mikir "kok bisa ya?": ',
    starterEn: 'This week I had the most random moment that made me think "how did that even happen?": ',
  },
  {
    id: 'spark-obsessed-media',
    emoji: '🎮',
    tone: 'violet',
    headlineId: 'Game/Film yang bikin aku nggak berhenti mikir…',
    headlineEn: "Game or movie I can't stop thinking about…",
    sublineId: 'Ceritain bagian paling seru atau karakter favoritmu.',
    sublineEn: 'Share the coolest scene, twist, or favorite character.',
    suggestedMood: 'ide',
    suggestedTags: ['game', 'hobi'],
    starterId: 'Akhir-akhir ini aku lagi kepikiran terus sama satu judul favoritku, yaitu ',
    starterEn: "Lately I can't stop thinking about one favorite title, and it's ",
  },
  {
    id: 'spark-secret-confession',
    emoji: '🔒',
    tone: 'amber',
    headlineId: 'Hal yang pengen aku ceritain tapi malu…',
    headlineEn: 'Something I want to share, just for me…',
    sublineId: 'Curhat santai di ruang aman pribadimu.',
    sublineEn: 'Write honestly in your own private corner.',
    privateNoteLabelId: 'hanya kamu yang bisa baca',
    privateNoteLabelEn: 'only you can read this',
    isSecretPrivate: true,
    suggestedMood: 'curhat',
    suggestedTags: ['jurnal', 'cerita'],
    starterId: 'Sebenarnya ada satu hal yang selama ini masih aku simpan sendiri: ',
    starterEn: 'Honestly, there is one thing I have been keeping to myself lately: ',
  },
  {
    id: 'spark-daily-quest',
    emoji: '🔥',
    tone: 'emerald',
    headlineId: 'Tantangan Hari Ini (+20 XP)',
    headlineEn: "Today's Challenge (+20 XP)",
    sublineId: 'Selesaikan pemantik harian dan klaim bonus XP saat terbit.',
    sublineEn: 'Complete today’s prompt and earn bonus XP on publish.',
    isDailyQuest: true,
    suggestedMood: 'bahagia',
    suggestedTags: ['cerita', 'ide'],
    starterId: 'Menurutku hal paling menarik dari tantangan hari ini adalah ',
    starterEn: 'What excites me most about today’s challenge is ',
  },
];

export function buildFirstSentenceTitleSuggestion(contentMd: string, en = false): string {
  const cleanedLines = String(contentMd || '')
    .split(/\r?\n/)
    .map((line) =>
      line
        .replace(/^\s{0,3}(?:#{1,6}|>|- \[[ xX]\]|-|\*|\d+\.)\s*/g, '')
        .replace(/[*_`~]/g, '')
        .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .trim()
    )
    .filter((line) => line.length >= 4 && !line.startsWith('<!--'));

  const firstLine = cleanedLines[0] || '';
  if (!firstLine) {
    return en ? 'My Story Today' : 'Ceritaku Hari Ini';
  }
  const firstSentence = firstLine.split(/[.!?](?:\s|$)/)[0]?.trim() || firstLine;
  const words = firstSentence.split(/\s+/).filter(Boolean);
  let candidate = words.slice(0, 8).join(' ');
  if (candidate.length > 56) {
    candidate = candidate.slice(0, 56).replace(/\s+\S*$/, '').trim();
  }
  candidate = candidate.replace(/[:;,—-]+$/g, '').trim();
  if (!candidate) {
    return en ? 'My Story Today' : 'Ceritaku Hari Ini';
  }
  return candidate.charAt(0).toUpperCase() + candidate.slice(1);
}

