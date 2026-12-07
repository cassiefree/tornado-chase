# Tornado Chase

Tornado Chase is a quick arcade game for Redditors who enjoy score-chasing
games. Guide a storm chaser through five increasingly challenging levels,
jump over flying debris, collect temporary score boosts, and reach each
shelter. The game runs in a Reddit interactive post on desktop and mobile.
Starting a run does not require an account outside Reddit; submitting a daily
leaderboard score requires a signed-in Reddit account, and the leaderboard
shows the Reddit username with the score.

## How to play

1. Open a Tornado Chase post and choose **Enter the Storm**.
2. Choose **Start Run**, or press Space or Enter.
3. Jump over roadside debris by tapping/clicking the game area on mobile or
   desktop, or pressing Space or the Up Arrow on desktop. Press once for each
   jump; holding a key does not repeat jumps. Level 1 is the current prototype:
   its obstacle order repeats on every attempt, and a collision quickly
   restarts that level. Points from an incomplete attempt are discarded;
   completed-level points are kept. Watch the control bar for hazard warnings.
   The HUD shows your Storm Streak count and multiplier for each obstacle
   successfully cleared. The streak resets after a failed attempt and between
   levels. There is no duck/slide move.
4. Jump into a floating score boost to collect it. Boosts multiply points for
   a short time. Reach the shelter at the end of each level to earn a bonus.
5. Complete all five levels to finish the run. If debris catches you, the
   results screen counts up your score and shows today's top 10. Tap, click,
   or press Space or Enter to return to the menu.

Points are earned for distance traveled, clearing debris, and reaching
shelters. The campaign now uses a fixed scroll speed. Level 1 has a repeatable,
hand-authored sequence; its duration and obstacle spacing are prototype values
and will be adjusted after playtesting. Levels 2-5 still use the existing
generated patterns while they await migration. Storm Streak multipliers are
1.0x for 0-2 clears, 1.25x for 3-5, 1.5x for 6-9, and 2.0x for 10 or more
consecutive clears. They apply to obstacle-clear points, not distance or
shelter points; existing score boosts can still multiply those points. The
daily leaderboard rolls over at midnight UTC.

## Scores and data

When a run ends, the app uses Reddit's current username to submit the score to
its server. The server keeps each username's best score for the current UTC
day in Devvit Redis. The in-game leaderboard displays usernames and scores to
players. The daily leaderboard's Redis entry is set to expire after eight days
without an update. A signed-in Reddit account is required to submit a score;
the game does not ask for an email address, password, or external account.

## Configure and run a playtest

There are no in-game or subreddit-specific settings. The development
playtest subreddit is set to `tornadochaseapp` in `devvit.json`; change
`dev.subreddit` there if you use a different test subreddit.

For local development, install Node.js 24 or newer and npm, then run:

```bash
npm ci
npx devvit login
npm run dev
```

`npm run dev` starts a Devvit playtest. The default post entrypoint shows the
launch screen, which opens the expanded game when a player chooses **Enter
the Storm**.

## Build and publish

Run these checks before publishing:

```bash
npm run build
npm run test:types
npm run lint
npm run test:unit
```

`npm run deploy` runs the type check and linter, then uploads a build for
testing. `npm run launch` uploads the build and submits it to Reddit for
review. Each published update must be submitted for review again. By default,
published apps are unlisted; follow Reddit's
[launch guide](https://developers.reddit.com/docs/guides/launch/launch-guide.md)
for visibility options. To request a public App Directory listing, run
`npx devvit publish --public`.

## Fetch domains

None. The game calls only its own `/api` endpoints for leaderboard
submissions and results; it does not use external HTTP fetch domains.
