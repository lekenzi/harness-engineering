"""Measure the harness instead of trusting one good run.

Every trial gets a fresh copy of the task. The grader checks the final state of
the files, not what the model said. The model is the scripted stand-in, so these
numbers teach the method. They say nothing about any real model.
"""
import shutil
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from demo import HERE, TASK
from mini_harness import Workspace, run_agent
from models import ScriptedModel

TRIALS = 40


def trial(seed, verify):
    with tempfile.TemporaryDirectory() as folder:
        shutil.copytree(HERE / "task", folder, dirs_exist_ok=True)
        workspace = Workspace(folder)
        model = ScriptedModel(first_try=0.6, repair=0.7, seed=seed)
        result = run_agent(model, TASK, workspace, verify=verify)
        passed, _ = workspace.run_tests()
        return passed, result["status"]


def main():
    print(f"{TRIALS} trials each, same scripted model\n")
    print("harness        pass rate   any of 3   all of 3   claimed but broken")
    for name, verify in (("no verify", False), ("verify gate", True)):
        with ThreadPoolExecutor(4) as pool:
            outcomes = list(pool.map(lambda s: trial(s, verify), range(TRIALS)))
        rate = sum(passed for passed, _ in outcomes) / TRIALS
        lies = sum(status in ("claimed", "verified") and not passed for passed, status in outcomes)
        print(f"{name:<13}{rate:>10.0%}{1 - (1 - rate) ** 3:>11.0%}{rate ** 3:>11.0%}{lies:>16}")


if __name__ == "__main__":
    main()
