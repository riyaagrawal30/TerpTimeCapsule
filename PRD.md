# CapShell PRD

Updated Dec 28, 2026. Team: Theeksha, Mihika, Riya, Lily

## Summary

CapShell is an iPhone app where UMD students save small moments all semester in a private capsule that stays locked until finals end. On reveal day it opens as a recap, and friends can watch each other’s.

The idea grew out of Terp Time Capsule, our Hacktoberfest project. This version drops Solana and the wait until graduation.

**Decided**

- The name is CapShell: capsule + shell
- Build over winter break, run a small free pilot in spring, polish in summer, launch in fall 2027
- No Apple account or other paid services until summer
- UMD only at first; other schools only if it succeeds
- iPhone first
- Each person has their own capsule, not one shared group capsule
- Photos, videos and voice notes
- A weekly drop: one prompt a week, starting when the semester starts
- Friends added from contacts and connected through the app all semester
- Wrapped-style recaps at the end, with side-by-side comparisons between friends
- The features marked **Decided** in the version 1 table

Everything marked **Proposed** below is a suggestion the team still needs to agree on.

## Problem and goals

College memories end up scattered across camera rolls and chats, and few people look back at a semester as a whole. We believe this but haven’t tested it yet, so 5–10 student interviews come first.

Letter-to-your-future-self apps already exist, including FutureMe. Ours is built around the college semester, weekly prompts and friends’ recaps.

**Goals**

1. Get real UMD students using it for a full semester.
2. Build a strong resume project with usage numbers behind it.

**Success measures (Proposed)**

| Measure | Target for the first semester |
| --- | --- |
| Students who sign up and add something | 50 |
| Still adding something in week 6 | 40% |
| Open their recap within a week of the reveal | 70% |
| Add at least one friend | 50% |

These targets are starting guesses. Adjust them after the pilot.

## How it works

1. **Join.** Sign up with a UMD email and start a capsule for the semester.
2. **Predict.** Answer a few first-week questions, such as your GPA or the class you’ll hate.
3. **Add friends.** Pick someone from contacts. Messages opens with an invite already written, and you press send.
4. **Capture.** Answer the weekly drop with a photo, short video, voice note or text, then fill in the quick check-in. Add extra moments any time, or press the bad day button for a quick voice note.
5. **Wait.** Everything stays locked while your capsule visibly fills up. You can see how full friends’ capsules are and watch the shared countdown.
6. **Reveal.** After finals, everyone’s recap unlocks at the same time.
7. **Share.** Choose what friends can see, watch theirs, compare semesters side by side, and post a recap card. Every capsule is saved for your four-year shelf.

## Version 1 features

Everything in version 1 is built over winter break, in two steps. The first makes the app usable; the second adds the rest.

- **Rough version:** working by December 27
- **Full version:** working by January 3

### Keep it simple

The app should feel simple but still engaging. Using it takes about a minute a week: answer the weekly drop, fill in the check-in, done.

**Proposed rules**

- **Three screens during the semester:** Home (capsule, weekly drop, countdown), Add, and Friends.
- **One notification a week.** The check-in appears right after the weekly drop instead of sending its own.
- **Features appear when they matter.** Predictions show only in week 1; the recap, comparisons and share card show only on reveal day.
- **One in, one out.** Adding a feature to version 1 means removing another.

| Feature | What it must do | Step | Status |
| --- | --- | --- | --- |
| UMD login | Only verified UMD emails can join, plus a test login for Apple’s reviewers | Rough | Proposed |
| Capture | Add a photo, video, voice note or text in about 10 seconds; videos capped at 15 seconds | Rough | Media types decided, cap proposed |
| Lock | Nobody, including the owner, can view entries before the reveal | Rough | Proposed |
| Place tags | Optionally pick a campus place for an entry | Full | Proposed |
| Weekly drop | One push notification a week with a specific prompt | Full | Decided |
| Bad day button | Record a quick voice note in one tap; never shared unless the owner chooses to | Full | Button decided, privacy rule proposed |
| First-week predictions | Save guesses in week 1 and show how they turned out in the recap | Full | Decided |
| Friends | Choose a contact and open Messages with a ready-to-send invite holding a download link and a short friend code; entering the code sends a friend request the inviter confirms | Full | Contacts and Messages invites decided, friend code proposed |
| Song of the week | Save a song title and artist each week; the recap lists your soundtrack | Reach goal | Decided: only if there is time |
| Weekly check-in | One optional screen with five tap counters that feed the comparisons | Full | Proposed |
| Capsule that fills up | Six simple images, empty to full, that change as you add things; friends can see how full it is | Full | Decided, simple version proposed |
| Shared countdown | Everyone sees the same countdown to reveal day | Full | Decided |
| Wrapped-style recap | Swipeable story of your semester with stats | Full | Decided |
| Friends’ recaps | View what each friend chose to share | Full | Decided |
| Side-by-side comparisons | Compare your semester with a friend’s on five check-in stats plus memories by place | Full | Decided |
| Shareable card | Save an image sized for Instagram stories | Full | Decided |
| Four-year shelf | Save every capsule now; the shelf screen arrives when people have a second one in fall | After version 1 | Decided, timing proposed |
| Delete and report | Delete an entry or whole account; report or block someone | Full | Proposed |
| Skip to reveal | Test accounts only: open a second capsule, already past its reveal date and filled with fake data | Full | Proposed |

### Side-by-side comparisons

On reveal day, two friends can put their semesters next to each other. A stat appears only when both people agree to share it.

| Stat | Where the number comes from | Shared by default |
| --- | --- | --- |
| Classes skipped | Weekly check-in | No |
| Nights gone out | Weekly check-in | No |
| Nights I should’ve stayed home | Weekly check-in | No |
| All-nighters | Weekly check-in | No |
| Times DoorDashed | Weekly check-in | No |
| Memories at a campus place, such as McKeldin | Place tags, counted by the app | Yes |

The stats are decided; the sharing defaults are proposed. Place tags and the weekly check-in must work at launch, because the comparisons need data from the whole semester.

**Weekly check-in:** one screen with a plus and minus counter for each of the five stats, all starting at zero. It should take about 10 seconds, and anyone can skip a week or a single stat. A skipped answer is left out, not counted as zero.

### How friends stay connected

Before the reveal, friends see each other’s filling capsules and share one countdown. Afterward, they watch recaps and compare semesters. There is still no public feed.

**Example prompts**

- Show your desk right now.
- Record the sound of your dining hall.
- Record 10 seconds of your walk to class.
- First snow on McKeldin Mall.

## Later and out of scope

**Later, if people keep using it**

- Android version
- Blurry peeks at friends’ entries
- Weekly streaks that allow a miss
- Then-and-now videos: first week next to finals week
- Machine learning that picks recap highlights
- Showing which contacts already use the app
- Playing songs inside the app
- Other schools
- Four-year shelf screen

**Not in version 1**

- Public feeds, likes, comments and filters
- Solana, NFTs or crypto wallets
- Shared group capsules
- Campus map
- Notes for friends

## Privacy and safety

People will trust us with personal photos and voice notes, so these are requirements for launch, not extras. All are proposed.

- Entries are private by default; the owner picks what friends see before a recap is shared.
- The lock is enforced on the server, not just hidden in the app.
- We never upload or store a person’s contact list.
- Users can delete any entry right after adding it, without viewing the rest of the capsule.
- Deleting an account removes its media.
- Every shared recap has report and block options.
- The app has a plain-language privacy policy before anyone outside the team joins.

**Rules for the new features**

- Place tags are chosen by the user for each entry. The app never tracks location in the background, and friends can’t see places before the reveal.
- Bad day notes stay out of shared recaps, comparisons and cards unless the owner adds them.
- Check-in stats are off by default in comparisons, and predictions such as GPA are never compared.

## Tech and costs

The spring pilot costs nothing, and going through the first fall semester should cost about $250, before any AI coding subscription. The setup is Expo for the app and Supabase for logins, data and media. The same Expo code makes the iPhone app, the pilot web app and a later Android version.

| Item | Cost | When to pay | Through December 2027 |
| --- | --- | --- | --- |
| [Expo](https://expo.dev/pricing) free plan, including web hosting | $0 | Never, on the free plan | $0 |
| capshell.app | Free first year with the GitHub student pack, then $26.99 | December 2027 | $27 |
| [Apple developer account](https://developer.apple.com/programs/) | $99 a year | June | $99 |
| [Supabase](https://supabase.com/pricing) | Free during the pilot, then $25 a month | August | $125 (August–December) |
| **Total** |  |  | **$251** |

Android later adds a one-time $25 Google Play fee. The domain is needed so login codes can be emailed to students.

**Storage is the cost to watch.** At about 15 MB per person each week, 100 users would reach roughly 22 GB in a semester. Supabase’s free plan includes 1 GB of files and the paid plan 100 GB, so compress videos before upload. With video off, the pilot should fit in the free 1 GB. Free projects pause after a week without activity.

From summer, betas go out through TestFlight, Apple’s testing app, which allows up to 10,000 outside testers through a public link.

## Timeline and plan

The app is built over winter break and launches at the start of fall 2027, when students are most likely to try something new. In between, 10–20 friends test it for free as a web app, so the launch is based on how people really use it.

Exact fall dates will follow UMD’s 2027–28 calendar. The first big reveal comes right after December finals.

### Who does what

Each person owns one part of the app from start to finish. Student chats (2–3 each), phone testing and getting sign-ups are shared by everyone.

| Person | Part | Owns |
| --- | --- | --- |
| **Theeksha** | Data and privacy | Project setup, database, UMD login, lock, sharing rules, delete, report and block, test accounts |
| **Mihika** | Capture | Photos, videos, voice notes, text, place tags, bad day button, first-week predictions |
| **Riya** | Friends and reminders | Messages invites, friend codes, weekly drop, check-in, countdown |
| **Lily** | Recap and design | Look and feel, Home screen, filling capsule, recap, comparisons, share card |

Theeksha goes first, because everyone else builds on the shared project. Riya is the second pair of eyes on privacy.

### December 22–27: setup and rough version

- [ ] Everyone: pick the vibe
- [ ] Everyone: talk to 2–3 students each
- [ ] Theeksha: claim capshell.app through the GitHub student pack
- [ ] Theeksha: set up the shared project, database and practice data
- [ ] Theeksha: get UMD login and the lock working
- [ ] Mihika: save a photo, video, voice note and text entry
- [ ] Riya: build the friends screen with practice data and write the first five weekly prompts
- [ ] Lily: set the colors, fonts and shared buttons, then design Home

**Done when:** all four phones can log in and save an entry that nobody can open.

### December 28–January 3: every feature

- [ ] Theeksha: sharing rules, delete, report and block
- [ ] Theeksha: test accounts with one locked capsule and one revealed capsule full of fake data
- [ ] Mihika: place tags, bad day button and predictions
- [ ] Riya: Messages invites with friend codes, weekly drop, check-in and countdown
- [ ] Lily: filling capsule, recap, comparisons and share card

**Done when:** a test account can go from sign-up to a finished recap and comparison.

### January 4–10: fix bugs and test privacy

- [ ] Theeksha: write the privacy policy; Riya reviews it
- [ ] Everyone: try to open another person’s locked entries; Theeksha fixes every way in
- [ ] Everyone: test on a slow connection, with notifications off and with permissions denied
- [ ] Everyone: use the app daily with one-week capsules

**Checkpoint, January 10:** if uploads, the lock or invites still break, skip song of the week, then cut the share card and the filling capsule, in that order. Never cut privacy testing.

### January 11–26: get the free pilot ready

- [ ] Theeksha: publish the web version and connect capshell.app to a free email service for login codes
- [ ] Mihika: check photos, voice notes and text in Safari on an iPhone; turn video off for the pilot
- [ ] Riya: hide contacts and phone notifications on the web; add a Copy invite button
- [ ] Lily: check every screen in Safari, including the recap
- [ ] Everyone: invite 10–20 friends
- [ ] Everyone: write down what is done, what is broken and how to run the app

**Done when:** a friend can join from a link on their iPhone, add a memory and get their login code, and no privacy bugs are open.

### February–April: small free pilot

Friends use CapShell in their phone’s browser, so nobody needs the App Store and the team pays nothing. Each capsule lasts one month, which gives three reveals to learn from.

- [ ] Text the weekly drop to a group chat, because the web version can’t schedule reminders
- [ ] Rotate one person each week to check for bugs and look at activity
- [ ] Fix only bugs; save new ideas for summer
- [ ] After each reveal, ask what people liked, skipped and found confusing
- [ ] Take a break during finals in May

**What the pilot can’t test:** the contact picker, phone notifications and video. Test those on the team’s own phones with Expo Go, and again in summer.

**Done when:** at least half of the pilot group still adds something in week 6, and most open their recap.

### June–August: polish and market

- [ ] Choose who holds the Apple account and enroll in early June, since approval can take weeks
- [ ] Update Expo and test on the newest iPhone software
- [ ] Fix the biggest problems from the pilot
- [ ] Turn video, contacts and notifications back on, then test through TestFlight
- [ ] Submit to the App Store by late July
- [ ] Move Supabase to the paid plan before launch
- [ ] Start an Instagram account and post the build and pilot stories
- [ ] Plan launch week around move-in, dorm floors, clubs and first-year students

### Fall 2027: launch and reveal

- [ ] Launch in the first week of classes
- [ ] One person on call for bugs each week
- [ ] Check sign-ups and weekly activity against the success measures
- [ ] Renew capshell.app before it expires in late December, or login emails could stop
- [ ] Rehearse the reveal on test accounts before finals
- [ ] Reveal day, right after December finals

### Apple steps (summer)

| Step | Usual wait | Plan for |
| --- | --- | --- |
| Developer account approval | 1–2 days | 1–2 weeks |
| First beta review | 1–2 days | About a week |

While waiting, the team can keep building and testing most of the app on its own phones. Teammates added as internal testers can usually install builds without the review. The weekly drop is scheduled on each phone, so it can be tested without the paid account.

**Biggest risks**

| Risk | Plan |
| --- | --- |
| The core still breaks on January 10 | Follow the cut order at the January 10 checkpoint and keep the pilot dates |
| People stop adding things after a few weeks | Specific prompts, a one-minute weekly routine, friends’ filling capsules |
| Few friends join | Launch through dorm floors and clubs, so groups start together |
| Video fills storage | 15-second cap and compression |
| Private media leaks or a friend misuses it | Test sharing rules before launch; report and block tools |
| Version 1 is too big for the team | Follow the keep-it-simple rules; add no new features after this week |
| Apple approval or review runs late | Enroll in early June, submit by late July, and test as internal testers meanwhile |
| The project stalls during spring | Keep the pilot going, check in weekly, and write handoff notes before classes start |

## Build guide for AI

Give this whole document to your AI coding tool along with your starter prompt below. The best place for it is a file named `PRD.md` in the shared project, so everyone’s AI reads the same plan.

### Starter prompts

Paste yours into your AI tool, one person each.

**Theeksha**

```text
Read PRD.md fully. I am Theeksha and I own Data and privacy. I am a beginner. Follow "Rules for the AI" and build only the steps under "Theeksha: data and privacy", in order. Start with step 1. Tell me each thing I must do by hand, such as making an account. After each step, stop and tell me how to test it.
```

**Mihika**

```text
Read PRD.md fully. I am Mihika and I own Capture. I am a beginner. Follow "Rules for the AI" and build only the steps under "Mihika: capture", in order. Start with step 1. If the real database function is not ready, use the practice data. After each step, stop and tell me how to test it on my iPhone.
```

**Riya**

```text
Read PRD.md fully. I am Riya and I own Friends and reminders. I am a beginner. Follow "Rules for the AI" and build only the steps under "Riya: friends and reminders", in order. Start with step 1. If the real database function is not ready, use the practice data. After each step, stop and tell me how to test it on my iPhone.
```

**Lily**

```text
Read PRD.md fully. I am Lily and I own Recap and design. I am a beginner. Follow "Rules for the AI" and build only the steps under "Lily: recap and design", in order. Start with step 1. If the real database function is not ready, use the practice data. After each step, stop and tell me how to test it on my iPhone.
```

### Rules for the AI

1. Build only version 1 features from this document. Do not add features, even small ones.
2. Work one step at a time. Stop after each step, explain in plain words what changed, and give exact steps to test it.
3. Edit only the files your person owns. If you need a change elsewhere, write the request for the owner instead.
4. Get and save data only through `src/lib/api`. Screens never talk to Supabase directly.
5. Use the colors, fonts and buttons in `src/components/ui`. Do not invent new styles.
6. Check the current Expo and Supabase docs before using a library. Install Expo libraries with `npx expo install`.
7. Never put a secret or service-role key in the app or on GitHub. The app uses only the public Supabase key.
8. Never weaken a privacy rule to fix an error. Stop and explain the problem.
9. Every screen needs loading, empty, error and no-permission states.
10. Ask before deleting files, changing the database structure or adding a paid service. Treat anything marked Proposed as the plan unless the team has changed it. Keep the web version working for the pilot: if a feature can’t run in a browser, hide it there instead of letting it crash.

### Shared setup

| Topic | Choice |
| --- | --- |
| App | Expo with React Native, TypeScript and Expo Router |
| Backend | Supabase: login, database, private file storage, Edge Functions |
| Testing | Expo Go on the team’s iPhones while building, a web link for the spring pilot, TestFlight from summer |
| Code sharing | One private GitHub repository |
| App name | CapShell, stored in one config file |
| Time zone | America/New_York for weeks and the reveal |

**Working together**

- Each task gets its own branch, named like `mihika/voice-notes`.
- Open a pull request when it works. A different teammate tests it on their phone before it is merged.
- Pull the latest `main` every time you start working.
- Only Theeksha changes the database, using migration files.

### Who owns which files

In the project, `app`, `components`, `features` and `lib` sit inside the `src/` folder. `supabase/` stays in the main folder.

| Files | Owner |
| --- | --- |
| `supabase/`, `src/lib/api/`, `src/lib/types.ts`, `src/lib/config.ts`, `src/lib/confirm.ts`, `src/app/_layout.tsx`, `src/app/(auth)/`, `src/app/settings.tsx` | Theeksha |
| `src/app/(tabs)/add.tsx`, `src/app/predictions.tsx`, `src/features/capture/` | Mihika |
| `src/app/(tabs)/friends.tsx`, `src/app/checkin.tsx`, `src/features/friends/`, `src/features/reminders/` | Riya |
| `src/app/(tabs)/index.tsx`, `src/app/(tabs)/_layout.tsx`, `src/components/app-tabs.tsx`, `src/components/app-tabs.web.tsx`, `src/app/reveal/`, `src/components/ui/`, `src/features/recap/` | Lily |

Riya builds the countdown and weekly drop card in `src/features/reminders/`. Lily places them on Home.

**Notes from setup (Theeksha):**

- `src/app/_layout.tsx` holds the login gate. It shows the sign-in screen until someone logs in, but only on phones with the login settings in `.env.local`. Without them, the app opens straight to the tabs with practice data.
- The Expo template's Home and Explore screens are already in `src/app/(tabs)/` (unchanged). Lily builds Home in `src/app/(tabs)/index.tsx`, which already exists, so edit it instead of creating it. Explore is template filler; Lily can remove it when Home is ready.
- Settings is at `src/app/settings.tsx` (route `/settings`). For now the template Explore tab has a temporary "Settings" link. Lily: add a settings button on Home (for example `<Link href="/settings">`), then the Explore tab can go.
- The tab bar's tabs are listed in `src/components/app-tabs.tsx` for phones and `src/components/app-tabs.web.tsx` for the web. Mihika and Riya ask Lily to add their `add` and `friends` tabs to both files when their screens exist, because a tab only shows once it is listed there.
- For "Are you sure?" questions and short messages, use `confirmAction` and `showMessage` from `@/lib/confirm` instead of `Alert.alert`. Alert does nothing in a browser, so it would break the web pilot.
- Test accounts sign in with a password (see `README.md`). They can switch between a locked and a revealed capsule in Settings.

### Data the app stores

| Table | Main fields |
| --- | --- |
| `profiles` | id, display_name, friend_code (unique), is_test |
| `semesters` | id, name, starts_on, reveal_at, is_test |
| `capsules` | id, user_id, semester_id |
| `entries` | id, capsule_id, user_id, type (photo, video, voice, text), text, media_path, place_id, prompt_id, is_bad_day, shared (starts false), created_at |
| `places` | id, name |
| `prompts` | id, semester_id, week_number, text |
| `predictions` | id, user_id, semester_id, question, answer, came_true |
| `checkins` | user_id, semester_id, week_number, classes_skipped, nights_out, nights_regretted, all_nighters, doordashes (each may be blank) |
| `friendships` | requester_id, addressee_id, status (pending, accepted) |
| `stat_shares` | user_id, semester_id, stat, shared (starts false, except memories by place) |
| `blocks`, `reports` | who, about whom, reason, created_at |

A pilot capsule is just a semester that lasts one month. The reveal always depends on `reveal_at`, so no special code can skip the lock.

### Shared functions

Theeksha creates these in `src/lib/api` first, returning practice data. The other three can then build right away, and nothing changes for them when the real versions arrive.

| Function | What it does | Used by |
| --- | --- | --- |
| `getCurrentCapsule()` | Semester, week number, reveal time, whether it is revealed | Everyone |
| `addEntry(entry)` | Uploads media and saves an entry; returns only its id | Mihika |
| `deleteEntry(id)` | Deletes an entry and its file | Mihika |
| `getPlaces()` | Campus places to choose from | Mihika |
| `savePredictions(answers)` | Saves week 1 guesses | Mihika |
| `getPrompts()` | Prompt for every week of the semester | Riya |
| `saveCheckin(week, numbers)` | Saves the five weekly numbers | Riya |
| `getMyFriendCode()` | Your code for invites | Riya |
| `sendFriendRequest(code)` | Sends a request to the code’s owner | Riya |
| `answerFriendRequest(id, accept)` | Accepts or declines | Riya |
| `getFriends()` | Friends, pending requests and how full each capsule is (0–5) | Riya, Lily |
| `getMyFillLevel()` | How full your capsule is (0–5) | Lily |
| `getRecap(userId)` | Entries and stats for a recap, only after the reveal | Lily |
| `setShared(entryId, shared)` | Chooses whether friends see an entry | Lily |
| `setStatShared(stat, shared)` | Chooses whether friends see a stat | Lily |
| `scorePrediction(id, cameTrue)` | Marks a prediction right or wrong | Lily |
| `compareWith(friendId)` | Only the stats both people share | Lily |
| `reportUser(...)`, `blockUser(id)` | Safety tools | Riya, Lily |

Fill level counts entries: 0, 1–4, 5–9, 10–19, 20–34, then 35 or more.

### Theeksha: data and privacy

**Goal:** only the right person can see something, and only at the right time.

1. Create the Expo project with the folders above, a GitHub repository, and a setup guide in `README.md`. Save this document as `PRD.md`.
2. Create `src/lib/types.ts` and every shared function with practice data, then tell the team. **Do this by December 24.**
3. Create the Supabase project and tables with migration files. Turn on row-level security for every table.
4. Build login with a code sent by email. Check on the server that the address ends in `@umd.edu` or `@terpmail.umd.edu`, with an approved list for test accounts.
5. Set up a custom email sender with the team’s domain. Supabase’s built-in sender is for testing only and allows about two emails an hour.
6. Build the lock and private storage using the privacy rules below, then replace practice data with real functions one at a time.
7. Add settings: delete account, blocked people, privacy policy.
8. Create test accounts, including one for Apple’s reviewers that signs in with a password and has a locked and a revealed capsule.

**Privacy rules the server must enforce**

- Before `reveal_at`, nobody can read entries, media, predictions or check-ins, including the owner. The app never receives them.
- Saving must not read the row back. Friends see a fill level from a server function, never the entries.
- Because locked rows cannot be read, deleting goes through a server function that checks ownership and removes the file too.
- After the reveal, owners see everything of theirs. Accepted friends see only entries marked shared.
- Bad day notes need their own separate choice to share; “share all” never includes them.
- Media sits in a private bucket and opens through links that expire quickly.
- Blocking someone cuts off access in both directions right away.

**Done when:** automated tests using two accounts prove that neither can read the other’s locked entries, files or check-ins.

### Mihika: capture

**Goal:** adding a memory takes about 10 seconds.

1. Build the Add screen with four choices: photo, video, voice, text.
2. Photos: take one or pick from the library. Shrink large images before upload.
3. Videos: stop at 15 seconds and compress before upload. Aim for under 10 MB.
4. Voice notes: record, play back before saving, and re-record. Stop at 60 seconds.
5. Text: up to 500 characters.
6. After saving, show a short “locked in” moment with an Undo button that deletes the entry. Do not let people view it again.
7. Add an optional place picker using `getPlaces()`. Never ask for the phone’s location.
8. Bad day button: one tap opens a voice recorder. Save with `is_bad_day` on, and use a kind, calm tone. Include a small link to UMD Counseling Center support.
9. Predictions: 3–5 quick questions, shown only in week 1.
10. If an upload fails, keep the entry on the phone and offer Try again.

**Export:** `BadDayButton`, for Lily to place on Home.

**Done when:** all four types save on two different iPhones, and turning off Wi-Fi mid-upload loses nothing.

### Riya: friends and reminders

**Goal:** people join with friends and come back each week without feeling nagged.

1. Build the Friends screen: friends with their fill level, pending requests, an Add friend button and a place to enter a code.
2. Invites: open the contact picker, then Messages with this text filled in: “I’m making a capsule of this semester and you should too. Download it: [link]. My friend code is [code].” The user presses send.
3. Never upload or save contacts. If contact access is denied, offer the normal share menu.
4. Friend codes: the person who enters a code sends a request, and the code’s owner confirms.
5. Weekly drop: one notification each Sunday at 7 PM. Schedule them on the phone as local notifications, all at once for the semester, and refresh them when the app opens.
6. Tapping it opens the weekly prompt, which leads to Mihika’s Add screen and then the check-in.
7. Check-in: one screen with plus and minus counters for classes skipped, nights gone out, nights I should’ve stayed home, all-nighters and times DoorDashed. Allow skipping any of them, and save skipped ones as blank.
8. Countdown: days until the reveal, then hours on the last day.
9. Add report and block to each friend’s menu.

**Export:** `WeeklyDropCard` and `Countdown`, for Lily to place on Home.

**Done when:** two phones can become friends through a text invite, and a test notification opens the right prompt.

### Lily: recap and design

**Goal:** the app feels like one app, and the reveal is worth waiting for.

1. Create `src/components/ui`: colors, fonts, spacing, Button, Card and Screen. Keep all colors and fonts in one theme file, because the vibe is not final.
2. Build Home with the capsule, countdown, weekly drop card and bad day button. Nothing else goes on Home.
3. Filling capsule: six images, from empty to full, chosen by fill level.
4. Recap: a full-screen story you tap or swipe through. Order: opening, number of memories, highlights, top place, five check-in stats, predictions, closing.
5. Before friends can see a recap, show a review screen for choosing entries and stats to share. Everything starts off except memories by place.
6. Friends’ recaps: the same story with only what they shared, plus report and block.
7. Side-by-side comparison: two columns, one row per stat. If one person has not shared a stat, leave it out without saying who.
8. Share card: save a 1080 by 1920 image using only stats the user picks. No friend’s name or photo goes on it.
9. Handle small recaps kindly. Someone with three entries should still get a nice story.

**Tone:** playful, never judging. Do not rank friends or praise skipping class or drinking.

**Logo and name rules**

- Always write CapShell as one word, with both halves the same size and color.
- No red and yellow seashell, because it would look like Shell, the gas company.
- No UMD logos, no “Terp” or “Testudo,” and no turtle that looks like Testudo.
- Good directions: a turtle shell, egg or capsule shape in green, blue, purple or cream.
- No CapShell bags or travel cases, because someone else has applied for that trademark.

**Done when:** the revealed test account plays from start to finish, and recaps with 0, 3 and 100 entries all look right.

### Reach goal

Song of the week starts only after the January 10 checkpoint passes and the team agrees. It is a song title and artist typed in after the check-in, listed in the recap.

**Sources:** [Supabase email limits](https://supabase.com/docs/guides/auth/rate-limits), [Supabase custom email](https://supabase.com/docs/guides/auth/auth-smtp), [Expo notifications](https://docs.expo.dev/versions/latest/sdk/notifications/)

## Open questions

- [ ] Which 10–20 friends join the spring pilot?
- [ ] What is the vibe: cozy scrapbook, funny and chaotic, or clean and nostalgic?
- [ ] Can people look back at their own entries before reveal day? Proposed answer: no.
- [ ] Should any check-in stats be shared with friends by default? Proposed answer: no.
- [ ] Does each person approve every item friends see, or share the whole recap at once?
- [ ] What happens to a capsule after the reveal, and how long do we store it?
- [ ] Whose name goes on the Apple account? Decide by June.
