# Subsets the three open-licensed fonts down to the characters the game draws.
import glob, re, subprocess, os
text = ''.join(open(f, encoding='utf8').read() for f in glob.glob('src/*.js'))
latin = ''.join(chr(c) for c in range(0x20, 0x7f)) + ''.join(chr(c) for c in range(0xa0, 0x100)) + '–—‘’“”…·×'
jp = ''.join(sorted(set(ch for ch in text if ord(ch) >= 0x3000))) + '、。!?…'
os.makedirs('site/fonts', exist_ok=True)
G = '/usr/share/fonts/truetype/google-fonts/'
jobs = [(G + 'ofl/anton/Anton-Regular.ttf', None, latin, 'anton'), (glob.glob(G + '**/Poppins-Bold.ttf', recursive=True)[0], None, latin, 'poppins-700'),
        (glob.glob(G + '**/Poppins-BoldItalic.ttf', recursive=True)[0], None, latin, 'poppins-700i'), (glob.glob(G + '**/Poppins-Medium.ttf', recursive=True)[0], None, latin, 'poppins-500'),
        ('/usr/share/fonts/opentype/noto/NotoSansCJK-Black.ttc', 0, jp + latin, 'notosansjp-900')]
for path, num, chars, name in jobs:
    open('/tmp/chars.txt', 'w', encoding='utf8').write(chars)
    cmd = ['pyftsubset', path, '--text-file=/tmp/chars.txt', '--flavor=woff2', f'--output-file=site/fonts/{name}.woff2', '--layout-features=kern,liga,palt', '--no-hinting']
    if num is not None: cmd.append(f'--font-number={num}')
    subprocess.run(cmd, check=True)
    print(name, os.path.getsize(f'site/fonts/{name}.woff2') // 1024, 'KB')
print('japanese glyphs:', len(set(jp)))
