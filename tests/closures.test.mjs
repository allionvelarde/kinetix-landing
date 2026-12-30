import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseClosedTime } from '../src/lib/closures.ts';

const now = new Date('2027-01-04T02:00:00Z'); // 10:00 AM Monday in Manila
const parse = (fields, zone = 'Asia/Manila') => parseClosedTime(new Map(Object.entries(fields)), zone, now);
const span = (fields, zone) => {
  const { startsAt, endsAt } = parse(fields, zone);
  return [startsAt.toISOString(), endsAt.toISOString()];
};

test('a whole day runs from midnight to midnight in the client’s time zone', () => {
  assert.deepEqual(span({ day: '2027-01-05' }), ['2027-01-04T16:00:00.000Z', '2027-01-05T16:00:00.000Z']);
  assert.deepEqual(span({ day: '2027-01-05', lastDay: '2027-01-07' }), ['2027-01-04T16:00:00.000Z', '2027-01-07T16:00:00.000Z']);
  // 23 hours: clocks move forward that day.
  assert.deepEqual(span({ day: '2027-03-14' }, 'America/New_York'), ['2027-03-14T05:00:00.000Z', '2027-03-15T04:00:00.000Z']);
});

test('some hours, ignoring a last day left over from the other option', () => {
  assert.deepEqual(
    span({ allDay: 'false', day: '2027-01-05', lastDay: '2027-01-09', from: '13:00', to: '15:30' }),
    ['2027-01-05T05:00:00.000Z', '2027-01-05T07:30:00.000Z'],
  );
});

test('today can still be closed; what is over can’t', () => {
  assert.ok(parse({ day: '2027-01-04' }).startsAt);
  assert.ok(parse({ day: '2027-01-03' }).error);
  assert.ok(parse({ allDay: 'false', day: '2027-01-04', from: '08:00', to: '10:00' }).error);
});

test('refuses missing, impossible and reversed input', () => {
  for (const fields of [
    {}, { day: '2027-02-30' }, { day: 'x' }, { day: '2027-01-08', lastDay: '2027-01-07' }, { day: '2029-01-01' },
    { day: '2027-01-05', lastDay: '9999-12-31' }, { allDay: 'false', day: '2027-01-05' },
    { allDay: 'false', day: '2027-01-05', from: '15:00', to: '15:00' }, { allDay: 'false', day: '2027-01-05', from: '25:00', to: '26:00' },
  ]) assert.ok(parse(fields).error, JSON.stringify(fields));
});

test('tidies the reason', () => {
  assert.equal(parse({ day: '2027-01-05', reason: '  Naka-leave \n si Doc ' }).reason, 'Naka-leave si Doc');
  assert.equal(parse({ day: '2027-01-05', reason: 'x'.repeat(500) }).reason.length, 200);
  assert.equal(parse({ day: '2027-01-05' }).reason, '');
});
