"""Audit all checked fixtures with the first-party CLI."""
import json, subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1]/'public/fixtures'
for name in ('original','export','changed','derivative'):
    result=subprocess.run(['c2patool',root/(name+'.jpg')],capture_output=True,text=True)
    if name=='export':
        assert 'No claim found' in result.stderr
        print(name, 'no claim found')
        continue
    result.check_returncode()
    store=json.loads(result.stdout)
    codes={s['code'] for group in store['validation_results']['activeManifest'].values() for s in group}
    assert {'claimSignature.validated','signingCredential.untrusted'}<=codes
    assert ('assertion.dataHash.mismatch' if name=='changed' else 'assertion.dataHash.match') in codes
    manifest=store['manifests'][store['active_manifest']]
    if name=='original': original_label=store['active_manifest']
    if name=='derivative':
        assert any(i['active_manifest']==original_label and i['relationship']=='parentOf' for i in manifest['ingredients'])
    print(name, ', '.join(sorted(codes)))
