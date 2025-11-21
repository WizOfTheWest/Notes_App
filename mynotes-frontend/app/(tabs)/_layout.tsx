import React from 'react';
import { Tabs } from 'expo-router';
import BottomIsland from '@/components/BottomIsland';
import { Ionicons } from '@expo/vector-icons';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

type CustomTabBarProps = Parameters<NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>>[0];

const iconMap: Record<string, IoniconName> = {
  index: 'home-outline',
  notes: 'document-text-outline',
  profile: 'person-outline',
};

const labelMap: Record<string, string> = {
  index: 'Home',
  notes: 'Notes',
  profile: 'Profile',
};

const CustomTabBar: React.FC<CustomTabBarProps> = ({ state, navigation }) => {
  const tabs = state.routes.map((route, index) => {
    const isFocused = state.index === index;

    return {
      key: route.key,
      label: labelMap[route.name] ?? route.name,
      icon: iconMap[route.name] ?? 'ellipse-outline',
      active: isFocused,
      onPress: () => {
        if (!isFocused) {
          navigation.navigate(route.name);
        }
      },
    };
  });

  return <BottomIsland mode="tabs" tabs={tabs} />;
};

const TabsLayout = () => {
  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
        tabBarStyle: { display: 'none' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="notes"
        options={{
          title: 'Notes',
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          headerShown: false,
        }}
      />
    </Tabs>
  );
};

export default TabsLayout;