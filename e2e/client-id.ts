// A stale or missing ZITADEL_CLIENT_ID fails here in words, not as a sign-in timeout mid-suite.

/** What is wrong with the id this run received, or null. `loginLocation` is where the app's /auth/login redirects. */
export function clientIdProblem(received: string | undefined, loginLocation: string | null): string | null {
  const id = received?.trim();
  if (!id) {
    return 'ZITADEL_CLIENT_ID is not set. stack-up prints it; under skram the next postcard job in the lane receives it, and without skram you export it from the line stack-up printed.';
  }
  const used = loginLocation ? new URL(loginLocation, 'http://localhost').searchParams.get('client_id') : null;
  if (!used) return 'The app sent no client id to Zitadel, so sign-in is not set up on the running stack. Run stack-up.';
  if (used !== id) {
    return `ZITADEL_CLIENT_ID=${id} is stale: the running stack signs in with client ${used}. The stack was recreated since that id was made; run stack-up again.`;
  }
  return null;
}
