import { askDivshi } from './divshi.js';
import { callChatCompletion } from './aiConfig.js';

const NAV_TARGETS = [
  { id: 'dashboard', aliases: ['dashboard', 'my day', 'home', 'today'] },
  { id: 'goals', aliases: ['goals', 'goal', 'dreams', 'bucket list'] },
  { id: 'journal', aliases: ['journal', 'diary', 'reflections'] },
  { id: 'words', aliases: ['my words', 'words', 'shayari', 'shayaris', 'poems', 'quotes'] },
  { id: 'entertainment', aliases: ['entertainment', 'movies', 'songs', 'books', 'series'] },
  { id: 'vault', aliases: ['vault', 'knowledge vault', 'ideas', 'notes', 'resources'] },
  { id: 'memories', aliases: ['memories', 'memory', 'milestones'] },
  { id: 'habits', aliases: ['habits', 'habit', 'routines', 'routine'] },
  { id: 'timeline', aliases: ['timeline', 'life timeline'] },
  { id: 'on-this-day', aliases: ['on this day', 'throwback', 'past years'] },
  { id: 'assistant', aliases: ['divshi', 'assistant', 'chat', 'ai'] },
  { id: 'privacy', aliases: ['privacy', 'backup', 'export', 'settings', 'vault pin'] },
];

const CREATE_PATTERNS = [
  {
    type: 'task',
    regex: /^(?:add|create|new|remind(?:\s+me)?(?:\s+to)?|log)\s+(?:a\s+)?(?:task|todo|to-do|reminder)?[:\s-]*(.+)$/i,
    mustMatchKeyword: /\b(task|todo|to-do|remind|reminder)\b/i,
  },
  {
    type: 'habit',
    regex: /^(?:add|create|new|start|track)\s+(?:a\s+)?habit[:\s-]*(.+)$/i,
  },
  {
    type: 'entry',
    module: 'words',
    subtype: 'shayari',
    regex: /^(?:add|save|write|create|new|log)\s+(?:a\s+)?shayari[:\s-]*(.+)$/i,
  },
  {
    type: 'entry',
    module: 'words',
    subtype: 'poem',
    regex: /^(?:add|save|write|create|new|log)\s+(?:a\s+)?poem[:\s-]*(.+)$/i,
  },
  {
    type: 'entry',
    module: 'words',
    subtype: 'quote',
    regex: /^(?:add|save|write|create|new|log)\s+(?:a\s+)?quote[:\s-]*(.+)$/i,
  },
  {
    type: 'entry',
    module: 'goals',
    subtype: 'short_term',
    regex: /^(?:add|save|create|new|set)\s+(?:a\s+)?goal[:\s-]*(.+)$/i,
  },
  {
    type: 'entry',
    module: 'entertainment',
    subtype: 'movie',
    regex: /^(?:add|save|log|watched)\s+(?:a\s+)?movie[:\s-]*(.+)$/i,
  },
  {
    type: 'entry',
    module: 'entertainment',
    subtype: 'song',
    regex: /^(?:add|save|log)\s+(?:a\s+)?song[:\s-]*(.+)$/i,
  },
  {
    type: 'entry',
    module: 'entertainment',
    subtype: 'book',
    regex: /^(?:add|save|log|read)\s+(?:a\s+)?book[:\s-]*(.+)$/i,
  },
  {
    type: 'entry',
    module: 'entertainment',
    subtype: 'series',
    regex: /^(?:add|save|log|watched)\s+(?:a\s+)?(?:web\s+)?series[:\s-]*(.+)$/i,
  },
  {
    type: 'entry',
    module: 'memories',
    subtype: 'memory',
    regex: /^(?:add|save|log|record|create)\s+(?:a\s+)?memory[:\s-]*(.+)$/i,
  },
  {
    type: 'entry',
    module: 'memories',
    subtype: 'milestone',
    regex: /^(?:add|save|log|record|create)\s+(?:a\s+)?milestone[:\s-]*(.+)$/i,
  },
  {
    type: 'entry',
    module: 'vault',
    subtype: 'idea',
    regex: /^(?:add|save|note|log|create)\s+(?:an?\s+)?(?:idea|note)[:\s-]*(.+)$/i,
  },
  {
    type: 'entry',
    module: 'journal',
    subtype: 'daily',
    regex: /^(?:add|save|write|log|create)?\s*(?:a\s+)?(?:journal|diary|reflection)(?:\s+entry)?[:\s-]+(.+)$/i,
  },
];

function cleanContent(raw) {
  return String(raw || '').trim().replace(/^["']|["']$/g, '').trim();
}

function splitTitleAndBody(text, defaultTitle) {
  const cleaned = cleanContent(text);
  const sepIdx = cleaned.indexOf(' - ');
  if (sepIdx > 0 && sepIdx < 80) {
    return {
      title: cleaned.slice(0, sepIdx).trim(),
      body: cleaned.slice(sepIdx + 3).trim(),
    };
  }
  const colonIdx = cleaned.indexOf(': ');
  if (colonIdx > 0 && colonIdx < 60) {
    return {
      title: cleaned.slice(0, colonIdx).trim(),
      body: cleaned.slice(colonIdx + 2).trim(),
    };
  }
  if (cleaned.length <= 60) {
    return { title: cleaned, body: '' };
  }
  return {
    title: defaultTitle || `${cleaned.slice(0, 48).trim()}…`,
    body: cleaned,
  };
}

function matchNavigation(text) {
  const navMatch = text.match(/^(?:open|go\s+to|navigate\s+to|switch\s+to|take\s+me\s+to)\s+(.+)$/i);
  if (!navMatch) return null;
  const targetRaw = navMatch[1].trim().toLowerCase().replace(/[.!?]+$/, '');
  for (const nav of NAV_TARGETS) {
    if (nav.aliases.some((alias) => targetRaw === alias || targetRaw.includes(alias))) {
      return nav.id;
    }
  }
  return null;
}

function matchCompletion(text) {
  const taskMatch = text.match(/^(?:complete|finish|done|check\s+off|mark)\s+(?:task\s+)?(.+?)(?:\s+as\s+done|\s+done)?$/i);
  if (taskMatch && /\b(task|done|complete|finish|check\s+off)\b/i.test(text)) {
    return { kind: 'task', query: cleanContent(taskMatch[1]) };
  }
  const habitMatch = text.match(/^(?:mark|toggle|log|complete|did)\s+(?:habit\s+)?(.+?)(?:\s+as\s+done|\s+done|\s+today)?$/i);
  if (habitMatch && /\bhabit\b/i.test(text)) {
    return { kind: 'habit', query: cleanContent(habitMatch[1]) };
  }
  return null;
}

function matchUpdateEntry(text) {
  const renameMatch = text.match(
    /^(?:update|change|rename|edit|fix)\s+(?:the\s+)?(?:name\s+of\s+)?(.+?)(?:'s\s+name|\s+name)?\s+(?:to|as|with)\s+(.+)$/i
  );
  if (renameMatch) {
    const query = cleanContent(renameMatch[1]).replace(/^(?:entry|memory|person|goal|note)\s+/i, '').trim();
    const newValue = cleanContent(renameMatch[2]);
    if (query && newValue) {
      return { intent: 'update_entry', query, title: newValue };
    }
  }
  return null;
}

function parseRuleBasedIntent(command) {
  const text = String(command || '').trim();
  const lower = text.toLowerCase();

  // Update/rename entry commands
  const updateCmd = matchUpdateEntry(text);
  if (updateCmd) {
    return updateCmd;
  }

  // Navigation commands
  const navId = matchNavigation(text);
  if (navId) {
    return { intent: 'navigate', target: navId };
  }

  // Pending tasks quick check
  if (/\b(pending|open|remaining|today'?s)\s+tasks?\b/i.test(text) || /^my\s+tasks?\??$/i.test(lower)) {
    return { intent: 'list_tasks' };
  }

  // Habits quick check
  if (/\b(my\s+habits?|habit\s+status|streaks?)\b/i.test(text)) {
    return { intent: 'list_habits' };
  }

  // On this day quick check
  if (/\bon\s+this\s+day\b/i.test(text)) {
    return { intent: 'on_this_day' };
  }

  // Complete task / toggle habit
  const completion = matchCompletion(text);
  if (completion) {
    return { intent: 'complete', ...completion };
  }

  // Creation patterns
  for (const rule of CREATE_PATTERNS) {
    if (rule.mustMatchKeyword && !rule.mustMatchKeyword.test(text)) continue;
    const m = text.match(rule.regex);
    if (!m || !m[1]) continue;
    const content = cleanContent(m[1]);
    if (!content) continue;

    if (rule.type === 'task') {
      const priority = /\b(urgent|high|important|asap)\b/i.test(content) ? 'high' : 'medium';
      return { intent: 'create_task', title: content, priority };
    }
    if (rule.type === 'habit') {
      const routine = /\bmorning\b/i.test(content)
        ? 'morning'
        : /\bnight|evening\b/i.test(content)
        ? 'night'
        : 'anytime';
      const cleanedTitle = content.replace(/\b(in\s+the\s+)?(morning|night|evening)\b/gi, '').trim() || content;
      return { intent: 'create_habit', title: cleanedTitle, routine };
    }
    if (rule.type === 'entry') {
      const { title, body } = splitTitleAndBody(
        content,
        `${rule.subtype.charAt(0).toUpperCase()}${rule.subtype.slice(1)} — ${new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
      );
      return {
        intent: 'create_entry',
        module: rule.module,
        subtype: rule.subtype,
        title,
        body: body || title,
      };
    }
  }

  return { intent: 'ask' };
}

async function parseIntentWithLlm(command) {
  const systemPrompt = [
    'You are the command parser for Divshi inside Alkaar Life OS.',
    'Convert the user command into a single JSON object (no markdown fences) with one of these shapes:',
    '- {"intent":"navigate","target":"dashboard|goals|journal|words|entertainment|vault|memories|habits|timeline|on-this-day|assistant|privacy"}',
    '- {"intent":"create_task","title":"...","priority":"low|medium|high"}',
    '- {"intent":"create_habit","title":"...","routine":"morning|night|anytime"}',
    '- {"intent":"create_entry","module":"journal|words|goals|entertainment|vault|memories","subtype":"...","title":"...","body":"..."}',
    '- {"intent":"update_entry","query":"existing entry title or keyword","title":"new title (optional)","body":"new body (optional)"}',
    '- {"intent":"complete","kind":"task|habit","query":"..."}',
    '- {"intent":"list_tasks"}',
    '- {"intent":"list_habits"}',
    '- {"intent":"on_this_day"}',
    '- {"intent":"ask"} (for questions, fetching, searching, or chatting)',
  ].join('\n');

  try {
    const raw = await callChatCompletion({
      temperature: 0,
      timeoutMs: 10_000,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: command },
      ],
    });
    if (!raw) return null;
    const jsonText = raw.replace(/^```json\s*/i, '').replace(/```$/, '').trim();
    const parsed = JSON.parse(jsonText);
    return parsed?.intent ? parsed : null;
  } catch {
    return null;
  }
}

export async function runDivshiCommand({ command, store }) {
  const text = String(command || '').trim();
  const ruleIntent = parseRuleBasedIntent(text);
  const parsed = ruleIntent.intent !== 'ask' ? ruleIntent : (await parseIntentWithLlm(text)) || ruleIntent;

  if (parsed.intent === 'navigate' && parsed.target) {
    return {
      assistant: 'Divshi',
      mode: 'command',
      action: 'navigate',
      navigateTo: parsed.target,
      refresh: false,
      answer: `Opening ${parsed.target.replace('-', ' ')} for you.`,
    };
  }

  if (parsed.intent === 'create_task' && parsed.title) {
    const task = await store.createTask({
      title: parsed.title,
      priority: parsed.priority || 'medium',
    });
    return {
      assistant: 'Divshi',
      mode: 'command',
      action: 'create_task',
      created: task,
      refresh: true,
      navigateTo: 'dashboard',
      answer: `Added task: "${task.title}".`,
    };
  }

  if (parsed.intent === 'create_habit' && parsed.title) {
    const habit = await store.createHabit({
      title: parsed.title,
      routine: parsed.routine || 'anytime',
    });
    return {
      assistant: 'Divshi',
      mode: 'command',
      action: 'create_habit',
      created: habit,
      refresh: true,
      navigateTo: 'habits',
      answer: `Added ${habit.routine} habit: "${habit.title}".`,
    };
  }

  if (parsed.intent === 'create_entry' && parsed.title) {
    const metadata =
      parsed.module === 'goals'
        ? { progress: 0 }
        : parsed.module === 'entertainment'
        ? { rating: 5 }
        : {};
    const entry = await store.createEntry({
      module: parsed.module || 'journal',
      subtype: parsed.subtype || 'note',
      title: parsed.title,
      body: parsed.body || parsed.title,
      metadata,
    });
    return {
      assistant: 'Divshi',
      mode: 'command',
      action: 'create_entry',
      created: entry,
      refresh: true,
      navigateTo: entry.module,
      answer: `Saved to ${entry.module} (${entry.subtype}): "${entry.title}".`,
    };
  }

  if (parsed.intent === 'update_entry' && parsed.query) {
    const q = parsed.query.toLowerCase();
    const entries = await store.listEntries();
    const target =
      entries.find((e) => e.title.toLowerCase() === q) ||
      entries.find((e) => e.title.toLowerCase().includes(q)) ||
      entries.find((e) => !e.locked && (e.body || '').toLowerCase().includes(q));

    if (!target) {
      return {
        assistant: 'Divshi',
        mode: 'command',
        action: 'not_found',
        refresh: false,
        answer: `I couldn't find an entry matching "${parsed.query}".`,
      };
    }

    const patch = {};
    if (parsed.title) {
      const escaped = parsed.query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'gi');
      patch.title = target.title.toLowerCase().includes(q)
        ? target.title.replace(regex, parsed.title)
        : parsed.title;
      if (!target.locked && target.body && regex.test(target.body)) {
        patch.body = target.body.replace(regex, parsed.title);
      }
    }
    if (parsed.body) patch.body = parsed.body;

    const updated = await store.updateEntry(target.id, patch);
    return {
      assistant: 'Divshi',
      mode: 'command',
      action: 'update_entry',
      created: updated,
      refresh: true,
      navigateTo: updated.module,
      answer: `Updated "${target.title}" to "${updated.title}".`,
    };
  }

  if (parsed.intent === 'complete' && parsed.query) {
    const q = parsed.query.toLowerCase();
    if (parsed.kind === 'habit') {
      const habits = await store.listHabits();
      const target = habits.find((h) => h.title.toLowerCase().includes(q));
      if (target) {
        const updated = await store.toggleHabit(target.id);
        return {
          assistant: 'Divshi',
          mode: 'command',
          action: 'toggle_habit',
          created: updated,
          refresh: true,
          answer: `${updated.completedToday ? 'Checked off' : 'Unchecked'} habit "${updated.title}" (${updated.streak}d streak).`,
        };
      }
    } else {
      const tasks = await store.listTasks();
      const target = tasks.find((t) => !t.completed && t.title.toLowerCase().includes(q))
        || tasks.find((t) => t.title.toLowerCase().includes(q));
      if (target) {
        const updated = await store.updateTask(target.id, { completed: !target.completed });
        return {
          assistant: 'Divshi',
          mode: 'command',
          action: 'toggle_task',
          created: updated,
          refresh: true,
          answer: `Marked task "${updated.title}" as ${updated.completed ? 'done' : 'pending'}.`,
        };
      }
    }
    return {
      assistant: 'Divshi',
      mode: 'command',
      action: 'not_found',
      refresh: false,
      answer: `I couldn't find a matching ${parsed.kind || 'item'} for "${parsed.query}".`,
    };
  }

  if (parsed.intent === 'list_tasks') {
    const tasks = await store.listTasks();
    const pending = tasks.filter((t) => !t.completed);
    const answer = pending.length === 0
      ? 'You have no pending tasks right now. Nice work!'
      : `You have ${pending.length} pending ${pending.length === 1 ? 'task' : 'tasks'}:\n${pending.slice(0, 8).map((t) => `• ${t.title}`).join('\n')}`;
    return {
      assistant: 'Divshi',
      mode: 'command',
      action: 'list_tasks',
      tasks: pending.slice(0, 8),
      refresh: false,
      navigateTo: 'dashboard',
      answer,
    };
  }

  if (parsed.intent === 'list_habits') {
    const habits = await store.listHabits();
    const answer = habits.length === 0
      ? 'No habits set up yet. Say "add habit drink water morning" to create one.'
      : habits.map((h) => `• ${h.completedToday ? '✓' : '○'} ${h.title} (${h.streak}d streak)`).join('\n');
    return {
      assistant: 'Divshi',
      mode: 'command',
      action: 'list_habits',
      habits,
      refresh: false,
      navigateTo: 'habits',
      answer: `Here are your habits:\n${answer}`,
    };
  }

  if (parsed.intent === 'on_this_day') {
    const items = await store.getOnThisDay();
    const answer = items.length === 0
      ? 'No past-year entries for today’s date yet.'
      : `Found ${items.length} ${items.length === 1 ? 'memory' : 'memories'} from this day:\n${items.slice(0, 5).map((e) => `• [${new Date(e.occurred_at).getFullYear()}] ${e.title}`).join('\n')}`;
    return {
      assistant: 'Divshi',
      mode: 'command',
      action: 'on_this_day',
      sources: items,
      refresh: false,
      navigateTo: 'on-this-day',
      answer,
    };
  }

  const [entries, tasks, habits, profile] = await Promise.all([
    store.listEntries(),
    store.listTasks(),
    store.listHabits(),
    store.getProfile(),
  ]);
  return askDivshi({
    question: text,
    entries,
    tasks,
    habits,
    userName: profile?.name,
  });
}
