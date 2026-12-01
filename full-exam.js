const fullExamKey = 'hspt-v4-exam';
const sectionExamKey = 'hspt-v4-section-exam';
const questionById = new Map(questions.map(q => [q.id, q]));
let fullExam = null;

function readingExamPool(count) {
  const groups = new Map();
  const standalone = [];
  for (const q of questions.filter(q => q.cat === 'Reading')) {
    if (q.passageId) {
      if (!groups.has(q.passageId)) groups.set(q.passageId, []);
      groups.get(q.passageId).push(q);
    } else if (!q.id.startsWith('v3-')) {
      standalone.push(q);
    }
  }
  // Choose complete passage sets, then fill the remainder with independent items.
  const partial = new Map([[0, []]]);
  for (const group of shuffle(groups.values())) {
    for (const [size, chosen] of [...partial]) {
      const next = size + group.length;
      if (next <= count && !partial.has(next)) partial.set(next, [...chosen, ...group]);
    }
  }
  const size = Math.max(...partial.keys());
  return [...partial.get(size), ...shuffle(standalone).slice(0, count - size)];
}

function readExam(key = fullExamKey) {
  try {
    const attempt = JSON.parse(localStorage.getItem(key));
    if (!attempt || attempt.version !== 1 || !attempt.sections.every(s =>
      s.ids.every(id => questionById.has(id)))) return null;
    return attempt;
  } catch {
    return null;
  }
}

function examQuestion(section, index) {
  return section.items?.[index] ?? questionById.get(section.ids[index]);
}

function writeExam() {
  try {
    localStorage.setItem(fullExam.sections.length === 1 ? sectionExamKey : fullExamKey, JSON.stringify(fullExam));
    return true;
  } catch {
    return false;
  }
}

function fullExamHome() {
  clear();
  root.append(btn('‹ Home', home, 'secondary'), el('h1', 'Full-length HSPT simulation'),
    el('p', '298 questions · 141 minutes. Five timed sections. Review appears after the exam. Section clocks continue while the app is closed. This practice exam reports raw scores.'));
  const d = panel();
  for (const [c, n, m] of examSpecs) d.append(el('p', `${c} · ${n} questions · ${m} minutes`));
  const attempt = readExam();
  if (attempt) {
    d.append(btn(attempt.k >= examSpecs.length ? 'View last exam results' : 'Resume saved examination', () => {
      fullExam = readExam();
      if (fullExam) fullRender();
    }));
  }
  d.append(btn('Begin new examination', () => {
    if (!confirm(attempt ? 'Replace the saved examination with a new one?' : 'Begin the 141-minute simulation?')) return;
    beginSavedExam(examSpecs);
  }, attempt ? 'secondary' : ''));
}

function examHome() {
  clear();
  root.append(btn('‹ Home', home, 'secondary'), el('h1', 'Timed exam sections'),
    el('p', 'Practice one section at a time. The timer continues if you close the app.'));
  const d = panel();
  const saved = readExam(sectionExamKey);
  if (saved) d.append(btn(saved.k ? 'View last section results' : 'Resume saved section', () => {
    fullExam = readExam(sectionExamKey);
    if (fullExam) fullRender();
  }));
  for (const spec of examSpecs) {
    const [c, n, m] = spec;
    d.append(btn(`${c} · ${n} questions · ${m} minutes`, () => {
      if (!saved || confirm('Replace the saved section?')) beginSavedExam([spec]);
    }, 'secondary'));
  }
}

function beginSavedExam(specs) {
  const sections = specs.map(([c, n, m]) => {
    const pool = c === 'Reading' ? readingExamPool(n) : shuffle(questions.filter(q => q.cat === c)).slice(0, n);
    return {c, m, ids: pool.map(q => q.id), items: pool, answers: {}, options: pool.map(q => shuffle(q.o))};
  });
  if (sections.some((s, i) => s.ids.length !== specs[i][1])) {
    alert('The question bank cannot supply a complete exam.');
    return;
  }
  fullExam = {version: 1, id: crypto.randomUUID(), sections, k: 0, i: 0,
    end: Date.now() + sections[0].m * 60000};
  if (writeExam()) fullRender();
  else alert('Free up browser storage before starting a recoverable exam.');
}

function fullAdvance(start = Date.now()) {
  const f = fullExam;
  f.k++;
  f.i = 0;
  if (f.k < f.sections.length) f.end = start + f.sections[f.k].m * 60000;
}

function examPrompt(d, q) {
  if (q.passage) {
    d.append(el('h2', q.passageTitle, 'reading-title'), el('p', q.passage, 'reading-passage'), el('h2', q.readingPrompt));
  } else {
    const prompt = el('h2', q.q);
    prompt.id = 'prompt';
    d.append(prompt);
  }
  if (q.diagram) d.append(drawDiagram(q.diagram));
}

function fullRender() {
  clear();
  const f = fullExam;
  while (f.k < f.sections.length && Date.now() >= f.end) fullAdvance(f.end);
  const saved = writeExam();
  if (!saved) root.append(el('p', 'Browser storage is full or unavailable. Recent exam changes could be lost on reload.'));
  if (f.k >= f.sections.length) {
    fullResults();
    return;
  }
  const s = f.sections[f.k];
  const q = examQuestion(s, f.i);
  root.append(el('div', `Section ${f.k + 1} of ${f.sections.length} · ${s.c}`, 'tag'),
    el('h1', `Question ${f.i + 1} of ${s.ids.length}`));
  const clock = el('p', '', 'muted');
  root.append(clock);
  function tick() {
    const left = Math.max(0, Math.ceil((f.end - Date.now()) / 1000));
    clock.textContent = `Time left · ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')} · ${Object.keys(s.answers).length} answered`;
    if (!left) fullRender();
  }
  const d = panel();
  examPrompt(d, q);
  for (const option of s.options[f.i]) {
    const selected = s.answers[f.i] === option;
    const choice = btn(option, () => {
      if (Date.now() < f.end) s.answers[f.i] = option;
      fullRender();
    }, 'secondary');
    choice.setAttribute('aria-pressed', String(selected));
    d.append(choice);
  }
  function go(index) {
    f.i = index;
    fullRender();
  }
  if (f.i > 0) d.append(btn('Previous question', () => go(f.i - 1), 'secondary'));
  if (f.i < s.ids.length - 1) d.append(btn('Next / skip', () => go(f.i + 1)));
  const nav = document.createElement('select');
  s.ids.forEach((_, i) => {
    const option = el('option', `${i + 1} · ${s.answers[i] === undefined ? 'unanswered' : 'answered'}`);
    option.value = i;
    nav.append(option);
  });
  nav.value = f.i;
  nav.onchange = () => go(Number(nav.value));
  const label = el('label', 'Jump to question ');
  label.append(nav);
  d.append(label, btn('Submit section', () => {
    if (!confirm('Submit this section? You cannot return to it.')) return;
    if (Date.now() < f.end) fullAdvance();
    fullRender();
  }, 'secondary'), btn('Save and return home', () => {
    if (writeExam()) home();
    else alert('The exam could not be saved. Keep this tab open.');
  }, 'secondary'));
  timer = setInterval(tick, 250);
  tick();
}

function fullResults() {
  const f = fullExam;
  let total = 0;
  let answered = 0;
  const completed = store.completedFullExams ||= {};
  const record = !completed[f.id];
  const today = day();
  const results = f.sections.map(s => {
    let correct = 0;
    for (const [i, id] of s.ids.entries()) {
      const answer = s.answers[i];
      if (answer === undefined) continue;
      const ok = answer === examQuestion(s, i).a;
      correct += Number(ok);
      answered++;
      if (!record) continue;
      const stats = store.stats[id] ||= {n: 0, r: 0};
      stats.n++;
      stats.r += Number(ok);
      stats.last = ok;
      stats.lastAt = Date.now();
      store.days[today] = (store.days[today] || 0) + 1;
      const history = (store.history ||= {})[today] ||= {n: 0, r: 0, seconds: 0};
      history.n++;
      history.r += Number(ok);
    }
    total += correct;
    return {section: s, correct};
  });
  if (record) {
    completed[f.id] = Date.now();
    save();
  }
  const count = f.sections.reduce((sum, s) => sum + s.ids.length, 0);
  root.append(el('h1', f.sections.length === 1 ? 'Section results' : 'Full examination results'),
    el('h2', `${total} / ${count} correct (${Math.round(total / count * 100)}%)`),
    el('p', `${answered} answered · ${count - answered} unanswered. Unanswered items count as incorrect in the exam score.`),
    btn('Home', home));
  for (const {section: s, correct} of results) {
    const d = panel();
    d.append(el('h2', `${s.c} · ${correct} / ${s.ids.length}`));
    const review = el('details', '');
    review.append(el('summary', 'Review questions and explanations'));
    for (const i of s.ids.keys()) {
      const q = examQuestion(s, i);
      const ok = s.answers[i] === q.a;
      const item = el('details', '');
      item.append(el('summary', `${i + 1}. ${ok ? 'Correct' : 'Review needed'}`));
      examPrompt(item, q);
      item.append(el('p', 'Your answer · ' + (s.answers[i] ?? 'Unanswered')),
        el('p', 'Correct answer · ' + q.a), mathFeedback(q, ok), reportQuestion(q));
      review.append(item);
    }
    d.append(review);
  }
}
