"""Package the Mac reader with only its own services and a signed arm64 Node.
Build desktop/年度故事.html first. See --help for the icon-only option.
"""
import argparse
import filecmp
import os
from pathlib import Path
import plistlib
import re
import shutil
import sys
from subprocess import check_output, run
from tempfile import TemporaryDirectory
from unicodedata import normalize
from zipfile import ZipFile

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
NAME = '回声录'
IDENTIFIER = 'app.huishenglu.mac'
SERVICES = ['share-server.mjs', 'account.mjs', 'plan-model.mjs', 'plan-server.mjs', 'stream.mjs', 'voice.mjs', 'voice-worker.mjs']
APP = ROOT / (NAME + '.app')
ZIP = ROOT / (NAME + '-Mac-Apple芯片.zip')
NODE = Path('/usr/local/bin/node')
PAGE = '年度故事.html'


def check(*args, **kw):
    run([str(a) for a in args], check=True, **kw)


def output(*args, **kw):
    return check_output([str(a) for a in args], text=True, **kw).strip()


def archive_path(entry):
    # ditto stores UTF-8 names without always setting ZIP's UTF-8 flag.
    # ZipFile then decodes as CP437, even for the Chinese app bundle name.
    name = entry.filename
    if not entry.flag_bits & 0x800:
        name = name.encode('cp437').decode('utf-8')
    return normalize('NFC', name)


def compile_swift(cache, source, destination):
    # Reuse the compiler's modules across successive builds when desired.
    cache = Path(os.environ.get('ECHO_SWIFT_CACHE', cache)).resolve()
    check('/usr/bin/swiftc', '-O', '-swift-version', '5', '-target',
          'arm64-apple-macosx14.0', '-module-cache-path', cache,
          '-framework', 'Cocoa', '-framework', 'WebKit',
          source, '-o', destination, cwd=HERE)


def icon(tmp, dest):
    compile_swift(tmp / 'SwiftCache', 'icon.swift', tmp / 'icon')
    check(tmp / 'icon', tmp / 'Echo.iconset')
    check('/usr/bin/iconutil', '-c', 'icns', tmp / 'Echo.iconset', '-o', dest)


def resources(res, helpers):
    # The matching n installation includes Node's third-party notices. Keep the
    # vendor signature and refuse a mismatch instead of signing the helper anew.
    check('/usr/bin/codesign', '--verify', '--strict', NODE)
    version = output(NODE, '-p', 'process.versions.node', env={'PATH':'/usr/bin:/bin'})
    if not re.fullmatch(r'24\.\d+\.\d+', version):
        raise RuntimeError('Expected Node 24.x arm64')
    install = Path('/usr/local/n/versions/node') / version
    if not filecmp.cmp(install / 'bin/node', NODE, shallow=False):
        raise RuntimeError('No exact local Node distribution for the NOTICE file')
    if output('/usr/bin/lipo', '-archs', NODE) != 'arm64':
        raise RuntimeError('Expected an arm64 Node runtime')
    if any(not lib.strip().startswith(('/usr/lib/', '/System/Library/'))
           for lib in output('/usr/bin/otool','-L',NODE).splitlines()[1:]):
        raise RuntimeError('Node runtime requires non-system shared libraries')
    node = helpers / 'node'
    shutil.copyfile(NODE, node)
    node.chmod(0o755)
    shutil.copyfile(install / 'LICENSE', res / 'Node-LICENSE.txt')
    (res / 'NOTICE.txt').write_text(
        f'本应用随附 Node.js {version} (darwin-arm64)。\n'
        f'https://nodejs.org/dist/v{version}/\n'
        'Node.js 及随附组件的许可和版权声明详见 Node-LICENSE.txt。\n',encoding='utf-8')
    (res / 'ai').mkdir()
    sources = [(HERE / PAGE, res / PAGE)]
    sources.extend(((HERE if name.startswith('voice') else ROOT / 'ai') / name, res / 'ai' / name) for name in SERVICES)
    for src, dest in sources:
        if src.is_symlink() or not src.is_file():
            raise ValueError(src)
        text = src.read_text(encoding='utf-8')
        for marker in ('/Users/', 'TEST-ACCESS', 'AI深读示例（虚构）.txt',
                       '私享试读', '试阅/私人/', 'echo-reader-check', 'branchPrint',
                       'rewind-bridge', 'Ollama', '/api/chat', 'qwen3:4b'):
            if marker.casefold() in text.casefold():
                raise ValueError(f'{src.name} contains unexpected text: {marker}')
        if src.suffix == '.mjs':
            check(node, '--check', src, env={'PATH':'/usr/bin:/bin'})
            for dep in re.findall(r"""from\s*['"]\./([^'"]+)['"]""", text):
                if dep not in SERVICES:
                    raise ValueError(f'Missing dependency {dep}')
        elif '/*AI_SETTINGS*/null' not in text:
            raise ValueError('Missing account initialization placeholder')
        shutil.copyfile(src, dest)
    kit = res / 'ai' / 'speech'
    check(sys.executable, HERE / 'pack_speech.py', kit, 'darwin-arm64')
    for path in sorted(kit.rglob('*')):
        if path.suffix in ('.node', '.dylib'):
            check('/usr/bin/codesign', '--force', '--sign', '-', '--timestamp=none', path)
    check(node, ROOT / 'test/voice-native.mjs', res / 'ai/voice.mjs', '--required')


def package(tmp):
    if APP.is_symlink() or ZIP.is_symlink():
        raise ValueError('Output paths must not be symlinks')
    if APP.exists():
        with (APP / 'Contents/Info.plist').open('rb') as info:
            if plistlib.load(info).get('CFBundleIdentifier') != IDENTIFIER:
                raise ValueError('Existing application is not this project')
    # Keep all build inputs and generated files outside the .app except the
    # explicitly copied resources. Stage replacement on the destination volume.
    with TemporaryDirectory(prefix='.mac-build-', dir=ROOT) as staging:
        stage = Path(staging)
        app = stage / APP.name
        archive = stage / ZIP.name
        contents = app / 'Contents'
        binary = contents / 'MacOS/Echo'
        helpers = contents / 'Helpers'
        res = contents / 'Resources'
        for folder in (binary.parent, helpers, res):
            folder.mkdir(parents=True)
        plist = {
            'CFBundleName': NAME, 'CFBundleDisplayName': NAME,
            'CFBundleIdentifier': IDENTIFIER, 'CFBundleExecutable': binary.name,
            'CFBundleIconFile':'Echo.icns', 'CFBundlePackageType':'APPL',
            'CFBundleInfoDictionaryVersion':'6.0',
            'CFBundleShortVersionString':'1.3.0', 'CFBundleVersion':'5',
            'CFBundleDevelopmentRegion':'zh-Hans',
            'CFBundleLocalizations':['zh-Hans'],
            'LSApplicationCategoryType':'public.app-category.productivity',
            'LSMinimumSystemVersion':'14.0',
            'NSHighResolutionCapable':True,
            'NSPrincipalClass':'NSApplication',
            'NSAppTransportSecurity':{'NSAllowsLocalNetworking':True},
        }
        with (contents / 'Info.plist').open('wb') as info:
            plistlib.dump(plist, info)
        resources(res, helpers)
        compile_swift(tmp / 'SwiftCache', 'Window.swift', binary)
        icon(tmp, res / 'Echo.icns')
        check('/usr/bin/codesign', '--force', '--sign', '-', '--timestamp=none', app)
        check('/usr/bin/codesign', '--verify', '--deep', '--strict', '--verbose=2', app)
        check('/usr/bin/ditto', '-c', '-k', '--norsrc', '--noextattr', '--keepParent', app, archive)
        expected = {normalize('NFC', str(p.relative_to(stage))) for p in app.rglob('*') if p.is_file()}
        with ZipFile(archive) as zipfile:
            actual = {archive_path(f) for f in zipfile.infolist() if not f.is_dir()}
            if expected != actual or zipfile.testzip() is not None:
                raise RuntimeError('Check generated archive names or contents')
        # Verify the same extraction path a Mac user receives.
        unpacked = tmp / 'roundtrip'
        check('/usr/bin/ditto', '-x','-k', archive, unpacked)
        check('/usr/bin/codesign', '--verify', '--deep', '--strict', unpacked / app.name)
        old = stage / 'previous.app'
        if APP.exists():
            APP.replace(old)
        try:
            app.replace(APP)
            archive.replace(ZIP)
        except BaseException:
            if APP.exists():
                APP.replace(app)
            if old.exists():
                old.replace(APP)
            raise
    print(APP, ZIP, f'{ZIP.stat().st_size / 1048576:.1f} MiB', sep='\n')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--icon-only', type=Path, metavar='DEST.icns',
                        help='Only render the icon to the specified file')
    parser.add_argument('--growth-trial', action='store_true',
                        help='Build an isolated local preview without replacing a published bundle')
    parser.add_argument('--gpt-trial', action='store_true',
                        help='Build the local GPT preview separately from earlier previews')
    args = parser.parse_args()
    if args.growth_trial or args.gpt_trial:
        variant = 'GPT深读试用' if args.gpt_trial else '成长试用'
        NAME = '回声录·' + variant
        IDENTIFIER += '.gpttrial' if args.gpt_trial else '.growthtrial'
        destination = ROOT / variant
        destination.mkdir(exist_ok=True)
        APP = destination / (NAME + '.app')
        ZIP = destination / (NAME + '-Mac-Apple芯片.zip')
    with TemporaryDirectory(prefix='echo-mac-', dir='/private/tmp') as tmp:
        if args.icon_only:
            icon(Path(tmp), args.icon_only.resolve())
        else:
            package(Path(tmp))
