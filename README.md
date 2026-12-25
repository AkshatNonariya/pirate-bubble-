# Pirate: Bubble Shooter

A celestial pirate-themed browser game prototype with bubble physics, level progression, lives, upgrades, local saves, and optional Firebase score storage.

## Run locally

Requires Node.js 22+ and npm.

```sh
npm ci
npm run dev
```

Open the Vite development URL printed in the terminal.

## Verify quality

```sh
python3 scripts/secret_guard.py
npm run lint
npm run build
npm audit --package-lock-only --audit-level=high
```

The core game does not require a Gemini API key. Firebase client configuration can be provided for the optional score service. Its browser API key is not an administrative credential; restrict it to the required Firebase APIs.

## Security and deployment

- Keep secret AI or payment keys out of client-side Vite definitions and Git.
- Apply the checked-in Firestore rules to the intended Firebase database and test them with the emulator before production deployment.
- Player identities and accepted fields are validated by the leaderboard rules. Browser-submitted scores are not a trusted anti-cheat system; production leaderboards should use authoritative server-side scoring, App Check, and appropriate rate limits.
- The source archive is a historical snapshot and is not the current deployable version.

[Original AI Studio project](https://ai.studio/apps/6e675fe1-c818-4707-8c77-8816819fff9e)
