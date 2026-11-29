import { clientIdProblem } from './client-id';
import { baseURL } from './stack';

// Runs once per `playwright test` (each shard too): the lane value must be the stack's own client.
export default async function globalSetup() {
  let location: string | null;
  try {
    const res = await fetch(`${baseURL}/auth/login`, { redirect: 'manual' });
    location = res.headers.get('location');
  } catch {
    throw new Error(`Postcard is not answering at ${baseURL}. Run stack-up first.`);
  }
  const problem = clientIdProblem(process.env.ZITADEL_CLIENT_ID, location);
  if (problem) throw new Error(problem);
}
