#!/usr/bin/env python3
"""Pin remote sandbox configuration to the checked-out plugin submodule."""
import json
from pathlib import Path
import re
import subprocess

root = Path(__file__).resolve().parents[1]
plugin = root / 'sandbox-plugin'
revision = subprocess.check_output(['git', '-C', str(plugin), 'rev-parse', 'HEAD'], text=True).strip()
if not re.fullmatch(r'[0-9a-f]{40}', revision):
    raise RuntimeError('Plugin requires a full Git commit')
if subprocess.check_output(['git', '-C', str(plugin), 'status', '--porcelain'], text=True).strip():
    raise RuntimeError('Commit plugin changes before building the remote configuration')
# The checkout may run ahead of the main repository's recorded pointer (deploy
# first, commit the bump later), but never behind or beside it: a stale checkout
# left by `git pull` without `git submodule update` silently rolls back the pin.
recorded = subprocess.check_output(
    ['git', '-C', str(root.parent), 'ls-tree', '--object-only', 'HEAD', 'api/sandbox-plugin'], text=True,
).strip()
if recorded and recorded != revision:
    if subprocess.run(['git', '-C', str(plugin), 'cat-file', '-e', f'{recorded}^{{commit}}'],
                      capture_output=True).returncode:
        raise RuntimeError(f'Recorded plugin commit {recorded[:7]} is missing; fetch in api/sandbox-plugin')
    if subprocess.run(['git', '-C', str(plugin), 'merge-base', '--is-ancestor', recorded, revision]).returncode:
        raise RuntimeError(
            f'Plugin checkout {revision[:7]} is behind or diverged from recorded {recorded[:7]}; '
            'run `git submodule update api/sandbox-plugin` (or check out a descendant)'
        )
target = f'github:bayleaf-ucsc/opencode-sandbox#{revision}'
(root / '.sandbox-plugin-ref.json').write_text(json.dumps({'package': target}) + '\n')
print(f'Sandbox plugin pinned to {revision}')
