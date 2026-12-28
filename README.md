# Harness engineering

**Open the guide: https://lekenzi.github.io/harness-engineering/**

A hands-on way to learn agentic coding. An agent is a model plus the harness around it: tools, context, verification, guardrails and memory. Here you unplug each part, watch what fails, and then build your own.

New to all of this? The guide starts from zero and explains every term. One small example, a bakery that charges the wrong price, runs through every module.

## Start in two minutes

```bash
git clone https://github.com/lekenzi/harness-engineering
cd harness-engineering/mini-harness
python3 demo.py               # the harness catches a false "done"
python3 demo.py --no-verify   # the same model ships broken code
```

This needs Python 3.10 or newer. It runs offline and costs nothing, because the model is a scripted stand-in.

## What is here

| Folder | What it is |
| --- | --- |
| `index.html`, `assets/` | The interactive guide. Plain HTML, CSS and JavaScript, no build step |
| `practice/bakery/` | A tiny shop with one bug, for your first session with an agent |
| `mini-harness/` | A small agent harness to read, run and break, with tests and an eval |
| `starter/` | Files to copy into your own project for Claude Code: hooks, a reviewer agent, a verify skill, a short CLAUDE.md and handoff files |

## Run it with a real model

```bash
pip install anthropic
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
python3 demo.py --claude
```

This uses Claude Opus 5.6 and paid API credits. That model requires 30-day data retention. If Claude declines a request, the API may answer with a fallback model.

## Use the starter kit

1. Copy the contents of `starter/` into a test project. Don't overwrite files you already have there.
2. Put your test command in `check.sh`. Until you do, the Stop hook keeps sending Claude back to work.
3. Replace each `REPLACE:` line.
4. Ask Claude Code to run `git reset --hard` and confirm that the hook blocks it.

The hooks catch accidents. They aren't a security boundary, and neither is the mini-harness: it runs model-written code on your machine. Use a container or VM for anything you don't trust.

## Check the repo

```bash
python3 -m unittest discover tests
(cd mini-harness && python3 -m unittest)
```

## Sources

The guide links its sources in every module, and lists them all under [Sources](https://lekenzi.github.io/harness-engineering/#sources). Numbers from company posts are the companies' own. This is an independent study guide, not affiliated with any company it mentions.
