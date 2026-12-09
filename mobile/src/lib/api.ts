// Everything the app shows comes from the website's public data files
// (https://acfmfuta.org/data/*.json), which the church edits at acfmfuta.org/admin.
// The last copy is kept on the phone so the app works offline.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SITE } from '@/constants/theme';

export type Service = {
  id: string; name: string; rule: 'weekly' | 'monthly' | 'announced' | string;
  weekday: number; nth: number; time: string; durationMins: number; live: boolean;
  summary?: string; image?: string;
};
export type Programme = {
  slug: string; title: string; start: string; end: string; timeLabel?: string; hideTime?: boolean;
  venue?: string; banner?: string; theme?: string; summary?: string; registerUrl?: string;
};
export type Sermon = {
  slug: string; title: string; preacher?: string; series?: string; date?: string;
  audio?: string; youtube?: string; cover?: string; durationSecs?: number; notes?: string;
};
export type Excerpt = { slug: string; title: string; preacher?: string; series?: string; image: string; thumb?: string };
export type Video = { id: string; title: string; date?: string; category?: string };
export type Announcement = { id: string; title: string; body: string; date: string; until: string; pinned: boolean; link: string };
export type Account = { id: string; label: string; bank: string; number: string; name: string; currency: string; note?: string; scope?: string };
export type Settings = {
  churchName: string; shortName?: string; address?: string; mapQuery?: string; phone?: string; whatsapp?: string;
  hotline?: string; antiScam?: string; accounts: Account[];
  partnership?: { enabled: boolean; title: string; text: string };
  socials?: Record<string, string>;
  live?: { youtubeChannelId?: string };
};
export type AppData = {
  settings: Settings; services: Service[]; programmes: Programme[]; sermons: Sermon[];
  excerpts: Excerpt[]; videos: Video[]; announcements: Announcement[]; fetchedAt: number;
};

const KEY = 'acfm:data:v1';
const get = async <T,>(name: string, fallback: T): Promise<T> => {
  try {
    const r = await fetch(`${SITE}/data/${name}.json?t=${Date.now()}`);
    if (!r.ok) throw new Error(String(r.status));
    return (await r.json()) as T;
  } catch {
    return fallback;
  }
};

export const url = (p?: string) => (!p ? undefined : /^https?:/.test(p) ? p : `${SITE}${p.startsWith('/') ? '' : '/'}${p}`);

export async function loadCached(): Promise<AppData | null> {
  try {
    const s = await AsyncStorage.getItem(KEY);
    return s ? (JSON.parse(s) as AppData) : null;
  } catch {
    return null;
  }
}

/** Downloads fresh data. Throws only if the main file can't be reached (no internet). */
export async function fetchFresh(prev: AppData | null): Promise<AppData> {
  const r = await fetch(`${SITE}/data/site.json?t=${Date.now()}`);
  if (!r.ok) throw new Error('Could not reach acfmfuta.org');
  const site = await r.json();
  const [programmes, sermons, excerpts, videos, announcements] = await Promise.all([
    get<Programme[]>('programs', prev?.programmes ?? []),
    get<Sermon[]>('sermons', prev?.sermons ?? []),
    get<Excerpt[]>('excerpts', prev?.excerpts ?? []),
    get<Video[]>('youtube', prev?.videos ?? []),
    get<Announcement[]>('announcements', prev?.announcements ?? []),
  ]);
  const data: AppData = {
    settings: site.settings, services: site.church?.services ?? [],
    programmes, sermons, excerpts, videos: videos.slice(0, 60), announcements, fetchedAt: Date.now(),
  };
  await AsyncStorage.setItem(KEY, JSON.stringify(data));
  return data;
}
