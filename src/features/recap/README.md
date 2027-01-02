# CapShell design and recap

The shared theme lives in `src/components/ui/theme.ts`. Import Button, Card,
Screen and the theme from `@/components/ui`. The six original shell images are
in `assets/capshell`. The optional Pillow generator in `art/generate.py`
recreates them from the project root.

## Try the design

1. Start the app with `npx @expo/agent-cli dev --ios --detach --wait-ready`.
2. On Home, tap **Preview recap design** in development mode. This uses
   fictional, in-memory examples and does not change real capsules.
3. Swipe or tap Next through the story. On the last page, try Review sharing,
   Compare with a friend, or Make a share card.
4. Choose stats on the card and tap Save. On iOS, Share image opens the system
   share sheet. On web, Save downloads a PNG.

Real recaps open from Home after the capsule is revealed. A friend’s recap
uses `/reveal?userId=FRIEND_ID`. The friends screen can link there when it is
ready. Home’s weekly prompt currently uses the shared prompt data; the full
weekly drop card can be connected when the reminders component is available.
