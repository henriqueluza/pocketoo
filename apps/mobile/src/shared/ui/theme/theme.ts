/** Os dois modos de `docs/design/pocketoo.md`: Pessoal (CPF) e Empresa (CNPJ). */
export type ThemeMode = 'personal' | 'business';

/**
 * Ponto de extensão da Issue #6: trocar este tipo pelos grupos de tokens lidos do Figma
 * (cor, tipografia, forma e espaço) e preencher `themes` com um valor por modo.
 * Até lá não há token: nenhuma cor ou medida é inventada aqui.
 */
export type ThemeTokens = Readonly<Record<string, never>>;

export const themes: Readonly<Record<ThemeMode, ThemeTokens>> = { personal: {}, business: {} };
