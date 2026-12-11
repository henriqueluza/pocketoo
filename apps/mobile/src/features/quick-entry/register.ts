import type { DependencyModule } from '@/shared/container';
import { addNamespace } from '@/shared/lib/i18n';
import ptBR from './locales/pt-BR.json';

addNamespace('quick-entry', { 'pt-BR': ptBR });

export const register: DependencyModule = () => {};
