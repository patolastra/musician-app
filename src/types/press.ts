export type SocialPlatform =
  | 'instagram' | 'spotify' | 'youtube' | 'tiktok'
  | 'facebook' | 'twitter' | 'bandcamp' | 'soundcloud';

export interface SocialLink {
  platform: SocialPlatform;
  url: string;
  username: string;
}

export interface PressNote {
  id: string;
  title: string;
  content: string;
  publication: string;
  date: string;
  url?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MetricEntry {
  id: string;
  platform: SocialPlatform;
  metric: string;
  value: number;
  date: string;
  notes: string;
}
