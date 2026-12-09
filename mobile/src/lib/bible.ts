// "Bible in a Year": every chapter of the Bible over 365 days, in two daily portions:
//   1. the Old Testament (without Psalms), about 2 chapters a day
//   2. the New Testament, then the Psalms, about 1 chapter a day
// Day 1 is 1 January. Chapter text (KJV, public domain) is fetched once and kept on the phone.
import AsyncStorage from '@react-native-async-storage/async-storage';

const BOOKS: [string, number][] = [
  ['Genesis', 50], ['Exodus', 40], ['Leviticus', 27], ['Numbers', 36], ['Deuteronomy', 34], ['Joshua', 24], ['Judges', 21], ['Ruth', 4],
  ['1 Samuel', 31], ['2 Samuel', 24], ['1 Kings', 22], ['2 Kings', 25], ['1 Chronicles', 29], ['2 Chronicles', 36], ['Ezra', 10], ['Nehemiah', 13],
  ['Esther', 10], ['Job', 42], ['Psalms', 150], ['Proverbs', 31], ['Ecclesiastes', 12], ['Song of Solomon', 8], ['Isaiah', 66], ['Jeremiah', 52],
  ['Lamentations', 5], ['Ezekiel', 48], ['Daniel', 12], ['Hosea', 14], ['Joel', 3], ['Amos', 9], ['Obadiah', 1], ['Jonah', 4], ['Micah', 7],
  ['Nahum', 3], ['Habakkuk', 3], ['Zephaniah', 3], ['Haggai', 2], ['Zechariah', 14], ['Malachi', 4],
  ['Matthew', 28], ['Mark', 16], ['Luke', 24], ['John', 21], ['Acts', 28], ['Romans', 16], ['1 Corinthians', 16], ['2 Corinthians', 13],
  ['Galatians', 6], ['Ephesians', 6], ['Philippians', 4], ['Colossians', 4], ['1 Thessalonians', 5], ['2 Thessalonians', 3], ['1 Timothy', 6],
  ['2 Timothy', 4], ['Titus', 3], ['Philemon', 1], ['Hebrews', 13], ['James', 5], ['1 Peter', 5], ['2 Peter', 3], ['1 John', 5], ['2 John', 1],
  ['3 John', 1], ['Jude', 1], ['Revelation', 22],
];
type Ch = { book: string; ch: number };
const chapters = (books: [string, number][]) => books.flatMap(([book, n]) => Array.from({ length: n }, (_, i) => ({ book, ch: i + 1 })));
const OT = chapters(BOOKS.slice(0, 39).filter(([b]) => b !== 'Psalms'));
const NT_PS = [...chapters(BOOKS.slice(39)), ...chapters([['Psalms', 150]])];

export type Reading = { id: string; ref: string; chapters: Ch[]; kind: string };

const slice = (list: Ch[], day: number) => list.slice(Math.floor(((day - 1) * list.length) / 365), Math.floor((day * list.length) / 365));
const label = (cs: Ch[]) => {
  const parts: string[] = [];
  let i = 0;
  while (i < cs.length) {
    let j = i;
    while (j + 1 < cs.length && cs[j + 1].book === cs[i].book) j++;
    const one = BOOKS.find(([b]) => b === cs[i].book)?.[1] === 1;
    parts.push(one ? cs[i].book : i === j ? `${cs[i].book} ${cs[i].ch}` : `${cs[i].book} ${cs[i].ch}–${cs[j].ch}`);
    i = j + 1;
  }
  return parts.join(', ');
};

export const dayOfYear = (d = new Date()) => {
  const n = Math.floor((+new Date(d.getFullYear(), d.getMonth(), d.getDate()) - +new Date(d.getFullYear(), 0, 1)) / 864e5) + 1;
  return Math.min(365, n);
};

export function readingsFor(day: number): Reading[] {
  const a = slice(OT, day), b = slice(NT_PS, day);
  const out: Reading[] = [];
  if (a.length) out.push({ id: `${day}-ot`, ref: label(a), chapters: a, kind: 'Old Testament' });
  if (b.length) out.push({ id: `${day}-nt`, ref: label(b), chapters: b, kind: b[0].book === 'Psalms' ? 'Psalms' : 'New Testament' });
  return out;
}
export const chaptersOnDay = (day: number) => readingsFor(day).reduce((n, r) => n + r.chapters.length, 0);

// ---------- progress (kept on the phone) ----------
const PKEY = 'acfm:bible:done:v1';
export type Progress = Record<string, true>; // reading id → done
export async function loadProgress(): Promise<Progress> {
  try { return JSON.parse((await AsyncStorage.getItem(PKEY)) || '{}'); } catch { return {}; }
}
export async function saveProgress(p: Progress) { await AsyncStorage.setItem(PKEY, JSON.stringify(p)); }
export const dayDone = (p: Progress, day: number) => readingsFor(day).every((r) => p[r.id]);
export function streak(p: Progress, today: number) {
  let n = 0, d = dayDone(p, today) ? today : today - 1;
  while (d >= 1 && dayDone(p, d)) { n++; d--; }
  return n;
}
export function chaptersRead(p: Progress) {
  let n = 0;
  for (const id of Object.keys(p)) { const [day] = id.split('-'); const r = readingsFor(Number(day)).find((x) => x.id === id); if (r) n += r.chapters.length; }
  return n;
}
export const TOTAL_CHAPTERS = 1189;

// ---------- chapter text (KJV) ----------
export type Verse = { verse: number; text: string };
export async function chapterText(book: string, ch: number): Promise<Verse[]> {
  const key = `acfm:kjv:${book}:${ch}`;
  const cached = await AsyncStorage.getItem(key);
  if (cached) return JSON.parse(cached);
  const r = await fetch(`https://bible-api.com/${encodeURIComponent(`${book} ${ch}`)}?translation=kjv`);
  if (!r.ok) throw new Error('This chapter needs an internet connection the first time you open it.');
  const j = await r.json();
  const verses: Verse[] = (j.verses || []).map((v: { verse: number; text: string }) => ({ verse: v.verse, text: String(v.text).replace(/\s+/g, ' ').trim() }));
  await AsyncStorage.setItem(key, JSON.stringify(verses));
  return verses;
}
