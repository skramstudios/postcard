# Postcard

Postcard is a small travel booking site: four destinations (Aruba, Fiji, Grand Canyon and Lake Louise), a few invented resorts each, and a banner on every page saying nothing is booked.

It is the demo app for the walkthroughs on skramstudios.com. Clone it and every command in a walkthrough works on your machine.

## Run it with skram

You need Docker, Node 22 and pnpm, and skram on your PATH.

Add the project to `~/.config/skram/config.yaml`:

```yaml
projects:
  postcard:
    path: ~/postcard          # where you cloned it
    script: ops.sh
    resource: docker-vm       # jobs that share the Docker VM take turns
    ephemeral: [help, status] # read-only targets run at once
```

Then enqueue each step and watch it run:

```bash
skram run postcard build -f      # build the image
skram run postcard stack-up -f   # start the stack, wait until the app answers
skram run postcard e2e -f        # run the Playwright specs against it
skram run postcard stack-down -f # remove the containers and volumes
```

Open <http://localhost:8780>.

## Run it without skram

```bash
./ops.sh stack-up
./ops.sh e2e
./ops.sh stack-down
```

Set `POSTCARD_PORT` to use a port other than 8780. `./ops.sh help` lists every command.

| Command | What it does |
|---|---|
| `build` | Builds the app image |
| `stack-up` | Starts the stack and waits until the app answers |
| `stack-down` | Stops the stack and removes its containers and volumes |
| `test` | Runs the unit tests |
| `e2e` | Runs the Playwright specs against the running stack; installs Chromium if it is missing |
| `status` | Shows what the stack is running |

## Develop

```bash
pnpm install
pnpm dev     # http://localhost:4321
pnpm test    # unit tests
```

The app is [Astro](https://astro.build) with the Node adapter. The seed data is one typed file, `src/data/destinations.ts`, so every run shows the same screens.

## Photos

The photos are from Unsplash, resized for this repo. [CREDITS.md](CREDITS.md) names each photographer and links the source.

## Licence

Apache-2.0. See [LICENSE](LICENSE).
