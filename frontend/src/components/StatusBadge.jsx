export default function StatusBadge({ tone = 'ok', children }) {
  const cls =
    tone === 'warn'
      ? 'badge badge--warn'
      : tone === 'danger'
        ? 'badge badge--danger'
        : tone === 'muted'
          ? 'badge badge--muted'
          : 'badge badge--ok';
  return <span className={cls}>{children}</span>;
}
