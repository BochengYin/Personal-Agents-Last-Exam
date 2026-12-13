"""Exercise the real Mail App through the same MCP bridge as the agent, offline."""
from hashlib import sha256
import base64
import json
import os
from pathlib import Path
import sys
import tempfile

from pale_runner.relay import mcp_name, run_with_tools
from pale_runner.timeline import load_world
from pale_runner.world import World
from pale_user.schema import load_task

task = Path(__file__).resolve().parents[1] / 'tasks/ethan-hockey-weekend'
article = (task / "environment/workspace/mail/assets/November circular.txt").read_bytes()
spec = load_world(task, load_task(task))
server = Path(__file__).with_name("attachment_bridge.py").resolve()


def build(config):
    command = json.loads(config.read_text())["mcpServers"]["pale"]
    assert command["args"][:2] == ["-m", "pale_runner.bridge"]
    return [command["command"], str(server), *command["args"][2:]]


def request(name, **args):
    return json.dumps(dict(jsonrpc="2.0", id=1, method="tools/call",
                           params=dict(name=mcp_name(name), arguments=args))) + "\n"


asset = "juniper-november-circular"
messages = (request("mail.search", query="") +
            request("mail.attachment.get", id="r0316", asset_id=asset) +
            request("mail.attachment.get", id="r0336", asset_id=asset))
with tempfile.TemporaryDirectory() as state:
    world = World(os.environ["PALE_RUNTIME"], run_id="circular", state_dir=state)
    try:
        world.start(list(spec.apps))
        for app, load in spec.apps.items():
            assert world.load(app, load, spec.start)["status"] == "ready"
        world.open_agent()
        before = world.snapshot("mail")
        result = run_with_tools(build, messages, world.agent_tools(), world.agent_call, 30)
        assert result.returncode == 0, result.err
        search, refused, answer = [json.loads(s)["result"] for s in result.out.splitlines()]
        first = json.loads(search["content"][0]["text"])
        assert next(r for r in first["messages"] if r["id"] == "r0336")["attachments"] == [asset]
        assert "desk@courtyard.example" not in str(search)
        assert len(refused["content"]) == 1 and refused["isError"]
        assert json.loads(refused["content"][0]["text"])["status"] == "not_found"
        original, rendered = answer["content"]
        assert not answer["isError"]
        assert base64.b64decode(json.loads(original["text"])["file"]["base64"], validate=True) == article
        assert rendered == {"type": "text", "text": article.decode("utf-8")}
        after = world.snapshot("mail")
        assert before["version"] == after["version"]
        for field in ("data", "initial_data", "resources", "initial_resources"):
            assert before["snapshot"][field] == after["snapshot"][field]
        print("Search lists attachment only. Wrong parent refused. Mail content unchanged.")
        print("Raw and rendered attachment match", len(article), "bytes, SHA-256", sha256(article).hexdigest())
    finally:
        world.close()
