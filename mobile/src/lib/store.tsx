// App-wide state: church data, reminder settings, Bible progress and the sermon player.
import { setAudioModeAsync, useAudioPlayer, useAudioPlayerStatus, type AudioPlayer } from 'expo-audio';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState, Platform } from 'react-native';
import { fetchFresh, loadCached, url, type AppData, type Sermon } from './api';
import { loadProgress, saveProgress, type Progress } from './bible';
import { notifyNew, registerBackground } from './background';
import { DEFAULT_PREFS, ensurePermission, loadPrefs, rescheduleAll, savePrefs, type ReminderPrefs } from './reminders';

type Store = {
  data: AppData | null;
  loading: boolean;
  offline: boolean;
  refresh: () => Promise<void>;
  prefs: ReminderPrefs;
  setPrefs: (p: ReminderPrefs) => Promise<void>;
  notificationsAllowed: boolean;
  askNotifications: () => Promise<boolean>;
  progress: Progress;
  toggleRead: (id: string) => void;
  nowPlaying: Sermon | null;
  play: (s: Sermon) => void;
  player: AudioPlayer;
};
const Ctx = createContext<Store | null>(null);
export const useStore = () => {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside StoreProvider');
  return s;
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [prefs, setPrefsState] = useState<ReminderPrefs>(DEFAULT_PREFS);
  const [allowed, setAllowed] = useState(false);
  const [progress, setProgress] = useState<Progress>({});
  const [nowPlaying, setNowPlaying] = useState<Sermon | null>(null);
  const player = useAudioPlayer(null, { updateInterval: 1000 });

  const refresh = useCallback(async () => {
    try {
      const prev = await loadCached();
      const fresh = await fetchFresh(prev);
      setData(fresh);
      setOffline(false);
      await notifyNew(fresh);
      await rescheduleAll(fresh, await loadPrefs());
    } catch {
      setOffline(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    (async () => {
      const [cached, p, prog] = await Promise.all([loadCached(), loadPrefs(), loadProgress()]);
      if (cached) { setData(cached); setLoading(false); }
      setPrefsState(p);
      setProgress(prog);
      if (Platform.OS !== 'web') {
        setAllowed(await ensurePermission());
        await registerBackground();
        await setAudioModeAsync({ playsInSilentMode: true, shouldPlayInBackground: true, interruptionMode: 'doNotMix' }).catch(() => {});
      }
      await refresh();
    })();
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') refresh(); });
    return () => sub.remove();
  }, [refresh]);

  const setPrefs = useCallback(async (p: ReminderPrefs) => {
    setPrefsState(p);
    await savePrefs(p);
    await rescheduleAll(data, p);
  }, [data]);

  const askNotifications = useCallback(async () => {
    const ok = await ensurePermission();
    setAllowed(ok);
    if (ok) await rescheduleAll(data, prefs);
    return ok;
  }, [data, prefs]);

  const toggleRead = useCallback((id: string) => {
    setProgress((cur) => {
      const next = { ...cur };
      if (next[id]) delete next[id]; else next[id] = true;
      saveProgress(next);
      return next;
    });
  }, []);

  const play = useCallback((s: Sermon) => {
    const src = url(s.audio);
    if (!src) return;
    if (nowPlaying?.slug === s.slug) { player.playing ? player.pause() : player.play(); return; }
    player.replace({ uri: src });
    player.play();
    setNowPlaying(s);
    if (Platform.OS !== 'web') {
      try { player.setActiveForLockScreen(true, { title: s.title, artist: s.preacher || 'ACFM FUTA', artworkUrl: url(s.cover) }); } catch { }
    }
  }, [nowPlaying, player]);

  const value = useMemo<Store>(() => ({
    data, loading, offline, refresh, prefs, setPrefs, notificationsAllowed: allowed, askNotifications,
    progress, toggleRead, nowPlaying, play, player,
  }), [data, loading, offline, refresh, prefs, setPrefs, allowed, askNotifications, progress, toggleRead, nowPlaying, play, player]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export { useAudioPlayerStatus };
