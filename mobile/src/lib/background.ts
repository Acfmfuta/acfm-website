// Every few hours (Android/iOS decide exactly when) the app quietly checks the website.
// If the church has added a new programme or announcement, the phone shows a notification,
// and the service reminders are topped up. No server or sign-in is needed.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as BackgroundTask from 'expo-background-task';
import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';
import { fetchFresh, loadCached, type AppData } from './api';
import { loadPrefs, rescheduleAll } from './reminders';

export const TASK = 'acfm-check-updates';
const SEEN = 'acfm:seen:v1';

/** Compares new data with what the phone has already seen; notifies about anything new. */
export async function notifyNew(data: AppData) {
  const prefs = await loadPrefs();
  const raw = await AsyncStorage.getItem(SEEN);
  const now = { programmes: data.programmes.map((p) => p.slug), announcements: data.announcements.map((a) => a.id) };
  await AsyncStorage.setItem(SEEN, JSON.stringify(now));
  if (!raw || Platform.OS === 'web') return; // first run: everything is "seen", no flood of alerts
  if (!(await Notifications.getPermissionsAsync()).granted) return;
  const seen = JSON.parse(raw) as typeof now;
  if (prefs.alerts.newProgramme) {
    for (const p of data.programmes.filter((x) => !seen.programmes.includes(x.slug) && new Date(x.end || x.start) > new Date())) {
      await Notifications.scheduleNotificationAsync({
        content: { title: `New programme: ${p.title}`, body: p.summary || 'Tap to see the date and set a reminder.', data: { url: '/calendar' } },
        trigger: { channelId: 'news' } as Notifications.NotificationTriggerInput,
      });
    }
  }
  if (prefs.alerts.announcements) {
    for (const a of data.announcements.filter((x) => !seen.announcements.includes(x.id))) {
      await Notifications.scheduleNotificationAsync({
        content: { title: a.title, body: a.body.slice(0, 160), data: { url: '/announcements' } },
        trigger: { channelId: 'news' } as Notifications.NotificationTriggerInput,
      });
    }
  }
}

if (Platform.OS !== 'web') {
  TaskManager.defineTask(TASK, async () => {
    try {
      const data = await fetchFresh(await loadCached());
      await notifyNew(data);
      await rescheduleAll(data, await loadPrefs());
      return BackgroundTask.BackgroundTaskResult.Success;
    } catch {
      return BackgroundTask.BackgroundTaskResult.Failed;
    }
  });
}

export async function registerBackground() {
  if (Platform.OS === 'web') return;
  try {
    if (!(await TaskManager.isTaskRegisteredAsync(TASK))) await BackgroundTask.registerTaskAsync(TASK, { minimumInterval: 180 });
  } catch {
    // background checks aren't available (e.g. in Expo Go); reminders still work
  }
}
