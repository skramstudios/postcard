# Postcard

Postcard is a small travel booking site: four destinations (Aruba, Fiji, Grand Canyon and Lake Louise), a few invented resorts each, and a banner on every page saying nothing is booked. Browsing is public. To hold a stay you sign in through [Zitadel](https://zitadel.com), which runs in the same compose stack, and your stays appear under My trips.

It is the demo app for the [walkthroughs](https://skramstudios.com/walkthroughs/) on skramstudios.com. Clone it and every command in a walkthrough works on your machine.

The home page also searches dates: pick check-in and check-out and it lists the resorts with a room free on every night. Each resort has a fixed number of rooms, so a stay is refused when the resort is full on any night of it, whoever holds the other stays.

## Run it with skram

You need Docker, Node 22 and pnpm, and skram on your PATH.

Add the project to `~/.config/skram/config.yaml`:

```yaml
projects:
  postcard:
    path: ~/postcard          # where you cloned it
    script: ops.sh
    resource: [docker-vm, postcard]  # take turns on the Docker VM; `postcard` is the lane that carries the client id
    ephemeral: [help, status] # read-only targets run at once
    secrets: [postcard/SESSION_SECRET]  # see "The session secret"
    lane_values: postcard     # see "The client id"
```

Make the secret once (the value is stored and never shown):

```bash
skram-vault secret generate postcard/SESSION_SECRET
```

Then enqueue each step and watch it run:

```bash
skram run postcard build -f      # build the image
skram run postcard stack-up -f   # start the stack, set up sign-in, wait until the app answers
skram run postcard e2e -f        # run the Playwright tests against it
skram run postcard stack-down -f # remove the containers and volumes
```

Open <http://localhost:8780>. Sign in with the demo user in [`bootstrap/demo-user.json`](bootstrap/demo-user.json): `demo@postcard.test`, password `Postcard-Demo-1!`. A second traveller, [`bootstrap/other-user.json`](bootstrap/other-user.json), lets the tests fill a resort under two people. Both exist only in the stack's own throwaway database.

### The session secret

`SESSION_SECRET` signs the session cookie. Listing `postcard/SESSION_SECRET` under the project's `secrets:` makes skram put it in the environment of every postcard job, by name; the value never reaches the config, the repo, or a log (skram blanks it). The compose file passes it to the web container from that environment. No `.env` file is read or written, and `.env*` is git-ignored.

### The client id

`stack-up` creates Postcard's sign-in app in Zitadel, which gives it a client id, `ZITADEL_CLIENT_ID`. Under skram the script appends it to the file named by `$SKRAM_LANE_ENV`, and because the project sets `lane_values: postcard` (one of its `resource:` lanes), skram records the value for that lane when the job ends and hands it to every later postcard job. `skram status --json` shows its name under `lane_values`.

`e2e` is the job that uses it. Before the first test it asks the running app where `/auth/login` sends the browser and compares the `client_id` there with the `ZITADEL_CLIENT_ID` it received. It stops at once, in words, when the id is missing or is not the running stack's (a stale one, left from a stack that was torn down and made again), instead of failing as a sign-in timeout.

### Sign-in and the tunnel

Zitadel is published at <http://localhost:8781> (`ZITADEL_PORT`); the app's address, <http://localhost:8780>, is registered as its redirect URI. To share Postcard with [skram-tunnel](https://github.com/skramstudios/skram-tunnel), use its Zitadel preset, `--oidc zitadel --idp http://localhost:8781`; its login is the version 1 login this stack serves.

## Run it without skram

```bash
export SESSION_SECRET="$(openssl rand -base64 32)"   # any long random string; keep it in this shell
./ops.sh stack-up      # prints ZITADEL_CLIENT_ID=<id> when sign-in is ready
export ZITADEL_CLIENT_ID=<id>   # the line above; e2e checks it against the running stack
./ops.sh e2e
./ops.sh stack-down
```

The suite is 39 tests in 8 spec files, run by one browser, one at a time. Every test books its own dates, in a block picked at random for that test, and cancels only what it booked, so tests that run at once on one stack do not meet: `./ops.sh e2e --workers 4` runs four at a time, and `./ops.sh e2e 1/4` to `4/4` split the tests across shards, which may run at the same time on this stack or each on a stack of its own. Each worker signs in once as each of the two travellers and starts every test from that state.

`stack-up` refuses to run without `SESSION_SECRET` and writes no file. Set `POSTCARD_PORT` to use a port other than 8780. `./ops.sh help` lists every command.

| Command | What it does |
|---|---|
| `build` | Builds the app image |
| `stack-up` | Starts Postgres, Zitadel and the app, creates the sign-in app and the two travellers (safe to run again), and waits until the app answers |
| `stack-down` | Stops the stack and removes its containers and volumes |
| `test` | Runs the unit tests |
| `e2e [N/M]` | Runs the Playwright tests against the running stack; installs Chromium if it is missing. `e2e 1/4` runs shard 1 of 4; other arguments go to Playwright (`e2e --workers 4`) |
| `status` | Shows what the stack is running |

## Develop

```bash
pnpm install
pnpm dev     # http://localhost:4321
pnpm test    # unit tests
```

The app is [Astro](https://astro.build) with the Node adapter, Postgres for reservations (the table is created on first use), and an authorization-code-with-PKCE sign-in against Zitadel, so the app holds a client id and no client secret. The seed data is one typed file, `src/data/destinations.ts` (resorts, prices and room counts), so every run shows the same screens.

## Photos

The photos are from Unsplash, resized for this repo. [CREDITS.md](CREDITS.md) names each photographer and links the source.

## Licence

Apache-2.0. See [LICENSE](LICENSE).
