// Dates that tell readers and search engines how fresh the published facts are.
// Prices and the venue calendar are re-read at every deployment that sets SYNC_FEES / SYNC_VENUE
// (the daily scheduled build does), so those pages carry the build date; every other page carries
// the date of the latest commit to the site source.
import { execFileSync } from 'node:child_process';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const seoul = date => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(date);

export const builtOn = seoul(new Date());
export const feeAsOf = process.env.SYNC_FEES === '1' ? builtOn : null;

const sourceDate = (() => {
  try {
    const date = execFileSync('git', ['log', '-1', '--format=%cs', '--', 'src', 'build.mjs'], { cwd: root, encoding: 'utf8' }).trim();
    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? date : null;
  } catch { return null; }
})();

export function pageModified(slug) {
  if (['fees', 'inquire'].includes(slug) && process.env.SYNC_FEES === '1') return builtOn;
  return sourceDate;
}
