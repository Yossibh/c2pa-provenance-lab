import {createC2pa, Context, Reader} from '@contentauth/c2pa-web';
import wasmSrc from '@contentauth/c2pa-web/resources/c2pa.wasm?url';

const sdk = createC2pa({wasmSrc});
const context = new Context({verify:{verifyTrust:true,remoteManifestFetch:false,ocspFetch:false}});
const studies = [['original','Signed original'],['export','Ordinary re-export'],['changed','Changed bytes'],['derivative','Signed crop']];
const $ = selector => document.querySelector(selector);
const labels = ['Embedded manifest','Byte binding','Claim signature','Signer trust','Asserted ingredients'];
// Fixture recipe: this explains the known edit; the validation report below is independently computed.
const changesByLabel = {
  'Signed original': [
    'Baseline: a 720 × 420 synthetic illustration. Nothing to compare yet.',
    'A demo signer attached the first Content Credential.'
  ],
  'Ordinary re-export': [
    'Same composition and dimensions (720 × 420), but recompressed as a new JPEG.',
    'The new save did not carry over the original credential. There is no embedded signature or fingerprint to check.'
  ],
  'Changed bytes': [
    'No pixels or dimensions changed. In the JPEG’s JFIF header, horizontal density (Xdensity) went from 1 to 0: one bit in one byte. Zero is not valid for this JFIF field, although the browser still displays the image.',
    'The original signed credential was retained. The signature on it is still valid, but its fingerprint no longer matches this file.'
  ],
  'Signed crop': [
    'The image was cropped from 720 × 420 to 560 × 345. Look at the edges of the original below to see what was cut.',
    'A new credential signs the crop and names the original as its parent.'
  ]
};
const changePanel=document.createElement('section');
changePanel.setAttribute('aria-label','What changed');
const changeHeading=document.createElement('h3');
changeHeading.textContent='What changed compared with the original?';
const changeList=document.createElement('ul');
const originalToggle=document.createElement('details');
const originalSummary=document.createElement('summary');
originalSummary.textContent='Show the signed original for comparison';
const originalFigure=document.createElement('figure');
const originalImage=document.createElement('img');
originalImage.alt='Full 720 by 420 mountain illustration before cropping';
const originalCaption=document.createElement('figcaption');
originalCaption.textContent='Reference: signed original (720 × 420).';
originalFigure.append(originalImage,originalCaption);
originalToggle.append(originalSummary,originalFigure);
originalToggle.addEventListener('toggle',()=>{
  if(originalToggle.open && !originalImage.hasAttribute('src')) originalImage.src='./fixtures/original.jpg';
});
changePanel.append(changeHeading,changeList,originalToggle);
$('#preview').closest('figure').after(changePanel);
function explainChange(label,isSample){
  const notes=isSample && changesByLabel[label];
  changePanel.hidden=!notes;
  originalToggle.open=false;
  originalToggle.hidden=label==='Signed original';
  changeList.replaceChildren();
  if(!notes)return;
  for(const [i,note] of notes.entries()){
    const li=document.createElement('li'), title=document.createElement('strong');
    title.textContent=i===0?'Image: ':'Credential: ';
    li.append(title,note);
    changeList.append(li);
  }
}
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
  explainChange(label,isSample);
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
