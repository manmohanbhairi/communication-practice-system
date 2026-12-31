import test from 'node:test';
import assert from 'node:assert/strict';
import { generateJson } from './aiService.js';

const originalAccountId = process.env.CLOUDFLARE_ACCOUNT_ID;
const originalApiToken = process.env.CLOUDFLARE_API_TOKEN;
const originalFetch = globalThis.fetch;

test.after(() => {
  if (originalAccountId === undefined) delete process.env.CLOUDFLARE_ACCOUNT_ID;
  else process.env.CLOUDFLARE_ACCOUNT_ID = originalAccountId;
  if (originalApiToken === undefined) delete process.env.CLOUDFLARE_API_TOKEN;
  else process.env.CLOUDFLARE_API_TOKEN = originalApiToken;
  globalThis.fetch = originalFetch;
});

test('reports when the Cloudflare account ID is missing', async () => {
  delete process.env.CLOUDFLARE_ACCOUNT_ID;
  process.env.CLOUDFLARE_API_TOKEN = 'test-token';
  let fetchCalled = false;
  globalThis.fetch = async () => {
    fetchCalled = true;
    throw new Error('fetch should not be called without a token');
  };

  const result = await generateJson('Evaluate this answer');

  assert.equal(result.unavailable, true);
  assert.match(result.suggestions[0], /CLOUDFLARE_ACCOUNT_ID/);
  assert.equal(fetchCalled, false);
});

test('does not send placeholder Cloudflare credentials to the API', async () => {
  process.env.CLOUDFLARE_ACCOUNT_ID = 'your_account_id';
  process.env.CLOUDFLARE_API_TOKEN = 'your_api_token';
  let fetchCalled = false;
  globalThis.fetch = async () => {
    fetchCalled = true;
    throw new Error('fetch should not be called with placeholders');
  };

  const result = await generateJson('Evaluate this answer');

  assert.equal(result.unavailable, true);
  assert.match(result.suggestions[0], /real Cloudflare account ID/);
  assert.equal(fetchCalled, false);
});

test('explains Cloudflare token permission failures', async () => {
  process.env.CLOUDFLARE_ACCOUNT_ID = 'test-account';
  process.env.CLOUDFLARE_API_TOKEN = 'test-token';
  globalThis.fetch = async () => new Response('', { status: 403 });

  const result = await generateJson('Evaluate this answer');

  assert.equal(result.unavailable, true);
  assert.match(result.suggestions[0], /Workers AI - Read and Workers AI - Edit/);
});

test('returns validated object feedback from Cloudflare JSON mode', async () => {
  process.env.CLOUDFLARE_ACCOUNT_ID = 'test-account';
  process.env.CLOUDFLARE_API_TOKEN = 'test-token';
  globalThis.fetch = async () => new Response(JSON.stringify({
    success: true,
    result: {
      response: {
          strengths: ['Relevant example'],
          improvementAreas: ['Add a conclusion'],
          suggestions: ['Summarize your point'],
          sampleImprovedAnswer: 'A sample response.',
      },
    },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });

  const result = await generateJson('Evaluate this answer');

  assert.equal(result.unavailable, false);
  assert.deepEqual(result.strengths, ['Relevant example']);
  assert.equal(result.sampleImprovedAnswer, 'A sample response.');
});

test('parses JSON embedded in a text response', async () => {
  process.env.CLOUDFLARE_ACCOUNT_ID = 'test-account';
  process.env.CLOUDFLARE_API_TOKEN = 'test-token';
  globalThis.fetch = async () => new Response(JSON.stringify({
    success: true,
    result: {
      response: `Feedback:\n\`\`\`json\n${JSON.stringify({
        strengths: ['Clear point'],
        improvementAreas: [],
        suggestions: ['Add an example'],
        sampleImprovedAnswer: '',
      })}\n\`\`\``,
    },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });

  const result = await generateJson('Evaluate this answer');

  assert.equal(result.unavailable, false);
  assert.deepEqual(result.strengths, ['Clear point']);
});

test('normalizes wrapped feedback fields returned by the model', async () => {
  process.env.CLOUDFLARE_ACCOUNT_ID = 'test-account';
  process.env.CLOUDFLARE_API_TOKEN = 'test-token';
  globalThis.fetch = async () => new Response(JSON.stringify({
    success: true,
    result: {
      response: {
        response: {
          strengths: ['Clear example'],
          areasForImprovement: 'Use a more concise opening.',
          recommendations: ['State the main point first.'],
          sample_improved_answer: 'I would begin with my main point.',
        },
      },
    },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });

  const result = await generateJson('Evaluate this answer');

  assert.equal(result.unavailable, false);
  assert.deepEqual(result.improvementAreas, ['Use a more concise opening.']);
  assert.deepEqual(result.suggestions, ['State the main point first.']);
});

test('shows non-JSON model text as an actual AI suggestion', async () => {
  process.env.CLOUDFLARE_ACCOUNT_ID = 'test-account';
  process.env.CLOUDFLARE_API_TOKEN = 'test-token';
  globalThis.fetch = async () => new Response(JSON.stringify({
    success: true,
    result: { response: 'Your answer gives a relevant example; add a short conclusion.' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });

  const result = await generateJson('Evaluate this answer');

  assert.equal(result.unavailable, false);
  assert.deepEqual(result.suggestions, ['Your answer gives a relevant example; add a short conclusion.']);
});

test('rejects empty placeholder feedback instead of displaying a dash', async () => {
  process.env.CLOUDFLARE_ACCOUNT_ID = 'test-account';
  process.env.CLOUDFLARE_API_TOKEN = 'test-token';
  globalThis.fetch = async () => new Response(JSON.stringify({
    success: true,
    result: { response: '-' },
  }), { status: 200, headers: { 'Content-Type': 'application/json' } });

  const result = await generateJson('Evaluate this answer');

  assert.equal(result.unavailable, true);
  assert.match(result.suggestions[0], /empty or placeholder response/);
});
