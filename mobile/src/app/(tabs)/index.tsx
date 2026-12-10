import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, Share, View } from 'react-native';
import { addToCalendar } from '@/components/event-card';
import { Btn, Card, Eyebrow, Icon, RoundBtn, Row, Screen, T } from '@/components/ui';
import { C, F, SITE } from '@/constants/theme';
import { url } from '@/lib/api';
import { dayOfYear, readingsFor } from '@/lib/bible';
import { isOn, leadLabel } from '@/lib/reminders';
import { fmtDay, fmtTime, occurrences, whenLabel } from '@/lib/schedule';
import { useStore } from '@/lib/store';

const greeting = (h: number) => (h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening');

function Count({ n, label }: { n: number; label: string }) {
  return (
    <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.09)', borderRadius: 14, paddingVertical: 8, alignItems: 'center' }}>
      <T style={{ fontFamily: F.display, fontSize: 24 }}>{String(n).padStart(2, '0')}</T>
      <T variant="label" style={{ color: C.soft }}>{label}</T>
    </View>
  );
}

export default function Home() {
  const { data, loading, offline, prefs, setPrefs, progress, toggleRead, notificationsAllowed, askNotifications } = useStore();
  const [now, setNow] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(t); }, []);

  const upcoming = useMemo(
    () => (data ? occurrences(data.services, data.programmes, new Date(+now - 6 * 3600e3), new Date(+now + 60 * 864e5)) : []),
    [data, now],
  );
  const live = upcoming.find((o) => o.kind !== 'programme' && o.start <= now && o.end > now && o.live);
  const next = live || upcoming.find((o) => o.start > now && o.kind !== 'programme');
  const programmes = upcoming.filter((o) => o.kind === 'programme' && o.end > now).slice(0, 6);

  if (!data) {
    return (
      <Screen>
        <View style={{ paddingTop: 120, alignItems: 'center', gap: 14 }}>
          {loading ? <ActivityIndicator color={C.sky} /> : <Icon name="cloud-offline-outline" size={36} color={C.muted} />}
          <T variant="small">{loading ? 'Loading church news…' : 'Connect to the internet once to load the app.'}</T>
        </View>
      </Screen>
    );
  }

  const day = dayOfYear(now);
  const readings = readingsFor(day);
  const allRead = readings.every((r) => progress[r.id]);
  const nugget = data.excerpts.length ? data.excerpts[day % data.excerpts.length] : null;
  const notices = data.announcements;
  const left = next ? Math.max(0, +next.start - +now) : 0;
  const remindOn = next ? isOn(prefs, next) : false;

  const toggleRemind = async () => {
    if (!next) return;
    if (!remindOn && !notificationsAllowed && !(await askNotifications())) return;
    setPrefs({ ...prefs, extra: { ...prefs.extra, [next.key]: !remindOn } });
  };

  return (
    <Screen>
      <Row style={{ justifyContent: 'space-between' }}>
        <Row style={{ gap: 10 }}>
          <Image source={require('@/../assets/images/logo-white.png')} style={{ width: 40, height: 40 }} contentFit="contain" />
          <View>
            <T variant="small">{greeting(now.getHours())}</T>
            <T style={{ fontFamily: F.display, fontSize: 18 }}>Welcome home</T>
          </View>
        </Row>
        <Row style={{ gap: 8 }}>
          {Platform.OS !== 'web' ? <RoundBtn icon="alarm-outline" label="Reminder settings" onPress={() => router.push('/reminders')} /> : null}
          <RoundBtn icon="notifications-outline" label={`Announcements, ${notices.length}`} badge={notices.length || undefined} onPress={() => router.push('/announcements')} />
        </Row>
      </Row>

      {offline ? (
        <Row style={{ backgroundColor: 'rgba(246,185,59,0.12)', borderRadius: 14, padding: 10 }}>
          <Icon name="cloud-offline-outline" size={18} color={C.gold} />
          <T variant="small" style={{ color: '#f3dca8', flex: 1 }}>You're offline. Showing what was saved on this phone.</T>
        </Row>
      ) : null}

      {next ? (
        <View style={{ borderRadius: 24, overflow: 'hidden', backgroundColor: C.card }}>
          {next.image ? <Image source={url(next.image)} style={{ position: "absolute", top: 0, left: 0, right: 0, bottom: 0, opacity: 0.14 }} contentFit="cover" blurRadius={6} /> : null}
          <View style={{ padding: 18, gap: 12 }}>
            {live ? (
              <Row style={{ gap: 6 }}><View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: C.live }} /><Eyebrow color="#ff8a98">Happening now</Eyebrow></Row>
            ) : <Eyebrow>Next service</Eyebrow>}
            <View>
              <T style={{ fontFamily: F.display, fontSize: 26, lineHeight: 30 }}>{next.title}</T>
              <T style={{ color: C.soft, marginTop: 4 }}>{fmtDay(next.start)} · {fmtTime(next.start)} · {next.venue}</T>
            </View>
            {live ? (
              <Btn label="Watch live" kind="live" icon="play" onPress={() => Linking.openURL(`https://www.youtube.com/channel/${data.settings.live?.youtubeChannelId || 'UC_Hej4oYVpIdKd3Of_7_f7w'}/live`)} />
            ) : (
              <>
                <Row style={{ gap: 8 }}>
                  <Count n={Math.floor(left / 864e5)} label="days" />
                  <Count n={Math.floor((left % 864e5) / 3600e3)} label="hours" />
                  <Count n={Math.floor((left % 3600e3) / 60000)} label="mins" />
                </Row>
                {Platform.OS === 'web' ? <Btn label="Add to calendar" icon="calendar-outline" onPress={() => addToCalendar(next)} /> : <Btn label={remindOn ? `Reminder set · ${leadLabel(prefs.leadMins).replace('in ', '')} before` : 'Remind me'} kind={remindOn ? 'done' : 'primary'} icon="alarm-outline" onPress={toggleRemind} />}
              </>
            )}
          </View>
        </View>
      ) : null}

      {nugget ? (
        <Card>
          <Row style={{ justifyContent: 'space-between' }}>
            <Eyebrow color={C.gold}>Daily nugget</Eyebrow>
            <T variant="label">{fmtDay(now)}</T>
          </Row>
          <Row style={{ gap: 14, alignItems: 'flex-start' }}>
            <Image source={url(nugget.thumb || nugget.image)} style={{ width: 92, height: 92, borderRadius: 16 }} contentFit="cover" accessibilityLabel={nugget.title} />
            <View style={{ flex: 1 }}>
              <T variant="quote">{nugget.title}</T>
              <T variant="small" style={{ marginTop: 6 }}>{[nugget.preacher, nugget.series].filter(Boolean).join(' · ')}</T>
            </View>
          </Row>
          <Row style={{ gap: 8 }}>
            <Btn style={{ flex: 1 }} kind="ghost" icon="share-outline" label="Share" onPress={() => Share.share({ message: `“${nugget.title}” — ${nugget.preacher || 'ACFM FUTA'}\n${url(nugget.image)}` })} />
            <Btn style={{ flex: 1 }} kind="ghost" label="More nuggets" onPress={() => Linking.openURL(`${SITE}/sermons/excerpts/`)} />
          </Row>
        </Card>
      ) : null}

      <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: 'rgba(43,179,243,0.14)', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="book-outline" size={24} color={C.sky2} />
        </View>
        <Pressable style={{ flex: 1 }} onPress={() => router.push('/bible')} accessibilityRole="link">
          <T variant="label">Today's reading · Day {day}</T>
          <T variant="h3" style={{ marginTop: 2 }}>{readings.map((r) => r.ref).join(' · ')}</T>
        </Pressable>
        <RoundBtn icon="checkmark" label={allRead ? 'Mark today as unread' : 'Mark today as read'} bg={allRead ? C.mint : 'rgba(255,255,255,0.08)'} color={allRead ? C.bg : C.muted}
          onPress={() => readings.forEach((r) => { if (!!progress[r.id] === allRead) toggleRead(r.id); })} />
      </Card>

      {programmes.length ? (
        <>
          <Row style={{ justifyContent: 'space-between' }}>
            <T variant="h2">Coming up</T>
            <Pressable onPress={() => router.push('/calendar')} hitSlop={10}><T style={{ color: C.sky2, fontFamily: F.bodyB }}>See all</T></Pressable>
          </Row>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -18 }} contentContainerStyle={{ paddingHorizontal: 18, gap: 12 }}>
            {programmes.map((o) => (
              <Pressable key={o.key} onPress={() => router.push({ pathname: '/calendar', params: { day: o.start.toISOString() } })}
                style={{ width: 240, borderRadius: 20, overflow: 'hidden', backgroundColor: C.card }}>
                {o.image ? <Image source={url(o.image)} style={{ width: '100%', height: 120 }} contentFit="cover" /> : <View style={{ height: 120, backgroundColor: C.cardHi }} />}
                <View style={{ padding: 12, gap: 2 }}>
                  <T variant="label" style={{ color: C.gold, fontFamily: F.bodyB }}>{whenLabel(o).toUpperCase()}</T>
                  <T variant="h3" numberOfLines={2}>{o.title}</T>
                </View>
              </Pressable>
            ))}
          </ScrollView>
        </>
      ) : null}

      {notices[0] ? (
        <Pressable onPress={() => router.push('/announcements')} style={{ backgroundColor: C.card, borderRadius: 20, padding: 16, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: C.live }} />
          <View style={{ flex: 1 }}>
            <T variant="bold">{notices[0].title}</T>
            <T variant="small" numberOfLines={2}>{notices[0].body}</T>
          </View>
          <Icon name="chevron-forward" size={18} color={C.muted} />
        </Pressable>
      ) : null}
    </Screen>
  );
}
