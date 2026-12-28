import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dayKey, formatAgo, relativeDay, safeTimeZone, startOfDay } from '../src/lib/time.ts';

const MANILA = 'Asia/Manila';

test('the day starts at local midnight, not UTC midnight', () => {
  // 1:00 AM on the 29th in Manila is still the 28th in UTC.
  const now = new Date('2026-12-28T17:00:00Z');
  assert.equal(dayKey(now, MANILA), '2026-12-29');
  assert.equal(startOfDay(now, MANILA).toISOString(), '2026-12-28T16:00:00.000Z');
});

test('adding days crosses month and year ends', () => {
  const now = new Date('2026-12-28T04:00:00Z');
  assert.equal(startOfDay(now, MANILA, 7).toISOString(), '2027-01-03T16:00:00.000Z');
});

test('daylight saving changes keep midnight at midnight', () => {
  const now = new Date('2026-03-08T12:00:00Z');
  assert.equal(startOfDay(now, 'America/New_York').toISOString(), '2026-03-08T05:00:00.000Z');
  assert.equal(startOfDay(now, 'America/New_York', 1).toISOString(), '2026-03-09T04:00:00.000Z');
});

test('relative days follow the local calendar', () => {
  const now = new Date('2026-12-28T15:59:00Z'); // 11:59 PM in Manila
  assert.equal(relativeDay(now, MANILA, now), 'Today');
  assert.equal(relativeDay(new Date('2026-12-28T16:01:00Z'), MANILA, now), 'Tomorrow');
  assert.equal(relativeDay(new Date('2026-12-30T16:01:00Z'), MANILA, now), null);
});

test('unknown time zones fall back to Manila', () => {
  assert.equal(safeTimeZone('Mars/Olympus'), MANILA);
  assert.equal(safeTimeZone(undefined), MANILA);
  assert.equal(safeTimeZone('Asia/Tokyo'), 'Asia/Tokyo');
});

test('elapsed time reads naturally', () => {
  const now = new Date('2026-12-28T12:00:00Z');
  const ago = (minutes) => formatAgo(new Date(now.getTime() - minutes * 60_000), now);
  assert.deepEqual([ago(0), ago(12), ago(60), ago(1440), ago(2880)], ['Just now', '12 min ago', '1 hr ago', '1 day ago', '2 days ago']);
});
