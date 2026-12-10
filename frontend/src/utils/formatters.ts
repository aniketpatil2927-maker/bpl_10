export function formatDateTime(value: string | Date): string {
  const dt = new Date(value);
  return dt.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateOnly(value: string | Date): string {
  const dt = new Date(value);
  return dt.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatGenderMarathi(gender: 'male' | 'female'): string {
  return gender === 'male' ? 'पुरुष (Male)' : 'स्त्री (Female)';
}
