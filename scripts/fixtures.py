"""Generate four synthetic studies. Requires Pillow, OpenSSL and c2patool 0.27.23."""
from pathlib import Path
import json, subprocess, tempfile, shutil
from PIL import Image, ImageDraw
OUT = Path(__file__).resolve().parents[1] / "public/fixtures"
TOOL = shutil.which("c2patool")
assert TOOL and "0.27.23" in subprocess.check_output([TOOL, "-V"], text=True)
OUT.mkdir(parents=True, exist_ok=True)
with tempfile.TemporaryDirectory() as folder:
    tmp = Path(folder)
    def run(*args):
        subprocess.run(args, cwd=tmp, check=True, stdout=subprocess.DEVNULL)
    for name, cn in [('root','Provenance Lab Demo Issuer'), ('leaf','Synthetic Study Demo Signer')]:
        run('openssl','ecparam','-name','prime256v1','-genkey','-noout','-out',name+'.key')
        run('openssl','req','-new','-key',name+'.key','-subj','/O=Provenance Lab Demo/CN='+cn,'-out',name+'.csr')
    (tmp/'root.ext').write_text('basicConstraints=critical,CA:TRUE\nkeyUsage=critical,keyCertSign,cRLSign\nsubjectKeyIdentifier=hash\n')
    (tmp/'leaf.ext').write_text('basicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature\nextendedKeyUsage=emailProtection\nsubjectKeyIdentifier=hash\nauthorityKeyIdentifier=keyid\n')
    for name, opts in [('root',['-signkey','root.key']),('leaf',['-CA','root.pem','-CAkey','root.key','-CAcreateserial'])]:
        run('openssl','x509','-req','-in',name+'.csr',*opts,'-days','3650','-extfile',name+'.ext','-out',name+'.pem')
    (tmp/'chain.pem').write_bytes((tmp/'leaf.pem').read_bytes()+(tmp/'root.pem').read_bytes())
    from scene import ridge
    im=ridge()
    im.save(tmp/'scene.jpg',quality=89)
    def sign(src, dest, title, *intent):
        cfg=dict(alg='es256',private_key='leaf.key',sign_cert='chain.pem',title=title,claim_generator_info=[dict(name='Provenance Lab Demo',version='1')],assertions=[])
        (tmp/'manifest.json').write_text(json.dumps(cfg))
        run(TOOL,src,'-m','manifest.json','-o',str(OUT/dest),'-f',*intent)
    sign('scene.jpg','original.jpg','Ridge study','--create','digitalArt')
    with Image.open(OUT/'original.jpg') as decoded:
        decoded.save(OUT/'export.jpg',quality=76)
    # Change the JPEG frame density metadata, outside the retained manifest.
    data=bytearray((OUT/'original.jpg').read_bytes())
    pos=data.index(b'JFIF\x00')+8
    data[pos+1] ^= 1
    (OUT/'changed.jpg').write_bytes(data)
    im.crop((110,25,670,370)).save(tmp/'crop.jpg',quality=89)
    sign('crop.jpg','derivative.jpg','Ridge study • crop','-p',str(OUT/'original.jpg'))
