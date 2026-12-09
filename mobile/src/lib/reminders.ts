// Service reminders are scheduled ON THE PHONE, so they ring even with no internet
// and with the app closed. We schedule the next few weeks and top up each time the
// app opens (and in the background), staying under the phone's limit of ~60 pending alerts.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { AppData } from './api';
import { fmtTime, occurrences, type Occurrence } from './schedule';

export type ReminderPrefs = {
  leadMins: number;                       // how long before the service
  services: Record<string, boolean>;      // service id → on/off ("programmes" for special programmes)
  extra: Record<string, boolean>;         // per-occurrence overrides from "Remind me" buttons (key → on/off)
  alerts: { newProgramme: boolean; announcements: boolean; nugget: boolean };
};
export const LEAD_OPTIONS = [
  { mins: 1440, label: '1 day' },
  { mins: 90, label: '1 h 30' },
  { mins: 60, label: '1 hour' },
  { mins: 30, label: '30 min' },
];
export const DEFAULT_PREFS: ReminderPrefs = {
  leadMins: 90,
  services: { sunday: true, 'bible-study': true, 'prayer-meeting': true, monthly: true, 'festival-of-deliverance': false, programmes: true },
  extra: {},
  alerts: { newProgramme: true, announcements: true, nugget: false },
};

const KEY = 'acfm:reminders:v1';
export async function loadPrefs(): Promise<ReminderPrefs> {
  try {
    const s = await AsyncStorage.getItem(KEY);
    const p = s ? JSON.parse(s) : {};
    return { ...DEFAULT_PREFS, ...p, services: { ...DEFAULT_PREFS.services, ...p.services }, alerts: { ...DEFAULT_PREFS.alerts, ...p.alerts }, extra: p.extra || {} };
  } catch {
    return DEFAULT_PREFS;
  }
}
export async function savePrefs(p: ReminderPrefs) { await AsyncStorage.setItem(KEY, JSON.stringify(p)); }

/** Which switch on the Reminders screen controls this occurrence. */
export const groupOf = (o: Occurrence) =>
  o.kind === 'programme' ? 'programmes' : o.kind === 'special' && o.sourceId !== 'festival-of-deliverance' ? 'monthly' : o.sourceId;
export const isOn = (p: ReminderPrefs, o: Occurrence) => p.extra[o.key] ?? (p.services[groupOf(o)] ?? false);

export const leadLabel = (mins: number) =>
  mins >= 1440 ? 'tomorrow' : mins >= 60 ? `in ${Math.floor(mins / 60)} hr${mins % 60 ? ` ${mins % 60} min` : ''}` : `in ${mins} min`;

export async function ensurePermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('reminders', {
      name: 'Service reminders', importance: Notifications.AndroidImportance.MAX, sound: 'default', vibrationPattern: [0, 400, 200, 400],
    });
    await Notifications.setNotificationChannelAsync('news', { name: 'Church news', importance: Notifications.AndroidImportance.DEFAULT });
  }
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  const req = await Notifications.requestPermissionsAsync({ ios: { allowAlert: true, allowSound: true, allowBadge: false } });
  return req.granted;
}

/** Clears and re-creates every service reminder for the next 5 weeks. */
export async function rescheduleAll(data: AppData | null, prefs: ReminderPrefs) {
  if (Platform.OS === 'web' || !data) return 0;
  if (!(await Notifications.getPermissionsAsync()).granted) return 0;
  await Notifications.cancelAllScheduledNotificationsAsync();
  const now = new Date();
  const list = occurrences(data.services, data.programmes, now, new Date(+now + 35 * 864e5))
    .filter((o) => isOn(prefs, o))
    .map((o) => ({ o, fire: new Date(+o.start - prefs.leadMins * 60000) }))
    .filter((x) => x.fire > now)
    .slice(0, 55);
  for (const { o, fire } of list) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: `${o.title} starts ${leadLabel(prefs.leadMins)}`,
        body: `${fmtTime(o.start)} at ${o.venue}.${o.live ? ' Tap to watch live or get directions.' : ''}`,
        data: { url: '/calendar' },
        sound: 'default',
      },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: fire, channelId: 'reminders' },
    });
  }
  if (prefs.alerts.nugget) {
    await Notifications.scheduleNotificationAsync({
      content: { title: 'Your daily nugget is ready', body: "Today's word and Bible reading are waiting for you.", data: { url: '/' } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: 6, minute: 0, channelId: 'news' },
    });
  }
  return list.length;
}
