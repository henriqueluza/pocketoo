import { Image } from 'react-native';
import { useTheme } from '@/shared/ui/theme';
import { IMAGES, type MascotName } from './imagens.generated';

export { mascotForCategory } from './category';
export type { MascotName };

export interface MascoteProps {
  readonly name: MascotName;
  readonly size: 40 | 44 | 56 | 96;
}

/** Mascote estático. É decorativo para o leitor de tela: o texto ao lado diz o que importa. */
export function Mascote({ name, size }: MascoteProps) {
  const { mascot } = useTheme().tokens;

  return (
    <Image
      testID="mascote"
      source={IMAGES[name][size]}
      aria-hidden
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={{ width: size, height: size, borderRadius: mascot[size] }}
    />
  );
}
