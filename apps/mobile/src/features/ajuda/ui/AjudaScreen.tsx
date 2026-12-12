import { router, type Href } from 'expo-router';
import {
  ChartNoAxesColumn,
  ChevronRight,
  CreditCard,
  File,
  Mic,
  Repeat,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { TextLink } from '@/shared/ui/button';
import { Header } from '@/shared/ui/header';
import { Mascote } from '@/shared/ui/mascot';
import { MascotBubble } from '@/shared/ui/mascot-bubble';
import { SectionTitle } from '@/shared/ui/section-title';
import { useTheme } from '@/shared/ui/theme';
import { useTutorial } from '../hooks/useTutorial';
import { TEMAS } from '../model/passos';

const ICONES = { mic: Mic, chart: ChartNoAxesColumn, swap: Repeat, card: CreditCard, file: File };

/** Tela de Ajuda (tela 17): refazer o tutorial e os temas de "Como funciona". */
export function AjudaScreen() {
  const { t } = useTranslation('ajuda');
  const { color, icon, radius, type } = useTheme().tokens;
  const { iniciar } = useTutorial();

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Header title={t('ajuda.titulo')} leading={{ kind: 'back', onPress: () => router.back() }} />
      <MascotBubble
        mascot={<Mascote name="carteira" size={56} />}
        link={{ label: t('ajuda.refazer'), onPress: () => void iniciar() }}
      >
        {t('ajuda.convite')}
      </MascotBubble>
      <SectionTitle title={t('ajuda.secao')} />
      {TEMAS.map(({ id, icone, rota }) => {
        const Icone = ICONES[icone];
        const titulo = t(`ajuda.temas.${id}.titulo`);
        const texto = t(`ajuda.temas.${id}.texto`);
        return (
          <Pressable
            key={id}
            role="button"
            aria-label={`${titulo}, ${texto}`}
            onPress={() => router.push(rota as Href)}
            style={({ pressed }) => [styles.linha, pressed && styles.pressed]}
          >
            <View
              style={[styles.icone, { backgroundColor: color.surface, borderRadius: radius.tile }]}
            >
              <Icone size={icon.size} strokeWidth={icon.strokeWidth} color={color.text} />
            </View>
            <View style={styles.texto}>
              <Text
                style={[
                  type.body,
                  {
                    color: color.text,
                    fontFamily: type.body.altFontFamily,
                    fontWeight: type.body.altWeight,
                  },
                ]}
              >
                {titulo}
              </Text>
              <Text style={[type.body, { color: color.muted }]}>{texto}</Text>
            </View>
            <ChevronRight
              size={icon.fieldArrow}
              strokeWidth={icon.strokeWidth}
              color={color.placeholder}
            />
          </Pressable>
        );
      })}
      <TextLink label={t('ajuda.suporte')} onPress={() => router.push('/settings/data')} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: 20, gap: 12 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 56 },
  icone: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  texto: { flex: 1 },
  pressed: { opacity: 0.6 },
});
