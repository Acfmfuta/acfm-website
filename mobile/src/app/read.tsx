import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Btn, RoundBtn, Row, Screen, T } from '@/components/ui';
import { C, F } from '@/constants/theme';
import { chapterText, readingsFor, type Verse } from '@/lib/bible';
import { useStore } from '@/lib/store';

/** Reads one day's portion, chapter by chapter, in the KJV. */
export default function Reader() {
  const { day, id } = useLocalSearchParams<{ day: string; id: string }>();
  const reading = readingsFor(Number(day)).find((r) => r.id === id);
  const { progress, toggleRead } = useStore();
  const [i, setI] = useState(0);
  const [size, setSize] = useState(19);
  const [verses, setVerses] = useState<Verse[] | null>(null);
  const [err, setErr] = useState('');
  const ch = reading?.chapters[i];

  useEffect(() => {
    if (!ch) return;
    setVerses(null); setErr('');
    chapterText(ch.book, ch.ch).then(setVerses).catch((e) => setErr(String(e.message || e)));
  }, [ch?.book, ch?.ch]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!reading || !ch) return <Screen><T>Reading not found.</T></Screen>;
  const last = i === reading.chapters.length - 1;
  const done = !!progress[reading.id];

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row style={{ gap: 8, flex: 1 }}>
          <RoundBtn icon="chevron-back" label="Back" onPress={() => router.back()} />
          <View style={{ flex: 1 }}>
            <T variant="label">{reading.ref}</T>
            <T variant="h2">{ch.book} {ch.ch}</T>
          </View>
        </Row>
        <RoundBtn icon="remove" label="Smaller text" onPress={() => setSize((s) => Math.max(14, s - 2))} />
        <RoundBtn icon="add" label="Larger text" onPress={() => setSize((s) => Math.min(30, s + 2))} />
      </Row>

      {err ? <T variant="small" style={{ color: C.gold }}>{err}</T> : !verses ? <ActivityIndicator color={C.sky} style={{ marginTop: 40 }} /> : (
        <Text style={{ fontFamily: F.body, color: '#dfe6f3', fontSize: size, lineHeight: size * 1.5 }}>
          {verses.map((v) => (
            <Text key={v.verse}>
              <Text style={{ fontFamily: F.bodyB, fontSize: size * 0.55, color: C.sky2 }}>{v.verse} </Text>
              {v.text}{' '}
            </Text>
          ))}
        </Text>
      )}

      <Row style={{ gap: 8, marginTop: 8 }}>
        {i > 0 ? <Btn style={{ flex: 1 }} kind="ghost" icon="arrow-back" label="Previous" onPress={() => setI(i - 1)} /> : null}
        {!last ? (
          <Btn style={{ flex: 1 }} label={`Next: ${reading.chapters[i + 1].book} ${reading.chapters[i + 1].ch}`} onPress={() => setI(i + 1)} />
        ) : (
          <Btn style={{ flex: 1 }} kind={done ? 'done' : 'primary'} icon="checkmark" label={done ? 'Marked as read' : 'Mark as read'}
            onPress={() => { if (!done) toggleRead(reading.id); router.back(); }} />
        )}
      </Row>
    </Screen>
  );
}
