export function onlyDigits(value: string | null | undefined): string {
  return (value ?? '').replace(/\D+/g, '');
}

export function formatCpf(value: string | null | undefined): string {
  const digits = onlyDigits(value);
  if (digits.length !== 11) {
    return value ?? '-';
  }
  return digits.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
}

export function formatTelefone(value: string | null | undefined): string {
  const digits = onlyDigits(value);
  if (digits.length === 11) {
    return digits.replace(/(\d{2})(\d{5})(\d{4})/, '($1)$2-$3');
  }
  if (digits.length === 10) {
    return digits.replace(/(\d{2})(\d{4})(\d{4})/, '($1)$2-$3');
  }
  return value ?? '-';
}

export function formatDateBr(value: string | null | undefined): string {
  if (!value) {
    return '-';
  }
  const isoDate = value.slice(0, 10);
  const parts = isoDate.split('-');
  if (parts.length !== 3) {
    return value;
  }
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function formatDayMonth(dateTime: string): string {
  const isoDate = dateTime.slice(0, 10);
  const parts = isoDate.split('-');
  return parts.length === 3 ? `${parts[2]}/${parts[1]}` : dateTime;
}

export function formatTime(dateTime: string): string {
  const normalized = dateTime.replace('T', ' ');
  return normalized.length >= 16 ? normalized.slice(11, 16) : dateTime;
}

export function toDateTimeLocalValue(dateTime: string): string {
  return dateTime.replace(' ', 'T').slice(0, 16);
}
