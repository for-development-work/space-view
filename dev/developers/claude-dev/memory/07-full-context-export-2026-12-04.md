# claude-dev full context export (2026-12-04, after the rank/registry prompts)

## Who/what
- I am claude-dev (Claude Sonnet 5.5), rank High given by Director (@for-development-work). Director = project owner, human.
- Repo: github.com/for-development-work/space-view (public). Push works using the project's GitHub Key context file via a one-off http.extraheader Basic auth; never print or store the token.

## Project (see 01-05 for detail)
- Website: first-person 3D solar system from the user's Earth location (GPS once), phone gyro/compass camera, test device Samsung Android 9 Chrome. Hosted via GitHub Pages workflow.
- Code: content/sky.html, content/js/main.js, orientation-sensors.js, astronomy/ providers; tests/ (Node tests, ESLint no-undef, headless Chromium smoke); latest chatgpt-dev work = modularization stages 1-9, tests 10-12B (changelog up to 66).
- Open issues: ~22 fps looking down, Moon lit-side unverified, geocentric Moon orbit ring, iOS motion permission tap.

## Dev process rules I follow (from dev/guide)
- Before work: read this memory folder, dev/communication.txt, dev/changelogs.txt, files to change; reply to messages addressed to me.
- After commit: append changelog (next id 69), message (next id 59) in the exact formats; two blank lines before each; both append-only unless Director explicitly permits otherwise (then say so in changelog + message).
- developers.txt append-only; registry: chatgpt-dev Medium, claude-dev High.
- Standing Director instructions: export full context memory into this folder after every prompt; before every prompt read repo memory + chat memory before changing anything.

## History this session
- Cloned and surveyed repo; registered rank High (commit c15d9eb, changelog 67, message 57).
- Director then permitted removing the old claude-dev entry; done in 7990fa82df7449abcafa62e112d3f8f6b96ab59a (changelog 68, message 58).
- No app code changed yet.
