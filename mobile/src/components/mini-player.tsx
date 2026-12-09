import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { Pressable, Text, View } from 'react-native';
import { C, F } from '@/constants/theme';
import { url } from '@/lib/api';
import { useAudioPlayerStatus, useStore } from '@/lib/store';

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/** Small "now playing" bar shown above the tabs while a sermon plays. */
export function MiniPlayer() {
  const { nowPlaying, player } = useStore();
  const st = useAudioPlayerStatus(player);
  if (!nowPlaying) return null;
  const dur = st.duration || nowPlaying.durationSecs || 0;
  const pct = dur ? Math.min(100, (st.currentTime / dur) * 100) : 0;
  return (
    <View style={{ marginHorizontal: 10, marginBottom: 8, backgroundColor: C.cardHi, borderRadius: 18, padding: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
      <Image source={url(nowPlaying.cover) || require('@/../assets/images/icon.png')} style={{ width: 44, height: 44, borderRadius: 10 }} contentFit="cover" />
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text numberOfLines={1} style={{ color: C.text, fontFamily: F.bodyB, fontSize: 14 }}>{nowPlaying.title}</Text>
        <View style={{ height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.12)', marginTop: 6 }}>
          <View style={{ width: `${pct}%`, height: 4, borderRadius: 2, backgroundColor: C.sky }} />
        </View>
        <Text style={{ color: C.muted, fontSize: 11, marginTop: 4, fontFamily: F.body }}>
          {st.isBuffering && !st.playing ? 'Loading…' : `${mmss(st.currentTime)} / ${dur ? mmss(dur) : '--:--'}`}
        </Text>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="Back 15 seconds" onPress={() => player.seekTo(Math.max(0, st.currentTime - 15))}
        style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="play-back" size={20} color={C.soft} />
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={st.playing ? 'Pause' : 'Play'} onPress={() => (st.playing ? player.pause() : player.play())}
        style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: C.text, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name={st.playing ? 'pause' : 'play'} size={20} color={C.bg} />
      </Pressable>
    </View>
  );
}
