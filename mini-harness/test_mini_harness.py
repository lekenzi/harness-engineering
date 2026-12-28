import shutil
import tempfile
import unittest
from pathlib import Path

from mini_harness import Workspace, execute, run_agent, shorten
from models import Reply, ScriptedModel

TASK_DIR = Path(__file__).parent / "task"


class HarnessTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        shutil.copytree(TASK_DIR, folder.name, dirs_exist_ok=True)
        self.ws = Workspace(folder.name)

    def test_gate_turns_a_false_claim_into_a_fix(self):
        result = run_agent(ScriptedModel(), "fix", self.ws)
        self.assertEqual(result["status"], "verified")
        self.assertTrue(self.ws.run_tests()[0])

    def test_without_the_gate_the_false_claim_ships(self):
        result = run_agent(ScriptedModel(), "fix", self.ws, verify=False)
        self.assertEqual(result["status"], "claimed")
        self.assertFalse(self.ws.run_tests()[0])

    def test_turn_cap_stops_a_model_that_never_succeeds(self):
        result = run_agent(ScriptedModel(repair=0.0), "fix", self.ws, max_turns=5)
        self.assertEqual(result, {"status": "out_of_turns", "turns": 5, "answer": ""})

    def test_refusal_is_not_reported_as_success(self):
        class Refuses:
            def reply(self, messages, tools):
                return Reply("refusal", [])
        self.assertEqual(run_agent(Refuses(), "fix", self.ws)["status"], "stopped:refusal")

    def test_cannot_leave_the_workspace(self):
        for path in ("../secret", "/etc/passwd"):
            text, error = execute(self.ws, "read_file", {"path": path})
            self.assertTrue(error)
            self.assertIn("outside the workspace", text)

    def test_cannot_edit_the_tests(self):
        before = (self.ws.root / "test_slugify.py").read_text()
        _, error = execute(self.ws, "write_file", {"path": "test_slugify.py", "content": ""})
        self.assertTrue(error)
        self.assertEqual((self.ws.root / "test_slugify.py").read_text(), before)

    def test_bad_calls_come_back_as_helpful_errors(self):
        self.assertIn("no tool called", execute(self.ws, "bash", {})[0])
        self.assertIn("'path'", execute(self.ws, "read_file", {})[0])
        self.assertTrue(execute(self.ws, "read_file", {"path": "missing.py"})[1])

    def test_long_output_keeps_both_ends(self):
        text = shorten("START" + "x" * 9000 + "END", 100)
        self.assertTrue(text.startswith("START") and text.endswith("END"))
        self.assertLess(len(text), 160)


if __name__ == "__main__":
    unittest.main()
