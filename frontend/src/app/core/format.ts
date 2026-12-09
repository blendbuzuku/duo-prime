import { Pipe, PipeTransform } from '@angular/core';

const eur = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const num = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });

export function formatEur(v: number | null | undefined) { return v == null ? '' : eur.format(v); }
export function formatShortEur(v: number) {
  if (v >= 1_000_000) return `€${(v / 1_000_000).toFixed(v % 1_000_000 === 0 ? 0 : 1)}M`;
  if (v >= 1000) return `€${Math.round(v / 1000)}k`;
  return `€${v}`;
}

/** Monthly payment of an annuity loan. */
export function monthlyPayment(principal: number, annualRatePct: number, years: number) {
  if (principal <= 0 || years <= 0) return 0;
  const r = annualRatePct / 100 / 12;
  const n = years * 12;
  if (r === 0) return principal / n;
  return (principal * r) / (1 - Math.pow(1 + r, -n));
}

/** Default loan assumptions for Kosovo, used for the "per month" figure on cards. */
export const LOAN_DEFAULTS = { downPct: 30, years: 25, rate: 6.2 };

@Pipe({ name: 'eur' })
export class EurPipe implements PipeTransform {
  transform(v: number | null | undefined) { return formatEur(v); }
}

@Pipe({ name: 'num' })
export class NumPipe implements PipeTransform {
  transform(v: number | null | undefined) { return v == null ? '' : num.format(v); }
}

const SQ_DAYS = ['Die', 'Hën', 'Mar', 'Mër', 'Enj', 'Pre', 'Sht'];
const SQ_MONTHS = ['jan', 'shk', 'mar', 'pri', 'maj', 'qer', 'kor', 'gus', 'sht', 'tet', 'nën', 'dhj'];
const EN_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const EN_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Short weekday, spelled out by hand because not every browser ships Albanian date names. */
export function weekdayShort(d: Date, lang: 'sq' | 'en') { return (lang === 'sq' ? SQ_DAYS : EN_DAYS)[d.getDay()]; }
export function dayMonth(d: Date, lang: 'sq' | 'en') { return `${d.getDate()} ${(lang === 'sq' ? SQ_MONTHS : EN_MONTHS)[d.getMonth()]}`; }

const SQ_DAYS_LONG = ['e diel', 'e hënë', 'e martë', 'e mërkurë', 'e enjte', 'e premte', 'e shtunë'];
const kosovoParts = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Europe/Belgrade', year: 'numeric', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', weekday: 'short',
});
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Date and time in Kosovo time with Albanian names, e.g. "e shtunë, 12 dhj, 12:00" (whatever the computer's time zone). */
export function kosovoDate(iso: string | null | undefined, opts: { weekday?: boolean; year?: boolean } = {}) {
  if (!iso) return '';
  const p = Object.fromEntries(kosovoParts.formatToParts(new Date(iso)).map((x) => [x.type, x.value]));
  const date = `${+p['day']} ${SQ_MONTHS[+p['month'] - 1]}${opts.year ? ' ' + p['year'] : ''}`;
  const wd = opts.weekday ? SQ_DAYS_LONG[WD.indexOf(p['weekday'])] + ', ' : '';
  return `${wd}${date}, ${p['hour']}:${p['minute']}`;
}

@Pipe({ name: 'kdate' })
export class KosovoDatePipe implements PipeTransform {
  transform(v: string | null | undefined, mode: 'short' | 'year' | 'weekday' = 'short') {
    return kosovoDate(v, { weekday: mode === 'weekday', year: mode === 'year' });
  }
}
