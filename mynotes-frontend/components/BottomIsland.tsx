import React from 'react';
import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

type TabItem = {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  active?: boolean;
  onPress?: () => void;
};

type ActionItem = {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  disabled?: boolean;
  onPress?: () => void;
};

type BottomIslandProps =
  | { mode: 'tabs'; tabs: TabItem[] }
  | { mode: 'actions'; actions: ActionItem[] };

const BottomIsland: React.FC<BottomIslandProps> = (props) => {
  const renderDivider = (index: number, total: number) =>
    index === total - 1 ? null : <View key={`divider-${index}`} style={styles.divider} />;

  const renderTabs = () =>
    props.mode === 'tabs' &&
    props.tabs.map((tab, index) => (
      <React.Fragment key={tab.key}>
        <Pressable
          onPress={tab.onPress}
          style={[styles.button, tab.active && styles.buttonActive]}
          accessibilityRole="button"
        >
          <Ionicons
            name={tab.icon}
            size={22}
            color={tab.active ? '#FCD34D' : '#E5E7EB'}
          />
          {tab.active && (
            <Text style={[styles.label, styles.activeLabel]}>{tab.label}</Text>
          )}
        </Pressable>
        {renderDivider(index, props.tabs.length)}
      </React.Fragment>
    ));

  const renderActions = () =>
    props.mode === 'actions' &&
    props.actions.map((action, index) => (
      <React.Fragment key={action.key}>
        <Pressable
          onPress={action.onPress}
          disabled={action.disabled}
          style={[styles.button, action.disabled && styles.buttonDisabled]}
          accessibilityRole="button"
        >
          <Ionicons
            name={action.icon}
            size={22}
            color={action.iconColor ?? '#E5E7EB'}
          />
          <Text
            style={[
              styles.label,
              action.iconColor && { color: action.iconColor },
            ]}
          >
            {action.label}
          </Text>
        </Pressable>
        {renderDivider(index, props.actions.length)}
      </React.Fragment>
    ));

  return (
    <View style={styles.container}>
      <View style={styles.island}>
        {props.mode === 'tabs' ? renderTabs() : renderActions()}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 28,
  },
  island: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1C1B3A',
    borderRadius: 999,
    paddingHorizontal: 20,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.22,
    shadowRadius: 24,
    elevation: 18,
  },
  button: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonActive: {
    flexDirection: 'row',
    gap: 6,
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  label: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginTop: 6,
    color: '#E5E7EB',
  },
  activeLabel: {
    marginTop: 0,
    color: '#FCD34D',
  },
  divider: {
    height: 32,
    width: 1,
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
});

export default BottomIsland;
