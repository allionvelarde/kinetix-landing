import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isAiPaused, readSwitches, summarize } from '../src/lib/automation.ts';

test('a new client starts stopped, with replies ready', () => {
  assert.deepEqual(readSwitches(undefined), { running: false, autoReply: true });
  assert.deepEqual(readSwitches({}), { running: false, autoReply: true });
});

test('unexpected values never turn anything on', () => {
  for (const system of [true, 'Running', 'on', 1, null]) assert.equal(readSwitches({ system }).running, false);
  for (const autoReply of ['true', 1, null]) assert.equal(readSwitches({ autoReply }).autoReply, false);
});

test('the overview never says "running" unless messages can be answered', () => {
  const label = (running, connected, autoReply, aiPaused = false) =>
    summarize({ running, connected, autoReply, aiPaused }).label;
  assert.equal(label(false, true, true), 'System stopped');
  assert.equal(label(true, false, true), 'Messenger not connected');
  assert.equal(label(true, true, false), 'Automated replies off');
  assert.equal(label(true, true, true), 'System running');
  assert.equal(label(true, true, true, true), 'Daily reply limit reached');
  assert.equal(label(true, true, false, true), 'Automated replies off');
  assert.equal(label(false, true, true, true), 'System stopped');
});

test('the AI pause ends at midnight in the Philippines', () => {
  assert.equal(isAiPaused('2027-01-05', new Date('2027-01-05T15:59:00Z')), true);
  assert.equal(isAiPaused('2027-01-05', new Date('2027-01-05T16:00:00Z')), false);
  for (const value of [undefined, null, true, '']) assert.equal(isAiPaused(value, new Date()), false);
});
