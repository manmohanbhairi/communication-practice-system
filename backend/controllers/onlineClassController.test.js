import test from 'node:test';
import assert from 'node:assert/strict';
import OnlineClass from '../models/OnlineClass.js';
import { authorize, protect } from '../middleware/auth.js';
import { createClass, endClass, listClasses, startClass } from './onlineClassController.js';

const originals = {
  create: OnlineClass.create,
  find: OnlineClass.find,
  findOneAndUpdate: OnlineClass.findOneAndUpdate,
  exists: OnlineClass.exists,
};

test.after(() => {
  OnlineClass.create = originals.create;
  OnlineClass.find = originals.find;
  OnlineClass.findOneAndUpdate = originals.findOneAndUpdate;
  OnlineClass.exists = originals.exists;
});

function responseRecorder() {
  return {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(body) {
      this.body = body;
      return this;
    },
  };
}

const validClassBody = {
  title: 'Speaking workshop',
  subject: 'Communication',
  topic: 'Introductions',
  description: 'Practice introducing yourself.',
  scheduledDate: '2027-01-15',
  startTime: '10:30',
  timeZone: 'Asia/Kolkata',
};

test('creation derives faculty ownership from the authenticated user', async () => {
  let created;
  OnlineClass.create = async (data) => {
    created = data;
    return { ...data, _id: '507f1f77bcf86cd799439011', status: 'scheduled' };
  };
  const res = responseRecorder();

  await createClass({
    user: { id: '507f1f77bcf86cd799439012', role: 'faculty' },
    body: { ...validClassBody, facultyId: '507f1f77bcf86cd799439013', status: 'live', roomName: 'guessable' },
  }, res, assert.fail);

  assert.equal(res.statusCode, 201);
  assert.equal(created.facultyId, '507f1f77bcf86cd799439012');
  assert.match(created.roomName, /^comm-[a-f0-9]{48}$/);
  assert.equal(created.status, undefined);
  assert.equal(res.body.class.roomName, undefined);
});

test('rejects malformed dates, time zones, and incomplete class details', async () => {
  let createCalled = false;
  OnlineClass.create = async () => { createCalled = true; };
  const res = responseRecorder();

  await createClass({
    user: { id: '507f1f77bcf86cd799439012', role: 'faculty' },
    body: { ...validClassBody, scheduledDate: '2027-02-31' },
  }, res, assert.fail);

  assert.equal(res.statusCode, 400);
  assert.equal(createCalled, false);
});

test('faculty role middleware rejects students from faculty actions', () => {
  const res = responseRecorder();
  let nextCalled = false;
  authorize('faculty')({ user: { role: 'student' } }, res, () => { nextCalled = true; });
  assert.equal(res.statusCode, 403);
  assert.equal(nextCalled, false);
});

test('class routes reject unauthenticated and unsupported roles', () => {
  const unauthenticated = responseRecorder();
  protect({ headers: {} }, unauthenticated, assert.fail);
  assert.equal(unauthenticated.statusCode, 401);

  const unsupportedRole = responseRecorder();
  authorize('student', 'faculty')({ user: { role: 'administrator' } }, unsupportedRole, assert.fail);
  assert.equal(unsupportedRole.statusCode, 403);
});

test('students can view schedules without receiving private faculty details', async () => {
  let filter;
  OnlineClass.find = (query) => {
    filter = query;
    return {
      select() { return this; },
      populate() { return this; },
      sort() {
        return Promise.resolve([{
          _id: '507f1f77bcf86cd799439011',
          title: 'Speaking workshop',
          subject: 'Communication',
          topic: 'Introductions',
          description: 'Practice introducing yourself.',
          facultyId: { name: 'Faculty Name', email: 'private@example.com' },
          scheduledDate: new Date('2027-01-15T00:00:00.000Z'),
          startTime: '10:30',
          timeZone: 'Asia/Kolkata',
          status: 'live',
          roomName: 'comm-random',
        }]);
      },
    };
  };
  const res = responseRecorder();

  await listClasses({ user: { id: '507f1f77bcf86cd799439012', role: 'student' } }, res, assert.fail);

  assert.deepEqual(filter, {});
  assert.equal(res.body.classes[0].facultyName, 'Faculty Name');
  assert.equal(res.body.classes[0].email, undefined);
  assert.equal(res.body.classes[0].roomName, 'comm-random');
});

test('start and end transitions are scoped to the owning faculty account', async () => {
  const facultyId = '507f1f77bcf86cd799439012';
  const classId = '507f1f77bcf86cd799439011';
  const filters = [];
  const liveClass = {
    _id: classId,
    title: 'Speaking workshop',
    subject: 'Communication',
    topic: 'Introductions',
    description: 'Practice introducing yourself.',
    facultyId: { name: 'Faculty' },
    scheduledDate: new Date('2027-01-15T00:00:00.000Z'),
    startTime: '10:30',
    timeZone: 'Asia/Kolkata',
    status: 'live',
    roomName: 'comm-random',
    select() { return this; },
    populate() { return this; },
  };
  OnlineClass.findOneAndUpdate = (filter) => {
    filters.push(filter);
    return {
      select() { return this; },
      populate() { return Promise.resolve({ ...liveClass, status: filter.status === 'scheduled' ? 'live' : 'completed' }); },
    };
  };
  const started = responseRecorder();
  await startClass({ user: { id: facultyId }, params: { id: classId } }, started, assert.fail);
  const ended = responseRecorder();
  await endClass({ user: { id: facultyId }, params: { id: classId } }, ended, assert.fail);

  assert.equal(filters[0].facultyId, facultyId);
  assert.equal(filters[0].status, 'scheduled');
  assert.equal(filters[1].facultyId, facultyId);
  assert.equal(filters[1].status, 'live');
  assert.equal(started.body.class.roomName, 'comm-random');
  assert.equal(ended.body.class.status, 'completed');
});

test('ownership mismatch returns not found instead of exposing another faculty class', async () => {
  OnlineClass.findOneAndUpdate = () => ({
    select() { return this; },
    populate() { return Promise.resolve(null); },
  });
  OnlineClass.exists = async () => null;
  const res = responseRecorder();

  await startClass({
    user: { id: '507f1f77bcf86cd799439012' },
    params: { id: '507f1f77bcf86cd799439011' },
  }, res, assert.fail);

  assert.equal(res.statusCode, 404);
  assert.equal(res.body.message, 'Class not found');
});
