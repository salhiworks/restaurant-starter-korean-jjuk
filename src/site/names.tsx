// Dishes carry two names in one field, "Hotteok 호떡": the English one first, the Korean one after it.
// The site sets each in its own way and marks the Korean as Korean, so a screen reader pronounces it.
import { WithNumerals } from './Num';

const TAIL = /^(.*?)[\s(·]*([\u3131-\u318e\uac00-\ud7a3][\u3131-\u318e\uac00-\ud7a3\s·]*?)\)?$/;
export function splitName(name: string): { en: string; ko: string } {
  const m = TAIL.exec(name.trim());
  return m && m[1] ? { en: m[1].trim(), ko: m[2].trim() } : { en: name, ko: '' };
}
export const english = (name: string) => splitName(name).en;
/** The same dish, whether or not somebody wrote its Korean name too. */
export const sameName = (a: string, b: string) => {
  const plain = (s: string) => s.trim().toLowerCase();
  return !!plain(a) && !!plain(b) && (plain(a) === plain(b) || plain(english(a)) === plain(english(b)));
};

export function Name({ text, className }: { text: string; className?: string }) {
  const { en, ko } = splitName(text);
  const korean = /[\uac00-\ud7a3]/.test(en);
  return <>{<span lang={korean ? 'ko' : undefined}><WithNumerals text={en} /></span>}{ko && <>{' '}<span lang="ko" className={className ?? 'ko'}>{ko}</span></>}</>;
}
