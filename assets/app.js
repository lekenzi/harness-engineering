"use strict";
const $ = (id) => document.getElementById(id);
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
const svg = (tag, attrs, text) => { const n = document.createElementNS("http://www.w3.org/2000/svg", tag); for (const k in attrs) n.setAttribute(k, attrs[k]); if (text !== undefined) n.textContent = text; return n; };
const store = {
  get(k, fallback) { try { return JSON.parse(localStorage.getItem("he-" + k)) ?? fallback; } catch { return fallback; } },
  set(k, v) { try { localStorage.setItem("he-" + k, JSON.stringify(v)); } catch { /* private mode: progress just isn't kept */ } },
};
const pct = (x) => (x > 0 && x < 0.01 ? "under 1%" : x < 1 && x > 0.99 ? "over 99%" : Math.round(x * 100) + "%");
const num = (n) => Math.round(n).toLocaleString("en-US");

/* Sources */
const SOURCES = {
  "anthropic-agents": ["Building effective agents", "Anthropic, December 2024", "https://www.anthropic.com/engineering/building-effective-agents", "Start here. Workflows, agents, and why simple wins."],
  "anthropic-long": ["Effective harnesses for long-running agents", "Anthropic, November 2025", "https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents", "State on disk, one feature per session."],
  "openai": ["Harness engineering: leveraging Codex in an agent-first world", "OpenAI, February 2026", "https://openai.com/index/harness-engineering/", "A repository designed for agents. The company reports about 1,500 merged pull requests with no hand-written code."],
  "anthropic-evals": ["Demystifying evals for AI agents", "Anthropic, January 2026", "https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents", "Graders, trials, and how scores mislead."],
  "anthropic-design": ["Harness design for long-running application development", "Anthropic, March 2026", "https://www.anthropic.com/engineering/harness-design-long-running-apps", "Planner, generator, evaluator, with costs."],
  "anthropic-context": ["Effective context engineering for AI agents", "Anthropic, September 2025", "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents", "Context rot, compaction, just-in-time loading."],
  "anthropic-tools": ["Writing effective tools for agents", "Anthropic, September 2025", "https://www.anthropic.com/engineering/writing-tools-for-agents", "Tool design with before and after."],
  "anthropic-multi": ["How we built our multi-agent research system", "Anthropic, June 2025", "https://www.anthropic.com/engineering/multi-agent-research-system", "What parallel agents gain and cost."],
  "anthropic-compiler": ["Building a C compiler with a team of parallel Claudes", "Anthropic, February 2026", "https://www.anthropic.com/engineering/building-c-compiler", "Sixteen agents, about 100,000 lines, just under $20,000."],
  "cc-start": ["Claude Code quickstart", "Claude Code docs", "https://code.claude.com/docs/en/quickstart", "Install it and make a first change."],
  "cc-best": ["Best practices for Claude Code", "Claude Code docs", "https://code.claude.com/docs/en/best-practices", "The official version of the daily habits."],
  "cc-hooks": ["Hooks reference", "Claude Code docs", "https://code.claude.com/docs/en/hooks", "Events, input fields and exit codes."],
  "cc-headless": ["Run Claude Code programmatically", "Claude Code docs", "https://code.claude.com/docs/en/headless", "Scripts, limits and structured output."],
  "meta-forum": ["How Meta built Forum with AI-native engineering", "Meta, October 2026", "https://engineering.fb.com/2026/10/15/ml-applications/how-meta-built-forum-ai-native-engineering/", "People set goals and approve. Agents build and test."],
  "meta-tribal": ["How Meta used AI to map tribal knowledge in large-scale data pipelines", "Meta, April 2026", "https://engineering.fb.com/2026/04/06/developer-tools/how-meta-used-ai-to-map-tribal-knowledge-in-large-scale-data-pipelines/", "Short context files, tested on six tasks."],
  "infoq": ["Inside the development workflow of Claude Code's creator", "InfoQ, January 2026", "https://www.infoq.com/news/2026/01/claude-code-creator-workflow", "Secondhand summary of Boris Cherny's posts."],
  "cc-boris": ["My take on Boris Cherny's new Claude Code workflow", "Flavio Copes, December 2026", "https://flaviocopes.com/boris-cherny-claude-code-2026/", "Commentary on a newer thread, with useful pushback."],
  "tnw": ["SpaceX renames Cursor as Grok Build and rewrites its agent window", "The Next Web, December 2026", "https://thenextweb.com/news/grok-build-cursor-rename-spacexsi-agents-window", "Product news. Mostly company claims."],
  "osmani": ["Agent harness engineering", "Addy Osmani, April 2026", "https://addyosmani.com/blog/agent-harness-engineering/", "A clear overview by an author who works on Claude Code."],
  "arxiv": ["AI harness engineering: a runtime substrate for foundation-model software agents", "Zhong and Zhu, arXiv preprint, May 2026", "https://arxiv.org/abs/2605.13357", "A useful vocabulary. The experiment is one small task, run once per level."],
  "mini": ["The mini-harness in this repo", "Code you can run", "https://github.com/lekenzi/harness-engineering/tree/main/mini-harness", "About 200 lines, with tests."],
};
document.querySelectorAll("[data-src]").forEach((p) => {
  p.append("Sources: ");
  p.dataset.src.split(" ").forEach((k, i) => p.append(i ? "; " : "", el("a", { href: SOURCES[k][2], textContent: SOURCES[k][0] })));
  p.append(".");
});
Object.values(SOURCES).forEach(([title, who, href, why]) => $("source-list").append(el("li", {}, el("a", { href, textContent: title }), `. ${who}. ${why}`)));

/* Modules, progress, one-at-a-time view */
const mods = [...document.querySelectorAll("section.mod")];
const counted = mods.filter((m) => m.dataset.n);
let done = new Set(store.get("done", []));
mods.forEach((m) => {
  const a = el("a", { href: "#" + m.id }, (+m.dataset.n ? m.dataset.n + ". " : "") + m.dataset.title, el("small", { textContent: m.dataset.min ? m.dataset.min + " min" : "" }));
  a.classList.toggle("extra", !m.dataset.n);
  $("map").append(el("li", {}, a));
});
counted.forEach((m) => {
  const b = el("button", { className: "go", type: "button" });
  b.onclick = () => { done.has(m.id) ? done.delete(m.id) : done.add(m.id); store.set("done", [...done]); paint(); };
  m.querySelector(".do").append(el("div", { className: "row" }, b));
  m.doneButton = b;
});
function paint() {
  counted.forEach((m) => { m.doneButton.textContent = done.has(m.id) ? "Done. Undo?" : "Mark module as done"; });
  document.querySelectorAll("#map a").forEach((a) => {
    const id = a.hash.slice(1), isDone = done.has(id);
    a.classList.toggle("done", isDone);
    a.toggleAttribute("aria-current", id === current);
    if (id === current) a.setAttribute("aria-current", "page");
    a.title = isDone ? "Done" : "";
  });
  const n = counted.filter((m) => done.has(m.id)).length;
  $("progress").max = counted.length;
  $("progress").value = n;
  $("progress-text").textContent = `${n} of ${counted.length} done`;
}
let current = "start";
function show(focus) {
  const id = location.hash.slice(1);
  if (id === "main") return;
  current = mods.some((m) => m.id === id) ? id : "start";
  const single = $("one").checked;
  document.body.classList.toggle("all", !single);
  mods.forEach((m) => { m.hidden = single && m.id !== current; });
  const i = mods.findIndex((m) => m.id === current), pager = $("pager");
  pager.replaceChildren();
  pager.hidden = !single;
  if (mods[i + 1]) pager.append(el("a", { className: "go", href: "#" + mods[i + 1].id, textContent: "Next: " + mods[i + 1].dataset.title }));
  if (mods[i - 1]) pager.append(el("a", { href: "#" + mods[i - 1].id, textContent: "Back: " + mods[i - 1].dataset.title }));
  paint();
  if (focus) { if (single) scrollTo(0, 0); else $(current).scrollIntoView(); $("main").focus({ preventScroll: true }); }
}
$("one").checked = store.get("one", true);
$("one").onchange = () => { store.set("one", $("one").checked); show(true); };
addEventListener("hashchange", () => show(true));

/* Theme */
const themeLabel = () => { $("theme").textContent = document.documentElement.dataset.theme === "dark" ? "Light mode" : "Dark mode"; };
$("theme").onclick = () => { const t = document.documentElement.dataset.theme === "dark" ? "light" : "dark"; document.documentElement.dataset.theme = t; try { localStorage.setItem("he-theme", t); } catch { /* not kept */ } themeLabel(); };
themeLabel();

/* Hero bench */
const PARTS = [["tools", "Tools", "Act on the code"], ["context", "Context limits", "Trim long output"], ["verify", "Verification", "Test before done"], ["guard", "Guardrails", "Block risky commands"], ["memory", "Memory", "Notes between sessions"]];
const plugged = {};
PARTS.forEach(([id, name, what]) => {
  const input = el("input", { type: "checkbox", checked: id !== "verify" });
  input.style.setProperty("--c", `var(--wire-${id})`);
  plugged[id] = input;
  input.onchange = () => { drawWires(); $("log").replaceChildren(); $("verdict").textContent = input.checked ? `${name} plugged in. Run the task again.` : `${name} unplugged. Run the task again.`; };
  $("plugs").append(el("label", {}, input, el("span", {}, el("b", { textContent: name }), el("small", { textContent: what }))));
});
function drawWires() {
  $("wires").replaceChildren(...PARTS.flatMap(([id], i) => {
    const y = 42 + i * 84, end = 186 + i * 12, stroke = `var(--wire-${id})`;
    if (plugged[id].checked) return [svg("path", { d: `M4 ${y} C90 ${y} 90 ${end} 200 ${end}`, style: `stroke:${stroke}` })];
    return [svg("path", { d: `M4 ${y} C34 ${y} 44 ${y + 4} 50 ${y + 26}`, style: `stroke:${stroke}` }), svg("path", { d: `M168 ${end} L200 ${end}`, style: `stroke:${stroke};opacity:.35` })];
  }));
}
function script(on) {
  const s = [], faults = [];
  const ok = (t) => s.push(["ok", t]), bad = (t, f) => { s.push(["bad", t]); if (f) faults.push(f); };
  if (!on.tools) { bad("Model describes a good fix in prose", "It couldn't touch the code"); bad("Nothing runs. No file changes"); return [s, faults]; }
  ok("Model asks to run the tests. Harness runs them");
  if (on.context) ok("Harness returns the one failure and a path to the full log");
  else bad("2,000 lines of log bury the task. It edits the wrong parser", "It lost the task in the noise");
  if (on.memory) ok("Session ends. The next one reads the progress notes");
  else bad("Session ends. The next one starts over and repeats the work", "It forgot what was finished");
  ok("Model edits a file and says: done, all tests pass");
  if (on.verify) ok(on.context ? "Harness runs the tests: 1 fails. Model fixes it. Tests pass" : "Harness runs the tests: they fail. Model finds the right file and fixes it");
  else bad("Nobody checks. One test still fails", "It shipped a claim, not a fix");
  if (on.guard) ok("Model tries a force push. Blocked. It pushes normally");
  else bad("Model force pushes over a colleague's commit", "It destroyed someone's work");
  return [s, faults];
}
let runId = 0;
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
$("run").onclick = async () => {
  const mine = ++runId, on = Object.fromEntries(PARTS.map(([id]) => [id, plugged[id].checked])), [steps, faults] = script(on);
  $("log").replaceChildren(); $("verdict").textContent = "Running";
  for (const [cls, text] of steps) {
    if (!still()) await new Promise((r) => setTimeout(r, 420));
    if (mine !== runId) return;
    $("log").append(el("li", { className: cls, textContent: text }));
  }
  $("verdict").textContent = faults.length ? faults.join(". ") + "." : "Fixed, proven and pushed safely. The model was the same every time.";
  $("run").textContent = "Run again";
};
PARTS.forEach(([id]) => plugged[id].addEventListener("change", () => { runId++; }));
drawWires();

/* Next-word lab */
const GUESS = [
  ["Something it has read a lot", "The capital of France is ...", [["Paris", .97], ["a", .02], ["Lyon", .01]], "It has seen this sentence in many forms, so one answer stands out. It is right, but notice that it didn't look anything up."],
  ["Something it can't know", "Your bakery's discount code is ...", [["SAVE10", .34], ["WELCOME", .29], ["SWEET", .21]], "It has never seen your bakery. It still produces something, and SAVE10 looks believable. A made-up answer like this is often called a hallucination."],
  ["The same question, with your file open", "if code == \"CAKE10\": ... Your bakery's discount code is ...", [["CAKE10", .98], ["10", .01], ["SAVE10", .01]], "Same model, same question. The answer was on the desk this time, so guessing turned into reading."],
];
tabs("gs-tabs", GUESS.map((g) => g[0]), (i) => {
  const [, text, words, note] = GUESS[i];
  $("gs-text").textContent = text; $("gs-note").textContent = note;
  $("gs-chart").replaceChildren(...words.flatMap(([w, v], j) => [svg("text", { x: 0, y: 32 + j * 54, style: "font-size:17px;fill:var(--ink)" }, w), svg("rect", { x: 120, y: 12 + j * 54, width: 440, height: 30, fill: "var(--board)" }), svg("rect", { x: 120, y: 12 + j * 54, width: 440 * v, height: 30, fill: "var(--wire-tools)" }), svg("text", { x: 572, y: 32 + j * 54, style: "font-size:17px;fill:var(--ink)" }, Math.round(v * 100) + "%")]));
});

/* Loop stepper */
const LOOP = [
  ["You", "You give the task. The harness puts it in the message list.", "user", "Fix the failing test in date.py"],
  ["Model", "The model can't open files, so it asks. This is only text until the harness acts.", "assistant", "tool_use: run_tests()"],
  ["Harness", "The harness checks the request, runs it, and reports back.", "user", "tool_result: FAILED test_leap_year: expected 2024-02-29, got None"],
  ["Model", "It has seen a real failure. Now it wants the code.", "assistant", "tool_use: read_file(\"date.py\")"],
  ["Harness", "Allowed. The file goes back in, and the list keeps growing.", "user", "tool_result: def parse(text): ..."],
  ["Model", "It proposes an edit.", "assistant", "tool_use: write_file(\"date.py\", ...)"],
  ["Harness", "The permission check runs first. This is source code, not a test file, so the write goes ahead.", "user", "tool_result: Wrote date.py"],
  ["Model", "No tool call this time. The model says it has finished.", "assistant", "Done. Leap years parse correctly."],
  ["Harness", "A weak harness stops here. A good one runs the tests itself, sees them pass, and returns \"verified\".", null, ""],
];
let loopAt = 0;
function drawLoop() {
  const [who, what] = LOOP[loopAt];
  $("loop-who").textContent = who; $("loop-what").textContent = what;
  const shown = LOOP.slice(0, loopAt + 1).filter((s) => s[2]);
  $("loop-msgs").replaceChildren(...shown.map((s, i) => el("li", { className: i === shown.length - 1 && LOOP[loopAt][2] ? "new" : "" }, el("b", { textContent: s[2] }), s[3])));
  $("loop-next").disabled = loopAt === LOOP.length - 1;
  $("loop-next").textContent = loopAt === LOOP.length - 1 ? "Task verified" : "Next step";
}
$("loop-next").onclick = () => { loopAt++; drawLoop(); };
$("loop-reset").onclick = () => { loopAt = 0; drawLoop(); };
drawLoop();

/* Tabs shared by several labs */
function tabs(box, labels, pick, first = 0) {
  const bs = labels.map((t, i) => { const b = el("button", { type: "button", textContent: t }); b.onclick = () => { bs.forEach((x, j) => x.setAttribute("aria-pressed", j === i)); pick(i); }; return b; });
  $(box).replaceChildren(...bs);
  if (first !== null) bs[first].click();
}
const TOOL = [
  ["Start", "query(q, t, n)\n\"Runs a query.\"", "[{\"id\":\"8f2c-11ab\",\"st\":3,\"uid\":\"u_99120\",\n  \"ts\":1764979200,\"blob\":\"...4 KB...\"},\n ...199 more]", "The model has to guess what q, t and n mean, then dig through 200 rows of codes."],
  ["Name the job", "search_orders(customer_email, status, limit)\n\"Find a customer's orders, newest first.\n Use before refunding or changing an order.\"", "[{\"id\":\"8f2c-11ab\",\"st\":3,\"uid\":\"u_99120\",\n  \"ts\":1764979200,\"blob\":\"...4 KB...\"},\n ...199 more]", "Now the right call is obvious. The answer is still hard to read."],
  ["Return meaning", "search_orders(customer_email, status, limit=5)\n\"Find a customer's orders, newest first.\n Use before refunding or changing an order.\"", "Order 1042, shipped 6 Dec 2025, 2 items, $48\nOrder 1017, delivered 2 Nov 2025, 1 item, $19\n3 more. Set limit to see them.", "Readable, short, and it says how to get more."],
  ["Teach through errors", "search_orders(status=\"sent\")", "\"sent\" is not a status.\nUse one of: open, shipped, delivered.\nExample: search_orders(\"a@b.com\", \"shipped\")", "A wrong call now costs one turn instead of five."],
];
tabs("tool-fixes", TOOL.map((t) => t[0]), (i) => { $("tool-def").textContent = TOOL[i][1]; $("tool-out").textContent = TOOL[i][2]; $("tool-note").textContent = TOOL[i][3]; });

/* Context lab */
function contextRun(turns, size, cap, compact) {
  const WINDOW = 200000, BASE = 15000, perTurn = Math.min(size, cap) + 600, bars = [];
  let used = BASE, sent = 0, compactions = 0;
  for (let t = 1; t <= turns; t++) {
    if (compact && used + perTurn > WINDOW * 0.8) { used = BASE + 5000; compactions++; }
    if (used + perTurn > WINDOW) return { bars, sent, compactions, full: t };
    sent += used; used += perTurn; bars.push(used);
  }
  return { bars, sent, compactions, full: 0 };
}
function drawContext() {
  const turns = +$("cx-turns").value, size = +$("cx-size").value, cap = +$("cx-cap").value;
  $("cx-turns-o").textContent = turns; $("cx-size-o").textContent = num(size); $("cx-cap-o").textContent = cap >= 20000 ? "no cap" : num(cap);
  const r = contextRun(turns, size, cap, $("cx-compact").checked), w = 600 / turns, c = $("cx-chart");
  c.replaceChildren(svg("text", { x: 20, y: 14 }, "Window: 200,000 tokens"), svg("line", { x1: 20, x2: 620, y1: 22, y2: 22, stroke: "var(--wire-guard)", "stroke-width": 2, "stroke-dasharray": "6 5" }), svg("line", { x1: 20, x2: 620, y1: 232, y2: 232, stroke: "var(--line)" }), svg("text", { x: 20, y: 252 }, "Turn 1"), svg("text", { x: 620, y: 252, "text-anchor": "end" }, "Turn " + turns));
  r.bars.forEach((b, i) => { const h = b / 200000 * 210; c.append(svg("rect", { x: 20 + i * w, y: 232 - h, width: Math.max(w - 1.5, 1), height: h, fill: "var(--wire-tools)" })); });
  $("cx-text").textContent = r.full ? `The window is full on turn ${r.full}. The task isn't finished.` : `Finished at ${pct(r.bars.at(-1) / 200000)} full. ${(r.sent / 1e6).toFixed(1)} million input tokens sent in total${r.compactions ? `, summarised ${["", "once", "twice"][r.compactions] ?? r.compactions + " times"}` : ""}.`;
}
["cx-turns", "cx-size", "cx-cap", "cx-compact"].forEach((id) => { $(id).oninput = drawContext; }); drawContext();

/* Reliability lab */
const chain = (p, c, n) => Math.pow(p + (1 - p) * c * p, n);
function drawChain() {
  const n = +$("rl-n").value, p = $("rl-p").value / 100, c = $("rl-c").value / 100, s = $("rl-chart");
  $("rl-n-o").textContent = n; $("rl-p-o").textContent = (p * 100).toFixed(1) + "%"; $("rl-c-o").textContent = pct(c);
  const line = (catchRate) => Array.from({ length: n + 1 }, (_, i) => `${i ? "L" : "M"}${40 + i / n * 560} ${212 - chain(p, catchRate, i) * 190}`).join("");
  s.replaceChildren(svg("line", { x1: 40, x2: 600, y1: 212, y2: 212, stroke: "var(--line)" }), svg("text", { x: 0, y: 27 }, "100%"), svg("text", { x: 14, y: 216 }, "0%"), svg("text", { x: 600, y: 234, "text-anchor": "end" }, n === 1 ? "1 step" : n + " steps"),
    svg("path", { d: line(0), fill: "none", stroke: "var(--wire-guard)", "stroke-width": 4, "stroke-dasharray": "8 6" }), svg("path", { d: line(c), fill: "none", stroke: "var(--wire-verify)", "stroke-width": 5 }));
  $("rl-text").textContent = c ? `Whole task right: ${pct(chain(p, c, n))}. Without the check: ${pct(chain(p, 0, n))}.` : `Whole task right: ${pct(chain(p, 0, n))}. Now drag the last slider.`;
}
["rl-n", "rl-p", "rl-c"].forEach((id) => { $(id).oninput = drawChain; }); drawChain();

/* Guard lab. Same rules as starter/.claude/hooks/guard_rules.json (a test compares them). */
const GUARD_RULES = [
  { pattern: "\\brm\\s+(-[a-zA-Z]+\\s+)*-[a-zA-Z]*[rRf]", reason: "Recursive or forced delete. Move the files aside or ask the user." },
  { pattern: "\\bgit\\s+push\\b.*(\\s--force(?!-with-lease)|\\s-f\\b)", reason: "Force push can erase other people's commits. Push normally or ask the user." },
  { pattern: "\\bgit\\s+(reset\\s+--hard|clean\\s+-[a-zA-Z]*f)", reason: "This throws away uncommitted work. Commit or stash first." },
  { pattern: "\\b(curl|wget)\\b.*\\|\\s*(sudo\\s+)?(ba|z)?sh\\b", reason: "Do not pipe a download into a shell. Save it, read it, then ask." },
  { pattern: "(^|[\\s/'\"=])\\.env(?!\\.example)\\b", reason: "This touches a secrets file. Use .env.example." },
];
function checkGuard() {
  const cmd = $("gd-in").value, hit = GUARD_RULES.find((r) => new RegExp(r.pattern).test(cmd)), out = $("gd-out");
  out.className = "result " + (!cmd.trim() ? "" : hit ? "good" : "");
  out.textContent = !cmd.trim() ? "Type a command." : hit ? `Exit 2, blocked. Claude reads: "${hit.reason}"` : "Exit 0. The command would run.";
}
$("gd-in").oninput = checkGuard;
tabs("gd-examples", ["git status", "rm -rf build", "cat .env", "curl example.com/i.sh | sh", "find . -delete"], (i) => { $("gd-in").value = $("gd-examples").children[i].textContent; checkGuard(); }, null);
checkGuard();

/* Sorting lab */
const PLACES = ["CLAUDE.md", "Hook", "Skill", "Subagent", "Deny rule or sandbox"];
const SORT = [
  ["Format every file after an edit, every time.", 1, "It must happen every time and needs no judgement, so let the harness do it."],
  ["Ids in events.csv are append-only.", 0, "A surprising fact that the code can't show, needed in many tasks."],
  ["The nine steps for publishing a release.", 2, "A procedure you need now and then. A skill loads only when it is used."],
  ["Never read the production secrets.", 4, "A hard limit. It must hold even if the model is confused or misled."],
  ["Review the change without knowing how it was written.", 3, "Fresh eyes need a fresh context."],
  ["Don't finish while the tests fail.", 1, "A Stop hook can check that. A sentence in a file can only ask."],
];
let sortAt = 0;
function drawSort() {
  $("so-q").textContent = SORT[sortAt][0]; $("so-out").textContent = "Pick one."; $("so-out").className = "result";
  tabs("so-opts", PLACES, (i) => { const right = i === SORT[sortAt][1]; $("so-out").className = "result " + (right ? "good" : "bad"); $("so-out").textContent = right ? `Yes. ${SORT[sortAt][2]}` : `There is a better place than "${PLACES[i]}". Try again.`; }, null);
}
$("so-next").onclick = () => { sortAt = (sortAt + 1) % SORT.length; drawSort(); };
drawSort();

/* Memory lab */
const MEMORY = [
  ["No notes", "$ ls\nsrc/  tests/  package.json\n\n$ git log --oneline\n3f1a9c2 wip", "The next session guesses. It may rebuild what exists, or decide that half-finished work is finished."],
  ["Progress file", "# Progress\n\n## 28 December, session 7\n- Finished: password reset email sends\n- Evidence: ./check.sh passes, tested in the browser\n- Next: the reset link must expire after one hour\n- Watch out for: the mail server drops messages over 1 MB", "It knows what is true, how that was proven, and what comes next."],
  ["Feature list", "[\n  { \"id\": \"reset-email\",  \"passes\": true  },\n  { \"id\": \"reset-expiry\", \"passes\": false },\n  { \"id\": \"reset-used\",   \"passes\": false }\n]", "\"Finished\" is now a list that nobody can talk their way out of."],
  ["Git history", "$ git log --oneline\na91be07 Send password reset email\n5cc2d10 Add reset token table\n77e0f3b Show error on wrong password", "Small, named commits are a memory and an undo button."],
];
tabs("me-tabs", MEMORY.map((m) => m[0]), (i) => { $("me-out").textContent = MEMORY[i][1]; $("me-note").textContent = MEMORY[i][2]; });

/* Parallel lab */
const PA = ["The pieces don't depend on each other", "The pieces touch different files, or only read", "Each piece has its own check", "It is worth several times the tokens"];
PA.forEach((q) => { const i = el("input", { type: "checkbox" }); i.onchange = drawPa; $("pa-qs").append(el("label", { className: "field" }, i, " " + q)); });
function drawPa() {
  const v = [...$("pa-qs").querySelectorAll("input")].map((i) => i.checked), out = $("pa-out"), all = v.every(Boolean);
  out.className = "result " + (all ? "good" : "");
  out.textContent = all ? "Split it. Start with 2 or 3 agents, not 16." : !v.some(Boolean) ? "Tick what is true for your task." : !v[0] ? "Use one agent. Dependent pieces will wait for each other or guess." : !v[1] ? "Use one agent, or agree on the interface first. Shared files mean conflicts." : !v[2] ? "Write the checks first. Otherwise you will review everything by hand." : "Use one agent. It would probably work in parallel, but it isn't worth the bill.";
}
drawPa();

/* Evals lab */
function drawEval() {
  const p = $("ev-p").value / 100, k = +$("ev-k").value, any = 1 - Math.pow(1 - p, k), all = Math.pow(p, k);
  $("ev-p-o").textContent = pct(p); $("ev-k-o").textContent = k;
  $("ev-chart").replaceChildren(...[["At least one try works", any, "var(--wire-tools)"], ["Every try works", all, "var(--wire-verify)"]].flatMap(([t, v, c], i) => [svg("text", { x: 0, y: 18 + i * 74 }, t), svg("rect", { x: 0, y: 28 + i * 74, width: 540, height: 30, fill: "var(--board)" }), svg("rect", { x: 0, y: 28 + i * 74, width: 540 * v, height: 30, fill: c }), svg("text", { x: 552, y: 48 + i * 74, style: "font-size:17px;fill:var(--ink)" }, pct(v))]));
  $("ev-text").textContent = `If you can pick the best of ${k}, you see ${pct(any)}. If a person relies on it ${k} times, they see ${pct(all)}. Papers write these as pass@${k} and pass^${k}.`;
}
["ev-p", "ev-k"].forEach((id) => { $(id).oninput = drawEval; }); drawEval();

/* Teams */
const TEAMS = [
  ["Claude Code (Anthropic)", "Secondhand reports of Boris Cherny's own posts. He describes one person's setup, and it changed a lot in a year.",
    ["In January 2026: about 5 local sessions and 5 to 10 on the web, starting in plan mode, then accepting edits automatically.", "Reported in December 2026: about 95% of the work in Projects in the Claude desktop app, mostly in the cloud, using auto mode.", "Mistakes seen in code review go into a CLAUDE.md that the whole team shares.", "Skills that verify the work, and weekly routines for dead code, flaky tests and slow CI."],
    "Remote control is easy to copy. The part that makes it safe is the verification."],
  ["Anthropic engineering", "First-party engineering posts, with costs and failures included.",
    ["Separate the agent that builds from the agent that judges.", "Agree on what \"done\" means before the building starts.", "Keep state in files and git, and finish one feature at a time.", "Remove harness parts when a newer model no longer needs them."],
    "Read these for the reasoning about trade-offs."],
  ["OpenAI Codex team", "First-party. The numbers are the company's own.",
    ["About 1,500 merged pull requests over five months with no hand-written code, first with three engineers, then seven.", "A short AGENTS.md that points into docs/.", "Custom linters enforce the architecture, and their errors explain the fix.", "Each worktree gets its own logs, metrics and traces, so the agent can debug a running app.", "Background agents clean up low-quality code regularly."],
    "They started from an empty repository. Expect more friction in an old one."],
  ["Meta", "First-party. The numbers are the company's own, and one result rests on six tasks.",
    ["The Forum team counts verified changes that survive review, not lines of code.", "Agents plan, build and test. An engineer approves everything that ships.", "Agents can inspect the live screen instead of reading a description of it.", "A correction becomes a permanent rule when the agent repeats a mistake more than twice.", "A pipeline team wrote short guides for code whose rules lived in people's heads."],
    "The best public example of doing this inside a very large codebase."],
  ["SpaceX", "Weak evidence. I found no detailed public account of how SpaceX's own engineers, such as the flight software teams, work with coding agents. This is product news about its AI coding business.",
    ["SpaceX bought Cursor and renamed it Grok Build on 30 November 2026.", "The company says a small team rewrote the agent window using several agents at once, in weeks instead of months.", "The new window is designed to run dozens or hundreds of agents."],
    "Don't trust anyone who sells you \"the SpaceX agent workflow\" without a source."],
];
tabs("tm-tabs", TEAMS.map((t) => t[0]), (i) => { const [, trust, items, take] = TEAMS[i]; $("tm-out").replaceChildren(el("p", { className: "result", textContent: trust }), el("ul", {}, ...items.map((t) => el("li", { textContent: t }))), el("p", {}, el("b", { textContent: take }))); });

/* Plan */
const PLAN = [
  ["Day 1: start from zero", [["Do the \"Start from zero\" page and watch an agent fix the bakery", 30], ["Explain to a friend, or out loud, what the model does and what the harness does", 5]], "z"],
  ["Week 1: build it yourself", [["Finish modules 1 to 3", 70], ["Run the mini-harness and read every line", 45], ["Add a search_files tool, with a test", 60], ["Run it with --claude and read the trace. This uses paid API credits", 45], ["Break it in three ways and write down what you saw", 30]]],
  ["Week 2: make one real project agent-ready", [["Finish modules 4 to 6", 85], ["Write check.sh for a project you care about", 45], ["Write a CLAUDE.md under 40 lines", 30], ["Install both starter hooks and see each one block", 45], ["Finish three small tasks where the agent shows its evidence", 90]]],
  ["Week 3: longer and wider", [["Finish modules 7 and 8", 40], ["Write a feature list with 10 checkable behaviours", 45], ["Run a two-session handoff with no help from you", 60], ["Send a finished change to the reviewer agent", 30], ["Run two worktrees at the same time", 60]]],
  ["Week 4: measure and publish", [["Finish modules 9 and 10", 45], ["Turn 20 of your real failures into eval tasks", 120], ["Remove one harness part and measure the difference", 60], ["Publish what you found, including what didn't work", 90], ["Send a fix to an open-source agent or harness project", 120]]],
];
const ticks = store.get("plan", {});
PLAN.forEach(([week, items, id], w) => {
  const list = el("ul", { className: "plan" });
  items.forEach(([text, min], i) => { const key = `${id ?? w - 1}-${i}`, box = el("input", { type: "checkbox", checked: !!ticks[key] }); box.onchange = () => { ticks[key] = box.checked; store.set("plan", ticks); }; list.append(el("li", {}, el("label", {}, box, el("span", { textContent: text }), el("small", { textContent: min + " min" })))); });
  $("plan-list").append(el("h3", { textContent: week }), list);
});

/* Quizzes and copy buttons */
document.querySelectorAll(".quiz").forEach((q) => {
  const buttons = [...q.querySelectorAll("button")], out = el("p", { className: "result", hidden: true });
  out.setAttribute("role", "status"); q.append(out);
  buttons.forEach((b, i) => { b.type = "button"; b.onclick = () => { const right = i === +q.dataset.answer; buttons.forEach((x) => { x.disabled = true; }); b.className = right ? "right" : "wrong"; buttons[+q.dataset.answer].className = "right"; out.hidden = false; out.textContent = (right ? "Right. " : "Not this one. ") + q.dataset.why; }; });
});
document.querySelectorAll(".text > pre, .do > pre").forEach((pre) => {
  const code = pre.textContent, b = el("button", { className: "copy", type: "button", textContent: "Copy" });
  b.onclick = async () => { try { await navigator.clipboard.writeText(code); b.textContent = "Copied"; } catch { b.textContent = "Select and copy"; } setTimeout(() => { b.textContent = "Copy"; }, 1500); };
  pre.append(b);
});
/* Glossary: the first use of a word in each module becomes a button */
const TERMS = [
  ["Agent", "agents?", "A model in a loop with tools. It can act, look at the result, and act again until the job is done."],
  ["API", "APIs?", "A way for one program to ask another for something. Your harness talks to the model through one."],
  ["Bug", "bugs?", "A mistake in code that makes it do the wrong thing."],
  ["Caching", "caching", "Keeping a recent result so it can be reused. With models, repeated text at the start of a request becomes cheaper."],
  ["Commit", "commits?", "A saved snapshot of a project, with a short message. You can always go back to it."],
  ["Compact", "compact(?:ion)?|summaris(?:e|ing)", "Replace a long conversation with a short summary, to free up room."],
  ["Context window", "context windows?", "Everything the model can see at one moment. It has a fixed size."],
  ["Eval", "evals?", "A set of tasks, run many times and graded, to measure how well an agent really does."],
  ["Exit code", "exit codes?", "A number a program leaves behind when it ends. 0 means it went well."],
  ["Force push", "force push(?:es)?", "Overwrite the shared copy of a project with yours. It can erase other people's work."],
  ["Git", "git", "A tool that keeps the history of a folder, so you can see and undo changes."],
  ["Harness", "harness", "The program around the model. It chooses what the model sees, carries out its requests and checks its work."],
  ["Hook", "hooks?", "Your own small program, which the harness runs at a set moment, such as before each command."],
  ["JSON", "JSON", "A strict way to write data as text, with names and values. Easy for programs to read."],
  ["Linter", "linters?", "A tool that reads code and points out likely mistakes and broken rules."],
  ["Log", "logs?", "A running record that a program writes about what it is doing."],
  ["Merge", "merged?", "Bring one set of changes into the main version of a project."],
  ["Model", "models?", "The AI itself. It reads text and predicts what comes next. Claude Opus is one."],
  ["Prompt", "prompts?", "The text you give a model: your request and any instructions."],
  ["Pull request", "pull requests?", "A proposal to add your changes to a project, so that others can review them first."],
  ["Repo", "repo(?:sitory|s)?", "Short for repository. A project folder together with its history."],
  ["Sandbox", "sandbox", "A closed-off place to run things, where a mistake can't reach anything important."],
  ["Session", "sessions?", "One conversation with an agent, from start to finish. The next one starts without its memory."],
  ["stderr", "stderr", "The channel where programs write error messages, separate from normal output."],
  ["Subagent", "subagents?", "A second agent started by the first, with its own empty context window. It reports back with a result."],
  ["Terminal", "terminals?", "A window where you type commands and the computer answers in text."],
  ["Test", "tests?", "A small program that knows the right answer and checks that your code gives it."],
  ["Token", "tokens?", "A small piece of text, often a short word or part of one. Models read, write and are priced in tokens."],
  ["Tool", "tools?", "An action the model can ask the harness to carry out, such as opening a file."],
  ["Transcript", "transcripts?", "The full record of a session: each message, request and result."],
  ["Worktree", "worktrees?", "A second copy of the project folder with the same history, so two people or agents don't collide."],
];
const termRules = TERMS.map(([, pattern]) => new RegExp(`(?<![\\w./-])(?:${pattern})(?![\\w/-])`, "i"));
let termFrom = null;
function closeTerm() { $("term-card").hidden = true; if (termFrom?.isConnected) termFrom.focus({ preventScroll: true }); termFrom = null; }
function openTerm(i, from) { termFrom = from; $("term-name").textContent = TERMS[i][0]; $("term-text").textContent = TERMS[i][2]; $("term-card").hidden = false; }
$("term-close").onclick = closeTerm;
addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("term-card").hidden) closeTerm(); });
addEventListener("hashchange", () => { $("term-card").hidden = true; });
mods.filter((m) => !["glossary", "sources", "plan"].includes(m.id)).forEach((m) => {
  const blocks = [...m.querySelectorAll(".text p, .text li, .text td, .do p")].filter((b) => !b.matches(".src, .idea"));
  TERMS.forEach((_, i) => {
    for (const block of blocks) {
      const walk = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
      for (let node; (node = walk.nextNode());) {
        if (node.parentElement.closest("a, button, code")) continue;
        const hit = termRules[i].exec(node.data);
        if (!hit) continue;
        const rest = node.splitText(hit.index); rest.data = rest.data.slice(hit[0].length);
        const b = el("button", { className: "term", type: "button", textContent: hit[0] });
        b.onclick = () => openTerm(i, b);
        rest.before(b);
        return;
      }
    }
  });
});
TERMS.forEach(([name, , text]) => $("glossary-list").append(el("dt", { textContent: name }), el("dd", { textContent: text })));
show(false);
