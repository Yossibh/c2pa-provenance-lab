import {createC2pa, Context, Reader} from '@contentauth/c2pa-web';
import wasmSrc from '@contentauth/c2pa-web/resources/c2pa.wasm?url';

const sdk = createC2pa({wasmSrc});
const context = new Context({verify:{verifyTrust:true,remoteManifestFetch:false,ocspFetch:false}});
const studies = [['original','Signed original'],['export','Ordinary re-export'],['changed','Changed bytes'],['derivative','Signed crop']];
const $ = selector => document.querySelector(selector);
const labels = ['Embedded manifest','Byte binding','Claim signature','Signer trust','Asserted ingredients'];
let turn=0, previewUrl;
function report(values, evidence='') {
  $('dl').replaceChildren(...labels.map((label,i)=>{
    const row=document.createElement('div'), name=document.createElement('dt'), value=document.createElement('dd');
    name.textContent=label; value.textContent=values[i]; row.append(name,value); return row;
  }));
  $('pre').textContent=evidence || 'No active-manifest validation codes.';
}
function assess(store){
  const manifest=store.manifests[store.active_manifest];
  const active=store.validation_results?.activeManifest || {};
  const codes=Object.values(active).flat().map(entry=>entry.code).filter(Boolean);
  const state=(bad,good,no,yes)=>codes.includes(bad)?no:codes.includes(good)?yes:'Unknown';
  const ingredients=manifest.ingredients || [];
  report(['Present',state('assertion.dataHash.mismatch','assertion.dataHash.match','Mismatch','Matches'),
    state('claimSignature.mismatch','claimSignature.validated','Invalid','Valid'),
    state('signingCredential.untrusted','signingCredential.trusted','Untrusted','Trusted'),
    ingredients.map(i=>[i.relationship,i.title || 'Untitled'].join(' · ')).join(', ') || 'None asserted'],
    [manifest.signature_info?.issuer,...new Set(codes)].filter(Boolean).join('\n'));
}
async function inspect(label, getBlob, isSample){
  const id=++turn;
  $('nav').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(isSample && b.textContent===label)));
  $('#status').textContent='Reading '+label+'…'; $('dl').replaceChildren(); $('pre').textContent='';
  $('#preview').removeAttribute('src'); $('#caption').textContent='';
  if(previewUrl) URL.revokeObjectURL(previewUrl);
  let reader;
  try{
    const blob=await getBlob();
    if(blob.size>16*1024**2) throw Error('Choose a JPEG of 16 MiB or less.');
    const head=new Uint8Array(await blob.slice(0,3).arrayBuffer());
    if(head[0]!==255 || head[1]!==216 || head[2]!==255) throw Error('Choose a JPEG file.');
    if(id!==turn)return;
    if(isSample){previewUrl=URL.createObjectURL(blob);$('#preview').src=previewUrl;}
    $('#caption').textContent=label+' · '+Math.ceil(blob.size/1024)+' KiB';
    reader=await Reader.fromBlob(await sdk,'image/jpeg',blob,context);
    const store=reader && await reader.manifestStore();
    if(id!==turn)return;
    if(store)assess(store); else report(['Absent',...Array(4).fill('Unavailable')]);
    $('#status').textContent='Inspected '+label;
  }catch(e){if(id===turn){report(Array(5).fill('Unknown'));$('#status').textContent='Inspection incomplete. '+e.message;}}
  finally{if(reader)await reader.free();}
}
for(const [file,label] of studies){
  const button=document.createElement('button');button.textContent=label;
  button.onclick=()=>inspect(label,async()=>{
    const response=await fetch('./fixtures/'+file+'.jpg');
    if(!response.ok)throw Error('Fixture unavailable.');
    return response.blob();
  },true);
  $('nav').append(button);
}
$('#file').onchange=e=>{const file=e.target.files[0];if(file)inspect(file.name,()=>file,false);};
$('nav button').click();
