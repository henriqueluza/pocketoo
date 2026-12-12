import { LOCK_AFTER_MS, shouldLockOnReturn } from '../model/lock';

it('bloqueia ao voltar só depois de 1 minuto ou mais em segundo plano', () => {
  expect(LOCK_AFTER_MS).toBe(60_000);
  expect(shouldLockOnReturn(null, 1_000_000)).toBe(false);
  expect(shouldLockOnReturn(0, 59_999)).toBe(false);
  expect(shouldLockOnReturn(0, 60_000)).toBe(true);
});
