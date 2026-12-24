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
