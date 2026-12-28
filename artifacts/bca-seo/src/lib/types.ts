export type Kind = 'professionnel' | 'logement' | 'hotel' | 'restaurant' | 'piscine' | 'ecole' | 'autre';
export type Status = 'pending' | 'approved' | 'rejected';
export type Role = 'user' | 'admin';

export interface User {
  id: string;
  email: string;
  fullName: string;
  whatsapp: string | null;
  country: string | null;
  city: string | null;
  photoUrl: string | null;
  role: Role;
  isBanned: boolean;
  createdAt: string;
  /** Renseigné uniquement dans la liste admin. */
  listings?: number;
}

export interface Media {
  id: string;
  type: 'image' | 'video';
  url: string;
}

export interface Listing {
  id: string;
  kind: Kind;
  title: string;
  description: string;
  profession: string | null;
  experienceYears: number | null;
  educationLevel: string | null;
  cvUrl: string | null;
  portfolioUrl: string | null;
  country: string;
  city: string;
  district: string | null;
  /** Carte du quartier : professionnels seulement, null si la clé Google n'est pas configurée. */
  mapUrl: string | null;
  whatsapp: string;
  price: number | null;
  priceUnit: string | null;
  owner: { id: string; fullName: string; photoUrl: string | null };
  coverUrl: string | null;
  media: Media[];
  createdAt: string;
  updatedAt: string;
  /** Présents seulement pour le propriétaire et les administrateurs. */
  status?: Status;
  rejectReason?: string | null;
}

export interface Page<T> {
  items: T[];
  hasMore: boolean;
  page: number;
}

export interface DirectoryEntry {
  listingId: string;
  kind: Kind;
  title: string;
  profession: string | null;
  fullName: string;
  country: string;
  city: string;
  district: string | null;
  whatsapp: string;
}

export interface Directory {
  items: DirectoryEntry[];
  truncated: boolean;
  facets: {
    countries: { name: string; count: number }[];
    cities: { name: string; country: string; count: number }[];
  };
}

export interface AdminStats {
  users: number;
  banned: number;
  pending: number;
  approved: number;
  rejected: number;
}
