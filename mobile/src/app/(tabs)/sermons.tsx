import { Image } from 'expo-image';
import { useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, View } from 'react-native';
import { Btn, Chip, Eyebrow, Icon, Row, Screen, T } from '@/components/ui';
import { C, F } from '@/constants/theme';
import { url } from '@/lib/api';
import { fmtDay, fmtTime, occurrences } from '@/lib/schedule';
import { useAudioPlayerStatus, useStore } from '@/lib/store';

const FILTERS = ['Messages', 'Videos'] as const;

export default function SermonsScreen() {
  const { data, play, nowPlaying, player } = useStore();
  const st = useAudioPlayerStatus(player);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('Messages');
  const channel = data?.settings.live?.youtubeChannelId || 'UC_Hej4oYVpIdKd3Of_7_f7w';
  const nextLive = useMemo(() => {
    if (!data) return null;
    const now = new Date();
    return occurrences(data.services, [], new Date(+now - 4 * 3600e3), new Date(+now + 14 * 864e5)).find((o) => o.live && o.end > now) || null;
  }, [data]);
  const isLive = nextLive ? nextLive.start <= new Date() : false;

  return (
    <Screen>
      <T variant="h1">Sermons</T>

      {nextLive ? (
        <View style={{ borderRadius: 22, overflow: 'hidden', backgroundColor: C.card }}>
          {nextLive.image ? <Image source={url(nextLive.image)} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: 0.14 }} contentFit="cover" blurRadius={6} /> : null}
          <Row style={{ padding: 16 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Row style={{ gap: 6 }}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: C.live }} /><Eyebrow color="#ff8a98">{isLive ? 'Live now' : 'Next live stream'}</Eyebrow></Row>
              <T style={{ fontFamily: F.display, fontSize: 19 }}>{nextLive.title}</T>
              <T variant="small" style={{ color: C.soft }}>{fmtDay(nextLive.start)} · {fmtTime(nextLive.start)} on YouTube</T>
            </View>
            <Btn kind="live" label={isLive ? 'Watch' : 'Open'} icon="logo-youtube" onPress={() => Linking.openURL(`https://www.youtube.com/channel/${channel}/live`)} />
          </Row>
        </View>
      ) : null}

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
        {FILTERS.map((f) => <Chip key={f} label={f === 'Messages' ? 'Audio messages' : 'Service videos'} on={filter === f} onPress={() => setFilter(f)} />)}
      </ScrollView>

      {filter === 'Messages' ? (
        (data?.sermons ?? []).filter((s) => s.audio).map((s) => {
          const current = nowPlaying?.slug === s.slug;
          return (
            <Pressable key={s.slug} onPress={() => play(s)} accessibilityRole="button" accessibilityLabel={`${current && st.playing ? 'Pause' : 'Play'} ${s.title}`}
              style={{ backgroundColor: current ? C.cardHi : C.card, borderRadius: 18, padding: 10, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
              <View style={{ width: 64, height: 64, borderRadius: 14, overflow: 'hidden', backgroundColor: C.bg2, alignItems: 'center', justifyContent: 'center' }}>
                {s.cover ? <Image source={url(s.cover)} style={{ position: 'absolute', width: 64, height: 64, opacity: 0.6 }} contentFit="cover" /> : null}
                <Icon name={current && st.playing ? 'pause' : 'play'} size={22} color="#fff" />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <T variant="h3" numberOfLines={2} style={{ fontSize: 15 }}>{s.title}</T>
                <T variant="label" style={{ marginTop: 3 }}>{s.preacher || 'ACFM FUTA'}{s.durationSecs ? ` · ${Math.round(s.durationSecs / 60)} min` : ''}</T>
              </View>
            </Pressable>
          );
        })
      ) : (
        (data?.videos ?? []).filter((v) => v.category !== 'Shorts').slice(0, 30).map((v) => (
          <Pressable key={v.id} onPress={() => Linking.openURL(`https://www.youtube.com/watch?v=${v.id}`)} accessibilityRole="link"
            style={{ backgroundColor: C.card, borderRadius: 18, overflow: 'hidden' }}>
            <Image source={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} style={{ width: '100%', aspectRatio: 16 / 9 }} contentFit="cover" />
            <View style={{ padding: 12, gap: 2 }}>
              <T variant="label" style={{ color: C.sky2, fontFamily: F.bodyB }}>{(v.category || 'Video').toUpperCase()}{v.date ? ` · ${fmtDay(new Date(v.date))}` : ''}</T>
              <T variant="h3" numberOfLines={2}>{v.title}</T>
            </View>
          </Pressable>
        ))
      )}
    </Screen>
  );
}
