import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { ChartNoAxesColumn, CreditCard, House, Menu, Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme, type ThemeMode } from '@/shared/ui/theme';

const TABS = [
  { route: 'index', label: 'tabs.home', Icon: House },
  { route: 'cards', label: 'tabs.cards', Icon: CreditCard },
  { route: 'summaries', label: 'tabs.summaries', Icon: ChartNoAxesColumn },
  { route: 'more', label: 'tabs.more', Icon: Menu },
] as const;

// Cores de "Tokens lidos do Figma (v1)"; passam para o tema na Issue #6.
const COLORS = { bg: '#FFFFFF', border: '#EEEFF1', text: '#1B1D1F', muted: '#5C6064' };
const ACCENT: Record<ThemeMode, string> = { personal: '#B83A63', business: '#1F6F68' };

/** Barra inferior: 4 destinos e o botão central de registrar (medidas de `docs/design/kit.css`). */
export function TabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { t } = useTranslation();
  const { mode } = useTheme();

  const items = TABS.map(({ route, label, Icon }) => {
    const target = state.routes.find(({ name }) => name === route);
    if (!target) return null;
    const { key } = target;
    const selected = state.routes[state.index] === target;
    const color = selected ? COLORS.text : COLORS.muted;
    const onPress = () => {
      const event = emitter.emit({ type: 'tabPress', target: key, canPreventDefault: true });
      if (!selected && !event.defaultPrevented) navigateToTab(key);
    };
    return (
      <Pressable
        key={route}
        role="tab"
        aria-selected={selected}
        aria-label={t(label)}
        onPress={onPress}
        style={({ pressed }) => [styles.item, pressed && styles.pressed]}
      >
        <Icon size={24} strokeWidth={2} color={color} />
        <Text numberOfLines={1} style={[styles.label, selected && styles.selected, { color }]}>
          {t(label)}
        </Text>
      </Pressable>
    );
  });

  const register = (
    <Pressable
      key="register"
      role="button"
      aria-label={t('tabs.register')}
      onPress={() => router.push('/transactions/new')}
      style={({ pressed }) => [
        styles.register,
        { backgroundColor: ACCENT[mode] },
        pressed && styles.pressed,
      ]}
    >
      <Plus size={24} strokeWidth={2} color={COLORS.bg} />
    </Pressable>
  );

  return (
    <View role="tablist" style={[styles.bar, { paddingBottom: insets.bottom }]}>
      {[...items.slice(0, 2), register, ...items.slice(2)]}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    minHeight: 84,
    paddingTop: 14.5,
    paddingHorizontal: 16,
    backgroundColor: COLORS.bg,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  item: { width: 64, minHeight: 48, alignItems: 'center', gap: 4 },
  label: { fontSize: 12, lineHeight: 16, fontWeight: '500' },
  selected: { fontWeight: '700' },
  register: {
    width: 60,
    height: 60,
    borderRadius: 999,
    marginTop: -17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: { transform: [{ scale: 0.97 }] },
});
