import { router } from 'expo-router';
import { Linking, View } from 'react-native';
import { Btn, Card, Icon, RoundBtn, Row, Screen, T } from '@/components/ui';
import { C } from '@/constants/theme';
import { fmtDay } from '@/lib/schedule';
import { useStore } from '@/lib/store';

export default function Announcements() {
  const { data } = useStore();
  const list = data?.announcements ?? [];
  return (
    <Screen>
      <Row style={{ gap: 8 }}>
        <RoundBtn icon="chevron-back" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <T variant="h1">Announcements</T>
      </Row>
      {list.length ? list.map((a) => (
        <Card key={a.id}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T variant="label">{a.date ? fmtDay(new Date(`${a.date}T12:00`)) : ''}</T>
            {a.pinned ? <Row style={{ gap: 4 }}><Icon name="pin" size={14} color={C.gold} /><T variant="label" style={{ color: C.gold }}>Pinned</T></Row> : null}
          </Row>
          <T variant="h2">{a.title}</T>
          <T style={{ color: C.soft }}>{a.body}</T>
          {a.link ? <Btn label="Open link" kind="ghost" icon="open-outline" onPress={() => Linking.openURL(a.link)} /> : null}
        </Card>
      )) : (
        <View style={{ paddingTop: 60, alignItems: 'center', gap: 8 }}>
          <Icon name="megaphone-outline" size={32} color={C.muted} />
          <T variant="small">No announcements this week.</T>
        </View>
      )}
    </Screen>
  );
}
