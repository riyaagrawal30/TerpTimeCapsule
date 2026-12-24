# src/lib/api

Owner: Theeksha. Every screen gets and saves data only through the shared functions here. Screens never talk to Supabase directly.

## How to use

```ts
import { getCurrentCapsule, addEntry } from '@/lib/api';
import type { CurrentCapsule } from '@/lib/types';
```

- Every function is `async`. Show your **loading** state while you wait.
- Every function can throw an `Error`. Its `message` is written so you can show it to the user. Use `try/catch` and show your **error** state.
- The full list of functions is in `index.ts`, with a comment on each one. The data shapes are in `src/lib/types.ts`.

## Login (real)

`sendLoginCode(email)`, `verifyLoginCode(email, code)`, `signOut()` and the `useSession()` hook talk to the real Supabase project. They need `.env.local` (see the main README). Without it, `useSession()` reports `notSetUp`, the app skips the sign-in screen and runs on practice data, and the other login functions throw an error that says login isn't set up.

## Real data and practice data

Every shared function has two versions with the same name, inputs and outputs. `index.ts` picks one:

- **Real** (`real-api.ts`) on phones with `.env.local`: the Supabase database, with every privacy rule enforced on the server.
- **Practice** (`practice-api.ts` and `practice-data.ts`) on every other phone: fake data that acts like the real thing (short delay, errors for bad input, the lock on). Changes last until the app reloads.

Your screens don't need to know which one is running. Build against practice data now; real data appears once you add `.env.local` and log in.

Media links in recaps (`mediaUrl`) expire after a few minutes. Call `getRecap` again instead of saving links.

### Seeing the revealed side (recap, comparisons, share card)

1. In the main project folder, create a file named `.env.local` containing:

   ```
   EXPO_PUBLIC_PRACTICE_REVEALED=true
   ```

2. Restart `npx expo start --tunnel`, then reload the app.

`.env.local` is never committed. Delete the file to go back to the locked capsule. This switch only affects practice data. The real lock depends only on the server's `reveal_at`.

## Need a change?

Don't edit these files. Ask Theeksha for a new field or function.
