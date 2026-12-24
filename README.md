# Capsule (placeholder name)

An iPhone app where UMD students save small moments all semester in a private capsule that stays locked until finals end. The full plan is in [PRD.md](PRD.md). Read it before you start.

Team: Theeksha (data and privacy), Mihika (capture), Riya (friends and reminders), Lily (recap and design).

## One-time setup

You need:

- **Node.js** (the LTS version) from [nodejs.org](https://nodejs.org)
- **Git** from [git-scm.com](https://git-scm.com). On Windows this also installs Git Bash.
- **VS Code** (or another editor)
- **Expo Go** on your iPhone, from the App Store
- Access to the GitHub repository. Ask Riya, who owns it, to add you.

Then open a terminal (PowerShell on Windows, Terminal on Mac) and run:

```bash
git clone https://github.com/riyaagrawal30/TerpTimeCapsule.git
cd TerpTimeCapsule
npm install
```

### Login settings (.env.local)

To use real login, create a file named `.env.local` in the main project folder with the two values Theeksha sends you:

```
EXPO_PUBLIC_SUPABASE_URL=https://....supabase.co
EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

These are public values, safe to have in the app. `.env.local` is never committed. Never put a key starting with `sb_secret_` (or any `service_role` key) in this file or anywhere in the project. Restart `npx expo start` after creating or changing the file.

Without this file the app opens straight to the tabs and uses practice data. With it, the app asks you to sign in first. To go back to practice mode, delete the file and restart.

**Until email codes work**, sign in with a **test account**: on the sign-in screen tap "Test account? Sign in with a password". Theeksha sends you the passwords privately (never put them in the project or on GitHub).

| Test account | What's in it |
| --- | --- |
| `test.big@example.com` | 100 entries |
| `test.small@example.com` | 3 entries |
| `test.empty@example.com` | nothing |
| `apple-review@example.com` | 25 entries (Apple's reviewers use this one) |

Each one has a locked capsule (6 entries in it) and an already-revealed capsule, and they're all friends with each other. In Settings, "Skip to reveal" switches between the two. Test accounts share one database, so anything you add is seen by teammates using the same account.

## Run the app on your iPhone

1. Connect your computer and iPhone to the **same Wi-Fi network**.
2. In the project folder, run:

   ```bash
   npx expo start
   ```

3. A QR code appears in the terminal. Open the iPhone **Camera** app, point it at the code and tap the banner. The app opens in Expo Go.
4. When you save a file, the app reloads on your phone by itself. To reload by hand, press `r` in the terminal. To stop the server, press `Ctrl+C`.

If the phone can't connect (common on campus or school Wi-Fi), stop the server and run `npx expo start --tunnel` instead.

## Every time you start working

```bash
git checkout main
git pull
git checkout -b yourname/short-task-name
npm install
```

Run `npm install` again after a pull in case someone added a library.

When your task works, push your branch and open a pull request on GitHub. A different teammate tests it on their phone before it is merged. See "Working together" in PRD.md.

## Where things go

| Folder | What goes there | Owner |
| --- | --- | --- |
| `src/app/` | Screens. Every file here is a screen (Expo Router). | See PRD.md |
| `src/components/ui/` | Shared colors, fonts and buttons | Lily |
| `src/features/capture/` | Photos, videos, voice notes, text, place tags, bad day button | Mihika |
| `src/features/friends/`, `src/features/reminders/` | Friends, invites, weekly drop, check-in, countdown | Riya |
| `src/features/recap/` | Filling capsule, recap, comparisons, share card | Lily |
| `src/lib/api/`, `src/lib/types.ts` | Shared data functions. Screens get all data from here. | Theeksha |
| `src/lib/config.ts` | App name and time zone | Theeksha |
| `supabase/` | Database migrations and server code | Theeksha |

The full ownership table is in PRD.md under "Who owns which files". Edit only your own files. If you need a change somewhere else, ask the owner.

## Using Claude Code

[CLAUDE.md](CLAUDE.md) tells Claude to read PRD.md and follow its "Rules for the AI". Start each session with your starter prompt from PRD.md ("Build guide for AI").

## Important

- **Never** commit secrets: no Supabase service-role key, no passwords. The app uses only the public Supabase key.
- **Don't run** `npm run reset-project`. It moves the starter screens and would break the shared project.
- Don't change the Expo SDK version without agreeing as a team.
