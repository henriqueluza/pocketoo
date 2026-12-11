import { StyleSheet, Text, View } from 'react-native';

/** Tela ainda não construída: mostra só o nome. A Issue da tela troca o arquivo de rota. */
export function emptyScreen(name: string) {
  return function EmptyScreen() {
    return (
      <View style={styles.screen}>
        <Text role="heading" style={styles.name}>
          {name}
        </Text>
      </View>
    );
  };
}

const styles = StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20 },
  name: { textAlign: 'center' },
});
