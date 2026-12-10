import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { EventCard } from '@/components/event-card';
import { Icon, RoundBtn, Row, Screen, T } from '@/components/ui';
import { C, F } from '@/constants/theme';
import { DAYS_LONG, MONTHS_LONG, occurrences, onDay, sameDay } from '@/lib/schedule';
import { useStore } from '@/lib/store';

export default function CalendarScreen() {
  const { data } = useStore();
  const params = useLocalSearchParams<{ day?: string }>();
  const today = new Date();
  const initial = params.day ? new Date(params.day) : today;
  const [month, setMonth] = useState(new Date(initial.getFullYear(), initial.getMonth(), 1));
  const [sel, setSel] = useState(initial);

  const monthEnd = new Date(month.getFullYear(), month.getMonth() + 1, 0, 23, 59);
  const all = useMemo(
    () => (data ? occurrences(data.services, data.programmes, month, monthEnd) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [data, +month],
  );
  const cells: (Date | null)[] = [
    ...Array.from({ length: month.getDay() }, () => null),
    ...Array.from({ length: monthEnd.getDate() }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ];
  const events = onDay(all, sel);
  const shift = (n: number) => {
    const m = new Date(month.getFullYear(), month.getMonth() + n, 1);
    setMonth(m);
    setSel(m.getMonth() === today.getMonth() && m.getFullYear() === today.getFullYear() ? today : m);
  };

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="h1">Calendar</T>
        {Platform.OS !== 'web' ? <RoundBtn icon="alarm-outline" label="Reminder settings" onPress={() => router.push('/reminders')} /> : null}
      </Row>

      <View style={{ backgroundColor: C.card, borderRadius: 24, padding: 12 }}>
        <Row style={{ justifyContent: 'space-between', marginBottom: 6 }}>
          <RoundBtn icon="chevron-back" label="Previous month" bg="transparent" color={C.muted} onPress={() => shift(-1)} />
          <T style={{ fontFamily: F.display, fontSize: 17 }}>{MONTHS_LONG[month.getMonth()]} {month.getFullYear()}</T>
          <RoundBtn icon="chevron-forward" label="Next month" bg="transparent" color={C.muted} onPress={() => shift(1)} />
        </Row>
        <View style={{ flexDirection: 'row', paddingBottom: 6 }}>
          {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
            <Text key={i} style={{ flex: 1, textAlign: 'center', color: C.muted, fontFamily: F.bodyB, fontSize: 11 }}>{d}</Text>
          ))}
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
          {cells.map((d, i) => {
            if (!d) return <View key={`e${i}`} style={{ width: `${100 / 7}%`, height: 46 }} />;
            const ev = onDay(all, d), isSel = sameDay(d, sel), isToday = sameDay(d, today);
            const sp = ev.some((e) => e.kind !== 'service');
            const past = d < new Date(today.getFullYear(), today.getMonth(), today.getDate());
            return (
              <Pressable key={i} onPress={() => setSel(d)} accessibilityRole="button" accessibilityLabel={`${d.getDate()} ${MONTHS_LONG[d.getMonth()]}, ${ev.length} events`}
                style={{ width: `${100 / 7}%`, height: 46, padding: 2 }}>
                <View style={{ flex: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', gap: 3, backgroundColor: isSel ? C.sky : 'transparent', borderWidth: isToday && !isSel ? 1 : 0, borderColor: C.sky }}>
                  <Text style={{ fontFamily: isSel || isToday ? F.bodyB : F.bodyM, fontSize: 14, color: isSel ? C.bg : past ? C.dim : C.text }}>{d.getDate()}</Text>
                  <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: ev.length ? (isSel ? C.bg : sp ? C.gold : C.sky) : 'transparent' }} />
                </View>
              </Pressable>
            );
          })}
        </View>
        <Row style={{ justifyContent: 'center', gap: 16, marginTop: 6 }}>
          <Row style={{ gap: 5 }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.sky }} /><T variant="label">Weekly service</T></Row>
          <Row style={{ gap: 5 }}><View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: C.gold }} /><T variant="label">Special / programme</T></Row>
        </Row>
      </View>

      <T variant="h2">{DAYS_LONG[sel.getDay()]} {sel.getDate()} {MONTHS_LONG[sel.getMonth()]}</T>
      {events.length ? events.map((o) => <EventCard key={o.key} o={o} />) : (
        <View style={{ backgroundColor: C.card, borderRadius: 20, padding: 18, alignItems: 'center', gap: 6 }}>
          <Icon name="calendar-clear-outline" size={24} color={C.muted} />
          <T variant="small">No service or programme on this day.</T>
        </View>
      )}
    </Screen>
  );
}
