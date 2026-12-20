import { callChatCompletion, getAiConfig } from './aiConfig.js';

const STOP_WORDS = new Set([
  'what', 'which', 'show', 'me', 'my', 'all', 'the', 'about', 'for', 'have',
  'i', 'were', 'did', 'in', 'on', 'a', 'an', 'to', 'of', 'is', 'are', 'was',
  'can', 'you', 'tell', 'divshi', 'hey', 'hi', 'hello', 'please', 'find',
  'give', 'list', 'how', 'do', 'does', 'with', 'that', 'this', 'from',
]);

function extractKeywords(question) {
  return question
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

function retrieveRelevantContext(question, entries, tasks, habits) {
  const qLower = question.toLowerCase();
  const keywords = extractKeywords(question);

  const scoredEntries = entries
    .map((e) => {
      const hay = `${e.module} ${e.subtype} ${e.title} ${e.locked ? '' : e.body} ${(e.tags || []).join(' ')} ${e.mood || ''}`.toLowerCase();
      let score = 0;
      for (const kw of keywords) {
        if (hay.includes(kw)) score += 2;
        if (e.module.includes(kw) || e.subtype.includes(kw)) score += 3;
        if (e.title.toLowerCase().includes(kw)) score += 2;
      }
      if (qLower.includes('shayari') && e.subtype === 'shayari') score += 5;
      if (qLower.includes('poem') && e.subtype === 'poem') score += 5;
      if (qLower.includes('quote') && e.subtype === 'quote') score += 5;
      if (qLower.includes('movie') && e.subtype === 'movie') score += 5;
      if (qLower.includes('song') && e.subtype === 'song') score += 5;
      if (qLower.includes('book') && e.subtype === 'book') score += 5;
      if (qLower.includes('goal') && e.module === 'goals') score += 5;
      if ((qLower.includes('memory') || qLower.includes('memories')) && e.module === 'memories') score += 5;
      if (qLower.includes('journal') && e.module === 'journal') score += 4;
      if (qLower.includes('idea') && (e.subtype === 'idea' || e.module === 'vault')) score += 4;
      if (qLower.includes('photo') && Array.isArray(e.metadata?.photos) && e.metadata.photos.length > 0) score += 5;
      return { entry: e, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8);

  const matchedTasks = tasks
    .filter(
      (t) =>
        keywords.some((kw) => `${t.title} ${t.notes}`.toLowerCase().includes(kw)) ||
        (qLower.includes('achieve') && t.completed) ||
        qLower.includes('task') ||
        qLower.includes('todo')
    )
    .slice(0, 6);

  const matchedHabits = habits
    .filter(
      (h) =>
        keywords.some((kw) => `${h.title} ${h.routine}`.toLowerCase().includes(kw)) ||
        qLower.includes('habit') ||
        qLower.includes('streak') ||
        qLower.includes('routine')
    )
    .slice(0, 6);

  return { scoredEntries, matchedTasks, matchedHabits };
}

function buildArchiveFallback(question, { scoredEntries, matchedTasks, matchedHabits }, userName) {
  const qLower = question.toLowerCase();
  if (/^(hi|hey|hello|namaste)\b/.test(qLower.trim()) && scoredEntries.length === 0) {
    return `Hey ${userName || 'there'}! I'm Divshi, your personal AI companion inside Alkaar. Ask me about your goals, journal reflections, shayaris, movies, habits, or memories — I'll pull them straight from your archive.`;
  }

  if (scoredEntries.length === 0 && matchedTasks.length === 0 && matchedHabits.length === 0) {
    return `I'm Divshi — I searched your Alkaar universe for "${question}", but didn't find matching public entries yet. Try adding more notes, shayaris, goals, or memories, or ask me about your tasks, habits, or saved movies.`;
  }

  const parts = [];
  if (scoredEntries.length > 0) {
    parts.push(`Here's what I found in your archive (${scoredEntries.length} matching ${scoredEntries.length === 1 ? 'entry' : 'entries'}):`);
    for (const { entry } of scoredEntries) {
      const preview = entry.locked
        ? '[Locked private entry]'
        : (entry.body || '').slice(0, 140).replace(/\n/g, ' ');
      const photoNote = entry.metadata?.photos?.length ? ` · ${entry.metadata.photos.length} photo(s)` : '';
      parts.push(
        `• [${entry.module} · ${entry.subtype}] ${entry.title}${photoNote}${preview ? ` — "${preview}${(entry.body || '').length > 140 ? '…' : ''}"` : ''}`
      );
    }
  }
  if (matchedTasks.length > 0) {
    parts.push(`\nRelated tasks (${matchedTasks.length}):`);
    for (const t of matchedTasks) {
      parts.push(`• ${t.completed ? '✓' : '○'} ${t.title}`);
    }
  }
  if (matchedHabits.length > 0) {
    parts.push(`\nRelated habits (${matchedHabits.length}):`);
    for (const h of matchedHabits) {
      parts.push(`• ${h.title} (${h.streak}d streak · ${h.completedToday ? 'done today' : 'pending'})`);
    }
  }
  return parts.join('\n');
}

function buildContextPrompt(entries, tasks, habits) {
  const lines = [];
  if (entries.length > 0) {
    lines.push('Relevant Archive Entries:');
    for (const e of entries) {
      const date = new Date(e.occurred_at).toISOString().slice(0, 10);
      const body = e.locked ? '[Locked private entry]' : (e.body || '').slice(0, 500);
      lines.push(`- [${date}] (${e.module}/${e.subtype}) ${e.title}: ${body}`);
    }
  }
  if (tasks.length > 0) {
    lines.push('\nRelevant Tasks:');
    for (const t of tasks) {
      lines.push(`- [${t.completed ? 'done' : 'open'}] ${t.title}${t.notes ? ` — ${t.notes}` : ''}`);
    }
  }
  if (habits.length > 0) {
    lines.push('\nRelevant Habits:');
    for (const h of habits) {
      lines.push(`- ${h.title} (${h.routine}, ${h.streak}d streak, ${h.completedToday ? 'done today' : 'not done today'})`);
    }
  }
  return lines.join('\n') || 'No matching public entries found in the archive.';
}

async function callLlm(question, contextText, userName) {
  const systemPrompt = [
    `You are Divshi, a warm, intelligent, friendly personal AI companion built into ${userName ? `${userName}'s` : 'the user’s'} Alkaar Life OS.`,
    'You can answer ANY question the user asks — general knowledge, coding, life advice, creative writing, brainstorming, casual conversation, or anything else.',
    'When the user asks about their personal Alkaar archive (notes, journal, shayaris, movies, goals, tasks, habits, or memories), use the Archive Context provided below to give an accurate, grounded answer.',
    'If the question is unrelated to their archive, ignore the empty/unrelated archive context and simply answer naturally and helpfully.',
    'Never fabricate personal memories, dates, or entries that are not in the Archive Context.',
  ].join(' ');

  return callChatCompletion({
    temperature: 0.7,
    timeoutMs: 25_000,
    messages: [
      { role: 'system', content: systemPrompt },
      {
        role: 'user',
        content:
          contextText && !contextText.startsWith('No matching public entries')
            ? `Optional Alkaar Archive Context (use only if relevant):\n${contextText}\n\nUser Question: ${question}`
            : question,
      },
    ],
  });
}

export async function askDivshi({ question, entries, tasks, habits, userName }) {
  const context = retrieveRelevantContext(question, entries, tasks, habits);
  const sources = context.scoredEntries.map((s) => s.entry);

  const contextText = buildContextPrompt(sources, context.matchedTasks, context.matchedHabits);
  const llmAnswer = await callLlm(question, contextText, userName);

  const answer =
    llmAnswer || buildArchiveFallback(question, context, userName);

  return {
    assistant: 'Divshi',
    provider: llmAnswer ? (getAiConfig()?.provider || 'llm') : 'local',
    mode: llmAnswer ? 'llm-rag' : 'archive-search',
    question,
    answer,
    sources,
    tasks: context.matchedTasks.slice(0, 4),
    habits: context.matchedHabits.slice(0, 4),
  };
}
