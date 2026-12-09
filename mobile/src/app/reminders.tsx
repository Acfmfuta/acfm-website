import { router } from 'expo-router';
import { Platform, View } from 'react-native';
import { Btn, Card, Icon, RoundBtn, Row, Screen, T, Toggle } from '@/components/ui';
import { C, F } from '@/constants/theme';
import { LEAD_OPTIONS, type ReminderPrefs } from '@/lib/reminders';
import { useStore } from '@/lib/store';
import { Pressable } from 'react-native';

const SERVICES: [string, string, string][] = [
  ['sunday', 'Sunday Service', 'Sundays · 9:00 am'],
  ['bible-study', 'Bible Study', 'Tuesdays · 5:30 pm'],
  ['prayer-meeting', 'Prayer Meeting', 'Thursdays · 5:30 pm'],
  ['monthly', 'Monthly specials', 'Thanksgiving, PrayerFest, Miracle Overflow and more'],
  ['festival-of-deliverance', 'Festival of Deliverance', 'First Friday · 10:00 pm vigil'],
  ['programmes', 'Special programmes', 'Conventions, vigils, end-of-year programmes'],
];
const ALERTS: [keyof ReminderPrefs['alerts'], string, string][] = [
  ['newProgramme', 'A new programme is added', 'Checked a few times a day'],
  ['announcements', 'New announcements', 'Weekly notices from the church'],
  ['nugget', 'Daily nugget', 'Every morning at 6:00 am'],
];

function Line({ title, sub, value, onChange }: { title: string; sub: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <Row style={{ minHeight: 60, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)', justifyContent: 'space-between' }}>
      <View style={{ flex: 1 }}><T>{title}</T><T variant="label">{sub}</T></View>
      <Toggle value={value} onChange={onChange} label={title} />
    </Row>
  );
}

export default function Reminders() {
  const { prefs, setPrefs, notificationsAllowed, askNotifications } = useStore();
  const set = (p: Partial<ReminderPrefs>) => setPrefs({ ...prefs, ...p });

  return (
    <Screen>
      <Row style={{ gap: 8 }}>
        <RoundBtn icon="chevron-back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <T variant="h1">Reminders</T>
      </Row>

      {Platform.OS === 'web' ? (
        <T variant="small" style={{ color: C.gold }}>Reminders ring on Android and iPhone. This web preview only shows the settings.</T>
      ) : !notificationsAllowed ? (
        <Card style={{ borderWidth: 1, borderColor: 'rgba(246,185,59,0.35)' }}>
          <Row><Icon name="notifications-off-outline" size={22} color={C.gold} /><T variant="h3" style={{ flex: 1 }}>Notifications are off</T></Row>
          <T variant="small">Allow notifications so the app can remind you before service.</T>
          <Btn label="Allow notifications" onPress={askNotifications} />
        </Card>
      ) : null}

      <Card>
        <T variant="h3">Remind me before each service</T>
        <Row style={{ gap: 6 }}>
          {LEAD_OPTIONS.map((o) => (
            <Pressable key={o.mins} onPress={() => set({ leadMins: o.mins })} accessibilityRole="radio" accessibilityState={{ selected: prefs.leadMins === o.mins }}
              style={{ flex: 1, minHeight: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: prefs.leadMins === o.mins ? C.sky : 'transparent', borderWidth: prefs.leadMins === o.mins ? 0 : 1, borderColor: C.line2 }}>
              <T style={{ fontFamily: F.bodyB, fontSize: 13, color: prefs.leadMins === o.mins ? C.bg : C.text }}>{o.label}</T>
            </Pressable>
          ))}
        </Row>
      </Card>

      <Card style={{ paddingVertical: 6, gap: 0 }}>
        <T variant="h3" style={{ paddingVertical: 8 }}>Services</T>
        {SERVICES.map(([id, title, sub]) => (
          <Line key={id} title={title} sub={sub} value={!!prefs.services[id]} onChange={(v) => set({ services: { ...prefs.services, [id]: v } })} />
        ))}
      </Card>

      <Card style={{ paddingVertical: 6, gap: 0 }}>
        <T variant="h3" style={{ paddingVertical: 8 }}>Also tell me when</T>
        {ALERTS.map(([id, title, sub]) => (
          <Line key={id} title={title} sub={sub} value={prefs.alerts[id]} onChange={(v) => set({ alerts: { ...prefs.alerts, [id]: v } })} />
        ))}
      </Card>
      <T variant="small" style={{ textAlign: 'center' }}>“Remind me” buttons on the calendar override these switches for a single day.</T>
    </Screen>
  );
}
