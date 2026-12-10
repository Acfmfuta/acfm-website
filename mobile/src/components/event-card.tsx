import { Linking, Platform, View } from 'react-native';
import { C } from '@/constants/theme';
import { isOn } from '@/lib/reminders';
import { whenLabel, type Occurrence } from '@/lib/schedule';
import { useStore } from '@/lib/store';
import { Btn, T } from './ui';

const gcal = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** Opens the phone's calendar app (through Google Calendar) with the event filled in. */
export function addToCalendar(o: Occurrence) {
  const q = new URLSearchParams({
    action: 'TEMPLATE', text: o.title, dates: `${gcal(o.start)}/${gcal(o.end)}`,
    details: `${o.summary || ''}\n\nACFM FUTA · acfmfuta.org`.trim(), location: o.venue,
  });
  Linking.openURL(`https://calendar.google.com/calendar/render?${q.toString()}`);
}

export function EventCard({ o }: { o: Occurrence }) {
  const { prefs, setPrefs, notificationsAllowed, askNotifications } = useStore();
  const special = o.kind !== 'service';
  const on = isOn(prefs, o);
  const toggle = async () => {
    if (!on && !notificationsAllowed && !(await askNotifications())) return;
    setPrefs({ ...prefs, extra: { ...prefs.extra, [o.key]: !on } });
  };
  return (
    <View style={{ backgroundColor: C.card, borderRadius: 20, padding: 14, gap: 12 }}>
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <View style={{ width: 4, borderRadius: 2, backgroundColor: special ? C.gold : C.sky }} />
        <View style={{ flex: 1, gap: 2 }}>
          <T variant="label" style={{ color: special ? C.gold : C.sky2, fontFamily: 'DMSans_700Bold' }}>{whenLabel(o)}</T>
          <T variant="h3">{o.title}</T>
          <T variant="small">{o.venue}</T>
          {o.summary ? <T variant="small" style={{ color: C.soft, marginTop: 4 }} numberOfLines={3}>{o.summary}</T> : null}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {Platform.OS !== 'web' ? <Btn style={{ flex: 1 }} label={on ? 'Reminder on' : 'Remind me'} kind={on ? 'done' : 'primary'} icon={on ? 'alarm' : 'alarm-outline'} onPress={toggle} /> : null}
        <Btn style={{ flex: 1 }} label="Add to calendar" kind="ghost" onPress={() => addToCalendar(o)} />
      </View>
    </View>
  );
}
