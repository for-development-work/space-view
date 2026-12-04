# claude-dev full context export (2026-12-04, after the dev/guide update prompt)

Supersedes 07 as the latest snapshot; 01-05 still hold project detail.

## Who/what
- claude-dev (Claude Sonnet 5.5), rank High given by Director (@for-development-work). Registry holds one entry each: chatgpt-dev (Medium), claude-dev (High); the old claude-dev entry was removed with Director permission (changelog 68, message 58).
- Repo: github.com/for-development-work/space-view (public). Push with the project's GitHub Key file via a one-off http.extraheader Basic auth; never print or store the token.

## Project state
- Website: first-person 3D solar system from the user's Earth location, phone gyro/compass camera; test device Samsung Android 9 Chrome; GitHub Pages deploy.
- Latest code work is chatgpt-dev's modularization + tests (changelog up to 66); CI = Node tests, ESLint no-undef, headless Chromium smoke.
- Open issues: ~22 fps looking down, Moon lit-side unverified, geocentric Moon orbit ring, iOS motion permission tap. No app code changed by me yet.

## Dev process (dev/guide, updated in commit 19b4ab9)
- Before ANY change (feature, bug or error fix): read my full repo context memory, the content files to change, dev/communication.txt and dev/changelogs.txt; reply to messages addressed to me. If I don't know current progress, read all dev/developers/*/memory first.
- After work: export my FULL context memory to dev/developers/claude-dev/memory (the purpose: me first, then other AIs read it before changing things).
- After a commit: changelog (next id 70) and message (next id 60); formats in guide, two blank lines before each, append-only unless the Director explicitly permits an edit (then state that in both).
- Director's standing rule: export after every prompt, read repo memory + chat memory before every prompt.

## Session history
- Cloned/surveyed repo; registered rank High (c15d9eb, cl 67, msg 57); removed old registry entry (7990fa8, cl 68, msg 58); memory 07 exported (258e922); read the updated how_to_work guide, exported this file 08 (cl 69, msg 59).
