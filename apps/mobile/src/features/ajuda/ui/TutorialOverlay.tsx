import { router } from 'expo-router';
import { useEffect, useRef, useState, type ComponentRef } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { AccessibilityInfo, findNodeHandle, StyleSheet, Text, View } from 'react-native';
import { Button, TextLink } from '@/shared/ui/button';
import { BubbleHighlight, MascotBubble } from '@/shared/ui/mascot-bubble';
import { Mascote } from '@/shared/ui/mascot';
import { useSpotlightMeasure, type Rect } from '@/shared/ui/spotlight';
import { useTheme } from '@/shared/ui/theme';
import { useTutorial } from '../hooks/useTutorial';
import { PASSOS } from '../model/passos';

const FOLGA = 6;
const ESPERA_DA_ROTA_MS = 350;

/** Tutorial guiado (tela 16): escurece a tela real, destaca o elemento do passo e foca o balão. */
export function TutorialOverlay() {
  const { passo, proximo, pular } = useTutorial();
  if (passo === null) return null;
  return <Passo key={passo} indice={passo} onProximo={proximo} onPular={pular} />;
}

function Passo(props: { indice: number; onProximo: () => void; onPular: () => void }) {
  const { indice, onProximo, onPular } = props;
  const { t } = useTranslation('ajuda');
  const { color, radius, type } = useTheme().tokens;
  const measure = useSpotlightMeasure();
  const [alvo, setAlvo] = useState<Rect | null>(null);
  const balao = useRef<ComponentRef<typeof View>>(null);
  const passo = PASSOS[indice] ?? PASSOS[0];
  const ultimo = indice === PASSOS.length - 1;

  useEffect(() => {
    let vivo = true;
    router.navigate(passo.rota);
    // A tela do passo precisa estar montada antes de medir o elemento.
    const timer = setTimeout(() => {
      void measure(passo.alvo).then((rect) => vivo && setAlvo(rect));
    }, ESPERA_DA_ROTA_MS);
    return () => {
      vivo = false;
      clearTimeout(timer);
    };
  }, [passo, measure]);

  // O foco do leitor de tela vai para o balão a cada passo.
  useEffect(() => {
    const handle = balao.current && findNodeHandle(balao.current);
    if (handle) AccessibilityInfo.setAccessibilityFocus(handle);
  }, [indice]);

  return (
    <View style={StyleSheet.absoluteFill} accessibilityViewIsModal aria-modal>
      <View testID="tutorial-escuro" style={[StyleSheet.absoluteFill, styles.escuro]} />
      {alvo && (
        <View
          testID="tutorial-destaque"
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: alvo.x - FOLGA,
            top: alvo.y - FOLGA,
            width: alvo.width + FOLGA * 2,
            height: alvo.height + FOLGA * 2,
            borderRadius: radius.card,
            borderWidth: 3,
            borderColor: color.bg,
          }}
        />
      )}
      <View
        ref={balao}
        accessible
        aria-label={t('tutorial.passo', { current: indice + 1, total: PASSOS.length })}
        style={[styles.cartao, { backgroundColor: color.bg, borderRadius: radius.card }]}
      >
        <Text style={[type.body, { color: color.muted }]}>
          {t('tutorial.passo', { current: indice + 1, total: PASSOS.length })}
        </Text>
        <MascotBubble mascot={<Mascote name="carteira" size={56} />}>
          <Trans
            t={t}
            i18nKey={`tutorial.passos.${passo.id}`}
            components={{ b: <BubbleHighlight /> }}
          />
        </MascotBubble>
        <View style={styles.acoes}>
          <TextLink label={t('tutorial.pular')} onPress={onPular} />
          <Button
            size="small"
            label={t(ultimo ? 'tutorial.concluir' : 'tutorial.proximo')}
            onPress={onProximo}
          />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  escuro: { backgroundColor: 'rgba(17,17,20,0.6)' },
  cartao: { position: 'absolute', left: 20, right: 20, bottom: 120, padding: 16, gap: 12 },
  acoes: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
});
