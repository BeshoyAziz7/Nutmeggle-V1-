import { TopTabs } from 'expo-router/js-top-tabs';
import { StyleSheet, View } from 'react-native';

import { TAB_ITEMS, TopNavBar } from '@/components/ui/top-nav-bar';
import { useTabSwipeLocked } from '@/lib/tab-swipe-lock';

export default function AppLayout() {
  const swipeLocked = useTabSwipeLocked();

  return (
    <View style={styles.container}>
      <TopTabs
        screenOptions={{ animationEnabled: true, swipeEnabled: !swipeLocked }}
        tabBar={(props) => <TopNavBar pagePosition={props.position} />}
      >
        {TAB_ITEMS.map((item) => (
          <TopTabs.Screen key={item.name} name={item.name} />
        ))}
      </TopTabs>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
