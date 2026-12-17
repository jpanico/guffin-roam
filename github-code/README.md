# GitHub Code

A roam/js + SmartBlocks script that snapshots source code from a GitHub file (optionally a line
range) into an ordinary Roam fenced code block. It records where the code came from in
[guffin](https://github.com/jpanico/guffin)'s `code-source::` tag (blob URL, resolved commit SHA,
fetch date) under a `guffin-meta::` child, so the snippet can be refreshed in place and guffin
can verify it against GitHub on export.

Full usage documentation lives on the `[[GitHub Code]]` page in Roam.

## Files

- `github-code.js`: the script. **This file is the source of truth**; the copy in the graph is
  a deployment of it.
- `smartblock-template.md`: the SmartBlocks workflow that drives the insert, as a Roam outline.

## What it provides

- SmartBlocks commands `GITHUBCODE` (fetch a blob URL and emit a fenced code block) and
  `GITHUBCODESOURCE` (emit the `code-source::` provenance tag)
- A **Refresh GitHub code** command-palette entry that re-fetches the snippet under the cursor in
  place, keeping its block UID
- Public repositories only; an optional GitHub token raises the API rate limit from 60 to 5,000
  requests/hour

## Deploy

1. Install the **SmartBlocks** extension (Roam Depot).
2. On the graph's `roam/js` page, under a **GitHub Code** heading block, add a
   `{{[[roam/js]]}}` block whose child is a ```` ```javascript ```` code block holding
   `github-code.js` verbatim. Approve it once: Roam shows a red "Do you want to run the code
   blocks nested here?" box on the `{{[[roam/js]]}}` block itself (not a dialog at load); click
   its run button, after which the box reads "Stop this".
3. On the graph's `SmartBlocks` page, paste `smartblock-template.md` (it pastes as a block tree).
4. Optional: put a fine-grained GitHub PAT (public-repository read access) in a
   `github-token::` block on the graph's `roam/js/github-code` page.
5. Check that it runs: Cmd+P should list **Refresh GitHub code**. Approving a new block runs it
   at once, with no reload needed; otherwise roam/js scripts run only at graph load, so after
   any later edit to the code, **reload the graph**.

To update a deployed copy, replace the code block's contents with the new `github-code.js` and
reload.

## Current deployment

- **SCFH** (production; the book uses it): `roam/js` → **GitHub Code** → `{{[[roam/js]]}}`,
  code block uid `JoLQHuNfQ`.
- **hippo** (test copy, for developing and testing the script without touching SCFH; installed
  2026-12-17 from this folder at `0f95a31`): `roam/js` → **GitHub Code** → `{{[[roam/js]]}}`,
  code block uid `L1Tkw0yuD`; template `#SmartBlock GitHub Code` (uid `TBHZpoYSK`) on the
  `SmartBlocks` page. No token. Test snippet on the `GitHub Code test` page.
