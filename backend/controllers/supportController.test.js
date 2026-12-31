import test from 'node:test';
import assert from 'node:assert/strict';
import PracticeSession from '../models/PracticeSession.js';
import { getProgress } from './supportController.js';

const originalAggregate = PracticeSession.aggregate;

test.after(() => {
  PracticeSession.aggregate = originalAggregate;
});

test('progress counts practice sessions in the current week, not logins', async () => {
  let pipeline;
  PracticeSession.aggregate = async (query) => {
    pipeline = query;
    return [{
      total: [{ count: 4 }],
      recent: [],
      weekly: [{ _id: '1', count: 2 }, { _id: '7', count: 1 }],
    }];
  };
  const response = {};
  const res = {
    json(value) {
      response.data = value;
      return this;
    },
  };

  await getProgress({
    user: { id: '507f1f77bcf86cd799439011' },
    query: { timeZone: 'Asia/Kolkata' },
  }, res);

  assert.equal(response.data.totalSessions, 4);
  assert.deepEqual(response.data.weeklyActivity, [2, 0, 0, 0, 0, 0, 1]);
  assert.equal(response.data.weeklyActivity.reduce((sum, count) => sum + count, 0), 3);
  assert.deepEqual(pipeline[1].$facet.weekly[0].$match.$expr.$gte[1].$dateTrunc, {
    date: pipeline[1].$facet.weekly[0].$match.$expr.$gte[1].$dateTrunc.date,
    unit: 'week',
    startOfWeek: 'monday',
    timezone: 'Asia/Kolkata',
  });
});

test('rejects invalid time zones without querying practice sessions', async () => {
  let aggregateCalled = false;
  PracticeSession.aggregate = async () => {
    aggregateCalled = true;
    return [];
  };
  let statusCode;
  const res = {
    status(code) {
      statusCode = code;
      return this;
    },
    json() {
      return this;
    },
  };

  await getProgress({
    user: { id: '507f1f77bcf86cd799439011' },
    query: { timeZone: 'Not/A_Timezone' },
  }, res);

  assert.equal(statusCode, 400);
  assert.equal(aggregateCalled, false);
});
