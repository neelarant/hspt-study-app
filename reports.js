const reportKey = 'hspt-v4-question-reports';

function readReports() {
  try {
    return JSON.parse(localStorage.getItem(reportKey)) || [];
  } catch {
    return [];
  }
}

function reportQuestion(q) {
  const details = el('details', '');
  details.append(el('summary', 'Report a question'));
  const form = document.createElement('form');
  const label = el('label', 'What should we review?');
  const note = document.createElement('textarea');
  note.required = true;
  note.maxLength = 500;
  note.rows = 3;
  label.append(note);
  const submit = el('button', 'Save report', 'secondary');
  const status = el('p', '', 'muted');
  status.setAttribute('role', 'status');
  form.append(label, el('p', 'Reports stay on this device until you export them. Leave out personal information.', 'muted'), submit, status);
  form.onsubmit = event => {
    event.preventDefault();
    const message = note.value.trim();
    if (!message) {
      status.textContent = 'Enter a description.';
      return;
    }
    try {
      const reports = readReports();
      reports.push({questionId: q.id, section: q.cat, message, version: '4.0', createdAt: new Date().toISOString()});
      localStorage.setItem(reportKey, JSON.stringify(reports));
      note.value = '';
      status.textContent = 'Report saved on this device.';
    } catch {
      status.textContent = 'The report could not be saved. Browser storage may be full.';
    }
  };
  details.append(form);
  return details;
}

function reportsHome() {
  clear();
  root.append(btn('‹ Home', home, 'secondary'), el('h1', 'Question reports'));
  const d = panel();
  const reports = readReports();
  d.append(el('p', `${reports.length} saved on this device.`));
  if (!reports.length) return;
  const link = el('a', 'Download reports as JSON');
  link.download = 'hspt-question-reports.json';
  link.onclick = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(reports, null, 2)], {type: 'application/json'}));
    link.href = url;
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
  link.href = '#';
  d.append(link);
  for (const report of reports.slice().reverse()) d.append(el('p', `${report.section} · ${report.questionId} · ${report.message}`));
}
