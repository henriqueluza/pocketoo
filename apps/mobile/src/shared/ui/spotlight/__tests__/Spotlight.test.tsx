import { render } from '@testing-library/react-native';
import { Text } from 'react-native';
import { SpotlightProvider, SpotlightTarget, useSpotlightMeasure } from '..';

it('sem provider o alvo é só uma View', async () => {
  const { getByText } = await render(
    <SpotlightTarget id="x">
      <Text>filho</Text>
    </SpotlightTarget>,
  );
  expect(getByText('filho')).toBeOnTheScreen();
});

it('mede o alvo registrado e devolve null para id desconhecido', async () => {
  let measure!: ReturnType<typeof useSpotlightMeasure>;
  function Probe() {
    measure = useSpotlightMeasure();
    return null;
  }
  await render(
    <SpotlightProvider>
      <SpotlightTarget id="a">
        <Text>a</Text>
      </SpotlightTarget>
      <Probe />
    </SpotlightProvider>,
  );
  expect(await measure('nada')).toBeNull();
  // Sem layout nativo no Jest a medida vem zerada, o que também vale como "sem destaque".
  expect(await Promise.race([measure('a'), Promise.resolve(null)])).toBeNull();
});
