import { Tabs } from 'expo-router';
import { Icon, type IconName } from '@/components/ui';
import { C, F } from '@/constants/theme';

const tab = (title: string, icon: IconName, active: IconName) => ({
  title,
  tabBarIcon: ({ focused }: { focused: boolean }) => <Icon name={focused ? active : icon} size={23} color={focused ? C.sky : C.muted} />,
});

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.sky,
        tabBarInactiveTintColor: C.muted,
        tabBarStyle: { backgroundColor: C.bg2, borderTopColor: C.line, height: 68, paddingTop: 6 },
        tabBarLabelStyle: { fontFamily: F.bodyB, fontSize: 11, marginBottom: 6 },
        sceneStyle: { backgroundColor: C.bg },
      }}>
      <Tabs.Screen name="index" options={tab('Home', 'home-outline', 'home')} />
      <Tabs.Screen name="calendar" options={tab('Calendar', 'calendar-outline', 'calendar')} />
      <Tabs.Screen name="bible" options={tab('Bible', 'book-outline', 'book')} />
      <Tabs.Screen name="sermons" options={tab('Sermons', 'play-circle-outline', 'play-circle')} />
      <Tabs.Screen name="give" options={tab('Give', 'heart-outline', 'heart')} />
    </Tabs>
  );
}
