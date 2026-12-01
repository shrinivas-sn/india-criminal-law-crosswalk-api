const TONES = {
  unchanged: { cls: 'badge-unchanged', label: 'Unchanged' },
  modified: { cls: 'badge-modified', label: 'Modified' },
  new: { cls: 'badge-new', label: 'New in 2023' },
  merged: { cls: 'badge-merged', label: 'Merged' },
  split: { cls: 'badge-split', label: 'Split' },
  deleted: { cls: 'badge-deleted', label: 'Deleted' },
  operational: { cls: 'badge-unchanged', label: 'Operational' },
};

export default function StatusBadge({ status }) {
  const key = String(status || '').toLowerCase();
  const cfg = TONES[key] || { cls: 'badge-modified', label: status || 'Unknown' };
  return <span className={`status-badge ${cfg.cls}`}>{cfg.label}</span>;
}
