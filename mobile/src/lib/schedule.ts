// Turns the church's service rules ("every Thursday 5:30 pm", "first Sunday of the month")
// and dated programmes into real dates for the calendar, the countdown and reminders.
import type { Programme, Service } from './api';
import { DEFAULT_VENUE } from '@/constants/theme';

export type Occurrence = {
  key: string;            // unique per date, e.g. "prayer-meeting@2026-12-10"
  sourceId: string;       // service id or "prog:<slug>"
  kind: 'service' | 'special' | 'programme';
  title: string;
  start: Date;
  end: Date;
  venue: string;
  summary?: string;
  image?: string;
  timeLabel?: string;
  live?: boolean;
  slug?: string;          // programme slug
};

export const ymd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const sameDay = (a: Date, b: Date) => ymd(a) === ymd(b);
const at = (day: Date, hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), h || 0, m || 0);
};

/** The nth (1-based, or -1 = last) weekday of a month. */
function nthWeekday(year: number, month: number, weekday: number, nth: number): Date | null {
  if (nth === -1) {
    const last = new Date(year, month + 1, 0);
    const back = (last.getDay() - weekday + 7) % 7;
    return new Date(year, month, last.getDate() - back);
  }
  const first = new Date(year, month, 1);
  const day = 1 + ((weekday - first.getDay() + 7) % 7) + (nth - 1) * 7;
  const d = new Date(year, month, day);
  return d.getMonth() === month ? d : null;
}

/** All services and programmes that START between `from` and `to`. */
export function occurrences(services: Service[], programmes: Programme[], from: Date, to: Date): Occurrence[] {
  const out: Occurrence[] = [];
  const monthly = services.filter((s) => s.rule === 'monthly');
  const weekly = services.filter((s) => s.rule === 'weekly');
  const special = new Map<string, Occurrence>(); // date+time → monthly service (it replaces the weekly one)

  for (let y = from.getFullYear(), m = from.getMonth(); new Date(y, m, 1) <= to; m++) {
    if (m > 11) { m = 0; y++; }
    for (const s of monthly) {
      const d = nthWeekday(y, m, s.weekday, s.nth);
      if (!d) continue;
      const start = at(d, s.time);
      if (start < from || start > to) continue;
      const o: Occurrence = {
        key: `${s.id}@${ymd(d)}`, sourceId: s.id, kind: 'special', title: s.name, start,
        end: new Date(+start + (s.durationMins || 120) * 60000), venue: DEFAULT_VENUE,
        summary: s.summary, image: s.image, live: s.live,
      };
      special.set(`${ymd(d)} ${s.time}`, o);
      out.push(o);
    }
  }
  for (let d = new Date(from.getFullYear(), from.getMonth(), from.getDate()); d <= to; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    for (const s of weekly) {
      if (d.getDay() !== s.weekday) continue;
      const start = at(d, s.time);
      if (start < from || start > to || special.has(`${ymd(d)} ${s.time}`)) continue;
      out.push({
        key: `${s.id}@${ymd(d)}`, sourceId: s.id, kind: 'service', title: s.name, start,
        end: new Date(+start + (s.durationMins || 120) * 60000), venue: DEFAULT_VENUE,
        summary: s.summary, image: s.image, live: s.live,
      });
    }
  }
  for (const p of programmes) {
    const start = new Date(p.start), end = new Date(p.end || p.start);
    if (isNaN(+start) || end < from || start > to) continue;
    out.push({
      key: `prog:${p.slug}`, sourceId: `prog:${p.slug}`, kind: 'programme', title: p.title, start, end,
      venue: p.venue || DEFAULT_VENUE, summary: p.summary, image: p.banner,
      timeLabel: p.hideTime ? 'Time to be announced' : p.timeLabel, slug: p.slug,
    });
  }
  return out.sort((a, b) => +a.start - +b.start);
}

/** Everything happening on one calendar day (multi-day programmes show on each of their days). */
export function onDay(all: Occurrence[], day: Date) {
  const s = new Date(day.getFullYear(), day.getMonth(), day.getDate()), e = new Date(+s + 864e5 - 1);
  return all.filter((o) => (o.kind === 'programme' ? o.start <= e && o.end >= s : sameDay(o.start, day)));
}

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const DAYS_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export const fmtTime = (d: Date) => {
  const h = d.getHours(), m = d.getMinutes();
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
};
export const fmtDay = (d: Date) => `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
export const whenLabel = (o: Occurrence) => {
  if (o.kind === 'programme' && !sameDay(o.start, o.end) && +o.end - +o.start > 864e5)
    return `${fmtDay(o.start)} – ${fmtDay(o.end)}`;
  return `${fmtDay(o.start)} · ${o.timeLabel || fmtTime(o.start)}`;
};
