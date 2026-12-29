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

## Test accounts (step 8)

- The four test emails (`apple-review@`, `test.big@`, `test.small@`, `test.empty@example.com`) are in `approved_test_emails`. To create one: Supabase dashboard → Authentication → Users → **Add user** → **Create new user**, type the email and a strong password, keep **Auto Confirm User** on. Passwords are shared privately, never in the repo.
- When a test account is created, `private.seed_test_account` fills it with fake data (sized by its email) in two test semesters, "Test: locked capsule" and "Test: revealed capsule", and makes it friends with the other test accounts.
- "Skip to reveal" (`set_test_capsule`) only switches which test semester a test account sees. The lock itself is never skipped: the revealed semester's reveal date has really passed. Real accounts can't call it and never see test semesters.
- To reset a test account: delete the user in the dashboard (its data goes with it), then create it again.

## Login emails (step 5)

- Login codes are sent by Resend from `login@mail.capshell.app` (name "CapShell"), through Supabase's custom SMTP (host `smtp.resend.com`, port 465, user `resend`). The password is a Resend sending-only API key: it lives only in Supabase and in Theeksha's ignored `.env.resend.local`, never in the repo.
- The DNS records for `mail.capshell.app` (DKIM, SPF, DMARC) are at name.com.
- Both the "Magic link" and "Confirm sign up" emails use `supabase/templates/login-code.html`, which shows the 6-digit code (`{{ .Token }}`). Codes are 6 digits, last 1 hour, and one can be requested per minute; up to 30 login emails an hour. Resend's free plan allows 100 emails a day.
- These settings were pushed with an email-only config (`supabase config push --workdir <folder>`), so the main `config.jsonc` (local development values) was never pushed to the live project. Don't run `supabase config push` from the main folder: it would turn off email confirmation and change other live settings.
