import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Card, Icon, RoundBtn, Row, Screen, T } from '@/components/ui';
import { C, F } from '@/constants/theme';
import { chaptersRead, dayDone, dayOfYear, readingsFor, streak, TOTAL_CHAPTERS } from '@/lib/bible';
import { MONTHS_LONG } from '@/lib/schedule';
import { useStore } from '@/lib/store';

export default function BibleScreen() {
  const { progress, toggleRead } = useStore();
  const now = new Date();
  const today = dayOfYear(now);
  const [day, setDay] = useState(today);
  const readings = readingsFor(day);
  const read = chaptersRead(progress);
  const pct = Math.round((read / TOTAL_CHAPTERS) * 100);
  const date = new Date(now.getFullYear(), 0, day);
  const week = Array.from({ length: 7 }, (_, i) => today - 3 + i).filter((d) => d >= 1 && d <= 365);

  return (
    <Screen>
      <View>
        <T variant="h1">Bible in a Year</T>
        <T variant="small" style={{ marginTop: 2 }}>{now.getFullYear()} plan · King James Version</T>
      </View>

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <View style={{ width: 92, height: 92, borderRadius: 46, borderWidth: 6, borderColor: C.sky, backgroundColor: 'rgba(43,179,243,0.10)', alignItems: 'center', justifyContent: 'center' }}>
          <T style={{ fontFamily: F.displayX, fontSize: 22 }}>{pct}%</T>
          <T variant="label" style={{ fontSize: 10 }}>read</T>
        </View>
        <View style={{ flex: 1, gap: 6 }}>
          <Row style={{ gap: 8 }}><Icon name="flame" size={20} color={C.gold} /><T variant="h3">{streak(progress, today)}-day streak</T></Row>
          <T variant="small">Day {today} of 365 · {read} of {TOTAL_CHAPTERS} chapters read</T>
        </View>
      </Card>

      <Row style={{ justifyContent: 'space-between', gap: 4 }}>
        {week.map((d) => {
          const dt = new Date(now.getFullYear(), 0, d), done = dayDone(progress, d), isSel = d === day;
          return (
            <Pressable key={d} onPress={() => setDay(d)} accessibilityRole="button" accessibilityLabel={`Day ${d}${done ? ', read' : ''}`} style={{ alignItems: 'center', gap: 6, flex: 1 }}>
              <T variant="label" style={{ fontFamily: F.bodyB }}>{'SMTWTFS'[dt.getDay()]}</T>
              <View style={{ width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? C.mint : 'rgba(255,255,255,0.06)', borderWidth: isSel ? 2 : 0, borderColor: C.sky }}>
                <T style={{ fontFamily: F.bodyB, fontSize: 14, color: done ? C.bg : d > today ? C.dim : C.text }}>{dt.getDate()}</T>
              </View>
            </Pressable>
          );
        })}
      </Row>

      <Row style={{ justifyContent: 'space-between' }}>
        <T variant="h2">{day === today ? 'Today' : `Day ${day}`} · {date.getDate()} {MONTHS_LONG[date.getMonth()].slice(0, 3)}</T>
        <T variant="small">{readings.filter((r) => progress[r.id]).length} of {readings.length} read</T>
      </Row>
      <Card style={{ paddingVertical: 4, gap: 0 }}>
        {readings.map((r, i) => (
          <Row key={r.id} style={{ minHeight: 64, borderTopWidth: i ? 1 : 0, borderTopColor: 'rgba(255,255,255,0.06)' }}>
            <RoundBtn icon="checkmark" label={`Mark ${r.ref} as ${progress[r.id] ? 'unread' : 'read'}`} onPress={() => toggleRead(r.id)}
              bg={progress[r.id] ? C.mint : 'rgba(255,255,255,0.06)'} color={progress[r.id] ? C.bg : C.dim} />
            <Pressable style={{ flex: 1, flexDirection: 'row', alignItems: 'center', minHeight: 56 }} accessibilityRole="link"
              onPress={() => router.push({ pathname: '/read', params: { day: String(day), id: r.id } })}>
              <View style={{ flex: 1 }}>
                <T variant="h3">{r.ref}</T>
                <T variant="label">{r.kind} · {r.chapters.length} chapter{r.chapters.length > 1 ? 's' : ''}</T>
              </View>
              <Icon name="chevron-forward" size={18} color={C.muted} />
            </Pressable>
          </Row>
        ))}
      </Card>
      <T variant="small" style={{ textAlign: 'center' }}>Tap a reading to open it. Chapters you open stay on your phone for offline reading.</T>
    </Screen>
  );
}
