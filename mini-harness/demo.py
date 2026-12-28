"""Run one task and print what happened.

    python3 demo.py                 scripted model, verify gate on
    python3 demo.py --no-verify     same model, gate unplugged
    python3 demo.py --claude        a real Claude model (costs money)
"""
import argparse
import shutil
import tempfile
from pathlib import Path

from mini_harness import Workspace, run_agent, save_trace
from models import ClaudeModel, ScriptedModel

HERE = Path(__file__).parent
TASK = "The tests for slugify.py fail. Fix slugify.py so they pass."


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--no-verify", action="store_true")
    parser.add_argument("--claude", action="store_true")
    options = parser.parse_args()

    model = ClaudeModel() if options.claude else ScriptedModel()
    with tempfile.TemporaryDirectory() as folder:
        shutil.copytree(HERE / "task", folder, dirs_exist_ok=True)
        workspace, trace = Workspace(folder), []
        result = run_agent(model, TASK, workspace, verify=not options.no_verify, trace=trace)
        truth, _ = workspace.run_tests()

    for row in trace:
        if row["kind"] == "model":
            print(f"turn {row['turn']}  model   {', '.join(row['calls']) or row['text']}")
        elif row["kind"] == "tool":
            print(f"        harness {row['name']}: {row['text'].splitlines()[0] if row['text'] else ''}")
        else:
            print(f"        verify  {'tests pass' if row['passed'] else 'tests FAIL, sent back to the model'}")
    save_trace(trace, HERE / "trace.jsonl")
    print(f"\nThe harness reports: {result['status']}")
    print(f"The tests say:       {'fixed' if truth else 'still broken'}")


if __name__ == "__main__":
    main()
