import { afterEach, beforeEach, expect, it, jest } from '@jest/globals';

const init = jest.fn();
const create = jest.fn(async () => ({ choices: [] }));

beforeEach(() => {
  jest.replaceProperty(process, 'env', {
    GENTRACE_API_KEY: 'test',
    GENTRACE_PIPELINE_ID: 'pipeline',
    GENTRACE_DATASET_ID: 'dataset',
  });
  jest.doMock('gentrace', () => ({
    init,
    experiment: async (run: () => Promise<void>) => {
      await run();
      return { url: 'mock' };
    },
    evalDataset: async ({ interaction }: { interaction: (row: unknown) => Promise<string> }) =>
      interaction({ inputs: { query: 'hello' } }),
  }));
  jest.doMock('openai', () => ({ OpenAI: jest.fn(() => ({ chat: { completions: { create } } })) }));
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

function runExample() {
  jest.isolateModules(() => require('../../examples/eval-dataset'));
}

it.each([undefined, '   '])('rejects OPENAI_MODEL=%p before setup', (value) => {
  if (value !== undefined) process.env['OPENAI_MODEL'] = value;
  expect(runExample).toThrow('OPENAI_MODEL');
  expect(init).not.toHaveBeenCalled();
  expect(create).not.toHaveBeenCalled();
});

it('sends the selected model and dataset query to Chat Completions', () => {
  process.env['OPENAI_MODEL'] = '  test-model  ';
  runExample();
  expect(create).toHaveBeenCalledWith({
    model: 'test-model',
    messages: [{ role: 'user', content: 'hello' }],
  });
});
