export function exportAllData() {
  const keys = [
    'musician-shows', 'musician-finances', 'musician-repertoire',
    'musician-contacts', 'musician-projects', 'musician-tasks',
    'musician-press', 'musician-riders', 'musician-opportunities',
    'musician-organizations',
  ];
  const data: Record<string, unknown> = {};
  keys.forEach((k) => {
    const raw = localStorage.getItem(k);
    if (raw) data[k] = JSON.parse(raw);
  });
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `musician-backup-${new Date().toISOString().split('T')[0]}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
