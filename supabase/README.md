# supabase

Owner: Theeksha. Database migrations and server code (Edge Functions) go here. Only Theeksha changes the database, using migration files. Never put a secret, a service-role key or the database password in this repository.

- `migrations/`: every change to the database, in order. Never edit a migration that has already been pushed; add a new one instead.
- `config.jsonc`: settings for the Supabase command-line tool.

## Commands (Theeksha)

Run these in the main project folder. The first two are needed only once per computer.

```powershell
npx supabase@latest login                                # opens the browser to sign in
npx supabase@latest link --project-ref YOUR_PROJECT_REF  # asks for the database password
```

Your project ref is the 20 lowercase letters in your Supabase dashboard address (`supabase.com/dashboard/project/<ref>`), also shown under Project Settings → General → Project ID.

To create a new migration and send migrations to the real database:

```powershell
npx supabase@latest migration new short_name_of_change
npx supabase@latest db push --remote --dry-run           # shows what would run, changes nothing
npx supabase@latest db push --remote                     # applies it
```

`--remote` matters: without it the command targets a database on your own computer.

## Server functions (Edge Functions)

- `functions/delete-entry`: deletes one of the caller's entries and its file.
- `functions/delete-account`: deletes the caller's files, then their account (the database removes everything else).

They need admin rights because locked files can't be read or deleted from the app. Deploy after changing them:

```powershell
npx supabase@latest functions deploy --use-api
```

## Privacy tests

```powershell
npm run test:privacy
```

Runs every migration on a throwaway database in memory (nothing touches the real project) and checks, with three pretend people, that nobody can read locked entries, files, predictions or check-ins, that friends only see what was shared after the reveal, and that blocking cuts access both ways. Run it after every database change; all checks must pass.

## Login rules (step 4)

- Only `@umd.edu` and `@terpmail.umd.edu` addresses can create an account. The database enforces this itself, and the "Before User Created" Auth hook (`public.hook_before_user_created`) shows the friendly message.
- **Test accounts:** to let a non-UMD address join (for example Apple's reviewers), add it to the `approved_test_emails` table first, in lowercase, with a note saying who it is for. Those accounts are marked `is_test`.
- Every new account gets a row in `profiles` with a 6-character friend code.
