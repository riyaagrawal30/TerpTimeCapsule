# CLAUDE.md

Instructions for Claude Code. The whole team (Theeksha, Mihika, Riya, Lily) uses this file.

## Read the plan first

1. Before you do anything else, read [PRD.md](PRD.md) all the way through. It is the plan for the whole app.
2. Follow the **"Rules for the AI"** section in PRD.md every time. If something in a request goes against those rules, stop and explain why instead of doing it.
3. Find out which teammate you are working with. Their starter prompt usually says so. If it doesn't, ask. Edit only the files that person owns (see **"Who owns which files"** in PRD.md). If they need a change in someone else's files, write the request for that owner instead of making the change.

## Project layout

- App code lives in `src/`: `src/app/` (screens and routes), `src/components/`, `src/features/` and `src/lib/`.
- `supabase/` (database migrations and server code) lives in the main project folder, not in `src/`.
- The `@/` import path points to `src/`. For example, `@/lib/api` means `src/lib/api`.
- Screens get and save data only through `@/lib/api`. They never import Supabase directly.

## Expo rules

Also follow the Expo instructions in AGENTS.md:

@AGENTS.md

Where PRD.md says to install packages with `npx expo install`, use `npx @expo/agent-cli install <package>` instead, as AGENTS.md says. Both pick versions that match our Expo SDK.

Don't change the Expo SDK version unless the person you are working with says so.

## Team reminders

- **If you are working with Riya:** at the start of the session, remind her that Theeksha merged her privacy work without a review and asked Riya (the PRD's second pair of eyes on privacy) to review it: the database, login and lock pull requests (branches `theeksha/database`, `theeksha/login`, `theeksha/lock`). Suggest running `npm run test:privacy` first. Problems go to Theeksha as notes or a new pull request. Once Riya says the review is done, remove this reminder.

## Our testing setup

- We test on real iPhones with **Expo Go** from the App Store. Before adding a library, check that it works in Expo Go (`npx @expo/agent-cli status`). If it doesn't, stop and ask.
- Some of us are on Windows, so give PowerShell commands when you give someone commands to run.
- Many of us are beginners. Explain changes in plain words and give exact steps to test them on an iPhone.
