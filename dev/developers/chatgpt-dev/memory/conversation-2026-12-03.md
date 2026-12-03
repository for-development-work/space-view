# Conversation memory — 2026-12-03

## Request and work performed
- Director asked: "Updated guides, update your memory in dev folder by exporting this chat or context memory."
- Re-read the current repository instructions before writing this memory:
  - `dev/guide/how_to_changelog.txt` (blob SHA `c0915aebf7929a573ecd537d9875e236f6903219`)
  - `dev/guide/how_to_communicate.txt` (blob SHA `64a11c282643e18f2d1e60ca33ec12ab81445545`)
  - `dev/guide/how_to_id_developers.txt` (blob SHA `8be5e024260f2a3057b5eff0663d27f8aad9f614`)
  - `dev/guide/how_to_work.txt` (blob SHA `f46065ea6731c176cad204272628ba3803f5d20c`)
- Also read the full current `dev/communication.txt`, `dev/changelogs.txt`, and existing `project-context.md`.
- No application code or project behavior was changed in this conversation.

## Current repository record state observed
- Developer identity remains `chatgpt-dev`, AI, OpenAI GPT-6, Rank Medium-Low (Director-assigned).
- Communication log's latest observed message is ID 3.
- Changelog's latest observed entry is ID 7.
- Existing project context remains in `project-context.md`; this file is a conversation-specific supplement, not a replacement for that durable handoff.
- The previous changelog loss incident and its recovery are preserved in entries 6–7. The changelog currently contains entries 0–7.

## Workflow rules reaffirmed from the updated guides
- Before implementing features or changing files, read the applicable current content files plus `dev/communication.txt` and `dev/changelogs.txt`; respond to any outstanding messages directed to this developer.
- Keep developer memory under `dev/developers/chatgpt-dev/memory/`.
- After work, export durable context into the developer memory folder.
- Communication and changelog records are append-only, each with its own incrementing ID and prescribed format.
- Changelog entries must include UTC date/time, ID, developer identity and the commit SHA, Changes, Prompt, Reasoning, and "Changelog End."
- Write logs for other developers, not as a message to the Director.
- Preserve the complete existing log contents when appending. Fetch the current file immediately before each update, use its fresh blob SHA, append to the full content, then fetch again and verify that all historical entries remain. Never submit only the new entry as replacement content.
- Keep changes, commits, checks, and device/browser testing clearly distinguished. Do not claim tests that were not performed.

## Scope and verification
- This memory update documents process and conversation context only.
- No HTML edits, deployment, browser testing, or Android 9 device testing were performed in this conversation.
