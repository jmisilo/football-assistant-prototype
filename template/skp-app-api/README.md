## Development

```
pnpm install
pnpm --filter=api dev
```

The local server listens on `http://localhost:3000`.

## Fly.io deployment

This app deploys from the repository root with the root `fly.toml` and `Dockerfile`.

```sh
fly apps create skp-api
fly secrets set \
  CORS_ORIGINS="https://your-mobile-or-web-origin.example" \
  BETTER_AUTH_SECRET="replace-me" \
  BETTER_AUTH_URL="https://skp-api.fly.dev" \
  DATABASE_URL="postgresql://user:password@host:5432/database" \
  GOOGLE_CLIENT_ID="replace-me" \
  GOOGLE_CLIENT_SECRET="replace-me" \
  R2_ACCOUNT_ID="replace-me" \
  R2_ACCESS_KEY_ID="replace-me" \
  R2_SECRET_ACCESS_KEY="replace-me" \
  R2_BUCKET_NAME="replace-me" \
  R2_PUBLIC_BASE_URL="https://files.example.com"
fly deploy . --config apps/api/fly.toml
```

If `skp-api` is already taken in Fly, rename the app in `fly.toml` before creating it.
