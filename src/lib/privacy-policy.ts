// The app's privacy policy, in plain language. Owner: Theeksha; Riya reviews (PRD.md, Jan 4-10).
// Shown in Settings. Keep it true: if the app changes what it collects or who can see it,
// update this text in the same pull request.

import { APP_NAME } from '@/lib/config';

export const PRIVACY_POLICY_UPDATED = 'December 23, 2026 (draft)';

export const PRIVACY_POLICY: { heading: string; body: string }[] = [
  {
    heading: 'The short version',
    body:
      `${APP_NAME} is a private capsule for your semester. Nobody can see what you add, not even you, until reveal day. ` +
      'After that, friends only see what you choose to share. We never sell your data, show ads, or upload your contacts.',
  },
  {
    heading: 'What we collect',
    body:
      '• Your UMD email address, to log you in with a code.\n' +
      '• A display name (the start of your email for now) and a friend code.\n' +
      '• What you add to your capsule: photos, videos, voice notes and text, plus a campus place if you pick one, and whether it was a bad day note.\n' +
      '• Your week 1 predictions and weekly check-in numbers. Skipped answers are left blank.\n' +
      '• Who your friends are, what you choose to share, and anyone you block or report.',
  },
  {
    heading: 'What we never collect',
    body:
      '• Your contact list. When you invite a friend, your phone opens Messages; we never upload or store your contacts.\n' +
      "• Your location. We never use your phone's location. A place tag is only what you pick from a list.",
  },
  {
    heading: 'Who can see your capsule',
    body:
      '• Before reveal day: nobody, including you. Our server enforces this, not just the app.\n' +
      '• After reveal day: you see everything of yours. Friends only see entries you choose to share.\n' +
      '• Bad day notes are never shared unless you share that note on its own.\n' +
      '• Your check-in numbers are hidden from friends unless you turn each one on. Memories by place is on unless you turn it off.\n' +
      '• Predictions, such as your GPA guess, are never shown to friends or compared.\n' +
      '• Before reveal day, friends only see how full your capsule is, never what is in it.',
  },
  {
    heading: 'Where it is stored',
    body:
      'Your data is stored with Supabase, our database provider, in the United States. Photos, videos and voice notes ' +
      'are kept in private storage and open only through links that stop working after a few minutes.',
  },
  {
    heading: 'Blocking and reporting',
    body:
      "Blocking someone immediately stops them from seeing anything of yours, and you from seeing theirs. You can unblock people in Settings. " +
      'Reports go to our team for review. The person you report is not told.',
  },
  {
    heading: 'Deleting',
    body:
      '• You can delete an entry right after adding it, without seeing the rest of your capsule.\n' +
      '• Deleting your account in Settings permanently deletes your profile, capsules, entries, photos, videos, voice notes, ' +
      'predictions, check-ins and friendships. It cannot be undone.\n' +
      '• Reports you made stay so our team can review them, but your name is removed from them.',
  },
  {
    heading: 'How long we keep it',
    body:
      'Your capsules are kept for your four-year shelf until you delete them or your account.',
  },
  {
    heading: 'Changes and questions',
    body:
      'If this policy changes, we will tell you in the app. Questions? Contact the team: [team email, to be added].',
  },
];
