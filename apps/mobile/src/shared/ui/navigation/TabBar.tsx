import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { ChartNoAxesColumn, CreditCard, House, Menu, Plus } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SpotlightTarget } from '@/shared/ui/spotlight';
import { useTheme } from '@/shared/ui/theme';

const TABS = [
  { route: 'index', label: 'tabs.home', Icon: House },
  { route: 'cards', label: 'tabs.cards', Icon: CreditCard, spot: 'cartoes' },
  { route: 'summaries', label: 'tabs.summaries', Icon: ChartNoAxesColumn, spot: 'resumos' },
  { route: 'more', label: 'tabs.more', Icon: Menu },
] as const;

/** Barra inferior: 4 destinos e o botão central de registrar (`.navb` de `docs/design/kit.css`). */
export function TabBar({ state, emitter, navigateToTab, insets }: BottomTabBarProps) {
  const { t } = useTranslation();
  const { color: colors, height, icon, radius, touchTarget, type } = useTheme().tokens;
  const selectedText = { fontWeight: type.tab.altWeight, fontFamily: type.tab.altFontFamily };

  const items = TABS.map(({ route, label, Icon, ...rest }) => {
    const target = state.routes.find(({ name }) => name === route);
    if (!target) return null;
    const { key } = target;
    const selected = state.routes[state.index] === target;
    const color = selected ? colors.text : colors.muted;
    const onPress = () => {
      const event = emitter.emit({ type: 'tabPress', target: key, canPreventDefault: true });
      if (!selected && !event.defaultPrevented) navigateToTab(key);
    };
    const spot = 'spot' in rest ? rest.spot : undefined;
    const item = (
      <Pressable
        key={route}
        role="tab"
        aria-selected={selected}
        aria-label={t(label)}
        onPress={onPress}
        style={({ pressed }) => [
          styles.item,
          { minHeight: touchTarget },
          pressed && styles.pressed,
        ]}
      >
        <Icon size={icon.size} strokeWidth={icon.strokeWidth} color={color} />
        <Text numberOfLines={1} style={[type.tab, selected && selectedText, { color }]}>
          {t(label)}
        </Text>
      </Pressable>
    );
    return spot ? (
      <SpotlightTarget key={route} id={spot}>
        {item}
      </SpotlightTarget>
    ) : (
      item
    );
  });

  const register = (
    <SpotlightTarget key="register" id="registrar">
      <Pressable
        role="button"
        aria-label={t('tabs.register')}
        onPress={() => router.push('/transactions/new')}
        style={({ pressed }) => [
          styles.register,
          {
            width: height.registerButton,
            height: height.registerButton,
            borderRadius: radius.full,
            marginTop: -height.registerRaise,
            backgroundColor: colors.accent,
          },
          pressed && styles.pressed,
        ]}
      >
        <Plus size={icon.size} strokeWidth={icon.strokeWidth} color={colors.bg} />
      </Pressable>
    </SpotlightTarget>
  );

  return (
    <View
      role="tablist"
      style={[
        styles.bar,
        {
          minHeight: height.tabBar,
          paddingBottom: insets.bottom,
          backgroundColor: colors.bg,
          borderTopColor: colors.navBorder,
        },
      ]}
    >
      {[...items.slice(0, 2), register, ...items.slice(2)]}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingTop: 14.5,
    paddingHorizontal: 16,
    borderTopWidth: 1,
  },
  item: { width: 64, alignItems: 'center', gap: 4 },
  register: { alignItems: 'center', justifyContent: 'center' },
  pressed: { transform: [{ scale: 0.97 }] },
});
