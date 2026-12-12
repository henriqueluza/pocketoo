import { ChevronRight } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TextLink } from '@/shared/ui/button';
import { Header } from '@/shared/ui/header';
import { Mascote } from '@/shared/ui/mascot';
import { SectionTitle } from '@/shared/ui/section-title';
import { useTheme } from '@/shared/ui/theme';
import { GRUPOS, itensDoGrupo, type ItemDoMenu } from '../model/menu';
import type { Conta } from '../storage/contaFirebase';

export interface MaisScreenProps {
  readonly conta: Conta;
  readonly onAbrir: (rota: string) => void;
  readonly onSair: () => void;
  /** Troca a lista de itens (testes e configuração). */
  readonly itens?: readonly ItemDoMenu[];
}

/** Tela 46: conta, grupos de atalhos e saída com confirmação. */
export function MaisScreen({ conta, onAbrir, onSair, itens }: MaisScreenProps) {
  const { t } = useTranslation('mais');
  const { color, height, icon, type } = useTheme().tokens;
  const insets = useSafeAreaInsets();
  const mascote = conta.temEmpresa ? 'tuu-empresa' : 'tuu-pessoal';

  const confirmarSaida = () =>
    Alert.alert(t('sair.titulo'), t('sair.mensagem'), [
      { text: t('sair.cancelar'), style: 'cancel' },
      { text: t('sair.confirmar'), style: 'destructive', onPress: onSair },
    ]);

  const nome = conta.nome ?? t('conta.semNome');

  return (
    <ScrollView
      style={{ backgroundColor: color.bg }}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 12 }]}
    >
      <Header title={t('titulo')} />
      <View
        accessible
        aria-label={t('conta.rotulo', { nome, email: conta.email ?? '' })}
        style={styles.conta}
      >
        <Mascote name={mascote} size={44} />
        <View style={styles.contaTexto}>
          <Text style={[type.body, { color: color.text }]}>{nome}</Text>
          {conta.email && <Text style={[type.caption, { color: color.muted }]}>{conta.email}</Text>}
        </View>
      </View>
      {GRUPOS.map((grupo) => {
        const visiveis = itensDoGrupo(grupo, conta.temEmpresa, itens);
        if (visiveis.length === 0) return null;
        return (
          <View key={grupo}>
            <SectionTitle title={t(`grupos.${grupo}`)} />
            {visiveis.map((item, indice) => {
              const rotulo = t(`itens.${item.id}`);
              const valor = item.valor ? t(item.valor) : undefined;
              return (
                <Pressable
                  key={item.id}
                  role="button"
                  aria-label={valor ? `${rotulo}, ${valor}` : rotulo}
                  onPress={() => onAbrir(item.rota)}
                  style={({ pressed }) => [
                    styles.linha,
                    {
                      minHeight: height.fieldRow,
                      borderBottomColor: color.rule,
                      borderBottomWidth: indice === visiveis.length - 1 ? 0 : 1,
                    },
                    pressed && styles.pressionado,
                  ]}
                >
                  <Text style={[type.body, styles.rotulo, { color: color.text }]}>{rotulo}</Text>
                  {valor && <Text style={[type.body, { color: color.text }]}>{valor}</Text>}
                  <ChevronRight
                    size={icon.fieldArrow}
                    strokeWidth={icon.strokeWidth}
                    color={color.placeholder}
                  />
                </Pressable>
              );
            })}
          </View>
        );
      })}
      <View style={styles.sair}>
        <TextLink label={t('sair.acao')} onPress={confirmarSaida} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 20, paddingBottom: 24 },
  conta: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 16 },
  contaTexto: { flex: 1, minWidth: 0 },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rotulo: { flex: 1 },
  pressionado: { opacity: 0.6 },
  sair: { alignItems: 'flex-start', marginTop: 16 },
});
