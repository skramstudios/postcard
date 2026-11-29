// The stack's URL; ops.sh e2e sets POSTCARD_URL from POSTCARD_PORT.
export const baseURL = process.env.POSTCARD_URL ?? `http://localhost:${process.env.POSTCARD_PORT ?? 8780}`;
