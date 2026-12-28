"""A coding-agent harness small enough to read in one sitting.

The model only ever *asks*. Everything that touches the world happens here:
tools, permission gate, output limits, the verify gate, the turn cap, the trace.

This is a teaching harness, not a sandbox. run_tests executes code the model
wrote, on your machine. Use a container or VM for anything you do not trust.
"""
import json
import subprocess
import sys
from pathlib import Path

MAX_TOOL_CHARS = 2_000

TOOLS = [
    {
        "name": "list_files",
        "description": "List every file in the workspace, one relative path per line.",
        "input_schema": {"type": "object", "properties": {}, "additionalProperties": False},
    },
    {
        "name": "read_file",
        "description": "Read one text file. Use this before writing to a file.",
        "input_schema": {
            "type": "object",
            "properties": {"path": {"type": "string", "description": "Relative path, e.g. slugify.py"}},
            "required": ["path"],
            "additionalProperties": False,
        },
    },
    {
        "name": "write_file",
        "description": "Replace a file's whole content. Test files are read-only.",
        "input_schema": {
            "type": "object",
            "properties": {
                "path": {"type": "string", "description": "Relative path, e.g. slugify.py"},
                "content": {"type": "string", "description": "The complete new file content"},
            },
            "required": ["path", "content"],
            "additionalProperties": False,
        },
    },
    {
        "name": "run_tests",
        "description": "Run the unit tests. Returns PASSED, or FAILED with the end of the output.",
        "input_schema": {"type": "object", "properties": {}, "additionalProperties": False},
    },
]
REQUIRED = {t["name"]: t["input_schema"].get("required", []) for t in TOOLS}


def shorten(text, limit=MAX_TOOL_CHARS):
    """Keep the head and the tail: errors usually sit at one end or the other."""
    if len(text) <= limit:
        return text
    half = limit // 2
    return f"{text[:half]}\n[... {len(text) - limit} characters cut ...]\n{text[-half:]}"


class Workspace:
    def __init__(self, root):
        self.root = Path(root).resolve()

    def resolve(self, relative):
        path = (self.root / relative).resolve()
        if not path.is_relative_to(self.root):
            raise PermissionError(f"{relative} is outside the workspace. Use a relative path.")
        return path

    def run_tests(self):
        try:
            done = subprocess.run(
                [sys.executable, "-m", "unittest", "-q"],
                cwd=self.root, capture_output=True, text=True, timeout=20,
            )
        except subprocess.TimeoutExpired:
            return False, "FAILED: the tests ran longer than 20 seconds. Look for an endless loop."
        if done.returncode == 0:
            return True, "PASSED"
        return False, shorten("FAILED\n" + done.stderr)


def permission(name, args):
    """Return a reason to refuse the call, or None to allow it."""
    if name == "write_file" and Path(args["path"]).name.startswith("test_"):
        return "Test files are read-only. Fix the code, not the test."
    return None


def execute(workspace, name, args):
    """Run one tool call. Returns (text, is_error). Errors go back to the model."""
    if name not in REQUIRED:
        return f"There is no tool called {name}. Tools: {', '.join(REQUIRED)}.", True
    for key in REQUIRED[name]:
        if not isinstance(args.get(key), str):
            return f"{name} needs a string called '{key}'.", True
    refusal = permission(name, args)
    if refusal:
        return refusal, True
    try:
        if name == "list_files":
            files = (p for p in workspace.root.rglob("*") if p.is_file() and "__pycache__" not in p.parts)
            return "\n".join(sorted(str(p.relative_to(workspace.root)) for p in files)), False
        if name == "read_file":
            return shorten(workspace.resolve(args["path"]).read_text()), False
        if name == "write_file":
            workspace.resolve(args["path"]).write_text(args["content"])
            return f"Wrote {args['path']}.", False
        passed, report = workspace.run_tests()
        return report, not passed
    except (OSError, UnicodeDecodeError) as error:
        return str(error), True


def run_agent(model, task, workspace, max_turns=12, verify=True, trace=None):
    """The agent loop. Returns {"status", "turns", "answer"}."""
    messages = [{"role": "user", "content": task}]

    def log(kind, **data):
        if trace is not None:
            trace.append({"kind": kind, **data})

    for turn in range(1, max_turns + 1):
        reply = model.reply(messages, TOOLS)
        messages.append({"role": "assistant", "content": reply.content})
        log("model", turn=turn, stop=reply.stop, text=reply.text, calls=[c[1] for c in reply.calls])

        if reply.stop == "tool_use":
            results = []
            for call_id, name, args in reply.calls:
                text, is_error = execute(workspace, name, args)
                log("tool", turn=turn, name=name, error=is_error, text=text)
                results.append({
                    "type": "tool_result", "tool_use_id": call_id,
                    "content": text, "is_error": is_error,
                })
            messages.append({"role": "user", "content": results})
            continue

        if reply.stop != "end_turn":
            # refusal, max_tokens and anything new: stop and say so.
            return {"status": f"stopped:{reply.stop}", "turns": turn, "answer": reply.text}

        # The model says it is done. That is a claim, so check it.
        if verify:
            passed, report = workspace.run_tests()
            log("verify", turn=turn, passed=passed)
            if not passed:
                messages.append({"role": "user", "content": f"Not done yet. The tests say:\n{report}"})
                continue
            return {"status": "verified", "turns": turn, "answer": reply.text}
        return {"status": "claimed", "turns": turn, "answer": reply.text}

    return {"status": "out_of_turns", "turns": max_turns, "answer": ""}


def save_trace(trace, path):
    Path(path).write_text("".join(json.dumps(row) + "\n" for row in trace))
