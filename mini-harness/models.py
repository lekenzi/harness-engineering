"""Two interchangeable models: a scripted stand-in and Claude."""
import random
from dataclasses import dataclass, field


@dataclass
class Reply:
    stop: str
    content: object                             # sent back to the model unchanged
    text: str = ""
    calls: list = field(default_factory=list)   # (id, tool name, input)


GOOD = '''import re


def slugify(title):
    return re.sub(r"[^a-z0-9]+", "-", title.lower()).strip("-")
'''
BAD = '''def slugify(title):
    return title.lower().replace(" ", "-")
'''


class ScriptedModel:
    """Not an LLM. A fixed script with a dice roll, so the demo is free and offline.

    It reads, writes a fix, and says it is done. The first fix is right with
    probability `first_try`. A repair after a failed check is right with
    probability `repair`.
    """

    def __init__(self, first_try=0.0, repair=1.0, seed=0):
        self.first_try, self.repair = first_try, repair
        self.dice = random.Random(seed)
        self.count = 0

    def _call(self, name, **args):
        self.count += 1
        call_id = f"call_{self.count}"
        block = {"type": "tool_use", "id": call_id, "name": name, "input": args}
        return Reply("tool_use", [block], calls=[(call_id, name, args)])

    def reply(self, messages, tools):
        last = messages[-1]["content"]
        if len(messages) == 1:
            return self._call("read_file", path="slugify.py")
        if isinstance(last, str):               # the verify gate sent us back
            good = self.dice.random() < self.repair
            return self._call("write_file", path="slugify.py", content=GOOD if good else BAD)
        if last[0]["content"].startswith("Wrote"):
            text = "Done. slugify now handles punctuation."
            return Reply("end_turn", [{"type": "text", "text": text}], text=text)
        good = self.dice.random() < self.first_try
        return self._call("write_file", path="slugify.py", content=GOOD if good else BAD)


class ClaudeModel:
    """The real thing. Needs `pip install anthropic` and Claude API credentials."""

    SYSTEM = (
        "You are a coding agent working in a small Python workspace. "
        "Read before you write. Run the tests before you say you are done."
    )

    def __init__(self, model="claude-opus-5-6"):
        import anthropic
        self.client = anthropic.Anthropic()
        self.model = model

    def reply(self, messages, tools):
        response = self.client.beta.messages.create(
            model=self.model,
            max_tokens=16000,
            system=self.SYSTEM,
            tools=tools,
            messages=messages,
            output_config={"effort": "medium"},
            cache_control={"type": "ephemeral"},      # re-reading history gets cheaper
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",                      # another model may answer a declined request
        )
        return Reply(
            stop=response.stop_reason,
            content=response.content,                 # keep every block, thinking included
            text="".join(b.text for b in response.content if b.type == "text"),
            calls=[(b.id, b.name, b.input) for b in response.content if b.type == "tool_use"],
        )
