(() => {
  const LANG_BY_EXT = {
    js: "javascript", jsx: "javascript", mjs: "javascript", ts: "typescript", tsx: "typescript",
    py: "python", rb: "ruby", go: "go", rs: "rust", java: "java", kt: "kotlin",
    c: "c", h: "c", cpp: "cpp", hpp: "cpp", cs: "csharp", swift: "swift",
    sh: "bash", bash: "bash", zsh: "bash", yaml: "yaml", yml: "yaml", json: "json",
    html: "html", css: "css", md: "markdown", sql: "sql", clj: "clojure", cljs: "clojure",
  };
  const FENCE = "`".repeat(3);
  const META_PREFIX = "guffin-meta::";
  const CODE_SOURCE_PREFIX = "code-source::";
  const TOKEN_PAGE = "roam/js/github-code";
  const TOKEN_ATTR = "github-token::";
  const parseSpec = (spec) => {
    const url = new URL(spec.trim());
    const range = /^L(\d+)(?:-L?(\d+))?$/.exec(url.hash.slice(1));
    const start = range ? Number(range[1]) : null;
    const end = range ? Number(range[2] || range[1]) : null;
    url.hash = "";
    return { url, start, end };
  };
  // Decompose a github.com blob URL: /<owner>/<repo>/blob/<ref>/<path>. The ref is either a
  // bare segment ("main", a SHA, a tag) or the fully-qualified "refs/heads/<branch>" /
  // "refs/tags/<tag>" form; refName is the human-meaningful final segment.
  const splitBlobPath = (url) => {
    const parts = url.pathname.split("/");
    if (url.hostname !== "github.com" || parts[3] !== "blob") return null;
    const refLen = parts[4] === "refs" && (parts[5] === "heads" || parts[5] === "tags") ? 3 : 1;
    const path = parts.slice(4 + refLen).join("/");
    if (!path) return null;
    return {
      owner: parts[1], repo: parts[2],
      ref: parts.slice(4, 4 + refLen).join("/"),
      refName: parts[3 + refLen],
      path,
    };
  };
  // The raw-content URL for a decomposed blob reference at ref (a branch, tag, or SHA) —
  // always derived on demand; only the blob URL is ever stored.
  const rawUrlFor = (blob, ref) =>
    "https://raw.githubusercontent.com/" + blob.owner + "/" + blob.repo + "/" + ref + "/" + blob.path;
  // Optional GitHub token, read from the graph: a "github-token::" block on the
  // roam/js/github-code settings page. Absent, placeholder ("<...>"), or empty -> null.
  const githubToken = () => {
    const strings = window.roamAlphaAPI.q(
      '[:find [?string ...] :where [?p :node/title "' + TOKEN_PAGE + '"] [?p :block/children ?b] [?b :block/string ?string]]');
    const line = (strings || []).find((str) => str.startsWith(TOKEN_ATTR));
    const token = line ? line.slice(TOKEN_ATTR.length).trim() : "";
    return token && !token.startsWith("<") ? token : null;
  };
  // Resolve a ref to its full commit SHA via the GitHub API. A full-40-hex ref resolves to
  // itself with no network call; resolutions are memoized briefly so the insert workflow's
  // two commands (and a many-snippet refresh) cost one API call per ref.
  const resolveMemo = new Map();
  const RESOLVE_TTL_MS = 60 * 1000;
  const resolveCommitSha = async (blob) => {
    if (/^[0-9a-f]{40}$/.test(blob.ref)) return blob.ref;
    const key = blob.owner + "/" + blob.repo + "/" + blob.ref;
    const cached = resolveMemo.get(key);
    if (cached && Date.now() - cached.at < RESOLVE_TTL_MS) return cached.sha;
    try {
      const apiRef = blob.ref.replace(/^refs\//, "");
      const headers = { Accept: "application/vnd.github.sha" };
      const token = githubToken();
      if (token) headers.Authorization = "Bearer " + token;
      const res = await fetch(
        "https://api.github.com/repos/" + blob.owner + "/" + blob.repo + "/commits/" + apiRef,
        { cache: "no-store", headers });
      if (!res.ok) return null;
      const body = await res.text();
      const sha = body.trim();
      if (!/^[0-9a-f]{40}$/.test(sha)) return null;
      resolveMemo.set(key, { sha, at: Date.now() });
      return sha;
    } catch (err) {
      return null;
    }
  };
  const githubCode = async (spec) => {
    try {
      const { url, start, end } = parseSpec(spec);
      const blob = splitBlobPath(url);
      if (!blob) return "GITHUBCODE error: not a github.com blob URL: " + spec.trim();
      // Fetch the raw content at the resolved tip SHA (immutable, immune to branch caching);
      // when resolution fails (offline, rate-limited), fall back to the branch raw URL.
      const sha = await resolveCommitSha(blob);
      const fetchUrl = new URL(rawUrlFor(blob, sha || blob.ref));
      fetchUrl.searchParams.set("cachebust", Date.now().toString(36));
      const res = await fetch(fetchUrl, { cache: "no-store" });
      if (!res.ok) return "GITHUBCODE error: HTTP " + res.status + " for " + url;
      let lines = (await res.text()).split("\n");
      if (start) lines = lines.slice(start - 1, end);
      const ext = url.pathname.split(".").pop().toLowerCase();
      const lang = LANG_BY_EXT[ext] || "plain text";
      return FENCE + lang + "\n" + lines.join("\n") + "\n" + FENCE;
    } catch (err) {
      return "GITHUBCODE error: " + err.message;
    }
  };
  // The guffin code-source:: provenance line: <blob-url> , <full-commit-sha>, <YYYY-MM-DD>.
  // Emitted as the grandchild of the code block (under a guffin-meta:: child), where the
  // guffin exporter folds it onto the code block as its CodeSource. The space BEFORE the
  // first comma is deliberate: Roam's auto-linker stops at whitespace, so the URL stays
  // clickable without the comma being swallowed into it (a comma-suffixed blob URL 404s);
  // guffin trims each value, so parsing is unchanged.
  const githubCodeSource = async (spec) => {
    try {
      const urlText = spec.trim();
      const blob = splitBlobPath(parseSpec(urlText).url);
      if (!blob) return "GITHUBCODESOURCE error: not a github.com blob URL";
      const sha = await resolveCommitSha(blob);
      if (!sha) return "GITHUBCODESOURCE error: could not resolve the ref to a full commit SHA";
      const date = new Date().toISOString().slice(0, 10);
      return CODE_SOURCE_PREFIX + " " + urlText + " , " + sha + ", " + date;
    } catch (err) {
      return "GITHUBCODESOURCE error: " + err.message;
    }
  };
  // Pull a block with two levels of children and two levels of parents, so the refresh can
  // orient itself from the code block, its guffin-meta child, or the code-source grandchild.
  const pullBlock = (uid) => window.roamAlphaAPI.pull(
    "[:block/uid :block/string " +
      "{:block/children [:block/uid :block/string {:block/children [:block/uid :block/string]}]} " +
      "{:block/_children [:block/uid :block/string]}]",
    [":block/uid", uid]);
  // Roam block DOM containers have ids ending with the 9-char block uid ("block-input-<window>-<uid>").
  const uidFromDom = (element) => {
    const container = element?.closest?.('[id^="block-input"]');
    return container ? container.id.slice(-9) : null;
  };
  // The command palette steals focus before its callback runs, and focus inside a code
  // block's CodeMirror editor is invisible to getFocusedBlock — so remember the last
  // block whose subtree received focus.
  let lastFocusedBlockUid = null;
  document.addEventListener("focusin", (event) => {
    const uid = uidFromDom(event.target);
    if (uid) lastFocusedBlockUid = uid;
  });
  const focusedUid = () => {
    const focused = window.roamAlphaAPI.ui.getFocusedBlock();
    if (focused) return focused["block-uid"];
    return uidFromDom(document.activeElement) || lastFocusedBlockUid;
  };
  const spliceFence = (blockString, newFence) => {
    const start = blockString.indexOf(FENCE);
    const end = blockString.lastIndexOf(FENCE);
    if (start < 0 || end <= start) return null;
    return blockString.slice(0, start) + newFence + blockString.slice(end + FENCE.length);
  };
  const refresh = async () => {
    const fail = (msg) => window.alert("Refresh GitHub code: " + msg);
    const uid = focusedUid();
    if (!uid) return fail("place the cursor in the code block (or its guffin-meta child) first.");
    const isCode = (str) => (str || "").includes(FENCE);
    // Climb to the code block: the focused block may be the code block itself, the
    // guffin-meta child, or the code-source grandchild (two hops at most).
    let node = pullBlock(uid);
    let hops = 0;
    while (node && !isCode(node[":block/string"]) && hops < 2) {
      const parent = (node[":block/_children"] || [])[0];
      node = parent ? pullBlock(parent[":block/uid"]) : null;
      hops += 1;
    }
    if (!node || !isCode(node[":block/string"])) {
      return fail("the focused block is not a GITHUBCODE code block (or inside one).");
    }
    const codeBlock = node;
    const metaChild = (codeBlock[":block/children"] || []).find(
      (child) => (child[":block/string"] || "").startsWith(META_PREFIX));
    const sourceChild = metaChild
      ? (metaChild[":block/children"] || []).find(
          (child) => (child[":block/string"] || "").startsWith(CODE_SOURCE_PREFIX))
      : null;
    if (!sourceChild) return fail("no guffin-meta:: > code-source:: tag found under the code block.");
    const values = sourceChild[":block/string"].slice(CODE_SOURCE_PREFIX.length).split(",").map((s) => s.trim());
    const blobUrl = values[0];
    if (!blobUrl || !blobUrl.startsWith("https://github.com/")) {
      return fail("the code-source:: tag does not carry a GitHub blob URL as its first value.");
    }
    const fence = await githubCode(blobUrl);
    if (!fence.startsWith(FENCE)) return fail("fetch failed, block left unchanged — " + fence);
    const updated = spliceFence(codeBlock[":block/string"], fence);
    if (!updated) return fail("could not locate the fenced code within the block.");
    const sourceLine = await githubCodeSource(blobUrl);
    if (!sourceLine.startsWith(CODE_SOURCE_PREFIX)) {
      return fail("could not refresh the code-source tag, block left unchanged — " + sourceLine);
    }
    await window.roamAlphaAPI.updateBlock({ block: { uid: codeBlock[":block/uid"], string: updated } });
    await window.roamAlphaAPI.updateBlock({ block: { uid: sourceChild[":block/uid"], string: sourceLine } });
  };
  window.roamAlphaAPI.ui.commandPalette.addCommand({ label: "Refresh GitHub code", callback: refresh });
  const register = () => {
    window.roamjs.extension.smartblocks.registerCommand({
      text: "GITHUBCODE",
      help: "Fetch the file a github.com blob URL names (optional trailing line range like L10-L40) into a fenced code block",
      handler: (context) => githubCode,
    });
    window.roamjs.extension.smartblocks.registerCommand({
      text: "GITHUBCODESOURCE",
      help: "The guffin code-source:: provenance line (blob URL, resolved commit SHA, fetch date) for a github.com blob URL",
      handler: (context) => githubCodeSource,
    });
  };
  if (window.roamjs?.extension?.smartblocks) register();
  else document.body.addEventListener("roamjs:smartblocks:loaded", register);
})();
