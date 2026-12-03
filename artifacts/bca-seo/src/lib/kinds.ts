import type { ComponentProps } from 'react';
import type Feather from '@expo/vector-icons/Feather';

import type { Kind, Status } from './types';

type IconName = ComponentProps<typeof Feather>['name'];

export const KINDS: { value: Kind; label: string; icon: IconName }[] = [
  { value: 'professionnel', label: 'Professionnel', icon: 'briefcase' },
  { value: 'logement', label: 'Logement', icon: 'home' },
  { value: 'hotel', label: 'Hôtel', icon: 'key' },
  { value: 'restaurant', label: 'Restaurant', icon: 'coffee' },
  { value: 'piscine', label: 'Piscine', icon: 'droplet' },
  { value: 'ecole', label: 'École', icon: 'book-open' },
  { value: 'autre', label: 'Autre', icon: 'map-pin' },
];

export function kindInfo(kind: Kind) {
  return KINDS.find((k) => k.value === kind) ?? KINDS[KINDS.length - 1]!;
}

export const STATUS_LABELS: Record<Status, string> = {
  pending: 'En attente de validation',
  approved: 'Publiée',
  rejected: 'Refusée',
};

export const EDUCATION_LEVELS = [
  'Sans diplôme',
  'BEPC / Brevet',
  'Baccalauréat',
  'BTS / DUT',
  'Licence',
  'Master',
  'Doctorat',
  'Formation professionnelle',
];
