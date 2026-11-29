# Postcard

Postcard is a small travel booking site: four destinations (Aruba, Fiji, Grand Canyon and Lake Louise), a few invented resorts each, and a banner on every page saying nothing is booked. Browsing is public. To hold a stay you sign in through [Zitadel](https://zitadel.com), which runs in the same compose stack, and your stays appear under My trips.

It is the demo app for the walkthroughs on skramstudios.com. Clone it and every command in a walkthrough works on your machine.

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
skram run postcard e2e -f        # run the Playwright specs against it
skram run postcard stack-down -f # remove the containers and volumes
```

Open <http://localhost:8780>. Sign in with the demo user in [`bootstrap/demo-user.json`](bootstrap/demo-user.json): `demo@postcard.test`, password `Postcard-Demo-1!`. It exists only in the stack's own throwaway database.

### The session secret

`SESSION_SECRET` signs the session cookie. Listing `postcard/SESSION_SECRET` under the project's `secrets:` makes skram put it in the environment of every postcard job, by name; the value never reaches the config, the repo, or a log (skram blanks it). The compose file passes it to the web container from that environment. No `.env` file is read or written, and `.env*` is git-ignored.

### The client id

`stack-up` creates Postcard's sign-in app in Zitadel, which gives it a client id, `ZITADEL_CLIENT_ID`. Under skram the script appends it to the file named by `$SKRAM_LANE_ENV`, and because the project sets `lane_values: postcard` (one of its `resource:` lanes), skram records the value for that lane when the job ends and hands it to every later postcard job. `skram status --json` shows its name under `lane_values`.

### Sign-in and the tunnel

Zitadel is published at <http://localhost:8781> (`ZITADEL_PORT`); the app's address, <http://localhost:8780>, is registered as its redirect URI. To share Postcard with [skram-tunnel](https://github.com/skramstudios/skram-tunnel), use its Zitadel preset, `--oidc zitadel --idp http://localhost:8781`; its login is the version 1 login this stack serves.

## Run it without skram

```bash
export SESSION_SECRET="$(openssl rand -base64 32)"   # any long random string; keep it in this shell
./ops.sh stack-up      # prints ZITADEL_CLIENT_ID=<id> when sign-in is ready
export ZITADEL_CLIENT_ID=<id>   # the line above; later commands read it from the environment
./ops.sh e2e
./ops.sh stack-down
```

The suite is 27 specs run by one browser, one at a time. `./ops.sh e2e 1/4` to `4/4` split it by spec file; every spec books its own dates and cancels what it held, so any shard passes alone, on this stack or on a stack of its own on another machine.

`stack-up` refuses to run without `SESSION_SECRET` and writes no file. Set `POSTCARD_PORT` to use a port other than 8780. `./ops.sh help` lists every command.

| Command | What it does |
|---|---|
| `build` | Builds the app image |
| `stack-up` | Starts Postgres, Zitadel and the app, creates the sign-in app and demo user (safe to run again), and waits until the app answers |
| `stack-down` | Stops the stack and removes its containers and volumes |
| `test` | Runs the unit tests |
| `e2e [N/M]` | Runs the Playwright specs against the running stack; installs Chromium if it is missing. `e2e 1/4` runs shard 1 of 4 |
| `status` | Shows what the stack is running |

## Develop

```bash
pnpm install
pnpm dev     # http://localhost:4321
pnpm test    # unit tests
```

The app is [Astro](https://astro.build) with the Node adapter, Postgres for reservations (the table is created on first use), and an authorization-code-with-PKCE sign-in against Zitadel, so the app holds a client id and no client secret. The seed data is one typed file, `src/data/destinations.ts`, so every run shows the same screens.

## Photos

The photos are from Unsplash, resized for this repo. [CREDITS.md](CREDITS.md) names each photographer and links the source.

## Licence

Apache-2.0. See [LICENSE](LICENSE).
