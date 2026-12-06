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
   `github-code.js` verbatim. Approve the roam/js prompt once.
3. On the graph's `SmartBlocks` page, paste `smartblock-template.md` (it pastes as a block tree).
4. Optional: put a fine-grained GitHub PAT (public-repository read access) in a
   `github-token::` block on the graph's `roam/js/github-code` page.
5. **Reload the graph.** roam/js scripts run only at load.

To update a deployed copy, replace the code block's contents with the new `github-code.js` and
reload.

## Current deployment

The SCFH graph: `roam/js` → **GitHub Code** → `{{[[roam/js]]}}`, code block uid `JoLQHuNfQ`.
