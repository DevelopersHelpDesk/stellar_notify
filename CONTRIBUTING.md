# Contributing to stellar-notify

Thank you for your interest in contributing! stellar-notify is an open-source, community-maintained project.

## Development setup

```bash
git clone https://github.com/stellar-notify/stellar-notify.git
cd stellar-notify
npm install
cp .env.example .env
# Edit .env — set ADMIN_PASSWORD, STELLAR_NETWORK=testnet
npm start

# In a second terminal:
cd dashboard
npm install
npm run dev
```

## Workflow

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/your-feature`
3. Write your code and tests
4. Run `npm test` and `npm run lint`
5. Open a pull request targeting `main`

## Code style

- ES modules (CommonJS for the engine, TypeScript for the dashboard)
- Async/await over callbacks
- Keep functions small and single-purpose
- Add a test for any new channel or stream type

## Reporting issues

Use the GitHub issue templates. Include:
- Your `STELLAR_NETWORK` setting
- Node.js and npm versions
- Relevant log output (remove sensitive data)

## Roadmap

See the [open issues](https://github.com/stellar-notify/stellar-notify/issues) for planned work.
