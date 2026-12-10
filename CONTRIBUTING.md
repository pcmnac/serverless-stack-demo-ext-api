# Contributing

## Setup

Requires Node.js >= 22 and npm (version pinned in `package.json`). Install with `npm ci`. No AWS account is needed for the checks.

## Check before a PR

```sh
npm run check
```

Runs ESLint, Prettier (check only), Vitest and `osls package` for the three services, all offline. CI runs the same plus
`npm audit`. Use `npm run format` to fix formatting. Do not run the `deploy:*` scripts as part of a contribution.

## Flow

1. Branch from an up-to-date `main`.
2. Make the change, with tests (`services/*/tests/`, `tests/`) when behavior changes.
3. Open a pull request to `main`. Do not push to `main` directly.

## Commits

Short, imperative messages; the history uses prefixes such as `feat:`, `chore:`, `docs:`, `ci:`. Dependabot uses `⬆️`.

## Dependencies

- Exact versions only: no `^`, `~` or `*`. `.npmrc` enforces `save-exact`.
- Install scripts are disabled (`ignore-scripts=true`).
- Keep `package-lock.json` in sync and keep npm as the package manager.
- GitHub Actions stay pinned by SHA.
- Never commit secrets, `.env` files, or real AWS identifiers.

## Security

Report vulnerabilities privately as described in [SECURITY.md](./SECURITY.md), not in public issues.
