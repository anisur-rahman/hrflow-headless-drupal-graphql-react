import type { CodegenConfig } from '@graphql-codegen/cli';

// The Drupal SDL file is the single source of truth for the API contract.
const config: CodegenConfig = {
  schema: '../backend/web/modules/custom/hrflow_graphql/graphql/schema.graphqls',
  documents: ['src/**/*.{ts,tsx}', '!src/graphql/generated/**'],
  ignoreNoDocuments: true,
  generates: {
    'src/graphql/generated/': {
      preset: 'client',
      presetConfig: { fragmentMasking: false },
      config: {
        enumsAsTypes: true,
        useTypeImports: true,
        avoidOptionals: false,
        skipTypename: true,
      },
    },
  },
};

export default config;
