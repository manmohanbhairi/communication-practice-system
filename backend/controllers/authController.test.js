import test from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { register, registerFaculty } from './authController.js';

const originalCreate = User.create;
const originalFindOne = User.findOne;
const originalJwtSecret = process.env.JWT_SECRET;
const originalInviteCode = process.env.FACULTY_INVITE_CODE;
const testJwtSecret = 'test-secret-for-registration';
process.env.JWT_SECRET = testJwtSecret;

test.after(() => {
  User.create = originalCreate;
  User.findOne = originalFindOne;
  if (originalJwtSecret === undefined) delete process.env.JWT_SECRET;
  else process.env.JWT_SECRET = originalJwtSecret;
  if (originalInviteCode === undefined) delete process.env.FACULTY_INVITE_CODE;
  else process.env.FACULTY_INVITE_CODE = originalInviteCode;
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

const facultyBody = {
  name: ' Faculty Name ',
  email: 'FACULTY@EXAMPLE.COM',
  password: 'strong-password',
  confirmPassword: 'strong-password',
  inviteCode: 'test-invite-code',
  role: 'student',
};

test('faculty registration requires a configured invitation code and rejects mismatches', async () => {
  let createCalled = false;
  User.create = async () => { createCalled = true; };
  User.findOne = async () => null;
  const res = responseRecorder();

  delete process.env.FACULTY_INVITE_CODE;
  await registerFaculty({ body: facultyBody }, res, assert.fail);
  assert.equal(res.statusCode, 503);
  assert.equal(createCalled, false);
  assert.equal(JSON.stringify(res.body).includes('test-invite-code'), false);

  process.env.FACULTY_INVITE_CODE = 'different-invite-code';
  const mismatchResponse = responseRecorder();
  await registerFaculty({ body: facultyBody }, mismatchResponse, assert.fail);
  assert.equal(mismatchResponse.statusCode, 403);
  assert.equal(createCalled, false);
});

test('valid invitation creates a faculty account regardless of submitted role', async () => {
  process.env.FACULTY_INVITE_CODE = 'test-invite-code';
  User.findOne = async () => null;
  let created;
  User.create = async (user) => {
    created = user;
    return { ...user, _id: '507f1f77bcf86cd799439011' };
  };
  const res = responseRecorder();

  await registerFaculty({ body: facultyBody }, res, assert.fail);

  assert.equal(res.statusCode, 201);
  assert.equal(created.name, 'Faculty Name');
  assert.equal(created.email, 'faculty@example.com');
  assert.equal(created.role, 'faculty');
  assert.equal(created.passwordHash === facultyBody.password, false);
  assert.equal('inviteCode' in created, false);
  assert.equal(res.body.user.role, 'faculty');
  assert.equal('inviteCode' in res.body, false);
  assert.equal(JSON.stringify(res.body).includes('test-invite-code'), false);
  assert.equal(jwt.verify(res.body.token, testJwtSecret).role, 'faculty');
});

test('faculty registration validates password confirmation before creating an account', async () => {
  process.env.FACULTY_INVITE_CODE = 'test-invite-code';
  let createCalled = false;
  User.create = async () => { createCalled = true; };
  const res = responseRecorder();

  await registerFaculty({
    body: { ...facultyBody, confirmPassword: 'not-the-same-password' },
  }, res, assert.fail);

  assert.equal(res.statusCode, 400);
  assert.equal(createCalled, false);
});

test('student registration remains student-only and assigns the role on the backend', async () => {
  let createCalled = false;
  User.create = async (user) => {
    createCalled = true;
    return { ...user, _id: '507f1f77bcf86cd799439012' };
  };
  User.findOne = async () => null;
  const res = responseRecorder();

  await register({
    body: { name: 'Student', email: 'student@example.com', password: 'strong-password' },
  }, res);

  assert.equal(res.statusCode, 201);
  assert.equal(createCalled, true);
  assert.equal(res.body.user.role, 'student');

  const denied = responseRecorder();
  createCalled = false;
  await register({
    body: { name: 'Not Faculty', email: 'not-faculty@example.com', password: 'strong-password', role: 'faculty' },
  }, denied);
  assert.equal(denied.statusCode, 403);
  assert.equal(createCalled, false);
});
