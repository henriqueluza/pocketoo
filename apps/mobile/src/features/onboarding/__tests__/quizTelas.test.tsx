import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import { EmpresaScreen, HABITOS, MetasScreen, PerguntaScreen, PROBLEMAS } from '..';
import { I18nProvider } from '@/shared/lib/i18n';
import { ThemeProvider } from '@/shared/ui/theme';
import { RESPOSTAS_VAZIAS } from '../model/quiz';
import { gravarRespostas, lerRespostas } from '../storage/quizFirebase';

jest.mock('../storage/quizFirebase', () => ({
  lerRespostas: jest.fn(),
  gravarRespostas: jest.fn(),
}));
// Sem essa linha o namespace do quiz não existe no teste.
jest.requireActual('../register');

const onNext = jest.fn();
const onBack = jest.fn();
const show = (ui: React.ReactElement) =>
  render(
    <I18nProvider>
      <ThemeProvider>{ui}</ThemeProvider>
    </I18nProvider>,
  );

beforeEach(() => {
  jest.clearAllMocks();
  jest.mocked(lerRespostas).mockResolvedValue(RESPOSTAS_VAZIAS);
});

it('passo com progresso, marca várias opções, grava ao continuar e volta', async () => {
  await show(
    <PerguntaScreen pergunta={PROBLEMAS} chave="problemas" onNext={onNext} onBack={onBack} />,
  );
  await screen.findByText('2 de 6');
  expect(screen.getByRole('progressbar', { name: 'Passo 2 de 6' })).toBeOnTheScreen();
  await fireEvent.press(screen.getByRole('checkbox', { name: /Misturo as contas/ }));
  await fireEvent.press(screen.getByRole('checkbox', { name: /Esqueço datas/ }));
  await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));
  expect(gravarRespostas).toHaveBeenCalledWith({ problemas: ['misturo', 'esqueco'] });
  expect(onNext).toHaveBeenCalled();
  await fireEvent.press(screen.getByRole('button', { name: 'Voltar' }));
  expect(onBack).toHaveBeenCalled();
});

it('"Pular por agora" segue sem gravar; as respostas salvas voltam marcadas', async () => {
  jest.mocked(lerRespostas).mockResolvedValue({ ...RESPOSTAS_VAZIAS, habito: 'planilha' });
  await show(<PerguntaScreen pergunta={HABITOS} chave="habitos" onNext={onNext} onBack={onBack} />);
  const marcada = await screen.findByRole('radio', { name: /planilha/ });
  expect(marcada).toBeChecked();
  await fireEvent.press(screen.getByRole('link', { name: 'Pular por agora' }));
  expect(onNext).toHaveBeenCalled();
  expect(gravarRespostas).not.toHaveBeenCalled();
});

it('metas gravam o valor mensal em centavos', async () => {
  await show(<MetasScreen onNext={onNext} onBack={onBack} />);
  await fireEvent.press(await screen.findByRole('checkbox', { name: /reserva de emergência/ }));
  await fireEvent.changeText(screen.getByLabelText('Quanto quer guardar por mês?'), '200,00');
  await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));
  expect(gravarRespostas).toHaveBeenCalledWith({ metas: ['reserva'], metaMensalMinor: 20000 });
});

it('empresa grava os dados; "Não tenho empresa" pula e segue', async () => {
  await show(<EmpresaScreen onNext={onNext} onBack={onBack} />);
  await fireEvent.changeText(await screen.findByLabelText('Nome'), ' Ateliê ');
  await fireEvent.press(screen.getByRole('button', { name: 'Eventos' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Às vezes' }));
  await fireEvent.press(screen.getByRole('button', { name: 'Continuar' }));
  expect(gravarRespostas).toHaveBeenCalledWith({
    empresa: { nome: 'Ateliê', ramo: 'eventos', dinheiroProprio: 'asVezes' },
    semEmpresa: false,
  });
  await fireEvent.press(screen.getByRole('link', { name: 'Não tenho empresa' }));
  await waitFor(() => expect(onNext).toHaveBeenCalledTimes(2));
  expect(gravarRespostas).toHaveBeenLastCalledWith({ empresa: null, semEmpresa: true });
});
