import { Tabs } from 'expo-router/js-tabs';
import { TabBar } from '@/shared/ui/navigation';

export default function TabsLayout() {
  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="cards" />
      <Tabs.Screen name="summaries" />
      <Tabs.Screen name="more" />
    </Tabs>
  );
}
