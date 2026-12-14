import schemaSqlRaw from '../../schema.sql?raw';
import {
  exportConfigJsContent,
  exportD1BootstrapConfigJsContent,
  getRuntimeConfig,
  normalizeWorkerBaseUrl,
} from './config';
import { checkWorkerSyncStatus, getWorkerScriptSource } from './workerSync';

export type InstallScenarioId =
  | 'github-pages'
  | 'cloudflare-d1'
  | 'cf-pages-github'
  | 'gh-pages-d1'
  | 'direct-upload-d1';

export type PrereqModuleId =
  | 'github-account-fork'
  | 'github-pages-enable'
  | 'github-pat'
  | 'cloudflare-account'
  | 'cloudflare-d1-worker'
  | 'cloudflare-pages-git'
  | 'local-build-upload'
  | 'worker-cors-sync';

export interface SetupWizardFormState {
  blogTitle: string;
  authorName: string;
  blogSlogan: string;
  githubOwner: string;
  githubRepo: string;
  workerUrl: string;
  pagesUrl: string;
  customDomain: string;
}

export interface SetupQuizState {
  domainChoice: 'free' | 'custom';
  featureChoice: 'simple' | 'complete';
  hideGithubChoice: boolean;
}

export interface SetupWizardPersistedState {
  selectedScenario: InstallScenarioId;
  activeStage: 0 | 1 | 2 | 3;
  quiz: SetupQuizState;
  form: SetupWizardFormState;
  completedStepIds: string[];
  domainPlatformHost: 'github-pages' | 'cloudflare-pages';
}

export interface InstallScenarioDef {
  id: InstallScenarioId;
  recommendedForTeen?: boolean;
  storageMode: 'github' | 'd1';
  usesGitHubRepo: boolean;
  usesGitHubPages: boolean;
  usesCloudflarePages: boolean;
  usesD1: boolean;
  usesLocalBuild: boolean;
  badgeId: string;
  badgeEn: string;
  titleId: string;
  titleEn: string;
  subtitleId: string;
  subtitleEn: string;
  hostingLabel: string;
  storageLabel: string;
  costLabelId: string;
  costLabelEn: string;
  modules: PrereqModuleId[];
}

export interface PrereqStepItem {
  id: string;
  titleId: string;
  titleEn: string;
  detailId: string;
  detailEn: string;
  patienceNoteId?: string;
  patienceNoteEn?: string;
  warningId?: string;
  warningEn?: string;
  externalUrl?: string;
  externalLabelId?: string;
  externalLabelEn?: string;
}

export interface PrereqModuleDef {
  id: PrereqModuleId;
  titleId: string;
  titleEn: string;
  summaryId: string;
  summaryEn: string;
  sharedNoteId: string;
  sharedNoteEn: string;
  steps: PrereqStepItem[];
}

const STORAGE_KEY = 'mindlog_setup_wizard_v1';

export const INSTALL_SCENARIOS: InstallScenarioDef[] = [
  {
    id: 'github-pages',
    recommendedForTeen: true,
    storageMode: 'github',
    usesGitHubRepo: true,
    usesGitHubPages: true,
    usesCloudflarePages: false,
    usesD1: false,
    usesLocalBuild: false,
    badgeId: 'Paling Direkomendasikan (Pemula)',
    badgeEn: 'Recommended for Beginners',
    titleId: 'Jalur 1 — Murni GitHub (Gratis & Paling Simpel)',
    titleEn: 'Path 1 — Pure GitHub (Free & Simplest)',
    subtitleId:
      'Cukup buat 1 akun GitHub. Tidak perlu daftar Cloudflare, tidak perlu kartu bank, dan langsung online di alamat username.github.io.',
    subtitleEn:
      'Only 1 GitHub account needed. No Cloudflare setup, no credit card, goes live at username.github.io.',
    hostingLabel: 'GitHub Pages',
    storageLabel: 'Repo GitHub (.md & WebP)',
    costLabelId: '100% Gratis (Repo Public)',
    costLabelEn: '100% Free (Public Repo)',
    modules: ['github-account-fork', 'github-pages-enable', 'github-pat'],
  },
  {
    id: 'cloudflare-d1',
    storageMode: 'd1',
    usesGitHubRepo: true,
    usesGitHubPages: false,
    usesCloudflarePages: true,
    usesD1: true,
    usesLocalBuild: false,
    badgeId: 'Fitur Lengkap & Repo Private',
    badgeEn: 'Full Features & Private Repo',
    titleId: 'Jalur 2 — Cloudflare Lengkap (Pages + D1 + Worker)',
    titleEn: 'Path 2 — Full Cloudflare (Pages + D1 + Worker)',
    subtitleId:
      'Repo GitHub bisa dibuat Private gratis, draft benar-benar tersembunyi, dapat statistik pembaca, komentar, dan paling siap untuk domain sendiri.',
    subtitleEn:
      'Supports free Private GitHub repos, truly private drafts, reader stats, comments, and seamless custom domains.',
    hostingLabel: 'Cloudflare Pages',
    storageLabel: 'Cloudflare D1 + Worker',
    costLabelId: 'Gratis (Kuota Free Tier)',
    costLabelEn: 'Free (Free Tier Quotas)',
    modules: [
      'github-account-fork',
      'cloudflare-account',
      'cloudflare-d1-worker',
      'cloudflare-pages-git',
      'worker-cors-sync',
    ],
  },
  {
    id: 'cf-pages-github',
    storageMode: 'github',
    usesGitHubRepo: true,
    usesGitHubPages: false,
    usesCloudflarePages: true,
    usesD1: false,
    usesLocalBuild: false,
    badgeId: 'Alternatif A — Private Tanpa Database',
    badgeEn: 'Alt A — Private Without Database',
    titleId: 'Model A — Cloudflare Pages + Penyimpanan GitHub',
    titleEn: 'Model A — Cloudflare Pages + GitHub Storage',
    subtitleId:
      'Mau repo GitHub Private gratis dan kecepatan CDN Cloudflare, tapi tidak mau repot membuat database D1 dan Worker.',
    subtitleEn:
      'Get free Private GitHub repos and Cloudflare CDN speed without setting up D1 or a Worker.',
    hostingLabel: 'Cloudflare Pages',
    storageLabel: 'Repo GitHub (.md & WebP)',
    costLabelId: 'Gratis (Bisa Repo Private)',
    costLabelEn: 'Free (Supports Private Repo)',
    modules: ['github-account-fork', 'cloudflare-account', 'cloudflare-pages-git', 'github-pat'],
  },
  {
    id: 'gh-pages-d1',
    storageMode: 'd1',
    usesGitHubRepo: true,
    usesGitHubPages: true,
    usesCloudflarePages: false,
    usesD1: true,
    usesLocalBuild: false,
    badgeId: 'Alternatif B — Alamat github.io + Database D1',
    badgeEn: 'Alt B — github.io Address + D1 Database',
    titleId: 'Model B — GitHub Pages + Database Cloudflare D1',
    titleEn: 'Model B — GitHub Pages + Cloudflare D1',
    subtitleId:
      'Tampilan tetap di-host gratis di github.io tanpa bikin Cloudflare Pages, tapi penyimpanan artikel pakai D1 agar draft tetap aman dan punya statistik.',
    subtitleEn:
      'Host free on github.io without Cloudflare Pages while storing notes in D1 for private drafts and analytics.',
    hostingLabel: 'GitHub Pages',
    storageLabel: 'Cloudflare D1 + Worker',
    costLabelId: 'Gratis (Wajib CORS Origin Tepat)',
    costLabelEn: 'Free (Strict CORS Origin)',
    modules: [
      'github-account-fork',
      'cloudflare-account',
      'cloudflare-d1-worker',
      'github-pages-enable',
      'worker-cors-sync',
    ],
  },
  {
    id: 'direct-upload-d1',
    storageMode: 'd1',
    usesGitHubRepo: false,
    usesGitHubPages: false,
    usesCloudflarePages: true,
    usesD1: true,
    usesLocalBuild: true,
    badgeId: 'Alternatif C — Tanpa Akun GitHub',
    badgeEn: 'Alt C — Without GitHub Account',
    titleId: 'Model C — Build di Komputer + Direct Upload Cloudflare',
    titleEn: 'Model C — Local Build + Cloudflare Direct Upload',
    subtitleId:
      'Untuk yang ingin lepas dari GitHub (atau dibantu guru/orang tua memakai laptop dengan Node.js) lalu drag-and-drop folder dist ke Cloudflare.',
    subtitleEn:
      'For users who prefer skipping GitHub (or with a mentor/laptop running Node.js) and uploading dist/ directly.',
    hostingLabel: 'Cloudflare Pages (Direct Upload)',
    storageLabel: 'Cloudflare D1 + Worker',
    costLabelId: 'Gratis (Butuh Laptop + Node.js)',
    costLabelEn: 'Free (Requires Laptop + Node.js)',
    modules: [
      'cloudflare-account',
      'cloudflare-d1-worker',
      'local-build-upload',
      'worker-cors-sync',
    ],
  },
];

export const PREREQ_MODULES: Record<PrereqModuleId, PrereqModuleDef> = {
  'github-account-fork': {
    id: 'github-account-fork',
    titleId: 'Balok A · Akun GitHub & Salin Kode Blog',
    titleEn: 'Block A · GitHub Account & Copy Blog Code',
    summaryId: 'Punya rumah kode sendiri di GitHub sebelum mulai mengatur blog.',
    summaryEn: 'Get your own copy of the blog code in GitHub before configuring anything.',
    sharedNoteId: 'Dipakai di Jalur GitHub, Full Cloudflare, Model A, dan Model B.',
    sharedNoteEn: 'Shared across Pure GitHub, Full Cloudflare, Model A, and Model B.',
    steps: [
      {
        id: 'gh-signup',
        titleId: 'Buat atau login akun GitHub gratis',
        titleEn: 'Create or sign in to a free GitHub account',
        detailId:
          'Buka github.com lalu daftar pakai email aktif. Setelah itu buka kotak masuk emailmu untuk verifikasi akun.',
        detailEn:
          'Open github.com and sign up with an active email, then verify your email address from your inbox.',
        patienceNoteId:
          'Jika muncul puzzle verifikasi manusia (captcha), selesaikan pelan-pelan di tab GitHub lalu kembali ke sini.',
        patienceNoteEn:
          'If a human verification puzzle appears, finish it in the GitHub tab and come back here.',
        externalUrl: 'https://github.com/signup',
        externalLabelId: 'Buka Halaman Daftar GitHub',
        externalLabelEn: 'Open GitHub Sign Up',
      },
      {
        id: 'gh-fork',
        titleId: 'Salin (Fork) kode proyek Mind Log ke akunmu',
        titleEn: 'Fork the Mind Log repository to your account',
        detailId:
          'Buka halaman repositori sumber Mind Log, klik tombol Fork di pojok kanan atas, lalu beri nama repo (misalnya: mind-log atau catatan-ku).',
        detailEn:
          'Open the Mind Log source repository, click Fork in the top-right corner, and pick a repo name (for example: mind-log).',
        warningId:
          'Penting: Jika memakai GitHub Pages gratis, biarkan repo tetap Public. Jika memakai Cloudflare Pages, kamu boleh memilih Private.',
        warningEn:
          'Important: Free GitHub Pages requires a Public repo. Cloudflare Pages supports Private repos for free.',
      },
    ],
  },
  'github-pages-enable': {
    id: 'github-pages-enable',
    titleId: 'Balok E · Nyalakan Hosting GitHub Pages',
    titleEn: 'Block E · Turn On GitHub Pages Hosting',
    summaryId: 'Agar kode di GitHub berubah menjadi alamat website sungguhan.',
    summaryEn: 'Turns your GitHub repository into a live website URL.',
    sharedNoteId: 'Dipakai bersama di Jalur Murni GitHub dan Model B (GitHub Pages + D1).',
    sharedNoteEn: 'Shared across Pure GitHub and Model B (GitHub Pages + D1).',
    steps: [
      {
        id: 'gh-pages-source',
        titleId: 'Ubah sumber Pages menjadi "GitHub Actions"',
        titleEn: 'Set Pages source to "GitHub Actions"',
        detailId:
          'Di repo GitHub hasil fork kamu, buka Settings → menu Pages di sebelah kiri → pada bagian Source, ganti menjadi GitHub Actions.',
        detailEn:
          'In your forked repo, open Settings → Pages on the left → change Source to GitHub Actions.',
        warningId:
          'Jangan pilih "Deploy from a branch", karena proyek ini sudah memiliki robot build otomatis di .github/workflows/deploy.yml.',
        warningEn:
          'Do not choose "Deploy from a branch" because this project already builds automatically via .github/workflows/deploy.yml.',
      },
      {
        id: 'gh-pages-wait',
        titleId: 'Jalankan / cek tab Actions sampai centang hijau',
        titleEn: 'Check the Actions tab until the build turns green',
        detailId:
          'Buka tab Actions di repo. Jika belum berjalan otomatis setelah kamu simpan config.js nanti, klik "Deploy Mind Log ke GitHub Pages" → Run workflow.',
        detailEn:
          'Open the Actions tab in your repo. If it has not started after you commit config.js, click "Deploy Mind Log" → Run workflow.',
        patienceNoteId:
          'Normalnya butuh 1–2 menit. Jangan panik kalau halaman sempat 404 saat robot masih bekerja.',
        patienceNoteEn:
          'Usually takes 1–2 minutes. Do not worry if the URL briefly shows 404 while building.',
      },
    ],
  },
  'github-pat': {
    id: 'github-pat',
    titleId: 'Balok B · Buat Kunci Tulis GitHub (Token PAT)',
    titleEn: 'Block B · Create GitHub Writing Key (Fine-Grained PAT)',
    summaryId: 'Kunci pribadi untuk masuk ke Ruang Tulis dan menyimpan cerita ke GitHub.',
    summaryEn: 'Your personal key to sign in to Writing Studio and save stories to GitHub.',
    sharedNoteId: 'Dipakai di Jalur Murni GitHub dan Model A (CF Pages + GitHub Storage).',
    sharedNoteEn: 'Shared across Pure GitHub and Model A (CF Pages + GitHub Storage).',
    steps: [
      {
        id: 'gh-pat-create',
        titleId: 'Buat Fine-Grained Token khusus 1 repo ini saja',
        titleEn: 'Create a Fine-Grained Token scoped to this 1 repo',
        detailId:
          'Klik tombol di bawah untuk membuka pembuat token GitHub. Beri nama "Blog Mind Log", pada Repository access pilih "Only select repositories" (pilih repomu), lalu buka Repository permissions → cari "Contents" → ubah menjadi "Read and write".',
        detailEn:
          'Open the GitHub token creator below. Name it "Mind Log Editor", select "Only select repositories" (pick your repo), then under Repository permissions set "Contents" to "Read and write".',
        warningId:
          'JANGAN PERNAH menempelkan token github_pat_... ini ke dalam file public/config.js! Token hanya ditempel di kotak Login Ruang Tulis di browser.',
        warningEn:
          'NEVER paste your github_pat_... token inside public/config.js! Only enter it in the browser Writing Studio login box.',
        externalUrl: 'https://github.com/settings/personal-access-tokens/new',
        externalLabelId: 'Buka Pembuat Token GitHub',
        externalLabelEn: 'Open GitHub Token Generator',
      },
    ],
  },
  'cloudflare-account': {
    id: 'cloudflare-account',
    titleId: 'Balok C1 · Buat Akun Cloudflare Gratis',
    titleEn: 'Block C1 · Create Free Cloudflare Account',
    summaryId: 'Akun gratis untuk menjalankan database D1, Worker, atau hosting Cloudflare Pages.',
    summaryEn: 'Free account for running D1 database, Worker API, or Cloudflare Pages hosting.',
    sharedNoteId: 'Dipakai bersama oleh Jalur Full Cloudflare, Model A, Model B, dan Model C.',
    sharedNoteEn: 'Shared across Full Cloudflare, Model A, Model B, and Model C.',
    steps: [
      {
        id: 'cf-signup',
        titleId: 'Daftar akun Cloudflare paket Free ($0)',
        titleEn: 'Sign up for a Free ($0) Cloudflare account',
        detailId:
          'Buka dash.cloudflare.com, daftar dengan email aktif, lalu verifikasi email. Tidak perlu memasukkan kartu kredit untuk paket gratis.',
        detailEn:
          'Open dash.cloudflare.com, sign up with an active email, and verify it. No credit card is required for the free tier.',
        externalUrl: 'https://dash.cloudflare.com/sign-up',
        externalLabelId: 'Buka Daftar Cloudflare',
        externalLabelEn: 'Open Cloudflare Sign Up',
      },
    ],
  },
  'cloudflare-d1-worker': {
    id: 'cloudflare-d1-worker',
    titleId: 'Balok D · Siapkan Database D1 & Worker API',
    titleEn: 'Block D · Set Up D1 Database & Worker API',
    summaryId:
      'Membuat tempat simpan artikel & foto di Cloudflare D1, lalu memasang Worker sebagai penjaganya.',
    summaryEn:
      'Creates your D1 database for notes & photos, then deploys the Worker API in front of it.',
    sharedNoteId:
      'Dipakai oleh Full Cloudflare, Model B (GH Pages + D1), dan Model C (Direct Upload + D1).',
    sharedNoteEn: 'Shared across Full Cloudflare, Model B, and Model C.',
    steps: [
      {
        id: 'cf-d1-create',
        titleId: 'Buat Database D1 & jalankan isi schema.sql',
        titleEn: 'Create a D1 Database & run schema.sql',
        detailId:
          'Di Cloudflare Dashboard, buka Storage & Databases → D1 SQL Database → Create (beri nama mindlog-db). Setelah jadi, buka tab Console, tempel seluruh kode schema.sql (pakai tombol Salin di bawah), lalu klik Execute.',
        detailEn:
          'In Cloudflare Dashboard, open Storage & Databases → D1 SQL Database → Create (name it mindlog-db). Open the Console tab, paste schema.sql (use the Copy button below), and click Execute.',
        patienceNoteId:
          'Pastikan muncul 7 tabel di tab Tables (notes, images, page_views, page_views_daily_archive, auth_rate_limits, site_config, comments).',
        patienceNoteEn:
          'Verify 7 tables appear under Tables (notes, images, page_views, page_views_daily_archive, auth_rate_limits, site_config, comments).',
        externalUrl: 'https://dash.cloudflare.com/',
        externalLabelId: 'Buka Cloudflare Dashboard',
        externalLabelEn: 'Open Cloudflare Dashboard',
      },
      {
        id: 'cf-worker-deploy',
        titleId: 'Buat Worker & tempel kode worker.js',
        titleEn: 'Create a Worker & paste worker.js',
        detailId:
          'Masuk ke Compute (Workers) / Workers & Pages → Create → Create Worker (beri nama mindlog-api) → Deploy → Edit code. Hapus kode contoh, tempel seluruh kode worker.js (pakai tombol Salin di bawah), lalu klik Deploy. Catat URL Worker-mu (akhiran .workers.dev).',
        detailEn:
          'Go to Workers & Pages → Create → Create Worker (name it mindlog-api) → Deploy → Edit code. Replace the sample code with worker.js (use Copy below) and click Deploy. Save your *.workers.dev URL.',
      },
      {
        id: 'cf-worker-bindings',
        titleId: 'Sambungkan Binding "DB" dan Secret "ADMIN_SECRET" di Worker',
        titleEn: 'Attach "DB" Binding & "ADMIN_SECRET" Secret in Worker',
        detailId:
          'Masih di halaman Worker mindlog-api: buka Settings → Bindings → Add → D1 database (Variable name wajib persis: DB, pilih mindlog-db). Lalu buka Variables and Secrets → Add → pilih tipe Secret → nama: ADMIN_SECRET → tempel password acak dari generator di bawah.',
        detailEn:
          'Inside Worker mindlog-api: open Settings → Bindings → Add → D1 database (exact Variable name: DB, select mindlog-db). Next, under Variables and Secrets → Add → type Secret → name: ADMIN_SECRET → paste a strong random password.',
        warningId:
          'Awas tertukar! Binding DB dan ADMIN_SECRET dipasang di menu WORKER, bukan di Cloudflare Pages.',
        warningEn:
          'Do not mix these up! Attach the DB binding and ADMIN_SECRET inside the WORKER settings, not Pages.',
      },
    ],
  },
  'cloudflare-pages-git': {
    id: 'cloudflare-pages-git',
    titleId: 'Balok C2 · Hubungkan Repo GitHub ke Cloudflare Pages',
    titleEn: 'Block C2 · Connect GitHub Repo to Cloudflare Pages',
    summaryId: 'Membuat tampilan website tampil super cepat melalui jaringan Cloudflare.',
    summaryEn: 'Deploys your frontend website onto Cloudflare’s global CDN.',
    sharedNoteId: 'Dipakai oleh Jalur Full Cloudflare dan Model A (CF Pages + GitHub Storage).',
    sharedNoteEn: 'Shared across Full Cloudflare and Model A (CF Pages + GitHub Storage).',
    steps: [
      {
        id: 'cf-pages-connect',
        titleId: 'Create Pages → Connect to Git dengan preset Vite',
        titleEn: 'Create Pages → Connect to Git with Vite preset',
        detailId:
          'Di Cloudflare Dashboard, buka Workers & Pages → Create → tab Pages → Connect to Git → pilih repo Mind Log milikmu. Isi persis: Framework preset = Vite, Build command = npm run build, Build output directory = dist.',
        detailEn:
          'In Cloudflare Dashboard, go to Workers & Pages → Create → Pages → Connect to Git → pick your Mind Log repo. Set Framework preset = Vite, Build command = npm run build, Build output directory = dist.',
        patienceNoteId:
          'Setelah klik Save and Deploy, tunggu 1–2 menit hingga keluar alamat sementara seperti https://mind-log.pages.dev.',
        patienceNoteEn:
          'After clicking Save and Deploy, wait 1–2 minutes until your https://*.pages.dev URL is ready.',
      },
    ],
  },
  'local-build-upload': {
    id: 'local-build-upload',
    titleId: 'Balok G · Build di Komputer & Direct Upload ke Pages',
    titleEn: 'Block G · Local Build & Direct Upload to Pages',
    summaryId: 'Mengemas kode jadi folder dist di laptop lalu tarik-lepas ke Cloudflare Pages.',
    summaryEn: 'Build the dist folder on your laptop, then drag-and-drop it into Cloudflare Pages.',
    sharedNoteId: 'Khusus Model C (Murni Cloudflare tanpa akun GitHub).',
    sharedNoteEn: 'Specific to Model C (Pure Cloudflare without GitHub).',
    steps: [
      {
        id: 'local-node-build',
        titleId: 'Siapkan Node.js, letakkan config.js, lalu jalankan build',
        titleEn: 'Install Node.js, place config.js, and run build',
        detailId:
          'Pastikan Node.js 20+ terpasang di laptop. Ekstrak folder proyek Mind Log, simpan file public/config.js dari Tahap 3 nanti, lalu jalankan "npm install" dan "npm run build" di terminal (atau pakai skrip bantu di bawah).',
        detailEn:
          'Ensure Node.js 20+ is installed. Unzip Mind Log, save public/config.js from Step 3, then run "npm install" and "npm run build" in your terminal.',
      },
      {
        id: 'cf-direct-upload',
        titleId: 'Upload folder dist ke Cloudflare Pages (Direct Upload)',
        titleEn: 'Upload the dist folder to Cloudflare Pages (Direct Upload)',
        detailId:
          'Buka Cloudflare Dashboard → Workers & Pages → Create → tab Pages → pilih "Upload assets" / "Direct Upload". Tarik dan lepas folder "dist" hasil build lalu klik Deploy site.',
        detailEn:
          'Open Cloudflare Dashboard → Workers & Pages → Create → Pages → "Upload assets" / "Direct Upload". Drag and drop the built "dist" folder and click Deploy site.',
      },
    ],
  },
  'worker-cors-sync': {
    id: 'worker-cors-sync',
    titleId: 'Balok H · Izinkan Alamat Blog di Worker (ALLOWED_ORIGIN)',
    titleEn: 'Block H · Allow Your Blog Address in Worker (ALLOWED_ORIGIN)',
    summaryId:
      'Langkah penutup wajib agar Cloudflare Worker mau melayani permintaan dari halaman blogmu.',
    summaryEn:
      'Final required bridge so your Cloudflare Worker trusts requests coming from your blog URL.',
    sharedNoteId:
      'Dilakukan PALING AKHIR setelah alamat blog (*.pages.dev / *.github.io) sudah muncul—anti bingung urutan!',
    sharedNoteEn:
      'Done LAST once your blog URL (*.pages.dev / *.github.io) exists—prevents chicken-and-egg confusion!',
    steps: [
      {
        id: 'cf-allowed-origin-set',
        titleId: 'Tempel nilai ALLOWED_ORIGIN dari Tahap 3 ke Worker Settings',
        titleEn: 'Paste ALLOWED_ORIGIN from Step 3 into Worker Settings',
        detailId:
          'Buka lagi Worker mindlog-api → Settings → Variables and Secrets → Add Variable → nama: ALLOWED_ORIGIN → tempel nilai exact yang sudah dirapikan otomatis oleh GUI di Tahap 3 (lalu klik Deploy/Save).',
        detailEn:
          'Re-open Worker mindlog-api → Settings → Variables and Secrets → Add Variable → name: ALLOWED_ORIGIN → paste the exact origin generated in Step 3 (and Deploy/Save).',
        warningId:
          'Khusus Model B (GitHub Pages + D1): ALLOWED_ORIGIN TIDAK boleh memakai nama repo di belakang (harus https://username.github.io, bukan .../mind-log)!',
        warningEn:
          'For Model B (GitHub Pages + D1): ALLOWED_ORIGIN must NOT include the repo subpath (use https://username.github.io, not .../mind-log)!',
      },
    ],
  },
};

export function resolveScenarioFromQuiz(quiz: SetupQuizState): InstallScenarioId {
  if (quiz.hideGithubChoice) {
    return 'direct-upload-d1';
  }
  if (quiz.domainChoice === 'free') {
    return quiz.featureChoice === 'simple' ? 'github-pages' : 'gh-pages-d1';
  }
  return quiz.featureChoice === 'simple' ? 'cf-pages-github' : 'cloudflare-d1';
}

export function getScenarioById(id: InstallScenarioId): InstallScenarioDef {
  return INSTALL_SCENARIOS.find((s) => s.id === id) || INSTALL_SCENARIOS[0];
}

export function createDefaultWizardState(): SetupWizardPersistedState {
  const runtime = getRuntimeConfig();
  return {
    selectedScenario: 'github-pages',
    activeStage: 0,
    quiz: {
      domainChoice: 'free',
      featureChoice: 'simple',
      hideGithubChoice: false,
    },
    form: {
      blogTitle:
        runtime.site.title && runtime.site.title !== 'PROYEK'
          ? runtime.site.title
          : 'Catatanku',
      authorName:
        runtime.site.author && runtime.site.author !== 'Pak Proyek'
          ? runtime.site.author
          : 'Penulis Muda',
      blogSlogan: runtime.site.logoSlogan || 'Cerita, ide, dan catatan seruku',
      githubOwner: runtime.github.owner || '',
      githubRepo: runtime.github.repo || 'mind-log',
      workerUrl: '',
      pagesUrl: '',
      customDomain: '',
    },
    completedStepIds: [],
    domainPlatformHost: 'github-pages',
  };
}

export function loadWizardState(): SetupWizardPersistedState {
  const fallback = createDefaultWizardState();
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SetupWizardPersistedState>;
    const validScenario = INSTALL_SCENARIOS.some((s) => s.id === parsed.selectedScenario)
      ? (parsed.selectedScenario as InstallScenarioId)
      : fallback.selectedScenario;
    const stageNum = Number(parsed.activeStage);
    const activeStage =
      stageNum === 0 || stageNum === 1 || stageNum === 2 || stageNum === 3 ? stageNum : 0;
    return {
      selectedScenario: validScenario,
      activeStage,
      quiz: {
        ...fallback.quiz,
        ...(parsed.quiz || {}),
      },
      form: {
        ...fallback.form,
        ...(parsed.form || {}),
      },
      completedStepIds: Array.isArray(parsed.completedStepIds)
        ? parsed.completedStepIds.filter((s): s is string => typeof s === 'string')
        : [],
      domainPlatformHost:
        parsed.domainPlatformHost === 'cloudflare-pages' ? 'cloudflare-pages' : 'github-pages',
    };
  } catch {
    return fallback;
  }
}

export function saveWizardState(state: SetupWizardPersistedState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage errors
  }
}

export function getSchemaSqlSource(): string {
  return schemaSqlRaw.trimEnd() + '\n';
}

export function getWorkerJsSource(): string {
  return getWorkerScriptSource();
}

export function generateStrongAdminSecret(length = 36): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789-_';
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
  }
  let out = '';
  for (let i = 0; i < length; i += 1) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export function extractCleanOrigin(rawUrl: string): string {
  const trimmed = (rawUrl || '').trim();
  if (!trimmed) return '';
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(withProto);
    if (!parsed.hostname || parsed.origin === 'null') return '';
    return parsed.origin;
  } catch {
    return '';
  }
}

export function buildExpectedBlogUrl(
  scenarioId: InstallScenarioId,
  form: SetupWizardFormState
): string {
  const customClean = extractCleanOrigin(form.customDomain);
  if (customClean) return customClean;

  const owner = form.githubOwner.trim();
  const repo = form.githubRepo.trim() || 'mind-log';

  if (scenarioId === 'github-pages' || scenarioId === 'gh-pages-d1') {
    if (!owner) return 'https://username.github.io/mind-log';
    if (repo.toLowerCase() === `${owner.toLowerCase()}.github.io`) {
      return `https://${owner.toLowerCase()}.github.io`;
    }
    return `https://${owner.toLowerCase()}.github.io/${repo}`;
  }

  const pagesClean = extractCleanOrigin(form.pagesUrl);
  if (pagesClean) return pagesClean;
  return 'https://nama-proyek.pages.dev';
}

export function buildAllowedOriginCsv(
  scenarioId: InstallScenarioId,
  form: SetupWizardFormState
): string {
  const origins: string[] = [];
  const pushOrigin = (candidate: string) => {
    const clean = extractCleanOrigin(candidate);
    if (clean && !origins.includes(clean)) {
      origins.push(clean);
    }
  };

  const owner = form.githubOwner.trim();
  if ((scenarioId === 'github-pages' || scenarioId === 'gh-pages-d1') && owner) {
    pushOrigin(`https://${owner.toLowerCase()}.github.io`);
  }
  if (form.pagesUrl.trim()) {
    pushOrigin(form.pagesUrl);
  }
  if (form.customDomain.trim()) {
    pushOrigin(form.customDomain);
  }

  if (origins.length === 0) {
    return scenarioId === 'gh-pages-d1'
      ? 'https://username.github.io'
      : 'https://nama-proyek.pages.dev';
  }
  return origins.join(',');
}

export function generateWizardConfigJs(
  scenarioId: InstallScenarioId,
  form: SetupWizardFormState,
  language: 'id-ID' | 'en-US' = 'id-ID'
): string {
  const scenario = getScenarioById(scenarioId);
  const base = getRuntimeConfig();

  const cleanWorker = normalizeWorkerBaseUrl(form.workerUrl);
  const cleanCustomDomain = extractCleanOrigin(form.customDomain);

  const customized = {
    ...base,
    storageMode: scenario.storageMode,
    site: {
      ...base.site,
      title: form.blogTitle.trim() || 'Catatanku',
      logoText: form.blogTitle.trim() || 'Catatanku',
      logoSlogan: form.blogSlogan.trim(),
      author: form.authorName.trim() || 'Penulis Muda',
      footerCopyright: form.authorName.trim() || form.blogTitle.trim() || 'Catatanku',
      footerWhatsapp: '',
      baseUrl: cleanCustomDomain || '',
      language,
      palette: 'ceria' as const,
      paletteMode: 'light' as const,
      readingFontPreset: 'pelajar' as const,
      frontpageSeoTitle: '',
      frontpageOgTitle: '',
      frontpageSeoDescription: '',
      frontpageSocialHook: '',
    },
    github: {
      owner: scenario.storageMode === 'github' ? form.githubOwner.trim() || 'USERNAME_GITHUB_ANDA' : '',
      repo: scenario.storageMode === 'github' ? form.githubRepo.trim() || 'mind-log' : '',
      branch: 'main',
      notesPath: 'content/notes',
      imagesPath: 'content/images',
    },
    d1: {
      workerUrl: scenario.usesD1
        ? cleanWorker || 'https://mindlog-api.AKUN_ANDA.workers.dev'
        : '',
    },
    admin: {
      passwordHash: '',
    },
  };

  if (scenario.usesD1) {
    return exportD1BootstrapConfigJsContent(customized);
  }
  return exportConfigJsContent(customized);
}

export function generateWranglerHelperScript(form: SetupWizardFormState): string {
  const pagesProject =
    (form.blogTitle || 'mind-log')
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'mind-log';
  return `#!/usr/bin/env bash
set -euo pipefail

# Skrip Bantu Setup Mind Log (Model C — Cloudflare D1 + Direct Upload)
# Pastikan Node.js 20+ sudah terpasang sebelum menjalankan skrip ini.

echo "1. Login ke Cloudflare Wrangler (jika belum)..."
npx wrangler login

echo "2. Membuat Database D1 mindlog-db..."
npx wrangler d1 create mindlog-db || true

echo "3. Menjalankan schema.sql ke database remote..."
npx wrangler d1 execute mindlog-db --remote --file=./schema.sql

echo "4. Membangun folder dist/..."
npm install
npm run build

echo "5. Mengunggah folder dist/ ke Cloudflare Pages..."
npx wrangler pages project create "${pagesProject}" --production-branch main || true
npx wrangler pages deploy dist --project-name "${pagesProject}"

echo "Selesai! Jangan lupa atur Binding DB & Secret ADMIN_SECRET di Cloudflare Worker."
`;
}

export interface DiagnosticCheckItem {
  id: string;
  labelId: string;
  labelEn: string;
  status: 'ok' | 'warn' | 'error';
  messageId: string;
  messageEn: string;
  fixHintId?: string;
  fixHintEn?: string;
}

export async function runLiveInstallationDiagnostics(
  scenarioId: InstallScenarioId,
  form: SetupWizardFormState,
  en: boolean
): Promise<DiagnosticCheckItem[]> {
  const scenario = getScenarioById(scenarioId);
  const results: DiagnosticCheckItem[] = [];

  if (scenario.usesGitHubRepo) {
    const owner = form.githubOwner.trim();
    const repo = form.githubRepo.trim() || 'mind-log';
    if (!owner) {
      results.push({
        id: 'gh-repo',
        labelId: '1. Cek Repository GitHub',
        labelEn: '1. Check GitHub Repository',
        status: 'error',
        messageId: 'Username GitHub belum diisi pada formulir Tahap 3.',
        messageEn: 'GitHub username has not been filled in Step 3 yet.',
        fixHintId: 'Isi username GitHub kamu di Tahap 3 lalu jalankan cek lagi.',
        fixHintEn: 'Fill in your GitHub username in Step 3 and run the check again.',
      });
    } else {
      try {
        const repoRes = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}`, {
          headers: { Accept: 'application/vnd.github+json' },
        });
        if (repoRes.ok) {
          const data = (await repoRes.json()) as { private?: boolean; default_branch?: string };
          results.push({
            id: 'gh-repo',
            labelId: '1. Cek Repository GitHub',
            labelEn: '1. Check GitHub Repository',
            status: 'ok',
            messageId: `Repository ${owner}/${repo} ditemukan dan dapat diakses (branch ${data.default_branch || 'main'}).`,
            messageEn: `Repository ${owner}/${repo} found and accessible (branch ${data.default_branch || 'main'}).`,
          });

          // Inspect public/config.js from raw GitHub if public
          const branch = data.default_branch || 'main';
          try {
            const rawRes = await fetch(
              `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(branch)}/public/config.js?t=${Date.now()}`
            );
            if (rawRes.ok) {
              const txt = await rawRes.text();
              if (/github_pat_|ghp_/i.test(txt)) {
                results.push({
                  id: 'gh-config',
                  labelId: '2. Cek Keamanan & Isi public/config.js',
                  labelEn: '2. Check public/config.js Safety & Content',
                  status: 'error',
                  messageId: 'Bahaya! Ditemukan token rahasia GitHub di dalam file public/config.js.',
                  messageEn: 'Danger! A GitHub secret token was found inside public/config.js.',
                  fixHintId:
                    'Segera hapus token dari public/config.js dan cabut token lama di GitHub Settings, lalu buat token baru.',
                  fixHintEn:
                    'Immediately remove the token from public/config.js, revoke the old token in GitHub Settings, and generate a new one.',
                });
              } else if (scenario.storageMode === 'github') {
                const pointsToOwner =
                  txt.includes(`"${owner}"`) || txt.includes(`'${owner}'`);
                const stillD1 = /"storageMode"\s*:\s*"d1"|storageMode\s*:\s*['"]d1['"]/i.test(txt);
                if (stillD1 || !pointsToOwner) {
                  results.push({
                    id: 'gh-config',
                    labelId: '2. Cek Isi public/config.js',
                    labelEn: '2. Check public/config.js Content',
                    status: 'warn',
                    messageId:
                      'File public/config.js di GitHub masih memakai pengaturan lama atau belum mengarah ke akunmu.',
                    messageEn:
                      'public/config.js on GitHub still appears to point to old template values instead of your account.',
                    fixHintId:
                      'Salin config.js baru dari Tahap 3, lalu tempel dan Commit ke file public/config.js di GitHub.',
                    fixHintEn:
                      'Copy the new config.js from Step 3 and commit it to public/config.js on GitHub.',
                  });
                } else {
                  results.push({
                    id: 'gh-config',
                    labelId: '2. Cek Isi public/config.js',
                    labelEn: '2. Check public/config.js Content',
                    status: 'ok',
                    messageId: `File public/config.js sudah mengarah ke ${owner}/${repo} dan aman dari token bocor.`,
                    messageEn: `public/config.js points cleanly to ${owner}/${repo} with no leaked secrets.`,
                  });
                }
              } else if (scenario.usesD1) {
                const cleanW = normalizeWorkerBaseUrl(form.workerUrl);
                if (cleanW && !txt.includes(cleanW)) {
                  results.push({
                    id: 'gh-config',
                    labelId: '2. Cek Koneksi Bootstrap public/config.js',
                    labelEn: '2. Check public/config.js Bootstrap',
                    status: 'warn',
                    messageId:
                      'URL Worker di public/config.js GitHub belum cocok dengan URL Worker di Tahap 3 (abaikan jika kamu pakai Env Var di Cloudflare Pages).',
                    messageEn:
                      'Worker URL in GitHub public/config.js does not match Step 3 yet (ignore if using Cloudflare Pages Env Vars).',
                    fixHintId:
                      'Jika tidak memakai Env Var VITE_D1_WORKER_URL di Pages, perbarui public/config.js dengan kode 6-baris dari Tahap 3.',
                    fixHintEn:
                      'Unless you set VITE_D1_WORKER_URL in Pages Env Vars, update public/config.js with the 6-line snippet from Step 3.',
                  });
                } else {
                  results.push({
                    id: 'gh-config',
                    labelId: '2. Cek Koneksi Bootstrap public/config.js',
                    labelEn: '2. Check public/config.js Bootstrap',
                    status: 'ok',
                    messageId: 'File public/config.js terlihat rapi dan aman.',
                    messageEn: 'public/config.js looks clean and safe.',
                  });
                }
              }
            }
          } catch {
            // ignore raw fetch errors
          }
        } else if (repoRes.status === 404) {
          results.push({
            id: 'gh-repo',
            labelId: '1. Cek Repository GitHub',
            labelEn: '1. Check GitHub Repository',
            status: scenario.usesCloudflarePages ? 'warn' : 'error',
            messageId: scenario.usesCloudflarePages
              ? `Repo ${owner}/${repo} tidak ditemukan secara publik (normal jika kamu menyetelnya Private untuk Cloudflare Pages, atau mungkin salah ketik).`
              : `Repo ${owner}/${repo} tidak ditemukan. Untuk GitHub Pages gratis, repo harus sudah di-Fork dan berstatus Public.`,
            messageEn: scenario.usesCloudflarePages
              ? `Repo ${owner}/${repo} is not publicly visible (expected if Private for Cloudflare Pages, or check for typos).`
              : `Repo ${owner}/${repo} was not found. Free GitHub Pages requires the forked repo to be Public.`,
            fixHintId: scenario.usesCloudflarePages
              ? 'Pastikan ejaan username dan nama repo sudah benar.'
              : 'Pastikan kamu sudah klik Fork dan visibilitas repo adalah Public.',
            fixHintEn: scenario.usesCloudflarePages
              ? 'Double-check your username and repository spelling.'
              : 'Make sure you forked the repo and set visibility to Public.',
          });
        } else {
          results.push({
            id: 'gh-repo',
            labelId: '1. Cek Repository GitHub',
            labelEn: '1. Check GitHub Repository',
            status: 'warn',
            messageId: `GitHub membalas status ${repoRes.status}. Coba lagi beberapa saat.`,
            messageEn: `GitHub returned status ${repoRes.status}. Try again shortly.`,
          });
        }
      } catch {
        results.push({
          id: 'gh-repo',
          labelId: '1. Cek Repository GitHub',
          labelEn: '1. Check GitHub Repository',
          status: 'warn',
          messageId: 'Tidak dapat menghubungi GitHub saat ini. Periksa koneksi internetmu.',
          messageEn: 'Could not reach GitHub right now. Check your internet connection.',
        });
      }
    }
  }

  if (scenario.usesD1) {
    const cleanWorker = normalizeWorkerBaseUrl(form.workerUrl);
    if (!cleanWorker) {
      results.push({
        id: 'd1-worker',
        labelId: 'Cek Kesehatan Cloudflare Worker & D1',
        labelEn: 'Check Cloudflare Worker & D1 Health',
        status: 'error',
        messageId: 'URL Worker belum diisi di formulir Tahap 3.',
        messageEn: 'Worker URL is still empty in Step 3.',
        fixHintId: 'Salin URL *.workers.dev dari Cloudflare Worker lalu tempel di Tahap 3.',
        fixHintEn: 'Copy your *.workers.dev URL from Cloudflare Worker and paste it in Step 3.',
      });
    } else {
      const health = await checkWorkerSyncStatus(cleanWorker, en);
      if (health.reason === 'unreachable') {
        results.push({
          id: 'd1-worker',
          labelId: 'Cek Kesehatan Cloudflare Worker',
          labelEn: 'Check Cloudflare Worker Health',
          status: 'error',
          messageId: `Worker di ${cleanWorker} belum merespons (${health.errorDetail || 'tidak terjangkau'}).`,
          messageEn: `Worker at ${cleanWorker} did not respond (${health.errorDetail || 'unreachable'}).`,
          fixHintId:
            'Pastikan worker.js sudah diklik Deploy di Cloudflare, dan URL-nya berawalan https://...workers.dev.',
          fixHintEn:
            'Ensure you clicked Deploy on worker.js in Cloudflare and the URL starts with https://...workers.dev.',
        });
      } else {
        results.push({
          id: 'd1-worker',
          labelId: 'Cek Kesehatan Cloudflare Worker',
          labelEn: 'Check Cloudflare Worker Health',
          status: health.upToDate ? 'ok' : 'warn',
          messageId: health.upToDate
            ? `Worker aktif dan memakai versi terbaru (${health.remoteVersion}).`
            : `Worker aktif, tapi versinya berbeda (${health.remoteVersion || 'lama'}). Disarankan salin ulang worker.js terbaru.`,
          messageEn: health.upToDate
            ? `Worker is live and up to date (${health.remoteVersion}).`
            : `Worker is live, but version differs (${health.remoteVersion || 'legacy'}). Consider re-pasting latest worker.js.`,
        });

        // Probe /api/notes to verify DB binding & schema.sql tables & CORS
        try {
          const notesRes = await fetch(`${cleanWorker}/api/notes?limit=1&t=${Date.now()}`, {
            method: 'GET',
            cache: 'no-store',
          });
          if (notesRes.ok) {
            results.push({
              id: 'd1-db',
              labelId: 'Cek Sambungan Database D1 & Tabel',
              labelEn: 'Check D1 Database Binding & Tables',
              status: 'ok',
              messageId: 'Database D1 terhubung (Binding DB) dan tabel schema.sql siap dipakai!',
              messageEn: 'D1 Database is connected (DB binding) and schema.sql tables are ready!',
            });
          } else {
            const errText = await notesRes.text().catch(() => '');
            const isMissingTable = /no such table|notes/i.test(errText);
            const isOriginErr = notesRes.status === 403;
            results.push({
              id: 'd1-db',
              labelId: 'Cek Sambungan Database D1 & CORS',
              labelEn: 'Check D1 Database & CORS',
              status: isOriginErr ? 'warn' : 'error',
              messageId: isOriginErr
                ? 'Worker memblokir domain halaman ini (403 CORS) — itu normal jika ALLOWED_ORIGIN sudah dikunci hanya untuk alamat blogmu.'
                : isMissingTable
                ? 'Database D1 tersambung, tetapi tabel dari schema.sql belum dijalankan!'
                : `Worker membalas error ${notesRes.status} saat mengecek database D1.`,
              messageEn: isOriginErr
                ? 'Worker blocked this preview origin (403 CORS) — expected if ALLOWED_ORIGIN is already locked to your blog domain.'
                : isMissingTable
                ? 'D1 is bound, but schema.sql tables have not been executed yet!'
                : `Worker returned status ${notesRes.status} while checking D1.`,
              fixHintId: isOriginErr
                ? 'Pastikan ALLOWED_ORIGIN di Worker sudah persis berisi hasil salin dari Tahap 3, lalu tes buka langsung website blogmu.'
                : isMissingTable
                ? 'Buka D1 Console di Cloudflare, tempel schema.sql dari Balok D, lalu klik Execute.'
                : 'Cek menu Settings → Bindings di Worker: pastikan ada D1 Database bernama tepat "DB".',
              fixHintEn: isOriginErr
                ? 'Make sure ALLOWED_ORIGIN in Worker matches Step 3, then test opening your live blog URL.'
                : isMissingTable
                ? 'Open D1 Console in Cloudflare, paste schema.sql from Block D, and click Execute.'
                : 'Check Worker Settings → Bindings and verify a D1 database binding named exactly "DB" exists.',
            });
          }
        } catch {
          results.push({
            id: 'd1-db',
            labelId: 'Cek Sambungan Database D1 & CORS',
            labelEn: 'Check D1 Database & CORS',
            status: 'warn',
            messageId:
              'Request lintas domain ke /api/notes tertahan CORS browser. Cek lagi apakah Binding DB & ALLOWED_ORIGIN di Worker sudah diisi.',
            messageEn:
              'Cross-origin request to /api/notes was blocked by browser CORS. Verify DB binding and ALLOWED_ORIGIN in Worker.',
          });
        }
      }
    }
  }

  return results;
}
