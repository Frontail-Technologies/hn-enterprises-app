export function formatDate(value?: string | Date | null) {
  if (!value) return '-';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '-';

  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function formatTime(value?: string | Date | null) {
  if (!value) return '-';
  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '-';

  return new Intl.DateTimeFormat('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatRole(role?: string | null) {
  if (!role) return '-';
  return role.replace(/_/g, ' ').replace(/\b\w/g, (value) => value.toUpperCase());
}

export function formatCoordinates(latitude?: number, longitude?: number) {
  if (latitude == null || longitude == null) return '-';
  return `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`;
}

export function formatCurrency(value: number | string | null | undefined, options?: { round?: boolean }) {
  const amount = Number(value) || 0;
  const resolved = options?.round === false ? amount : Math.round(amount);
  return `Rs. ${resolved.toLocaleString('en-IN')}`;
}

export function formatCount(loaded: number, total: number, noun: string) {
  return loaded === total ? `${total} ${noun}` : `${loaded} of ${total} ${noun}`;
}

/**
 * Shared stat-card overflow rule (R2): compacts large counts into short
 * notation (999, 9.8K, 125K, 1.2M) so a stat card never has to fit a raw
 * multi-digit number. Below 1000 the exact value is shown as-is - the
 * detail/data view is still the place for exact figures when they matter.
 */
export function formatCompactCount(value: number): string {
  if (!Number.isFinite(value)) return String(value);
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  if (abs < 1000) return `${sign}${abs}`;

  const units: { threshold: number; suffix: string }[] = [
    { threshold: 1_000_000_000, suffix: 'B' },
    { threshold: 1_000_000, suffix: 'M' },
    { threshold: 1_000, suffix: 'K' },
  ];

  for (const unit of units) {
    if (abs >= unit.threshold) {
      const scaled = abs / unit.threshold;
      const rounded = scaled >= 100 ? Math.round(scaled) : Math.round(scaled * 10) / 10;
      return `${sign}${rounded}${unit.suffix}`;
    }
  }

  return `${sign}${abs}`;
}

/**
 * Same rule, but for stat values that arrive as strings and may not be a
 * plain integer (e.g. an "x/y" fraction) - only compacts when the whole
 * string is a plain integer, leaving anything else untouched.
 */
export function formatCompactStatValue(value: string): string {
  const trimmed = value.trim();
  if (/^-?\d+$/.test(trimmed)) return formatCompactCount(Number(trimmed));
  return trimmed;
}

/**
 * Same overflow rule as formatCompactCount, but for rupee amounts on
 * constrained surfaces (e.g. a fixed-size donut chart center label) -
 * compacts using Indian lakh/crore notation above 1 lakh. List rows and
 * totals elsewhere should keep using the exact formatCurrency() above.
 */
export function formatCompactCurrency(value: number | string | null | undefined): string {
  const amount = Number(value) || 0;
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  if (abs < 100_000) return formatCurrency(amount);

  const units: { threshold: number; suffix: string }[] = [
    { threshold: 10_000_000, suffix: 'Cr' },
    { threshold: 100_000, suffix: 'L' },
  ];

  for (const unit of units) {
    if (abs >= unit.threshold) {
      const scaled = abs / unit.threshold;
      const rounded = scaled >= 100 ? Math.round(scaled) : Math.round(scaled * 10) / 10;
      return `Rs. ${sign}${rounded}${unit.suffix}`;
    }
  }
  return formatCurrency(amount);
}

const DESIGNATION_LABELS: Record<string, string> = {
  supervisor: 'Supervisor',
  site_manager: 'Site Manager',
  project_manager: 'Project Manager',
};

/**
 * What to call the user: their job title for supervisor-role logins
 * (Supervisor / Site Manager / Project Manager), else the role.
 */
export function userRoleLabel(user?: { role?: string | null; designation?: string | null } | null) {
  if (!user) return '-';
  if (user.role === 'supervisor' && user.designation && DESIGNATION_LABELS[user.designation]) {
    return DESIGNATION_LABELS[user.designation];
  }
  return formatRole(user.role);
}
