#!/usr/bin/env python3
"""PreToolUse hook: refuse a few dangerous shell commands.

Exit 2 blocks the call and shows stderr to Claude. Any other non-zero code does
not block, so every failure in here must also end in exit 2.
A pattern list catches accidents. It is not a security boundary: use a sandbox.
"""
import json
import re
import sys
from pathlib import Path

try:
    command = json.load(sys.stdin)["tool_input"]["command"]
    rules = json.loads(Path(__file__).with_name("guard_rules.json").read_text())
    reason = next((r["reason"] for r in rules if re.search(r["pattern"], command)), None)
except Exception as error:
    reason = f"The guard hook could not check this command: {error!r}"

if reason:
    print(f"Blocked: {reason}", file=sys.stderr)
    sys.exit(2)
