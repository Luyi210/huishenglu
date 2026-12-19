"""Build the account-only release from an allowlist. No user files or test credentials."""
from pathlib import Path
import os
import re
import subprocess
import zipfile

root = Path(__file__).resolve().parent.parent
subprocess.run(['node', 'annual/build.mjs'], cwd=root, check=True)
files = [
    '先看这里.txt', '启动ChatGPT年报.command', 'Start-ChatGPT.cmd',
    '年度故事.html', 'AI深读说明.md',
    'ai/launch.mjs', 'ai/share-server.mjs', 'ai/plan-server.mjs',
    'ai/account.mjs', 'ai/stream.mjs', 'ai/plan-model.mjs',
    '年度长图示例（虚构）.png', '年度短片示例（虚构）.mp4',
]
for name in files:
    path = root / name
    if not path.is_file() or path.is_symlink():
        raise RuntimeError(name)
    if path.suffix in {'.mjs', '.html'}:
        text = path.read_text('utf8')
        for forbidden in ['qwen3', "fetch('/analyze'", '/api/chat', 'Ollama', '切到本机模型', '/Users/', 'TEST-ACCESS',
                          'rewind-bridge', 'rewind-data', 'rewind-start', '_rewind_manifest', '同步 Rewind', '/archive/import']:
            if forbidden.lower() in text.lower():
                raise ValueError(f'Unexpected content in {name}: {forbidden}')
        if path.suffix == '.mjs':
            for dep in re.findall(r"""from ['"]\./([^'"]+)['"]""", text):
                if 'ai/' + dep not in files:
                    raise ValueError(dep)
        if path.suffix == '.html':
            assert '/*AI_SETTINGS*/null' in text and '/*DEV_ADAPTER*/null' in text
            assert '连接我的 ChatGPT' in text and '粘贴对话' in text
            assert re.search(r"""<a\b(?=[^>]*\bid=["']officialExport["'])[^>]*\bhref=["']https://chatgpt\.com(?:/[^"']*)?["']""", text)
        if name in {'ai/launch.mjs', 'ai/share-server.mjs'}:
            assert 'echo-account-v3' in text

name = root / '回声录-个人账号版.zip'
tmp = name.with_suffix('.tmp')
with zipfile.ZipFile(tmp,'w',zipfile.ZIP_DEFLATED) as z:
    for f in files:
        z.write(root / f, '回声录/' + f)
with zipfile.ZipFile(tmp) as z:
    assert z.testzip() is None
    assert z.getinfo('回声录/启动ChatGPT年报.command').external_attr >> 16 & 0o111
os.replace(tmp, name)
# Keep links sent to earlier testers pointing at the same account-only release.
compat = root / '回声录-本机体验包.zip'
tmp.write_bytes(name.read_bytes())
os.replace(tmp, compat)
print(name.name, len(files), 'files', name.stat().st_size, 'bytes')

