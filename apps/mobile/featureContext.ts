// Descobre o módulo de registro de cada feature pela convenção `src/features/<nome>/register.ts`.
// O Metro resolve o `require.context` no bundle, por isso os argumentos precisam ser literais.
export const featureContext = require.context('./src/features', true, /^\.\/[^/]+\/register\.ts$/);
