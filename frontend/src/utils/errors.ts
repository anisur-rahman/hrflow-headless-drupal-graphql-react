import { ApolloError } from '@apollo/client';

interface GraphQLErrorExtensions {
  code?: string;
  fieldErrors?: Record<string, string>;
}

/** Field errors returned by Drupal validation (extensions.fieldErrors). */
export function fieldErrors(error: unknown): Record<string, string> {
  if (error instanceof ApolloError) {
    for (const e of error.graphQLErrors) {
      const ext = e.extensions as GraphQLErrorExtensions | undefined;
      if (ext?.fieldErrors) return ext.fieldErrors;
    }
  }
  return {};
}

export function errorCode(error: unknown): string | undefined {
  if (error instanceof ApolloError) {
    return (error.graphQLErrors[0]?.extensions as GraphQLErrorExtensions | undefined)?.code;
  }
  return undefined;
}

/** Human readable message for any error. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApolloError) {
    const fields = fieldErrors(error);
    const first = Object.values(fields)[0];
    if (first) return first;
    if (error.graphQLErrors.length) return error.graphQLErrors[0].message;
    if (error.networkError) return 'Network error. Check your connection and try again.';
  }
  if (error instanceof Error) return error.message;
  return 'Something went wrong.';
}
