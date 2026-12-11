import { render, screen } from '@testing-library/react-native';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { addNamespace, DEFAULT_LANGUAGE, i18n, I18nProvider, LANGUAGES } from '..';

it('já sai inicializado em pt-BR, com o namespace common', () => {
  expect(i18n.isInitialized).toBe(true);
  expect(i18n.language).toBe('pt-BR');
  expect(DEFAULT_LANGUAGE).toBe('pt-BR');
  expect(LANGUAGES).toEqual(['pt-BR']);
  expect(i18n.t('appName')).toBe('Pocketoo');
});

it('usa as regras de plural do português', () => {
  addNamespace('plural', {
    'pt-BR': { item_one: '{{count}} item', item_other: '{{count}} itens' },
  });
  expect(i18n.t('item', { ns: 'plural', count: 1 })).toBe('1 item');
  expect(i18n.t('item', { ns: 'plural', count: 2 })).toBe('2 itens');
});

function Probe() {
  const { t } = useTranslation('exemplo');
  return <Text>{`${t('appName', { ns: 'common' })}: ${t('saudacao', { nome: 'Tuu' })}`}</Text>;
}

it('entrega textos do common e de um namespace acrescentado por uma feature', async () => {
  addNamespace('exemplo', { 'pt-BR': { saudacao: 'Olá, {{nome}}' } });
  await render(
    <I18nProvider>
      <Probe />
    </I18nProvider>,
  );
  expect(screen.getByText('Pocketoo: Olá, Tuu')).toBeOnTheScreen();
});

it('recusa namespace repetido', () => {
  expect(() => addNamespace('common', { 'pt-BR': {} })).toThrow(
    'Namespace de i18n já registrado: common',
  );
});
