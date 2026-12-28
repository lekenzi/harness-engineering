#!/usr/bin/env python3
"""Stop hook: Claude may finish only when ./check.sh passes.

Quiet on success. On failure, exit 2 sends the last lines back to Claude.
Claude Code itself overrides a gate that keeps blocking, so this cannot loop forever.
"""
import os
import subprocess
import sys

root = os.environ.get("CLAUDE_PROJECT_DIR", ".")
try:
    done = subprocess.run(["bash", "check.sh"], cwd=root, capture_output=True, text=True, timeout=300)
    failed, output = done.returncode != 0, done.stdout + done.stderr
except subprocess.TimeoutExpired:
    failed, output = True, "check.sh ran longer than 5 minutes."

if failed:
    print("check.sh failed. Fix the cause, then finish.\n" + "\n".join(output.splitlines()[-30:]), file=sys.stderr)
    sys.exit(2)
