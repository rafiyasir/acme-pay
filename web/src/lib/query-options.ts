// For every request of this app: "Try again" is the only retry.
export const NO_AUTO_RETRY = {
  retry: false,
  refetchOnWindowFocus: false,
  // Without this, a browser that is offline never sends the request and the skeleton stays.
  // It also stops a retry when the browser reconnects.
  networkMode: 'always',
} as const;
