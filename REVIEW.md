# Reviewing a pull request

uniPEQ writes EQ settings to people's audio hardware and ships through Play and a sideload APK.
A review is for what the checks can't see.

## What failure means here

- **A wrong write to a device.** A filter, gain, channel or slot that differs from what the screen
  shows, a write that goes out without the user asking, or the volume warning skipped. No spec
  reaches real hardware, so read `src/lib/transports/`, `src/lib/device-peq/` and `native/` changes
  line by line.
- **Lost user data.** Presets or settings dropped or rewritten by a storage or migration change.
- **A release that can't be taken back.** Any change to `.github/workflows/`, the release scripts,
  the app ids or the signing config; and anything that could print or send a secret.
- **A check made weaker.** A spec deleted, skipped or loosened, an assertion that now always
  passes, or a change to `scripts/check.sh`, the lint config or `.claude/` that the task didn't
  ask for.
- **A change beyond the task.** Files touched that the pull request's description doesn't explain.

## How to report

- Every finding names a file and a line, and says what input or state goes wrong and what the user
  sees. A finding without that evidence is left out.
- Say "I couldn't check this" where that is the case, for example a path that needs a real device.
- Leave out what CI already decides: formatting, lint rules, type errors, the conventions in
  `src/conventions.spec.ts`, and failing specs.
- At most five nits, in one list at the end. If there are more, name the five that matter most.
- When nothing is wrong, say so in one line.
