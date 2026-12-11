import { PlayerAvailability, PlayerRole } from '../types';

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

export function formatPlayerRoleMarathi(role: PlayerRole): string {
  switch (role) {
    case 'batsman':
      return 'फलंदाज (Batsman)';
    case 'bowler':
      return 'गोलंदाज (Bowler)';
    case 'all_rounder':
      return 'अष्टपैलू (All-Rounder)';
    case 'wk':
      return 'यष्टीरक्षक (WK)';
    default:
      return role;
  }
}

export function formatPlayerRoleShort(role: PlayerRole): string {
  switch (role) {
    case 'batsman':
      return 'फलंदाज';
    case 'bowler':
      return 'गोलंदाज';
    case 'all_rounder':
      return 'अष्टपैलू';
    case 'wk':
      return 'यष्टीरक्षक';
    default:
      return role;
  }
}

export function formatAvailabilityMarathi(availability: PlayerAvailability): string {
  switch (availability) {
    case 'feb_28':
      return '२८ फेब्रुवारी २०२७';
    case 'mar_1':
      return '१ मार्च २०२७';
    case 'both':
      return 'दोन्ही दिवस उपलब्ध';
    default:
      return availability;
  }
}
