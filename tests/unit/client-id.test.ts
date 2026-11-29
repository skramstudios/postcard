import { describe, expect, it } from 'vitest';
import { clientIdProblem } from '../../e2e/client-id';

const login = (id: string) => `http://localhost:8781/oauth/v2/authorize?response_type=code&client_id=${id}&scope=openid`;

describe('clientIdProblem', () => {
  it('is nothing when the id is the one the app sends to Zitadel', () => {
    expect(clientIdProblem('123', login('123'))).toBeNull();
  });
  it('says where the id comes from when it is not set', () => {
    expect(clientIdProblem(undefined, login('123'))).toMatch(/ZITADEL_CLIENT_ID is not set.*stack-up/s);
    expect(clientIdProblem('  ', login('123'))).toMatch(/not set/);
  });
  it('calls an id the stack does not use stale, and names both', () => {
    const problem = clientIdProblem('111', login('222'));
    expect(problem).toMatch(/stale/);
    expect(problem).toContain('111');
    expect(problem).toContain('222');
  });
  it('says so when the app sent no client id', () => {
    expect(clientIdProblem('123', 'http://localhost:8780/auth/login')).toMatch(/no client id/);
    expect(clientIdProblem('123', null)).toMatch(/no client id/);
  });
});
