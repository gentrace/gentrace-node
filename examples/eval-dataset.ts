/**
 * Eval Dataset Example
 *
 * This example demonstrates running evaluations with datasets using Gentrace.
 *
 * How to run:
 * 1. Set environment variables:
 *    export GENTRACE_API_KEY="your-api-key"
 *    export GENTRACE_PIPELINE_ID="your-pipeline-id"  # required
 *    export GENTRACE_DATASET_ID="your-dataset-id"  # required
 *    export OPENAI_API_KEY="your-openai-api-key"
 *    export OPENAI_MODEL="your-chat-completions-model"  # used for every test case
 *    export GENTRACE_BASE_URL="https://gentrace.ai/api"  # optional
 *
 * 2. Run the example:
 *    yarn example examples/eval-dataset.ts
 */

import z from 'zod';
import { evalDataset, experiment, init, testCases } from 'gentrace';
import { OpenAI } from 'openai';

// Initialize Gentrace with automatic OpenTelemetry setup
const apiKey = process.env['GENTRACE_API_KEY'];
if (!apiKey) {
  throw new Error('GENTRACE_API_KEY environment variable must be set');
}

const pipelineId = process.env['GENTRACE_PIPELINE_ID'];
if (!pipelineId) {
  throw new Error('GENTRACE_PIPELINE_ID environment variable must be set');
}

const model = process.env['OPENAI_MODEL']?.trim();
if (!model) {
  throw new Error('OPENAI_MODEL must be set to a Chat Completions model available to your project');
}

init({
  apiKey,
  baseURL: process.env['GENTRACE_BASE_URL'] || 'https://gentrace.ai/api',
});

async function main(model: string) {
  const datasetId = process.env['GENTRACE_DATASET_ID'];

  if (!pipelineId || !datasetId) {
    throw new Error('GENTRACE_PIPELINE_ID and GENTRACE_DATASET_ID environment variables must be set');
  }

  const InputSchema = z.object({ query: z.string() });

  const openai = new OpenAI({
    apiKey: process.env['OPENAI_API_KEY'],
  });

  // Run an experiment with a simple evaluation
  const result = await experiment(
    async () => {
      await evalDataset({
        // Fetch test cases from your Gentrace dataset
        data: async () => {
          const testCasesList = await testCases.list({ datasetId });
          return testCasesList.data;
        },
        // Provide the schema to validate the inputs for each test case in the dataset
        schema: InputSchema,
        interaction: async (testCase) => {
          const { query } = testCase.inputs;

          const completion = await openai.chat.completions.create({
            model,
            messages: [{ role: 'user', content: query }],
          });

          return completion.choices[0]?.message?.content || 'No response';
        },
        // Progress display is automatically determined:
        // - Interactive progress bar for local development
        // - Line-by-line output for CI/CD environments (auto-detected)
      });
    },
    { pipelineId },
  );

  console.log('Experiment URL:', result.url);
}

main(model).catch(console.error);
