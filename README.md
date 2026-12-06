# guffin-roam

The Roam-side tools that go with [guffin](https://github.com/jpanico/guffin), Joe Panico's
toolkit for exporting parts of a Roam graph to Markdown, PDF and EPUB. The two parts share no
code and are versioned and deployed independently.

| Folder | What it is | How it is deployed |
| --- | --- | --- |
| [`export-companion/`](export-companion/) | **Guffin Companion**, a Roam extension that exports the open page or zoomed-in block through a local `guffin-server`, from Roam's command palette | Roam Desktop → Settings → Roam Depot → **Load extension** → this folder |
| [`github-code/`](github-code/) | **GitHub Code**, a roam/js + SmartBlocks script that snapshots GitHub source into a Roam code block, recording its provenance in guffin's `code-source::` tag | Pasted into a `{{[[roam/js]]}}` code block in the graph; see its README |

Each folder has its own README and CHANGELOG. Prefix commit messages with the folder name
(`export-companion: …`, `github-code: …`) and tag releases the same way
(`export-companion/v0.5.1`, `github-code/v1.0.0`).
