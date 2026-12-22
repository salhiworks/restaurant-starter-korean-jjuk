// Numbers are set as figures that line up (prices, times, order codes): tabular, a touch
// heavier than the words around them. Words stay as they are.
import { Fragment } from 'react';

// A number with its inner separators (12.50, 7:40, 1,200), and a degree sign after it.
const NUMBER = /(\d(?:[\d.,:]*\d)?(?:\s?°\s?[FC])?)/g;

/** Text with its numbers wrapped for figure styling. */
export function WithNumerals({ text }: { text: string }) {
  const parts = text.split(NUMBER);
  return <>{parts.map((p, i) => (i % 2 ? <span key={i} className="num">{p}</span> : <Fragment key={i}>{p}</Fragment>))}</>;
}
