---
name: verify
description: Prove a change works in the running app, not only in tests. Use after editing code that a user can see or call.
---

# Verify a change

1. Run `./check.sh`. Stop and fix anything that fails.
2. Start the app: `REPLACE: your start command`.
3. Do what a user would do to reach the change. Use the browser or `curl`.
4. Try one bad input.
5. Report what you did and what you saw. Include the command output or a screenshot.

If you could not run a step, say which one and why. Never report it as passed.
