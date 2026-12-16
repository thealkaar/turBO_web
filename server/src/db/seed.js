import crypto from 'node:crypto';

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString();
}

function yearsAgoToday(years) {
  const d = new Date();
  d.setFullYear(d.getFullYear() - years);
  return d.toISOString();
}

function dateStr(offsetDays = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

export function createInitialSeed() {
  const today = dateStr(0);
  const yesterday = dateStr(-1);
  const twoDaysAgo = dateStr(-2);

  const habit1 = crypto.randomUUID();
  const habit2 = crypto.randomUUID();
  const habit3 = crypto.randomUUID();
  const habit4 = crypto.randomUUID();

  return {
    profile: {
      name: 'Alok',
      spaceName: 'Alkaar',
      tagline: 'Your private digital universe.',
      vaultPinHash: null,
      passcodeHash: null,
    },
    tasks: [
      {
        id: crypto.randomUUID(),
        title: 'Write evening reflection & review weekly goals',
        notes: 'Keep it honest and short.',
        due_date: today,
        priority: 'high',
        completed: false,
        completed_at: null,
        created_at: daysAgo(1),
      },
      {
        id: crypto.randomUUID(),
        title: 'Push Alkaar Personal OS initial prototype',
        notes: 'Test Quick Capture and Global Search.',
        due_date: today,
        priority: 'medium',
        completed: true,
        completed_at: daysAgo(0),
        created_at: daysAgo(2),
      },
      {
        id: crypto.randomUUID(),
        title: 'Read 20 pages before sleep',
        notes: '',
        due_date: today,
        priority: 'low',
        completed: false,
        completed_at: null,
        created_at: daysAgo(0),
      },
    ],
    habits: [
      { id: habit1, title: 'Morning hydration & sunlight', routine: 'morning', target_days_per_week: 7 },
      { id: habit2, title: 'Deep work block (90 mins)', routine: 'morning', target_days_per_week: 6 },
      { id: habit3, title: 'Read or write 15 mins', routine: 'night', target_days_per_week: 7 },
      { id: habit4, title: 'No screens 30 mins before bed', routine: 'night', target_days_per_week: 5 },
    ],
    habit_logs: [
      { habit_id: habit1, log_date: twoDaysAgo, completed: true },
      { habit_id: habit1, log_date: yesterday, completed: true },
      { habit_id: habit1, log_date: today, completed: true },
      { habit_id: habit2, log_date: yesterday, completed: true },
      { habit_id: habit3, log_date: twoDaysAgo, completed: true },
      { habit_id: habit3, log_date: yesterday, completed: true },
    ],
    entries: [
      {
        id: crypto.randomUUID(),
        module: 'words',
        subtype: 'shayari',
        title: 'Khamoshi aur Waqt',
        body: 'Waqt ke shor mein bhi ek sukoon sa rehta hai,\nJab dil apne hi khayalon se guftagu karta hai.\nHar safar ka matlab manzil nahi hoti,\nKuch raste khud se milne ke liye hote hain.',
        mood: 'reflective',
        tags: ['shayari', 'sukoon', 'life'],
        is_private: false,
        encrypted_payload: null,
        metadata: { language: 'Hindustani' },
        occurred_at: daysAgo(1),
        created_at: daysAgo(1),
        updated_at: daysAgo(1),
      },
      {
        id: crypto.randomUUID(),
        module: 'words',
        subtype: 'quote',
        title: 'On building a personal space',
        body: 'Build a room in your mind—and on your screen—that feels calm the moment you step inside.',
        mood: 'inspired',
        tags: ['design', 'philosophy'],
        is_private: false,
        encrypted_payload: null,
        metadata: { author: 'Personal Note' },
        occurred_at: daysAgo(3),
        created_at: daysAgo(3),
        updated_at: daysAgo(3),
      },
      {
        id: crypto.randomUUID(),
        module: 'journal',
        subtype: 'daily',
        title: 'Starting my own Life OS',
        body: 'Decided to stop scattering my life across ten different apps. Tasks, shayaris, movies, goals, and memories belong in one quiet, private home.',
        mood: 'focused',
        tags: ['alkaar', 'milestone'],
        is_private: false,
        encrypted_payload: null,
        metadata: {},
        occurred_at: daysAgo(0),
        created_at: daysAgo(0),
        updated_at: daysAgo(0),
      },
      {
        id: crypto.randomUUID(),
        module: 'journal',
        subtype: 'lesson',
        title: 'Consistency beats intensity',
        body: 'Looking back at last year, the projects I actually finished were never the ones I rushed in one weekend—they were the ones I touched for 30 minutes every day.',
        mood: 'calm',
        tags: ['reflection', 'growth'],
        is_private: false,
        encrypted_payload: null,
        metadata: {},
        occurred_at: yearsAgoToday(1),
        created_at: yearsAgoToday(1),
        updated_at: yearsAgoToday(1),
      },
      {
        id: crypto.randomUUID(),
        module: 'goals',
        subtype: 'career',
        title: 'Build & ship Alkaar Personal OS',
        body: 'Create a fast, encrypted, offline-capable personal OS with React, Node, PostgreSQL, and a Personal AI memory assistant.',
        mood: 'ambitious',
        tags: ['coding', 'cse-project'],
        is_private: false,
        encrypted_payload: null,
        metadata: { horizon: 'short-term', progress: 45, status: 'in_progress', targetDate: dateStr(60) },
        occurred_at: daysAgo(5),
        created_at: daysAgo(5),
        updated_at: daysAgo(0),
      },
      {
        id: crypto.randomUUID(),
        module: 'goals',
        subtype: 'bucket_list',
        title: 'Solo mountain trip with a camera & notebook',
        body: 'Spend a week somewhere quiet with zero deadlines—just morning walks, reading, and writing.',
        mood: 'dreamy',
        tags: ['travel', 'bucket-list'],
        is_private: false,
        encrypted_payload: null,
        metadata: { horizon: 'long-term', progress: 15, status: 'planned', targetDate: dateStr(240) },
        occurred_at: daysAgo(14),
        created_at: daysAgo(14),
        updated_at: daysAgo(14),
      },
      {
        id: crypto.randomUUID(),
        module: 'entertainment',
        subtype: 'movie',
        title: 'Tamasha (2015)',
        body: 'A reminder that the story you tell yourself matters more than the script people hand you.',
        mood: 'nostalgic',
        tags: ['cinema', 'favorite'],
        is_private: false,
        encrypted_payload: null,
        metadata: { mediaType: 'movie', status: 'watched', rating: 5, creator: 'Imtiaz Ali' },
        occurred_at: daysAgo(10),
        created_at: daysAgo(10),
        updated_at: daysAgo(10),
      },
      {
        id: crypto.randomUUID(),
        module: 'entertainment',
        subtype: 'song',
        title: 'Kun Faya Kun — A.R. Rahman',
        body: 'Late-night coding and quiet rain soundtrack.',
        mood: 'peaceful',
        tags: ['music', 'playlist'],
        is_private: false,
        encrypted_payload: null,
        metadata: { mediaType: 'song', status: 'favorite', rating: 5, creator: 'A.R. Rahman' },
        occurred_at: daysAgo(7),
        created_at: daysAgo(7),
        updated_at: daysAgo(7),
      },
      {
        id: crypto.randomUUID(),
        module: 'vault',
        subtype: 'idea',
        title: 'Local-first semantic search with pgvector',
        body: 'Store embeddings for every journal entry and shayari so I can ask natural questions like "What was I thinking about in November?"',
        mood: 'curious',
        tags: ['ai', 'postgres', 'idea'],
        is_private: false,
        encrypted_payload: null,
        metadata: { url: 'https://github.com/pgvector/pgvector' },
        occurred_at: daysAgo(2),
        created_at: daysAgo(2),
        updated_at: daysAgo(2),
      },
      {
        id: crypto.randomUUID(),
        module: 'memories',
        subtype: 'milestone',
        title: 'Late-night chai after finishing semester exams',
        body: 'Everyone was exhausted, laughing over nothing at 2 AM. One of those ordinary nights that becomes a core memory.',
        mood: 'grateful',
        tags: ['friends', 'college', 'memory'],
        is_private: false,
        encrypted_payload: null,
        metadata: { location: 'Campus Tapri', people: ['Aarav', 'Riya'] },
        occurred_at: yearsAgoToday(2),
        created_at: yearsAgoToday(2),
        updated_at: yearsAgoToday(2),
      },
    ],
  };
}
