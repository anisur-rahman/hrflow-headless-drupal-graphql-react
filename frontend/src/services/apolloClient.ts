import { ApolloClient, from, HttpLink, InMemoryCache } from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import { onError } from '@apollo/client/link/error';
import { getCsrfToken, setCsrfToken } from './csrf';

const csrfLink = setContext(async (_operation, { headers }) => ({
  headers: { ...headers, 'X-CSRF-Token': await getCsrfToken() },
}));

const errorLink = onError(({ networkError }) => {
  // A 403 at transport level usually means the CSRF token went stale
  // (session changed in another tab); fetch a new one next time.
  if (networkError && 'statusCode' in networkError && networkError.statusCode === 403) {
    setCsrfToken(null);
  }
});

const httpLink = new HttpLink({ uri: '/graphql', credentials: 'same-origin' });

const paginated = { keyArgs: false as const };

export function createApolloClient() {
  return new ApolloClient({
    link: from([errorLink, csrfLink, httpLink]),
    cache: new InMemoryCache({
      typePolicies: {
        // Dates are strings; nothing to normalize beyond default id keys.
        Viewer: { keyFields: ['id'] },
        Query: {
          fields: {
            // Each page/filter is a separate request; keep results per args.
            employees: { keyArgs: ['filter', 'sort', 'direction', 'offset', 'limit'] },
            notifications: { keyArgs: ['unreadOnly', 'offset', 'limit'] },
            organizationChart: paginated,
          },
        },
      },
    }),
    defaultOptions: {
      watchQuery: { fetchPolicy: 'cache-and-network', errorPolicy: 'all' },
      query: { errorPolicy: 'all' },
      mutate: { errorPolicy: 'none' },
    },
  });
}

export const apolloClient = createApolloClient();
