import type { IsoDate, YearMonth } from '../entities';

const pad = (value: number, size: number): string => String(value).padStart(size, '0');

function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0 ? 29 : 28;
  }
  return [4, 6, 9, 11].includes(month) ? 30 : 31;
}

function parseYearMonth(value: YearMonth): { year: number; month: number } {
  const match = /^(\d{4})-(\d{2})$/.exec(value);
  const year = Number(match?.[1]);
  const month = Number(match?.[2]);
  if (!match || month < 1 || month > 12) {
    throw new RangeError('Mês de referência inválido; use AAAA-MM.');
  }
  return { year, month };
}

/** Lê uma data `AAAA-MM-DD` e recusa dia que não existe no calendário (ex.: 30 de fevereiro). */
export function parseIsoDate(value: IsoDate): { month: YearMonth; day: number } {
  const match = /^(\d{4}-\d{2})-(\d{2})$/.exec(value);
  const month = match?.[1] ?? '';
  const day = Number(match?.[2]);
  const parsed = match ? parseYearMonth(month) : undefined;
  if (!parsed || day < 1 || day > daysInMonth(parsed.year, parsed.month)) {
    throw new RangeError('Data inválida; use AAAA-MM-DD.');
  }
  return { month, day };
}

/** Mês `by` meses depois (ou antes, se negativo) de `month`. */
export function shiftYearMonth(month: YearMonth, by: number): YearMonth {
  const parsed = parseYearMonth(month);
  const index = parsed.year * 12 + (parsed.month - 1) + by;
  const year = Math.floor(index / 12);
  if (!Number.isInteger(by) || year < 0 || year > 9999) {
    throw new RangeError('Deslocamento de meses inválido.');
  }
  return `${pad(year, 4)}-${pad((index % 12) + 1, 2)}`;
}

/** O dia `day` de `month`; se o mês não tem esse dia, o último dia do mês. */
export function dateInMonth(month: YearMonth, day: number): IsoDate {
  const parsed = parseYearMonth(month);
  if (!Number.isInteger(day) || day < 1 || day > 31) {
    throw new RangeError('Dia do mês inválido; use um inteiro de 1 a 31.');
  }
  return `${month}-${pad(Math.min(day, daysInMonth(parsed.year, parsed.month)), 2)}`;
}

/** Data de calendário de um instante, no fuso do aparelho. */
export function localIsoDate(instant: Date): IsoDate {
  return `${pad(instant.getFullYear(), 4)}-${pad(instant.getMonth() + 1, 2)}-${pad(instant.getDate(), 2)}`;
}
