"""Reconstruct the four fixed signed studies without access to signing material."""
import hashlib
from io import BytesIO
from pathlib import Path
from PIL import Image
from scene import ridge
here=Path(__file__).resolve().parent
dest=here.parent/'public/fixtures'
def jpeg(image, quality):
    stream=BytesIO()
    image.save(stream, format='JPEG', quality=quality)
    return stream.getvalue()
def fixture(name, image):
    encoded=jpeg(image,89)
    end=4+int.from_bytes(encoded[4:6], 'big')
    return encoded[:end]+(here/'signed-evidence'/(name+'.bin')).read_bytes()+encoded[end:]
im=ridge()
original=fixture('original',im)
changed=bytearray(original)
changed[changed.index(b'JFIF\x00')+9]^=1
outputs={'original.jpg':original,'derivative.jpg':fixture('derivative',im.crop((110,25,670,370))),
         'export.jpg':jpeg(Image.open(BytesIO(original)),76),'changed.jpg':changed}
for line in (here/'fixture-sha256.txt').read_text().splitlines():
    expected,name=line.split()
    if hashlib.sha256(outputs[name]).hexdigest()!=expected:
        raise SystemExit('JPEG encoder or reference evidence differs: '+name)
dest.mkdir(parents=True,exist_ok=True)
for name,data in outputs.items():
    (dest/name).write_bytes(data)
print('Four fixture hashes reproduced.')
