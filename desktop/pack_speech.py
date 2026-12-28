"""Build-time assembly of the offline voice kit. No pip/npm or runtime downloads."""
import argparse
from hashlib import sha256
from pathlib import Path, PurePosixPath
import os
import shutil
import subprocess
import tarfile
import tempfile

# All inputs are pinned, including native code. No archive scripts are run.
DIGEST = {
    'ort-LICENSE': '2f07c72751aed99790b8a4869cf2311df85a860b22ded05fa22803587a48922c',
    'ort-ThirdPartyNotices.txt': '0e07b95f3a8d6230037707c5c4a2b554d12c4cb67369669ac255635528ffcee2',
    'darwin-arm64.tgz': 'a282cf279c5e437dc66646508952131da7f98c791bdd7c73f7031dcc406c1be0',
    'win-x64.tgz': 'c06fd841b2b3c62b2c4f31b47a5262c4924d30872c2f4b6ba415f8cc40e44cee',
    'node.tgz': '0e843137db4beaf61519041dbb3e319055e1c5e6f89f89f47fe69f8f3a806c8a',
    'model.tbz2': '6ea79a9e7384721688b715d0fd4075a057559ca98e82b17760ead993918c777c',
}
MODEL_URL = 'https://github.com/k2-fsa/sherpa-onnx/releases/download/tts-models/kokoro-int8-multi-lang-v1_1.tar.bz2'
SPEAKERS = [98, 81, 89, 77, 63, 86, 3, 12, 32, 48]
FILES = {'model.int8.onnx', 'tokens.txt', 'voices.bin', 'lexicon-zh.txt', 'lexicon-us-en.txt', 'number-zh.fst', 'LICENSE'}


def hashed(path):
    h = sha256()
    with path.open('rb') as f:
        for block in iter(lambda: f.read(1024 * 512), b''):
            h.update(block)
    return h.hexdigest()


def get(cache, name, url):
    src = cache / name
    if not src.exists():
        # Do not let an interrupted transfer poison the build cache.
        with tempfile.TemporaryDirectory(dir=cache) as tmp:
            temp = Path(tmp) / name
            subprocess.run(['curl.exe' if os.name == 'nt' else 'curl', '--proto', '=https',
                            '--proto-redir', '=https', '-fLsS', '--retry', '3', '--max-time',
                            '360', url, '-o', str(temp)], check=True)
            if hashed(temp) != DIGEST[name]:
                raise ValueError('Digest mismatch: ' + name)
            temp.replace(src)
    if not src.is_file() or src.is_symlink() or hashed(src) != DIGEST[name]:
        raise ValueError('Untrusted cache entry: ' + name)
    return src


def assemble(target, platform, cache):
    if platform not in ('darwin-arm64', 'win-x64'):
        raise ValueError('Unsupported speech platform')
    cache.mkdir(parents=True, exist_ok=True)
    target.mkdir(parents=True, exist_ok=False)
    model = target / 'model'
    model.mkdir()
    seen = set()
    with tarfile.open(get(cache, 'model.tbz2', MODEL_URL), 'r|bz2') as tar:
        for item in tar:
            name = PurePosixPath(item.name).name
            if name not in FILES or item.name != 'kokoro-int8-multi-lang-v1_1/' + name:
                continue
            if not item.isfile() or name in seen:
                raise ValueError('Invalid model file')
            seen.add(name)
            with tar.extractfile(item) as raw, (model / name).open('xb') as dst:
                if name == 'voices.bin':
                    # Only the selected vectors carry data. Kokoro requires
                    # all 103 rows and the original speaker IDs.
                    stride = 510 * 1024
                    data = raw.read()
                    if len(data) != 103 * stride:
                        raise ValueError('Unexpected speaker table')
                    dst.truncate(len(data))
                    for n in SPEAKERS:
                        dst.seek(n * stride)
                        dst.write(data[n * stride:(n+1) * stride])
                else:
                    shutil.copyfileobj(raw, dst)
    if seen != FILES:
        raise ValueError('Incomplete speech model')
    for suffix in ('node', platform):
        package = 'sherpa-onnx-' + suffix
        url = f'https://registry.npmjs.org/{package}/-/{package}-2.0.4.tgz'
        dest = target / 'node_modules' / package
        dest.mkdir(parents=True)
        with tarfile.open(get(cache, suffix+'.tgz', url), 'r|gz') as tar:
            for item in tar:
                p = PurePosixPath(item.name)
                if not item.isfile() or p.parent != PurePosixPath('package'):
                    raise ValueError('Unexpected native archive entry')
                if p.name != 'package.json' and p.suffix not in ('.js','.node','.dll','.dylib'):
                    continue
                with tar.extractfile(item) as raw, (dest / p.name).open('xb') as dst:
                    shutil.copyfileobj(raw, dst)
    ort = 'https://raw.githubusercontent.com/microsoft/onnxruntime/v1.28.2/'
    for name in ('LICENSE', 'ThirdPartyNotices.txt'):
        shutil.copyfile(get(cache, 'ort-'+name, ort+name), target / ('ort-'+name))
    (target / 'NOTICE.txt').write_text(
        'Kokoro multilingual v1.1 INT8 (hexgrad, sherpa-onnx distribution)\n'
        + MODEL_URL + '\nVoice table modified to retain 10 speakers. Model unchanged.\n'
        'sherpa-onnx 2.0.4 https://github.com/k2-fsa/sherpa-onnx\n'
        'Both under Apache License 2.0, see model/LICENSE.\n'
        'ONNX Runtime: see ort-LICENSE and ort-ThirdPartyNotices.txt.\n'
        'FreePats Upright Piano KW, Gonzalo and Roberto, CC0 1.0.\n'
        'https://freepats.zenvoid.org/Piano/acoustic-grand-piano.html#UprightKW\n'
        'Individual notes trimmed, normalized and encoded for the movie editor.\n',
        encoding='utf-8')
    print('Offline voices:', platform, len(SPEAKERS), 'speakers')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('target', type=Path, help='New directory for the voice kit')
    parser.add_argument('platform', choices=('darwin-arm64','win-x64'))
    parser.add_argument('--uninstall', type=Path, help='Write exact NSIS removal list')
    args = parser.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        assemble(args.target, args.platform, Path(os.environ.get('ECHO_SPEECH_CACHE', tmp)))
    if args.uninstall:
        # Uninstall only the files that we ship. Preserve unknown user files.
        files = sorted(args.target.rglob('*'), key=lambda p: len(p.parts), reverse=True)
        lines = []
        for p in files + [args.target]:
            rel = str(p.relative_to(args.target)).replace('/', '\\')
            action = 'Delete' if p.is_file() else 'RMDir'
            name = r'$INSTDIR\ai\speech' + ('\\' + rel if p != args.target else '')
            lines.append(f'{action} "{name}"')
        args.uninstall.write_text('\n'.join(lines) + '\n', encoding='utf-8')
