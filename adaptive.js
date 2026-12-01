function skill(q){if(q.skill)return q.skill;if(q.cat==='Verbal')return 'Vocabulary';if(q.cat==='Math')return q.q.startsWith('Solve')?'Algebra':'Percentages';if(q.cat==='Quantitative')return q.q.startsWith('Complete')?'Number sequences':'Unit rates';if(q.cat==='Reading'&&q.id==='233')return 'Character traits';if(q.cat==='Language')return q.q.includes('spelling')?'Spelling':'Grammar and usage';return 'Reading comprehension'}
function skills(s){let m={};for(const q of questions){let k=skill(q),v=m[k]||={name:k,n:0,r:0,unique:0,seconds:0,timedN:0};let a=s.stats?.[q.id];if(a){v.n+=a.n;v.r+=a.r;v.unique++;v.seconds+=a.seconds||0;v.timedN+=a.timedN||0}}return Object.values(m).sort((a,b)=>(a.r+2)/(a.n+4)-(b.r+2)/(b.n+4))}
function adaptive(n,timed){let m=Object.fromEntries(skills(store).map(x=>[x.name,x]));let pool=questions.map(q=>{let a=store.stats[q.id],v=m[skill(q)];let weight=1+3*(1-(v.r+2)/(v.n+4))+(a?.last===false?4:0)+(!a?2:0);return {q,key:-Math.log(Math.max(Math.random(),1e-9))/weight}}).sort((a,b)=>a.key-b.key).slice(0,n).map(x=>x.q);start(pool,n,timed)}
function diagnostic(timed){let pool=cats.flatMap(c=>shuffle(questions.filter(q=>q.cat===c)).slice(0,10));start(pool,pool.length,timed)}

function dashboard(s, remote) {
  clear();
  root.append(btn('‹ Back', remote ? cloudScreen : home, 'secondary'), el('h1', remote ? 'Parent dashboard' : 'Skill dashboard'));
  const stats = s.stats || {};
  const reviewed = questions.filter(q => stats[q.id]?.n > 0);
  const attempts = reviewed.reduce((n, q) => n + stats[q.id].n, 0);
  const correct = reviewed.reduce((n, q) => n + stats[q.id].r, 0);
  const accuracy = (n, r) => n ? Math.round(100 * r / n) + '% accuracy' : 'No attempts';
  const summary = panel();
  summary.append(el('h2', accuracy(attempts, correct)),
    el('p', `${attempts} attempts · ${reviewed.length} of ${questions.length} questions attempted`),
    el('p', `${words.filter(([word]) => s.cards?.[word]).length} of ${words.length} words marked known`));
  if (remote) summary.append(el('p', s.syncedAt ? 'Last synced ' + new Date(s.syncedAt).toLocaleString() : 'Sync time unavailable', 'muted'), btn('Refresh live data', loadParent, 'secondary'));
  for (const category of cats) {
    const groups = new Map();
    for (const q of questions.filter(q => q.cat === category)) {
      const name = skill(q);
      if (!groups.has(name)) groups.set(name, {total: 0, unique: 0, n: 0, r: 0});
      const v = groups.get(name);
      v.total++;
      const item = stats[q.id];
      if (item?.n > 0) {
        v.unique++;
        v.n += item.n;
        v.r += item.r;
      }
    }
    const d = panel();
    d.append(el('h2', category));
    for (const [name, v] of [...groups].sort(([a], [b]) => a.localeCompare(b))) {
      const label = el('label', `${name} · ${v.unique}/${v.total} attempted · ${accuracy(v.n, v.r)} · ${v.n} attempts`);
      const progress = el('progress', '');
      progress.max = v.total;
      progress.value = v.unique;
      progress.style.display = 'block';
      progress.style.width = '100%';
      label.append(progress);
      d.append(label);
    }
  }
  const activity = panel();
  activity.append(el('h2', 'Recent activity'));
  const dates = Object.entries(s.history || {}).sort(([a], [b]) => b.localeCompare(a)).slice(0, 14);
  for (const [date, h] of dates) activity.append(el('p', `${date} · ${h.n} answers · ${accuracy(h.n, h.r)} · ${Math.round((h.seconds || 0) / 60)} min answering`));
  if (!dates.length) activity.append(el('p', 'Practice and exam activity will appear here.'));
}
