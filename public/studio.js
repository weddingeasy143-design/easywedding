/* Easy Wedding (easywedding.in) — original design & code © 2026 Chandan Kumar Mahato. All rights reserved. Origin fingerprint: EW-ORIGIN-2026-369eafc22a98. Unauthorised copying is prohibited. */
import {syncReferenceWedding,validReferenceDate,getReferencePath} from './reference-config.js';
import {referenceDefaults as STUDIO_REFERENCE_DEFAULTS} from './reference-fields.js';
import {renderReferenceEditor,readReferenceEditor} from './reference-editor.js';
import {validateSong,prepareLocalSong} from './audio-upload.js';
import {prepareLocalPhoto,compressPhoto,browserOnlySession} from './photo-upload.js';
import {ceremonyMotifs,ornament} from './ceremony-art.js';
import {weddingThemes as eventThemes,weddingPreset as eventPreset} from './wedding-themes.js';
import {invitationCapacity} from './reference-capacity.js';
import {referenceDesignFor} from './reference-designs.js';
import {DEFAULTS,normalizeConfig,readConfig,encodeConfig,invitationUrl,rsvpDestination,safeImageUrl,validDate,validTime} from './config.js';
import {videoEmbedUrl} from './video-embed.js';
import {createWizard,priceRow,fillPriceChips,REVIEW_STEP,DONE_STEP} from './wizard.js';
/* Built-in song library: tracks supplied by the owner, shipped in
   public/music/. Choosing one writes the same audioUrl/audioName fields an
   upload writes, so saving, preview and publishing treat a built-in song
   exactly like an uploaded one. The first entry is the house default. */
const BUILTIN_SONGS=[
 {url:'/music/ew-user-premium-original.mp3',name:'Romantic Wedding Special',desc:'A romantic wedding melody — soft, dreamy, made for the big entry'},
 {url:'/music/ew-user-mehndi.mp3',name:'Romantic Wedding Special 2',desc:'A romantic wedding melody — second movement'},
 {url:'/music/ew-user-ram-mandir.mp3',name:'Romantic Wedding Special 3',desc:'A romantic wedding melody — third movement'},
 {url:'/music/ew-user-blush-mehraab.mp3',name:'Romantic Instrumental 1',desc:'Romantic saxophone and flute melodies — part 1'},
 {url:'/music/ew-user-emerald-darbar.mp3',name:'Romantic Instrumental 2',desc:'Romantic saxophone and flute melodies — part 2'},
 {url:'/music/ew-user-garden.mp3',name:'Romantic Instrumental 3',desc:'Romantic saxophone and flute melodies — part 3'},
 {url:'/music/ew-user-haldi.mp3',name:'Romantic Instrumental 4',desc:'Romantic saxophone and flute melodies — part 4'},
 {url:'/music/ew-user-ivory-arch.mp3',name:'Romantic Instrumental 5',desc:'Romantic saxophone and flute melodies — part 5'},
 {url:'/music/ew-user-mandir-darwaza.mp3',name:'Romantic Instrumental 6',desc:'Romantic saxophone and flute melodies — part 6'},
 {url:'/music/ew-user-midnight-noor.mp3',name:'Romantic Instrumental 7',desc:'Romantic saxophone and flute melodies — part 7'},
 {url:'/music/ew-user-reception.mp3',name:'Romantic Instrumental 8',desc:'Romantic saxophone and flute melodies — part 8'},
 {url:'/music/ew-user-royal-prestige.mp3',name:'Romantic Instrumental 9',desc:'Romantic saxophone and flute melodies — part 9'},
 {url:'/music/ew-user-sangeet.mp3',name:'Romantic Instrumental 10',desc:'Romantic saxophone and flute melodies — part 10'},
];
const isBuiltinSong=url=>typeof url==='string'&&BUILTIN_SONGS.some(s=>s.url===url);
/* Story-chapter and gallery ("Our Moments") photo fields. Step 3 carries
   friendly upload cards for these exact reference paths; the cards write
   through to the matching fine-tune inputs, so there is only ever one
   value per photo (see buildRefPhotoCards further down). */
const REF_STORY_PATHS=['story.0.photo','story.1.photo','story.2.photo'];
const REF_GALLERY_PATHS=Array.from({length:11},(_,i)=>'gallery.'+i+'.src');
const REF_PHOTO_CARDS=new Map();
let builtinAudio=null,builtinPlayingUrl='';
/* Save-preview gate state (declared at the very top: refresh() runs during
   module boot, long before the gate helpers further down). */
let savedPreviewHash='';try{savedPreviewHash=sessionStorage.getItem('ew_preview_saved')||'';}catch{}
/* Android app (window.EWApp bridge): the app supplies its own header, progress card and tab bar,
   so the studio page drops its duplicated chrome there and the editor gets the full height. */
if(window.EWApp)document.body.classList.add('in-app');
addEventListener('load',()=>{if(window.EWApp)document.body.classList.add('in-app');});
const $=s=>document.querySelector(s),form=$('#editor-form');let preview=$('#preview');const STORAGE='wedcanvas:invitation:v2',WIZARD_STORAGE='wedcanvas:wizard:v1';let config=normalizeConfig(DEFAULTS),updateTimer,songUploadVersion=0,wizard=null,payPricing=null,errorSeq=0;
try{if(location.hash.includes('card='))config=readConfig(location);else{const saved=localStorage.getItem(STORAGE);if(saved)config=normalizeConfig(JSON.parse(saved));}}catch{$('#save-status').textContent='Sample opened · saved draft unavailable';}
const selectedTheme=new URLSearchParams(location.search).get('template');if(Object.hasOwn(eventThemes,selectedTheme))config=normalizeConfig({...config,theme:selectedTheme});
/* Opening a design starts from that design's own finished sample — the same
   couple, dates, venue and photos the customer saw in the preview. A saved
   draft wins ONLY when it belongs to this same design and carries the
   visitor's own typing (their names, or edits beyond the untouched sample).
   Any other leftover — another design's draft, an untouched sample, an old
   seed with no names — gives way to the picked design's sample, so "Make
   this my invite" never opens with a stranger's names. An opened invitation
   (#card=) or a payment return always wins over the sample. */
{const q=new URLSearchParams(location.search);
if(selectedTheme&&Object.hasOwn(eventThemes,selectedTheme)&&!location.hash.includes('card=')&&!q.has('demo')&&!q.has('order_id')&&!q.has('payment')){
try{const r=await fetch('demo-configs/'+encodeURIComponent(selectedTheme)+'.json');if(r.ok){const demo=normalizeConfig(await r.json());if(demo.theme===selectedTheme){let keepDraft=false;try{const raw=localStorage.getItem(STORAGE);if(raw){const draft=normalizeConfig(JSON.parse(raw));const ownWork=(draft.groomName||'').trim()!==''||(draft.brideName||'').trim()!=='';keepDraft=draft.theme===selectedTheme&&ownWork&&JSON.stringify(draft)!==JSON.stringify(demo)&&JSON.stringify(draft)!==JSON.stringify(normalizeConfig(DEFAULTS));}}catch{}if(!keepDraft)config=demo;}}}catch{}}}
/* A brand-new invitation starts with the house Romantic Wedding Special theme already
   chosen and music on — the customer can switch songs or remove it in one tap.
   Anything carrying the visitor's own work (an opened invitation link, or a
   saved draft with their own names in it) keeps exactly the song state it
   already had: existing invitations are never given a song they did not pick. */
{const freshStart=(()=>{if(location.hash.includes('card='))return false;try{const raw=localStorage.getItem(STORAGE);if(!raw)return true;const draft=normalizeConfig(JSON.parse(raw));const ownNames=(draft.groomName||'').trim()!==''||(draft.brideName||'').trim()!=='';return !(ownNames&&JSON.stringify(draft)===JSON.stringify(config));}catch{return true;}})();
if(freshStart&&!config.audioUrl)config=normalizeConfig({...config,audioUrl:BUILTIN_SONGS[0].url,audioName:BUILTIN_SONGS[0].name,music:true});}
$('#theme-options').innerHTML=Object.entries(eventThemes).map(([key,t],index)=>{const d=referenceDesignFor(key);return `<label class="theme-card ${d.premium?'theme-card-premium':''}" style="--card-ink:${d.palette[2]};--card-paper:${d.palette[0]};--card-gold:${d.palette[5]}"><input type="radio" name="theme" value="${key}"><span class="theme-art"><img src="${d.scene}" alt="${t.name} wedding artwork"><span class="theme-number">${String(index+1).padStart(2,'0')}</span></span><span class="theme-caption"><strong>${t.name}${d.premium?'<span class="premium-badge">PREMIUM</span>':''}</strong><small>${d.description}</small><span class="theme-capacity">${invitationCapacity.photos} photos · full invitation</span></span><i aria-hidden="true">✓</i></label>`}).join('');
/* "Start with this design" on the homepage opens the studio on that design only; the other designs are not shown. */
function lockDesign(){
if(!Object.hasOwn(eventThemes,selectedTheme)||new URLSearchParams(location.search).has('demo'))return;
document.querySelectorAll('#theme-options .theme-card').forEach(c=>{c.hidden=c.querySelector('input')?.value!==selectedTheme;});
const legend=document.querySelector('.theme-fieldset legend span');if(legend)legend.textContent='Your chosen design';
const help=document.querySelector('.theme-help');if(help)help.hidden=true;const cmp=$('#compare-designs');if(cmp)cmp.hidden=true;
if(!$('#change-design')){const a=document.createElement('a');a.id='change-design';a.className='secondary';a.href='/#pricing';a.textContent='Choose a different design';a.style.cssText='display:inline-block;margin-top:12px';$('#theme-options').after(a);}
/* the wizard shows the chosen design in its title; the one-card chooser is not needed */
const fieldset=document.querySelector('.theme-fieldset');if(fieldset)fieldset.hidden=true;
}
lockDesign();
function refreshPhotos(){if($('#song-status'))$('#song-status').textContent=config.audioName?(config.audioName+(config.audioUrl.startsWith('local-audio:')?' · Available on this device':isBuiltinSong(config.audioUrl)?' · Built-in song selected':' · Uploaded song selected')):'Upload your favourite wedding song.';for(const key of ['photoUrl','groomPhoto','bridePhoto','venuePhotoUrl']){const img=$('#'+key+'-preview');const refKey={photoUrl:'heroPhoto',groomPhoto:'groomPhoto',bridePhoto:'bridePhoto',venuePhotoUrl:'venuePhoto'}[key];const shown=config[key]||config.reference?.content?.[refKey]||'';img.hidden=!shown;if(shown)img.src=shown;else img.removeAttribute('src');}syncBuiltinSongs();syncRefPhotoCards();}
const names=Object.keys(DEFAULTS).filter(k=>!['events','version','reference'].includes(k));
/* The wizard fields and the invitation's own texts are mirrors of each
   other. fillForm shows the invitation's current words in the wizard;
   readForm lets whichever side the customer actually edited win. */
let wizMirror={},advMirror={};
const WIZ_PAIRS=[['groomDetails','groomParents'],['brideDetails','brideParents'],['groomAddress','groomAddress'],['brideAddress','brideAddress'],['message','invitationMessage'],['blessing','quote'],['venueMapUrl','venueMapUrl']];
/* The venue photograph gets the same one-value-everywhere treatment as the
   text pairs, with its own mirror state: the step-3 "Venue photo" uploader
   (the flat venuePhotoUrl field) and the fine-tune "Venue Photo" (reference
   content.venuePhoto, the value the invitation is rendered from) are two
   views of a single photograph — see the PHOTO_PAIRS loop in readForm. */
const PHOTO_PAIRS=[['venuePhotoUrl','venuePhoto'],['groomPhoto','groomPhoto'],['bridePhoto','bridePhoto']];let wizPhotoMirror={},advPhotoMirror={};
const INVITATION_PHOTO_DEFAULT=STUDIO_REFERENCE_DEFAULTS?.content?.invitationPhoto||'';let heroWizMirror='',heroAdvMirror='';
function fillForm(){/* A saved invitation can carry the customer's photographs only in the flat wizard fields: the invitation has always rendered those OVER the design's reference photographs, while the fine-tune controls initialise from the reference alone — so on an older save the controls showed the design's demo photograph while the invitation showed the customer's own. Fold the rendered (flat) winners into the reference copy once, here at load, so every control starts from the photograph the invitation actually shows. The render itself is unchanged (the flat fields still win) and nothing is invented: a side is folded only when it actually carries a photo. */
 const frc=config.reference?.content;if(frc){if(config.venuePhotoUrl)frc.venuePhoto=config.venuePhotoUrl;if(config.groomPhoto)frc.groomPhoto=config.groomPhoto;if(config.bridePhoto)frc.bridePhoto=config.bridePhoto;if(config.photoUrl)frc.heroPhoto=config.photoUrl;}
 for(const key of names){const field=form.elements.namedItem(key);if(!field)continue;if(key==='theme'){field.value=config.theme;}else if(key==='gallery')field.value=config.gallery.join('\n');else if(field.type==='checkbox')field.checked=config[key];else field.value=config[key]??'';}const rc=config.reference?.content;wizMirror={};const vmf=form.elements.namedItem('venueMapUrl');if(vmf)vmf.value=rc?.venueMapUrl||'';if(rc)for(const [flat,ref] of WIZ_PAIRS){const v=rc[ref];const f=form.elements.namedItem(flat);if(typeof v==='string'&&v&&f)f.value=v;if(f)wizMirror[flat]=f.value;}wizPhotoMirror={};if(rc)for(const [flat,ref] of PHOTO_PAIRS){const v=rc[ref],f=form.elements.namedItem(flat);if(f&&typeof v==='string'&&v&&!config[flat])f.value=v;wizPhotoMirror[flat]=f?f.value:(config[flat]??'');}const lh0=form.elements['lang-hi'];if(lh0)lh0.checked=(config.languages||[]).includes('hi');renderEvents();updateContact();refreshPhotos();renderReferenceEditor(form,config,()=>refresh());advMirror={};for(const [,ref] of WIZ_PAIRS){const inp=form.querySelector('[data-reference-path="content.'+ref+'"]');if(inp)advMirror[ref]=inp.value;}for(const [,ref] of PHOTO_PAIRS){const inp=form.querySelector('[data-reference-path="content.'+ref+'"]');if(inp)advPhotoMirror[ref]=inp.value;}const hinp=form.querySelector('[data-reference-path="content.heroPhoto"]');heroWizMirror=config.photoUrl??'';heroAdvMirror=hinp?hinp.value:(config.reference?.content?.heroPhoto??'');tuckAdvanced();}
/* The 150+ fine-tuning fields stay out of the way: one closed "Advanced" section at the very end. */
function tuckAdvanced(){const c=document.getElementById('reference-editor');if(!c)return;if(!c.closest('.advanced-wrap')){const d=document.createElement('details');d.className='editor-section advanced-wrap';d.innerHTML='<summary>Fine-tune every section (advanced)<small>Story, moments, UPI QR codes and every heading</small></summary>';const inner=document.createElement('div');inner.className='section-fields';c.before(d);inner.append(c);d.append(inner);}placeFunctions();}
/* Step 6 "The functions": the invitation's own festivities (name, date & time, dress code, photo) move out of the advanced section.
   renderReferenceEditor rebuilds its groups on every fill, so the previous copy is dropped first (no duplicate fields). */
function placeFunctions(){const host=$('#wz-functions'),c=$('#reference-editor');if(!host||!c)return;host.replaceChildren();const group=[...c.children].find(d=>/^Festivities/.test(d.querySelector('summary')?.textContent||''));if(!group)return;group.open=true;group.classList.add('wz-functions-group');const sum=group.querySelector('summary');if(sum)sum.textContent='Your functions · up to 4';for(const label of group.querySelectorAll('label')){const t=label.firstChild;if(t&&t.nodeType===3)t.textContent=t.textContent.replace(/^Event (\d+) · /,'Function $1 · ').replace(/dateISO$/,'date & time').replace(/dressCode$/,'dress code').replace(/· image$/,'· photo');const input=label.querySelector('[data-reference-path$=".dateISO"]');if(input&&!label.querySelector('.wz-hint')){const hint=document.createElement('small');hint.className='wz-hint';hint.textContent='Pick the date and time — guests see exactly this on your invitation.';label.append(hint);}}/* The function photo's stored value is a file path/URL — customers never see or type it: the preview + upload/remove controls beside it (built by the reference editor) are the editor, and they write this same hidden input. */for(const input of group.querySelectorAll('input[data-reference-path$=".image"]')){input.type='hidden';const up=input.closest('label')?.nextElementSibling;if(up&&up.classList.contains('photo-upload')){const rm=up.querySelector('button');if(rm)rm.textContent='Remove photo';const f=up.querySelector('input[type="file"]');if(f)f.setAttribute('aria-label','Upload function photo');}}host.append(group);}
function readRawEvents(){return [...$('#event-editor').children].map(row=>({time:row.querySelector('[data-field=time]').value,title:row.querySelector('[data-field=title]').value,description:row.querySelector('[data-field=description]').value}));}
function readForm(){const data=Object.fromEntries(new FormData(form));data.version=DEFAULTS.version;data.music=form.elements.music.checked;data.gallery=String(data.gallery||'').split('\n').map(s=>s.trim()).filter(Boolean);data.events=readRawEvents();if(!validDate(data.date))data.date=config.date;if(!validTime(data.time))data.time=config.time;data.reference=readReferenceEditor(form,config);syncReferenceWedding(config,data,data.reference);data.reference.events.forEach((event,index)=>{const input=form.querySelector('[data-reference-path="events.'+index+'.dateISO"]');if(!input)return;if(input.value!==event.dateISO)input.value=event.dateISO;/* The date/time pickers beside the hidden field are what the customer actually sees and edits at the Functions step, so they must carry the same date the data now carries. They used to be left showing the design sample's dates after the wedding date moved every function: the step displayed the old dates, and touching any picker there composed the hidden value from its stale date — silently writing an old date back over the shifted one. */const row=input.closest('label')?.querySelector('.wz-datetime');const m=String(event.dateISO).match(/^(\d{4}-\d{2}-\d{2})T(\d{2}:\d{2})/);if(row&&m){const dp=row.querySelector('input[type="date"]'),tp=row.querySelector('input[type="time"]');if(dp&&dp.value!==m[1]&&document.activeElement!==dp)dp.value=m[1];if(tp&&tp.value!==m[2]&&document.activeElement!==tp)tp.value=m[2];}});for(const key of ['date','time','timezone']){const field=form.elements[key];if(document.activeElement!==field)field.value=data[key];}
/* One text, everywhere: the wizard field and the fine-tune field mirror
   the same words. Whichever side the customer actually edited wins; when
   neither side changed, the invitation's current words stand — a stale
   copy sitting in the other editor can never undo an edit. */
for(const [flat,ref] of WIZ_PAIRS){const fv=data[flat],av=data.reference.content[ref],cur=config.reference?.content?.[ref];
 const wizChanged=typeof fv==='string'&&fv!==wizMirror[flat],advChanged=typeof av==='string'&&av!==advMirror[ref];
 let winner;
 if(wizChanged)winner=fv;else if(advChanged)winner=av;else winner=(typeof cur==='string'?cur:av);
 if(typeof winner==='string'){data.reference.content[ref]=winner;data[flat]=winner;
  const inp=form.querySelector('[data-reference-path="content.'+ref+'"]');if(inp&&inp.value!==winner)inp.value=winner;
  wizMirror[flat]=winner;advMirror[ref]=winner;}}
/* One venue photograph, everywhere — the photo twin of the text pairs
   above. Whichever side the customer actually changed (the step-3
   uploader or the fine-tune "Venue Photo") wins, and the winner is
   written into BOTH fields, so the saved and published invitation
   carries the customer's venue photo in reference content.venuePhoto
   itself — not only in the flat field one render path happens to
   consult. Removing the photo on either side clears both: an explicit
   empty stays empty and never falls back to a sample photograph. The
   fine-tune input gets a change event so its thumbnail follows. */
for(const [flat,ref] of PHOTO_PAIRS){const fv=data[flat],av=data.reference.content[ref];
 const wizChanged=typeof fv==='string'&&fv!==wizPhotoMirror[flat],advChanged=typeof av==='string'&&av!==advPhotoMirror[ref];
 if(!wizChanged&&!advChanged)continue;
 const winner=wizChanged?fv:av;
 data.reference.content[ref]=winner;data[flat]=winner;
 wizPhotoMirror[flat]=winner;advPhotoMirror[ref]=winner;
 const inp=form.querySelector('[data-reference-path="content.'+ref+'"]');if(inp&&inp.value!==winner){inp.value=winner;inp.dispatchEvent(new Event('change',{bubbles:true}));}
 const wf=form.elements.namedItem(flat);if(wf&&wf.value!==winner)wf.value=winner;}
/* The hero photograph and the couple photograph are one photograph with
   two controls: the step-3 couple uploader writes the flat photoUrl,
   which the invitation renders AS its hero, and the fine-tune "Hero
   Photo" writes reference content.heroPhoto, which used to be silently
   overridden by that same flat field (the edit never appeared). Same
   rule as the pairs above — whichever side changed wins and both fields
   carry the winner. One care: while the Invitation Photo still holds the
   design's own default, the invitation page renders the couple photo
   there by design, so when a fine-tune hero edit becomes the couple
   photo, the invitation slot first keeps the photograph it was already
   showing; once the customer sets their own invitation photo it is
   entirely theirs. */
{const hv=data.reference.content.heroPhoto,pv=data.photoUrl;
 const wizChanged=typeof pv==='string'&&pv!==heroWizMirror,advChanged=typeof hv==='string'&&hv!==heroAdvMirror;
 if(advChanged&&!wizChanged){
  const cur=config.reference?.content?.invitationPhoto;
  if(pv&&(!cur||cur===INVITATION_PHOTO_DEFAULT)&&data.reference.content.invitationPhoto===cur){data.reference.content.invitationPhoto=pv;const iinp=form.querySelector('[data-reference-path="content.invitationPhoto"]');if(iinp&&iinp.value!==pv){iinp.value=pv;iinp.dispatchEvent(new Event('change',{bubbles:true}));}}
  data.photoUrl=hv;const wf=form.elements.namedItem('photoUrl');if(wf&&wf.value!==hv)wf.value=hv;
 }else if(wizChanged){data.reference.content.heroPhoto=pv;const hinp2=form.querySelector('[data-reference-path="content.heroPhoto"]');if(hinp2&&hinp2.value!==pv){hinp2.value=pv;hinp2.dispatchEvent(new Event('change',{bubbles:true}));}}
 heroWizMirror=data.photoUrl;heroAdvMirror=data.reference.content.heroPhoto;}
/* The gallery's first two captions are the couple themselves: when the
   couple rename themselves, their captions follow. The followed caption is
   written back into its fine-tune input too — readReferenceEditor rebuilds
   the gallery from those inputs on every readForm, so without the write-back
   the next keystroke restored the sample caption ("Aarav") and, the previous
   name having already moved on, the follow never matched again. A caption
   still holding a design's sample name is likewise stale, not the
   customer's own words, so it follows a rename as well. */
{const prevG=(config.groomName||'').trim().split(' ')[0],prevB=(config.brideName||'').trim().split(' ')[0],newG=(data.groomName||'').trim().split(' ')[0],newB=(data.brideName||'').trim().split(' ')[0],gal=data.reference.gallery,SAMPLE_GROOMS=['Rupesh','Chandan','Aarav','Goutam','Arjun','Rohan','Kunal','Dev','Aditya','Vikram','Ayaan','Kabir','Yash','Nikhil','Kartik'],SAMPLE_BRIDES=['Usha','Pinki','Meera','Diya','Sweety','Kavya','Sneha','Priya','Ishita','Divya','Anjali','Zara','Simran','Riya','Shreya'],follow=(index,prev,next,samples)=>{if(!prev||!next||prev===next||!gal[index])return;if(gal[index].caption!==prev&&!samples.includes(gal[index].caption))return;gal[index].caption=next;const inp=form.querySelector('[data-reference-path="gallery.'+index+'.caption"]');if(inp&&inp.value!==next)inp.value=next;};if(Array.isArray(gal)){follow(0,prevG,newG,SAMPLE_GROOMS);follow(1,prevB,newB,SAMPLE_BRIDES);}}
data.languages=form.elements['lang-hi']?.checked?['hi']:[];return normalizeConfig(data);}
function renderEvents(events=config.events){const target=$('#event-editor');target.replaceChildren();events.forEach((event,index)=>{const row=document.createElement('div');row.className='event-edit';const head=document.createElement('div');head.className='event-edit-head';const title=document.createElement('span');title.textContent='Moment '+String(index+1).padStart(2,'0');const controls=document.createElement('div');controls.className='event-controls';for(const [symbol,label,action,disabled] of [['↑','Move moment '+(index+1)+' up','up',index===0],['↓','Move moment '+(index+1)+' down','down',index===events.length-1],['×','Remove moment '+(index+1),'remove',false]]){const button=document.createElement('button');button.type='button';button.textContent=symbol;button.setAttribute('aria-label',label);button.disabled=disabled;button.dataset.action=action;button.dataset.index=index;controls.append(button);}head.append(title,controls);row.append(head);const fields=document.createElement('div');fields.className='field-row';for(const [key,label,type,max] of [['time','Time','time',null],['title','Moment','text',70]]){const labelEl=document.createElement('label'),input=document.createElement('input');labelEl.append(label);input.type=type;input.value=event[key];input.dataset.field=key;input.required=true;input.setAttribute('aria-label',label+' for moment '+(index+1));if(max)input.maxLength=max;labelEl.append(input);fields.append(labelEl);}row.append(fields);const labelEl=document.createElement('label'),desc=document.createElement('textarea');labelEl.append('A little description');desc.rows=2;desc.maxLength=150;desc.dataset.field='description';desc.value=event.description;desc.setAttribute('aria-label','Description for moment '+(index+1));labelEl.append(desc);row.append(labelEl);target.append(row);});$('#add-event').disabled=events.length>=10;}
/* Smooth preview (2026-12-19): an edit used to reload the one preview frame,
   so customers watched a blank "Preparing…" card for seconds on real phones.
   Now the updated invitation loads in a hidden second frame behind the
   current one and crossfades in only when it is fully ready — the customer
   always sees a finished card, with a small "Updating…" pill meanwhile. */
let previewShownHash='',previewPendingHash='',previewBuffer=null,previewSeq=0,previewSwapTimer=null;
function previewPill(){let pill=$('#pv-updating');if(!pill){pill=document.createElement('div');pill.id='pv-updating';pill.className='pv-updating';pill.setAttribute('role','status');pill.textContent='Updating preview…';pill.hidden=true;preview.closest('.phone-shell')?.append(pill);}return pill;}
function ensurePreviewBuffer(){if(previewBuffer)return previewBuffer;const shell=preview.closest('.phone-shell');if(!shell)return null;const frame=document.createElement('iframe');frame.title='Interactive wedding invitation preview';frame.setAttribute('allow','autoplay');frame.setAttribute('aria-hidden','true');frame.tabIndex=-1;frame.className='pv-buffer';shell.append(frame);previewBuffer=frame;fitPreview();return frame;}
function swapPreview(){const buffer=previewBuffer;if(!buffer||!previewPendingHash)return;clearTimeout(previewSwapTimer);const old=preview;preview=buffer;previewBuffer=old;preview.id='preview';preview.removeAttribute('aria-hidden');preview.removeAttribute('tabindex');preview.classList.remove('pv-buffer');preview.classList.add('pv-front');old.removeAttribute('id');old.setAttribute('aria-hidden','true');old.tabIndex=-1;old.classList.add('pv-buffer');old.classList.remove('pv-front');previewShownHash=previewPendingHash;previewPendingHash='';previewPill().hidden=true;fitPreview();}
window.addEventListener('message',event=>{if(event.origin!==location.origin||event.data?.type!=='wedcanvas:ready')return;if(previewBuffer&&event.source===previewBuffer.contentWindow)swapPreview();else if(event.source===preview.contentWindow&&!previewPendingHash)previewPill().hidden=true;});
function sendPreview(){const encoded=encodeConfig(config);if(!preview.getAttribute('src')){/* first render: load the invitation straight with the current details (no extra page hop) */previewPill().textContent='Loading preview…';previewPill().hidden=false;preview.src='reference/render.html'+(previewMark()?'?wm=1':'')+'#card='+encoded;previewShownHash=encoded;return;}if(encoded===previewShownHash||encoded===previewPendingHash)return;const buffer=ensurePreviewBuffer();if(!buffer){/* no shell to buffer in: previous behaviour */preview.contentWindow?.postMessage({type:'wedcanvas:config',config},location.origin);previewShownHash=encoded;return;}previewPendingHash=encoded;const seq=++previewSeq;previewPill().textContent='Updating preview…';previewPill().hidden=false;buffer.src='reference/render.html'+(previewMark()?'?wm=1':'')+'#card='+encoded;clearTimeout(previewSwapTimer);previewSwapTimer=setTimeout(()=>{if(seq===previewSeq&&previewPendingHash)swapPreview();},12000);}
function updateContact(){const email=form.elements.rsvpMethod.value==='email';$('#contact-label').textContent=email?'Your RSVP email address':'Your WhatsApp number, with country code';form.elements.rsvpContact.type=email?'email':'tel';form.elements.rsvpContact.placeholder=email?'you@example.com':'+91 87899 91983';$('#contact-help').textContent=`Guests review and send their reply in ${email?'their email app':'WhatsApp'}. Replies to your published link are also saved in your Guest RSVPs inbox.`;}
function refresh(save=true){try{config=readForm();updateContact();$('#theme-label').textContent=eventThemes[config.theme].name.toUpperCase();refreshPhotos();$('#open-full').href=invitationUrl(config,location.href);$('#compare-designs').href='reference/collection.html#card='+encodeConfig(config);}finally{/* the preview send must never be starved by a failure in the steps above */sendPreview();}updatePrices();if(save){try{localStorage.setItem(STORAGE,JSON.stringify(config));$('#save-status').textContent='Draft saved on this device';queueCloudSave();}catch{$('#save-status').textContent='Draft not saved · create a link to keep it';}}syncSaveGate();}
form.addEventListener('input',event=>{clearFieldError(event.target);clearTimeout(updateTimer);updateTimer=setTimeout(()=>refresh(),220);});form.addEventListener('change',event=>{clearTimeout(updateTimer);refresh();if(event.target.name==='theme')preview.contentWindow?.postMessage({type:'wedcanvas:replay'},location.origin);});form.addEventListener('submit',e=>e.preventDefault());
$('#add-event').addEventListener('click',()=>{const events=readRawEvents();if(events.length>=10)return;events.push({time:form.elements.time.value||config.time,title:'A special moment',description:''});renderEvents(events);refresh();$('#event-editor').lastElementChild.querySelector('[data-field=title]').focus();});
$('#event-editor').addEventListener('click',event=>{const button=event.target.closest('button[data-action]');if(!button)return;const events=readRawEvents(),index=Number(button.dataset.index),action=button.dataset.action;if(action==='remove')events.splice(index,1);else{const other=index+(action==='up'?-1:1);if(other>=0&&other<events.length)[events[index],events[other]]=[events[other],events[index]];}renderEvents(events);refresh();});
window.addEventListener('message',event=>{if(event.origin===location.origin&&event.source===preview.contentWindow&&event.data?.type==='wedcanvas:ready')sendPreview();});preview.addEventListener('load',sendPreview);
/* The side preview renders the invitation at a true phone width (390px) and
   scales it down into the phone shell, so the customer sees exactly what
   guests see on a real phone — the whole design, fully fit — instead of the
   design squeezed into the shell's narrower width. */
const PREVIEW_W=390;
function fitPreview(){const shell=preview.closest('.phone-shell');if(!shell)return;const sw=shell.clientWidth,sh=shell.clientHeight;if(!sw||!sh)return;const s=sw/PREVIEW_W;shell.style.position='relative';for(const frame of[preview,previewBuffer]){if(!frame)continue;frame.style.position='absolute';frame.style.top='0';frame.style.left='0';frame.style.transformOrigin='top left';frame.style.width=PREVIEW_W+'px';frame.style.height=Math.round(sh/s)+'px';frame.style.transform='scale('+s+')';}}
{const shell=preview.closest('.phone-shell');if(shell&&window.ResizeObserver)new ResizeObserver(()=>fitPreview()).observe(shell);}
addEventListener('resize',fitPreview);fitPreview();$('#replay-preview').addEventListener('click',()=>preview.contentWindow?.postMessage({type:'wedcanvas:replay'},location.origin));
/* Inline errors: the message sits next to the field (described by it), the field's step is shown and the field gets focus. */
function clearFieldError(input){if(!input||!input._wzErr)return;input._wzErr.remove();input._wzErr=null;input.removeAttribute('aria-invalid');input.removeAttribute('aria-describedby');}
function friendlyMessage(input){if(input.validity?.valueMissing){const name=(input.closest('label')?.querySelector('.wz-label')?.firstChild?.textContent||'').trim();return name?'Please add '+name.charAt(0).toLowerCase()+name.slice(1)+' to continue.':'This is needed to continue.';}return input.validationMessage||'Please check this field.';}
function showFieldError(input,message){clearFieldError(input);const step=wizard?wizard.panelOf(input):0;if(step&&wizard.current!==step)wizard.show(step,{focus:false});input.closest('details')?.setAttribute('open','');const err=document.createElement('span');err.className='wz-error';err.id='wz-err-'+(++errorSeq);err.setAttribute('aria-hidden','true');err.textContent=message||friendlyMessage(input);const host=input.type==='radio'?input.closest('fieldset')||input.parentElement:input.closest('label')||input.parentElement;host.append(err);input.setAttribute('aria-invalid','true');input.setAttribute('aria-describedby',err.id);input._wzErr=err;try{input.focus();}catch{}}
const hiddenField=el=>{const h=el.closest('[hidden]');return !!h&&!h.matches('.wz-panel');};
/* validate(scope): the whole form before a link is made or paid for, or one wizard step (report:false only checks). */
function validate(scope=form,{report=true,skipHidden=false}={}){const inScope=el=>!!el&&scope.contains(el)&&!(skipHidden&&hiddenField(el));const fail=(input,message)=>{if(message)input.setCustomValidity(message);if(report)showFieldError(input,message||friendlyMessage(input));return false;};for(const input of form.querySelectorAll('input,textarea,select')){if(!inScope(input))continue;input.setCustomValidity('');clearFieldError(input);if(input.dataset.referencePath?.endsWith('.dateISO')&&!validReferenceDate(input.value))input.setCustomValidity('Enter a valid event date and time, such as 2026-12-12T18:00:00+05:30.');if(!input.checkValidity())return fail(input,input.validity.customError?input.validationMessage:'');}for(const key of ['photoUrl','groomPhoto','bridePhoto','venuePhotoUrl']){const input=form.elements[key];if(inScope(input)&&input.value&&!safeImageUrl(input.value))return fail(input,'Upload a photograph or use a direct HTTPS image URL.');}const gallery=form.elements.gallery;const urls=gallery.value.split('\n').map(s=>s.trim()).filter(Boolean);const galleryLimit=window.__ewGalleryLimit||4;if(inScope(gallery)&&(urls.length>galleryLimit||urls.some(u=>!safeImageUrl(u))))return fail(gallery,urls.length>galleryLimit?('Add up to '+galleryLimit+' HTTPS image URLs, one per line.'):'Add only direct HTTPS image URLs, one per line.');const rsvp=form.elements.rsvpContact;const realUser=window.EWAuth?.session();if(realUser&&!realUser.fake&&!rsvpDestination(config)){if(inScope(rsvp))return fail(rsvp,config.rsvpContact?(config.rsvpMethod==='email'?'Enter a valid email address.':'Include the country code, for example +91 8789991983.'):'Add your WhatsApp number or email so guests can send their replies.');}if(config.rsvpContact&&!rsvpDestination(config)&&inScope(rsvp))return fail(rsvp,config.rsvpMethod==='email'?'Enter a valid email address.':'Include the country code, for example +91 8789991983.');const video=form.elements.videoUrl;if(inScope(video)&&video.value.trim()&&!videoEmbedUrl(video.value.trim()))return fail(video,'Paste a YouTube, Instagram or Facebook video link.');return true;}
/* A wizard step may be left going forward when its visible fields are valid. */
function validateStep(n,{report=true}={}){const panel=document.querySelector('.wz-panel[data-step="'+n+'"]');if(!panel||!form.contains(panel))return true;if(report){clearTimeout(updateTimer);refresh();}return validate(panel,{report,skipHidden:true});}
function openSigninGate(){$('#signin-dialog').showModal();}
async function openShare(){clearTimeout(updateTimer);refresh();if(!isOwner()&&!previewIsSaved()){if(wizard&&wizard.current!==REVIEW_STEP){wizard.go(REVIEW_STEP);return;}const st=$('#save-preview-status');if(st)st.textContent='First save your preview — payment is the last step, and it will use exactly the preview you saved.';const sb=$('#save-preview');if(sb){sb.classList.add('wz-pulse');setTimeout(()=>sb.classList.remove('wz-pulse'),1600);try{sb.focus();}catch{}}return;}if(!validate())return;let sessionUser=window.EWAuth?.session();if(!sessionUser||sessionUser.fake){/* account first, payment after: no payment starts without an account */if(wizard&&wizard.current!==REVIEW_STEP){wizard.go(REVIEW_STEP);const st=$('#save-preview-status');if(st)st.textContent='Create your account first — payment opens by itself as soon as your account is ready. Until payment succeeds, you will see only the preview.';return;}if(!await ensureAccountBeforePayment())return;openPayDialog();return;}let entitled=!!sessionUser?.admin;if(!entitled){try{const r=await fetch('/api/entitlements');if(r.ok){const d=await r.json();entitled=!!d.admin||(d.designs||[]).includes(config.theme)||(d.designs||[]).includes('ALL');}}catch{}}if(!entitled){openPayDialog();return;}publishShare();}
async function publishShare(){let url=invitationUrl(config,location.href);if(!browserOnlySession()){try{const response=await fetch('/api/invitations'+(latestInvitationId?'?replace='+latestInvitationId:''),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(config)});const result=await response.json();if(!response.ok)throw Error(result.error);latestInvitationId=result.id;url=new URL(result.url,location.href).href}catch(error){$('#save-status').textContent=error.message||'Using a complete invitation link.'}}$('#share-url').value=url;$('#share-open').href=url;$('#copy-status').textContent='';const warnings=[];if(config.audioUrl.startsWith('local-audio:'))warnings.push('The uploaded song is stored on this device. Sign in and upload it before sharing with guests on other devices.');if(!rsvpDestination(config))warnings.push('Add an RSVP contact if you want guests to send replies.');if(config.address===DEFAULTS.address)warnings.push('The sample venue address is still present. Add your actual address before sharing.');$('#share-alerts').textContent=warnings.join(' ');$('#share-workspace').hidden=false;$('#share-dialog').showModal();}
const signOutBtn=$('#signout-top');if(signOutBtn){const su=window.EWAuth?.session();if(su&&!su.fake){signOutBtn.hidden=false;signOutBtn.addEventListener('click',()=>window.EWAuth.signOut());}}
$('#share-top').addEventListener('click',primaryAction);$('#share-bottom').addEventListener('click',payAction);$('#share-close').addEventListener('click',()=>$('#share-dialog').close());$('#signin-close').addEventListener('click',()=>$('#signin-dialog').close());$('#copy-link').addEventListener('click',async()=>{try{await navigator.clipboard.writeText($('#share-url').value);$('#copy-status').textContent='Invitation link copied.';}catch{$('#share-url').focus();$('#share-url').select();$('#copy-status').textContent='Select and copy the highlighted link manually.';}});
$('#reset-draft').addEventListener('click',()=>$('#reset-dialog').showModal());$('#reset-cancel').addEventListener('click',()=>$('#reset-dialog').close());$('#reset-confirm').addEventListener('click',()=>{songUploadVersion++;const songInput=$('[data-song-upload]');songInput.disabled=false;songInput.value='';config=normalizeConfig({...DEFAULTS,audioUrl:BUILTIN_SONGS[0].url,audioName:BUILTIN_SONGS[0].name});fillForm();refresh();preview.contentWindow?.postMessage({type:'wedcanvas:replay'},location.origin);$('#reset-dialog').close();});
fillForm();refresh(false);

// Cloud drafts are owned by the signed-in visitor. Legacy device drafts remain recoverable.
let cloudReady=false,cloudSaving=false,cloudPending=false,cloudTimer,userInteracted=false,cloudGuard=false;
form.addEventListener('input',()=>{userInteracted=true;},true);
/* Typing is not the only edit: uploads, moment buttons and clear-image
   controls change the draft through change/click paths that never fire
   an 'input' event — they count as interaction too. */
form.addEventListener('change',()=>{userInteracted=true;},true);
form.addEventListener('click',()=>{userInteracted=true;},true);
function queueCloudSave(){if(cloudGuard)return;cloudPending=true;if(cloudReady){clearTimeout(cloudTimer);cloudTimer=setTimeout(saveCloud,500);}}
async function saveCloud(){if(!cloudReady||cloudGuard||cloudSaving||!cloudPending)return;cloudSaving=true;cloudPending=false;const snapshot=JSON.stringify(config);try{const r=await fetch('/api/studio',{method:'PUT',headers:{'Content-Type':'application/json'},body:snapshot});if(!r.ok)throw Error();$('#save-status').textContent='Invitation saved to your account';updateCompletion();}catch{$('#save-status').textContent='Cloud save unavailable · device draft kept';}finally{cloudSaving=false;if(cloudPending)saveCloud();}}
/* The account's saved invitation is never silently overwritten. It loads
   only into an untouched studio; if the visitor has already started typing
   (or is exploring a different design than the saved one), their work here
   stays on this device and the account copy is left exactly as it was.
   Typing is watched directly; a snapshot of the draft taken the moment
   this fetch starts is the second net — any edit that reached the config
   by ANY path while the account copy was in flight (an upload, a moment
   button, a clear-image click) makes the arriving copy stand down. */
if(typeof fetch==='function'&&!browserOnlySession()){const configAtBoot=JSON.stringify(config);fetch('/api/studio').then(async r=>{if(!r.ok)return;const data=await r.json().catch(()=>null);cloudReady=true;if(!data?.config){if(cloudPending)saveCloud();return;}if(location.hash.includes('card='))return;const picked=Object.hasOwn(eventThemes,selectedTheme)?selectedTheme:null;if(picked&&data.config.theme&&data.config.theme!==picked){cloudGuard=true;$('#save-status').textContent='Your saved invitation is untouched — this is a fresh look at a different design.';return;}if(userInteracted||JSON.stringify(config)!==configAtBoot){cloudGuard=true;$('#save-status').textContent='Your account invitation is safe — the changes on this device stay here until you save your link.';return;}config=normalizeConfig(data.config);fillForm();refresh(false);try{localStorage.setItem(STORAGE,JSON.stringify(config));}catch{}$('#save-status').textContent='Invitation loaded from your account';}).catch(()=>{});}

form.addEventListener('change',async event=>{
 const input=event.target,key=input.dataset.invitationUpload,picked=input.files?.[0];if(!key||!picked)return;
 const status=$('#'+key+'-status'),home=status.textContent;input.disabled=true;
 try{if(!['image/jpeg','image/png','image/webp'].includes(picked.type))throw Error('Choose a JPG, PNG or WebP photograph.');status.textContent='Uploading photo…';const file=picked;let result;if(browserOnlySession()){result={url:await prepareLocalPhoto(file)};}else{const data=new FormData();data.set('file',await compressPhoto(file));status.textContent='Uploading photograph… 0%';result=await uploadWithProgress('/api/invitation-photos',data,pct=>{status.textContent='Uploading photograph… '+pct+'%';},'Sign in to upload, or open the demo studio.');}form.elements[key].value=result.url;refresh();status.textContent='Photo uploaded. Your invitation preview is updated.';}catch(error){status.textContent=error.message;}finally{input.disabled=false;input.value='';}
});
form.addEventListener('click',event=>{const button=event.target.closest('[data-clear-image]');if(!button)return;const key=button.dataset.clearImage;form.elements[key].value='';$('#'+key+'-status').textContent='Photo removed from this invitation.';refresh();});

form.addEventListener('change',async event=>{const input=event.target;if(!input.matches('[data-song-upload]')||!input.files?.[0])return;input.disabled=true;const uploadVersion=++songUploadVersion,file=input.files[0],status=$('#song-status');status.textContent='Uploading song…';try{await validateSong(file);if(uploadVersion!==songUploadVersion)return;let url;if(browserOnlySession())url=await prepareLocalSong(file);else{const data=new FormData();data.set('file',file);status.textContent='Uploading song… 0%';const result=await uploadWithProgress('/api/invitation-audio',data,pct=>{if(uploadVersion===songUploadVersion)status.textContent='Uploading song… '+pct+'%';},'Song upload failed.');url=result.url;}if(uploadVersion!==songUploadVersion)return;form.elements.audioUrl.value=url;form.elements.audioName.value=file.name;form.elements.music.checked=true;refresh();status.textContent=file.name+(url.startsWith('local-audio:')?' · Saved on this device. Sign in and upload to share across devices.':' · Guests will hear this song.');}catch(error){if(uploadVersion===songUploadVersion)status.textContent=error.message;}finally{if(uploadVersion===songUploadVersion){input.disabled=false;input.value='';}}});
$('#remove-song').addEventListener('click',()=>{stopBuiltinPreview();songUploadVersion++;const input=$('[data-song-upload]');input.disabled=false;input.value='';/* Removing a song never leaves the invitation silent: the design's own song — the one this design starts with — comes back and shows as selected again. */const own=BUILTIN_SONGS.find(s=>s.url==='/music/ew-user-'+config.theme+'.mp3')||BUILTIN_SONGS[0];form.elements.audioUrl.value=own.url;form.elements.audioName.value=own.name;form.elements.music.checked=true;refresh();$('#song-status').textContent='Song removed — your design song is back: '+own.name+' · Built-in song selected.';});
/* Built-in song picker (step 4): hear each library song, then use one. Using
   a song fills the same hidden audioUrl/audioName fields an upload fills and
   flows through the same refresh/save path, so it saves, previews and
   publishes exactly like an uploaded song. */
function stopBuiltinPreview(){if(builtinAudio)builtinAudio.pause();builtinPlayingUrl='';syncBuiltinSongs();}
function syncBuiltinSongs(){const host=$('#builtin-songs');if(!host)return;host.querySelectorAll('[data-builtin-row]').forEach(row=>{const url=row.dataset.builtinRow,selected=config.audioUrl===url;row.classList.toggle('is-selected',selected);const use=row.querySelector('[data-builtin-use]');if(use){use.disabled=selected;use.textContent=selected?'Selected ✓':'Use this song';}const play=row.querySelector('[data-builtin-play]');if(play){const playing=builtinPlayingUrl===url;play.textContent=playing?'❚❚':'▶';play.setAttribute('aria-label',(playing?'Pause ':'Play ')+row.dataset.builtinName);}});}
{const host=$('#builtin-songs');
if(host){
 const head=document.createElement('p');head.className='builtin-head';const hb=document.createElement('b');hb.textContent='Built-in songs';const hs=document.createElement('small');hs.textContent='Free with every design — no upload needed. Bollywood-style original themes by Easy Wedding. Keep one, or replace it with your own song below.';head.append(hb,hs);host.append(head);
 for(const song of BUILTIN_SONGS){
  const row=document.createElement('div');row.className='builtin-row';row.dataset.builtinRow=song.url;row.dataset.builtinName=song.name;
  const play=document.createElement('button');play.type='button';play.className='builtin-play';play.dataset.builtinPlay='';play.textContent='▶';play.setAttribute('aria-label','Play '+song.name);
  play.addEventListener('click',()=>{if(builtinPlayingUrl===song.url){stopBuiltinPreview();return;}if(!builtinAudio){builtinAudio=new Audio();builtinAudio.preload='auto';builtinAudio.loop=true;}builtinPlayingUrl=song.url;builtinAudio.src=song.url;const p=builtinAudio.play();syncBuiltinSongs();if(p&&p.catch)p.catch(()=>{builtinPlayingUrl='';syncBuiltinSongs();});});
  const meta=document.createElement('span');meta.className='builtin-meta';const mb=document.createElement('b');mb.textContent=song.name;const ms=document.createElement('small');ms.textContent=song.desc+' · Original · Easy Wedding';meta.append(mb,ms);
  const use=document.createElement('button');use.type='button';use.className='builtin-use';use.dataset.builtinUse='';use.textContent='Use this song';
  use.addEventListener('click',()=>{stopBuiltinPreview();songUploadVersion++;const input=$('[data-song-upload]');if(input){input.disabled=false;input.value='';}form.elements.audioUrl.value=song.url;form.elements.audioName.value=song.name;form.elements.music.checked=true;refresh();$('#song-status').textContent=song.name+' · Built-in song selected. Guests will hear this song.';});
  row.append(play,meta,use);host.append(row);
 }
 const or=document.createElement('p');or.className='builtin-or';or.textContent='— or upload your own song —';host.append(or);
 syncBuiltinSongs();
}}

/* ---- Story & gallery photos (step 3) ----
   Until now the three story-chapter photos and the eleven "Our Moments"
   gallery photos could only be changed inside the collapsed advanced
   editor, where paying customers never found them. The cards built here
   sit in step 3 ("Photos") beside the couple photos — but they are NOT a
   second copy of the data: an upload or removal writes the matching
   [data-reference-path] input of the advanced editor and fires its change
   event, so the advanced editor, the live preview, the on-device draft,
   the account draft and Save all keep reading one single value per
   photo. refreshPhotos() calls syncRefPhotoCards() after every change,
   so edits made in the advanced editor reflect back here too. */
function syncRefPhotoCards(){
 for(const [path,card] of REF_PHOTO_CARDS){
  const value=getReferencePath(config.reference,path)||'';
  card.img.hidden=!value;if(value)card.img.src=value;else card.img.removeAttribute('src');
  if(card.titleSpan){const title=(getReferencePath(config.reference,path.replace(/\.photo$/,'.title'))||'').trim();card.titleSpan.textContent=(title||card.fallbackTitle)+' — photo';}
 }
}
const refUploadVersions=new Map();
function setRefPhotoValue(path,value){
 const input=form.querySelector('[data-reference-path="'+path+'"]');
 if(input){input.value=value;input.dispatchEvent(new Event('change',{bubbles:true}));}
 else refresh();
}
/* The same upload the advanced editor performs for these fields (same
   endpoint, same compression, same on-device fallback), so a photo lands
   identically whichever control the customer used. */
async function uploadRefPhoto(path,fileInput){
 const card=REF_PHOTO_CARDS.get(path),file=fileInput.files?.[0];if(!card||!file)return;
 const version=(refUploadVersions.get(path)||0)+1;refUploadVersions.set(path,version);
 fileInput.disabled=true;card.status.textContent='Uploading photograph…';
 try{
  if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('Choose a JPG, PNG or WebP photograph.');
  let url;
  if(browserOnlySession())url=await prepareLocalPhoto(file,50000);
  else{try{const body=new FormData();body.set('file',await compressPhoto(file));const response=await fetch('/api/invitation-photos',{method:'POST',body});const result=await response.json().catch(()=>null);if(!response.ok||!result?.url)throw Error('upload-unavailable');url=result.url;}catch{url=await prepareLocalPhoto(file,50000);}}
  if(refUploadVersions.get(path)!==version)return;
  setRefPhotoValue(path,url);card.status.textContent='Photo uploaded. Preview updated.';
 }catch(e){if(refUploadVersions.get(path)===version)card.status.textContent=/[<]|Unexpected token/.test(e?.message||'')?'Photo could not be added. Try a smaller JPG or PNG.':e.message;}
 finally{fileInput.disabled=false;fileInput.value='';}
}
function removeRefPhoto(path){
 const card=REF_PHOTO_CARDS.get(path);if(!card)return;
 refUploadVersions.set(path,(refUploadVersions.get(path)||0)+1);
 setRefPhotoValue(path,'');card.status.textContent='Photo removed.';
}
function buildRefPhotoCards(){
 const make=(grid,path,labelText,fallbackTitle,helper)=>{
  if(!grid||REF_PHOTO_CARDS.has(path))return;
  const card=document.createElement('label');card.className='photo-upload';
  const title=document.createElement('span');title.className='wz-label';title.textContent=labelText;
  const img=document.createElement('img');img.alt=labelText;img.hidden=true;
  const file=document.createElement('input');file.type='file';file.accept='image/jpeg,image/png,image/webp';file.dataset.refUpload=path;file.setAttribute('aria-label','Upload '+labelText.toLowerCase());
  const status=document.createElement('span');status.setAttribute('role','status');status.textContent=helper;
  const remove=document.createElement('button');remove.type='button';remove.className='text-button';remove.textContent='Remove photo';
  file.addEventListener('change',()=>uploadRefPhoto(path,file));
  remove.addEventListener('click',()=>removeRefPhoto(path));
  card.append(title,img,file,status,remove);grid.append(card);
  REF_PHOTO_CARDS.set(path,{img,status,titleSpan:fallbackTitle?title:null,fallbackTitle});
 };
 REF_STORY_PATHS.forEach((path,i)=>make($('#story-photo-grid'),path,'Story chapter '+(i+1)+' — photo','Story chapter '+(i+1),'Shown beside this chapter in Our Story.'));
 REF_GALLERY_PATHS.forEach((path,i)=>make($('#gallery-photo-grid'),path,'Gallery photo '+(i+1),null,'Shown in Our Moments on your invitation.'));
 syncRefPhotoCards();
}
buildRefPhotoCards();

// Design unlock payments. Prices and available gateways come from /api/pricing.
const payState={design:null,pricing:null,addon:null,coupon:null};
const GATEWAY_LABELS={razorpay:'Razorpay · UPI, cards & netbanking',cashfree:'Cashfree · UPI, cards & netbanking',phonepe:'PhonePe · UPI & cards',payu:'PayU · UPI, cards & netbanking'};
const inr=p=>'₹'+(p/100).toLocaleString('en-IN');
function resetCoupon(){payState.coupon=null;if($('#pay-coupon'))$('#pay-coupon').value='';if($('#pay-coupon-msg'))$('#pay-coupon-msg').textContent='';}
function openPayDialog(){resetCoupon();const acctPhone=($('#acct-phone')?.value||'').replace(/\D/g,'').slice(-10);if(acctPhone&&!$('#pay-phone').value)$('#pay-phone').value=acctPhone;payState.design=config.theme;payState.addon=null;$('#pay-error').textContent='';$('#pay-design-line').textContent='Unlock '+eventThemes[config.theme].name+' to create your shareable invitation link and QR.';$('#pay-foot-note').textContent='One-time payment for this design. Your shareable link unlocks the moment payment succeeds.';$('#pay-dialog').showModal();paintPayFallback();loadPricing();}
async function loadPricing(){try{const r=await fetch('/api/pricing');if(!r.ok)throw Error();payState.pricing=await r.json();renderPay();}catch{$('#pay-error').textContent='Could not load prices. Please close and try again.';}}
/* Paint the known price the moment the dialog opens (catalogue fallback,
   same numbers the cards print) so it never opens blank; renderPay()
   replaces it with the live row as soon as /api/pricing answers. */
function paintPayFallback(){if(payState.pricing){renderPay();return;}const row=priceRow(payPricing,payState.addon||payState.design);$('#pay-regular').textContent=row.regular>row.current?inr(row.regular):'';$('#pay-current').textContent=inr(row.current);const save=$('#pay-save');if(row.regular>row.current){save.hidden=false;save.textContent='Save '+inr(row.regular-row.current);}else save.hidden=true;$('#pay-offer-note').textContent='Loading payment options…';$('#pay-now').textContent='Pay '+inr(row.current)+(payState.addon?' & add':' & unlock');}
function renderPay(){const d=payState.pricing;if(!d)return;const row=payState.addon?(d.addons||[]).find(x=>x.id===payState.addon):d.designs.find(x=>x.id===payState.design);if(row){$('#pay-regular').textContent=row.launchActive?inr(row.regular):'';$('#pay-current').textContent=inr(row.current);const save=$('#pay-save');if(row.launchActive&&row.regular>row.current){save.hidden=false;save.textContent='Save '+inr(row.regular-row.current);}else save.hidden=true;$('#pay-offer-note').textContent=row.launchActive?'Launching price · limited period':'';const payNow=payState.coupon?payState.coupon.final:row.current;if(payState.coupon){$('#pay-regular').textContent=inr(row.current);$('#pay-current').textContent=inr(payNow);}$('#pay-now').textContent='Pay '+inr(payNow)+(payState.addon?' & add':' & unlock');}
 const pass=d.designs.find(x=>x.id==='ALL'),passBtn=$('#pay-pass');if(pass&&payState.design!=='ALL'&&!payState.addon){passBtn.hidden=false;passBtn.textContent='Or unlock ALL 14 designs with the All-Designs Pass — '+inr(pass.current)+(pass.launchActive?' (was '+inr(pass.regular)+')':'');}else passBtn.hidden=true;
 const ready=d.gateways||[];$('#pay-soon').hidden=ready.length>0;$('#pay-body').hidden=ready.length===0;
 const list=$('#pay-gateways');list.replaceChildren();ready.forEach((g,i)=>{const label=document.createElement('label');label.className='ewp-gateway';const radio=document.createElement('input');radio.type='radio';radio.name='ewp-gateway';radio.value=g;if(i===0)radio.checked=true;const span=document.createElement('span');span.textContent=GATEWAY_LABELS[g]||g;label.append(radio,span);list.append(label);});}
$('#pay-pass').addEventListener('click',()=>{resetCoupon();payState.addon=null;payState.design='ALL';$('#pay-design-line').textContent='The All-Designs Pass unlocks every design for your wedding.';$('#pay-foot-note').textContent='One-time payment for the All-Designs Pass. Every design unlocks the moment payment succeeds.';renderPay();});
$('#pay-close').addEventListener('click',()=>$('#pay-dialog').close());
function loadScript(src){return new Promise((res,rej)=>{const s=document.createElement('script');s.src=src;s.onload=res;s.onerror=rej;document.head.append(s);});}
/* Fires the purchase event exactly once per completed payment: startPayment
   stashes what was bought, and whichever success path runs (inline handler
   or the redirect-return check below) reports it, then clears the stash. */
function trackPurchase(){try{const raw=sessionStorage.getItem('ew_pending_purchase');sessionStorage.removeItem('ew_pending_purchase');if(!raw)return;const p=JSON.parse(raw);window.ewTrack&&window.ewTrack('purchase',p);}catch{}}
function onPaid(vd){trackPurchase();$('#pay-dialog').close();document.body.classList.remove('mode-unpaid');if(payState.addon){payState.addon=null;$('#save-status').textContent='Payment received — your add-on is active.';initAddons();return;}$('#save-status').textContent='Payment received — your design is unlocked.';publishShare();}
async function startPayment(){const phone=$('#pay-phone').value.replace(/\D/g,''),err=$('#pay-error');if(!$('#pay-consent')||!$('#pay-consent').checked){err.textContent='Please tick the box to agree to the Terms of Service and Privacy Policy.';return;}if(!validMobileIN($('#pay-phone').value)){err.textContent='Please enter a valid 10-digit mobile number.';return;}const gateway=document.querySelector('input[name="ewp-gateway"]:checked')?.value;if(!gateway){err.textContent='Please choose a payment option.';return;}const btn=$('#pay-now');btn.disabled=true;err.textContent='';
 try{const r=await fetch('/api/checkout',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({designId:payState.addon||payState.design,gateway,phone,coupon:payState.coupon?payState.coupon.code:undefined})});const data=await r.json();if(!r.ok)throw Error(data.error||'Payment could not be started.');
 const paidValue=Math.round(Number(data.amount)||0)/100;try{sessionStorage.setItem('ew_pending_purchase',JSON.stringify({design:payState.addon||payState.design,value:paidValue,currency:'INR'}));}catch{}window.ewTrack&&window.ewTrack('begin_payment',{design:payState.addon||payState.design,value:paidValue,currency:'INR'});
  if(data.gateway==='razorpay'){await loadScript('https://checkout.razorpay.com/v1/checkout.js');const rzp=new window.Razorpay({key:data.key_id,order_id:data.order_id,amount:data.amount,currency:'INR',name:'Easy Wedding',description:'Invitation design unlock',prefill:{contact:phone},theme:{color:'#75152e'},handler:async response=>{try{const v=await fetch('/api/checkout/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({orderId:data.orderId,paymentId:response.razorpay_payment_id,signature:response.razorpay_signature})});const vd=await v.json();if(!v.ok)throw Error(vd.error||'Payment verification failed.');onPaid(vd);}catch(e){err.textContent=e.message;btn.disabled=false;if(!$('#pay-dialog').open)$('#pay-dialog').showModal();}},modal:{ondismiss:()=>{btn.disabled=false;if(!$('#pay-dialog').open)$('#pay-dialog').showModal();}}});$('#pay-dialog').close();rzp.open();}
  else if(data.gateway==='cashfree'){sessionStorage.setItem(payState.addon?'ew_addon_after_pay':'ew_publish_after_pay','1');await loadScript('https://sdk.cashfree.com/js/v3/cashfree.js');const cf=window.Cashfree({mode:data.mode==='live'?'production':'sandbox'});cf.checkout({paymentSessionId:data.payment_session_id,redirectTarget:'_self'});}
  else if(data.gateway==='phonepe'){sessionStorage.setItem(payState.addon?'ew_addon_after_pay':'ew_publish_after_pay','1');location.href=data.redirect_url;}
  else if(data.gateway==='payu'){sessionStorage.setItem(payState.addon?'ew_addon_after_pay':'ew_publish_after_pay','1');const f=document.createElement('form');f.method='POST';f.action=data.action;for(const [k,v] of Object.entries(data.fields)){const i=document.createElement('input');i.type='hidden';i.name=k;i.value=v;f.append(i);}document.body.append(f);f.submit();}
 }catch(e){err.textContent=e.message;btn.disabled=false;}}
$('#pay-now').addEventListener('click',startPayment);
$('#pay-coupon-apply').addEventListener('click',async()=>{const msg=$('#pay-coupon-msg'),code=($('#pay-coupon').value||'').trim();if(!code){payState.coupon=null;msg.textContent='';renderPay();return;}msg.textContent='Checking…';
try{const r=await fetch('/api/coupon/check',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({code,designId:payState.addon||payState.design})});const d=await r.json();if(!r.ok)throw Error(d.error||'This coupon is not valid.');payState.coupon=d;msg.textContent='Coupon '+d.code+' applied — you save '+inr(d.discount)+'.';renderPay();}
catch(e){payState.coupon=null;msg.textContent=e.message;renderPay();}});
(async()=>{const q=new URLSearchParams(location.search),orderId=q.get('order_id'),payFlag=q.get('payment');if(!orderId&&!payFlag)return;history.replaceState(null,'',location.pathname);
 const afterPay=()=>{if(sessionStorage.getItem('ew_addon_after_pay')){sessionStorage.removeItem('ew_addon_after_pay');$('#save-status').textContent='Payment received — your add-on is active.';initAddons();}else if(sessionStorage.getItem('ew_publish_after_pay')){sessionStorage.removeItem('ew_publish_after_pay');openShare();}};
 if(orderId){try{const v=await fetch('/api/checkout/verify',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({orderId})});if(v.ok){const vd=await v.json().catch(()=>({}));$('#save-status').textContent='Payment received — thank you!';trackPurchase();afterPay();}}catch{}}
 else if(payFlag==='success'){$('#save-status').textContent='Payment received — thank you!';trackPurchase();afterPay();}
 else if(payFlag==='failed'){$('#save-status').textContent='Payment was not completed. You can try again when you create your link.';}})();

// Advanced add-ons (section 07). Prices from /api/pricing, ownership from /api/entitlements.
const ADDON_NAMES={'addon-personal':'Personal Invitations','addon-language-hi':'Extra Language — Hindi','addon-pdf':'Print-ready PDF','addon-gallery':'Premium Gallery','addon-shortlink':'Custom Short Link'};
const ADDON_DESCS={'addon-personal':'A special link for every guest, with their own name on the invitation — plus who opened it and who replied.','addon-language-hi':'Guests can also read your invitation in Hindi.','addon-pdf':'A beautiful printable PDF card of your invitation, with your link and QR.','addon-gallery':'Gallery photos: 4 are FREE with every design. With this add-on, you get 12 gallery photos.','addon-shortlink':'Your own short address, like easywedding.in/rahul-weds-seema.'};
let ewEntitlements=[],ewMyInvitations=[];
const ewOwns=id=>ewEntitlements.includes(id)||(id==='addon-personal'&&ewEntitlements.includes('ALL'));
function openAddonPay(id){const u=window.EWAuth?.session();if(!u||u.fake){if(wizard)wizard.go(REVIEW_STEP);const st=$('#save-preview-status');if(st)st.textContent='Create your account first — payment opens after your account is ready.';return;}resetCoupon();payState.addon=id;payState.design=null;$('#pay-error').textContent='';$('#pay-design-line').textContent='Add '+(ADDON_NAMES[id]||'this add-on')+' to your wedding — one-time payment, yours with this account.';$('#pay-foot-note').textContent='One-time payment for this add-on. It is added to your account the moment payment succeeds.';$('#pay-dialog').showModal();paintPayFallback();loadPricing();}
function fillInviteSelect(sel){if(!sel)return;sel.replaceChildren();if(!ewMyInvitations.length){const o=document.createElement('option');o.textContent='Publish your invitation first';o.value='';sel.append(o);return;}for(const inv of ewMyInvitations){const o=document.createElement('option');o.value=inv.id;o.textContent=(inv.partner1||'')+' & '+(inv.partner2||'');sel.append(o);}}
function updatePdfLink(){const sel=$('#pdf-invite'),a=$('#pdf-open');if(!sel||!a)return;a.href=sel.value?('/pdf?id='+sel.value):'/pdf';}
function updateSlugStatus(msg){const st=$('#slug-status');if(st)st.textContent=msg||'';}
function previewMark(){const e=window.__ewEnt||[];return !(e.includes('ALL')||e.includes(config.theme));}
/* Owners see their invitation without the preview watermark. */
async function loadEntitlements(){try{const r=await fetch('/api/entitlements');if(r.ok){const d=await r.json();ewEntitlements=d.admin?['ALL']:(d.designs||[]);}}catch{}window.__ewEnt=ewEntitlements;if(/[?]wm=1/.test(preview.getAttribute('src')||'')&&!previewMark())preview.src=preview.getAttribute('src').replace('?wm=1','');}
loadEntitlements();
async function initAddons(){
 window.__ewGalleryLimit=12;
 const list=$('#addons-list');if(!list)return;
 let pricing=null;try{const r=await fetch('/api/pricing');if(r.ok)pricing=await r.json();}catch{}
 try{const r=await fetch('/api/entitlements');if(r.ok){const d=await r.json();ewEntitlements=d.admin?['ALL','addon-personal','addon-language-hi','addon-pdf','addon-gallery','addon-shortlink']:(d.designs||[]);}}catch{}
 window.__ewEnt=ewEntitlements;
 list.replaceChildren();
 for(const a of (pricing?.addons||[])){
  if(a.visible===false&&!ewOwns(a.id))continue;
  const card=document.createElement('div');card.className='addon-card';
  const info=document.createElement('div');const h=document.createElement('strong');h.textContent=ADDON_NAMES[a.id]||a.id;const p=document.createElement('p');p.textContent=ADDON_DESCS[a.id]||'';info.append(h,p);
  const right=document.createElement('div');right.className='addon-buy';
  if(ewOwns(a.id)){const s=document.createElement('span');s.className='addon-owned';s.textContent=(a.id==='addon-personal'&&ewEntitlements.includes('ALL')&&!ewEntitlements.includes('addon-personal'))?'Included with your Pass ✓':'Unlocked ✓';right.append(s);}
  else{const b=document.createElement('button');b.type='button';b.className='primary';b.textContent='Add · '+inr(a.current);b.addEventListener('click',()=>openAddonPay(a.id));right.append(b);}
  card.append(info,right);list.append(card);
 }
 const lh=form.elements['lang-hi'];if(lh){lh.disabled=!ewOwns('addon-language-hi');lh.closest('label')?.classList.toggle('is-locked',lh.disabled);}
 try{const r=await fetch('/api/my-invitations');if(r.ok){const d=await r.json();ewMyInvitations=d.invitations||[];}}catch{}
 fillInviteSelect($('#slug-invite'));fillInviteSelect($('#pdf-invite'));updatePdfLink();
 try{const r=await fetch('/api/short-links');if(r.ok){const d=await r.json();const mine=(d.links||[])[0];if(mine){$('#slug-input').value=mine.slug;const sel=$('#slug-invite');if(sel)sel.value=mine.invitationId;updateSlugStatus('Your short link is live: easywedding.in/'+mine.slug);}}}catch{}
}
$('#pdf-invite')?.addEventListener('change',updatePdfLink);
$('#slug-save')?.addEventListener('click',async()=>{
 const slug=($('#slug-input')?.value||'').trim().toLowerCase(),invitationId=$('#slug-invite')?.value||'';
 if(!ewOwns('addon-shortlink')){updateSlugStatus('Unlock the Custom Short Link add-on first (above).');return;}
 if(!invitationId){updateSlugStatus('Publish your invitation first, then save your short link.');return;}
 updateSlugStatus('Saving…');
 try{const r=await fetch('/api/short-links',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({slug,invitationId})});const d=await r.json();if(!r.ok)throw Error(d.error||'Could not save.');updateSlugStatus('Your short link is live: easywedding.in/'+d.slug);}catch(e){updateSlugStatus(e.message);}
});
initAddons();

// ---- Wizard flow: steps 1-7 details (live preview) → 8 review, account & payment → 9 your invitation (owners) ----
let latestInvitationId=null;
function isOwner(){return document.body.classList.contains('mode-owner');}
function primaryAction(){if(isOwner()){updateOwnerLink();return;}openPreviewStep();}
/* The pay button on the Review step: owners save their link, everyone else goes to account + payment. */
function payAction(){if(isOwner()){updateOwnerLink();return;}clearTimeout(updateTimer);refresh();openShare();}
/* Save-preview gate — the customer's order of steps: look, customise with
   live changes, SAVE the preview, and only then payment (the last step).
   Payment/publish proceeds only against the exact saved preview, so the
   invitation guests receive is the one the customer saw. Any later edit
   un-saves it until they save again. Owners skip the gate entirely. */
function configHash(){const s=JSON.stringify(config);let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return 'h'+(h>>>0).toString(36);}
function previewIsSaved(){return savedPreviewHash!==''&&savedPreviewHash===configHash();}
function markPreviewSaved(){savedPreviewHash=configHash();try{sessionStorage.setItem('ew_preview_saved',savedPreviewHash);}catch{}syncSaveGate();}
function syncSaveGate(){const b=$('#share-bottom');if(!b)return;if(isOwner()){b.disabled=false;return;}b.disabled=!previewIsSaved();const st=$('#save-preview-status');if(st&&savedPreviewHash)st.textContent=previewIsSaved()?'Preview saved ✓ — this exact invitation is what your guests will get. Next: create your account, then payment. It stays in preview until payment succeeds.':'You changed something after saving — save the preview again so payment uses the latest design.';}
$('#save-preview')?.addEventListener('click',()=>{clearTimeout(updateTimer);refresh();markPreviewSaved();window.ewTrack&&window.ewTrack('save_preview',{design:config.theme});openPreviewStep();});
/* Full-screen preview (watermarked until the design is paid for). Free for everyone, no checks needed. */
/* Inside the Android app (window.EWApp bridge) the app shows the preview in its own full-screen WebView instead. */
const PREVIEW_TIMEOUT_MS=10000;let previewTimer=null;
function previewStatus(){let s=$('#pv-status');if(!s){s=document.createElement('div');s.id='pv-status';s.className='pv-status';s.setAttribute('role','status');$('#preview-full').before(s);}return s;}
function previewLoaded(){const frame=$('#preview-full');if(frame.dataset.loading!=='1')return;frame.dataset.loading='';clearTimeout(previewTimer);const s=$('#pv-status');if(s){s.hidden=true;s.replaceChildren();}}
function previewSlow(href){const frame=$('#preview-full');if(frame.dataset.loading!=='1')return;const s=previewStatus(),p=document.createElement('p'),a=document.createElement('a');p.textContent='Your preview is taking longer than usual.';a.href=href;a.target='_blank';a.rel='noopener';a.className='primary pv-newtab';a.textContent='Open preview in a new tab';s.replaceChildren(p,a);s.hidden=false;s.classList.add('pv-slow');}
/* Full-screen preview choreography — the same rule as the homepage preview
   (owner's rule): the card waits at Tap to Reveal for the visitor's own tap;
   if the Open Invitation cover then sits untouched for 10 seconds it is
   pressed once. Any real input inside the frame stops this driver at once.
   (The side preview's Invite tab is an editor control and is NOT driven.) */
let pvGateTimer=null,pvCoverSince=0,pvCoverPressed=false,pvGateStarted=0;
function pvStopGate(){if(pvGateTimer){clearInterval(pvGateTimer);pvGateTimer=null;}}
function pvFindOpen(doc){const view=doc.defaultView;const cands=[...doc.querySelectorAll('button, a, [role="button"], div, span')].filter(el=>{if(!/open invitation/i.test((el.textContent||'').trim()))return false;const r=el.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>-50&&r.right>-50&&r.top<(view?view.innerHeight+200:1e9)&&r.left<(view?view.innerWidth+200:1e9);});if(!cands.length)return null;cands.sort((a,b)=>(a.textContent||'').length-(b.textContent||'').length);let t=cands.find(el=>el.tagName==='BUTTON')||cands[0];for(let i=0;i<5&&t;i++){if(t.tagName==='BUTTON'||t.tagName==='A'||t.getAttribute('role')==='button'||t.onclick)break;t=t.parentElement;}return t||cands[0];}
function pvPress(el,doc){const view=doc.defaultView||window;const Pointer=view.PointerEvent||view.MouseEvent;const Mouse=view.MouseEvent;const opts={bubbles:true,cancelable:true,view};try{el.dispatchEvent(new Pointer('pointerdown',opts));el.dispatchEvent(new Mouse('mousedown',opts));el.dispatchEvent(new Pointer('pointerup',opts));el.dispatchEvent(new Mouse('mouseup',opts));el.dispatchEvent(new Mouse('click',opts));}catch(err){el.click();}}
function pvGateTick(){const frame=$('#preview-full');let doc=null;try{doc=frame.contentDocument;}catch(err){doc=null;}if(!doc||!doc.body||!/\/reference\/render\.html$/.test(doc.location.pathname))return;if(doc.defaultView&&doc.defaultView.scrollY>24){pvStopGate();return;}const cover=pvFindOpen(doc);if(cover){if(!pvCoverSince)pvCoverSince=Date.now();if(!pvCoverPressed&&Date.now()-pvCoverSince>=10000){pvCoverPressed=true;pvPress(cover,doc);pvStopGate();}return;}if(doc.querySelector('#rsvp'))pvStopGate();if(Date.now()-pvGateStarted>90000)pvStopGate();}
function pvStartGate(){pvStopGate();pvCoverSince=0;pvCoverPressed=false;pvGateStarted=Date.now();pvGateTimer=setInterval(pvGateTick,900);}
function openPreviewStep(){clearTimeout(updateTimer);refresh();const src='reference/render.html'+(previewMark()?'?wm=1':'')+'#card='+encodeConfig(config);if(window.EWApp&&typeof window.EWApp.openPreview==='function'&&window.EWApp.openPreview(new URL(src,location.href).href))return;
 $('#pv-title').textContent=eventThemes[config.theme].name+' · your preview';$('#pv-continue').textContent='Make it yours →';$('#pv-continue').hidden=isOwner();
 const frame=$('#preview-full'),dialog=$('#preview-dialog'),status=previewStatus();status.classList.remove('pv-slow');status.textContent='Loading your preview…';status.hidden=false;
 frame.dataset.loading='1';clearTimeout(previewTimer);previewTimer=setTimeout(()=>previewSlow(new URL(src,location.href).href),PREVIEW_TIMEOUT_MS);frame.src=src;pvStartGate();
 if(typeof dialog.showModal==='function'){try{dialog.showModal();}catch{dialog.setAttribute('open','');}}else dialog.setAttribute('open','');}
$('#preview-full').addEventListener('load',previewLoaded);
$('#preview-full').addEventListener('load',()=>{try{const view=$('#preview-full').contentWindow;['wheel','keydown'].forEach(t=>view.addEventListener(t,e=>{if(e.isTrusted)pvStopGate();},{passive:true}));}catch(err){}});
$('#pv-back').addEventListener('click',()=>{$('#preview-dialog').close();});
$('#pv-continue').addEventListener('click',()=>{$('#preview-dialog').close();if(!isOwner()&&!previewIsSaved()){refresh();markPreviewSaved();}openShare();});
$('#preview-dialog').addEventListener('close',()=>{clearTimeout(previewTimer);pvStopGate();const frame=$('#preview-full');frame.dataset.loading='';frame.src='about:blank';});
async function migrateLocalPhotos(){
 const nodes=[...form.querySelectorAll('input,textarea')].filter(n=>typeof n.value==='string'&&n.value.includes('data:image/'));
 if(!nodes.length)return;
 const found=new Set();for(const n of nodes)for(const m of n.value.matchAll(/data:image\/[a-z+]+;base64,[A-Za-z0-9+/=]+/g))found.add(m[0]);
 const map=new Map();let done=0;
 for(const dataUrl of found){
  $('#save-status').textContent='Saving your photos… '+(++done)+' of '+found.size;
  const blob=await (await fetch(dataUrl)).blob();const ext=blob.type==='image/png'?'png':blob.type==='image/webp'?'webp':'jpg';
  const data=new FormData();data.set('file',new File([blob],'photo.'+ext,{type:blob.type}));
  const r=await fetch('/api/invitation-photos',{method:'POST',body:data});const result=await r.json().catch(()=>({}));
  if(!r.ok)throw Error(result.error||'A photo could not be saved. Please upload it again.');
  map.set(dataUrl,result.url);
 }
 for(const n of nodes){let v=n.value;for(const [from,to] of map)v=v.split(from).join(to);n.value=v;}
 refresh();
}
/* One rule for every mobile number on the way to payment (the owner's
   standing rule): a 10-digit Indian mobile — accepted with or without the
   +91 or 0 prefix a customer naturally types, judged on the number itself. */
function validMobileIN(value){let d=String(value||'').replace(/\D/g,'');if(d.length===12&&d.startsWith('91'))d=d.slice(2);else if(d.length===11&&d.startsWith('0'))d=d.slice(1);return /^[6-9]\d{9}$/.test(d);}
function collectSignup(){
const err=$('#acct-error'),name=($('#acct-name').value||'').trim(),email=($('#acct-email').value||'').trim().toLowerCase(),phone=($('#acct-phone').value||'').trim(),pass=$('#acct-pass').value||'';
const stop=(message,field)=>{err.textContent=message;if(wizard&&wizard.current!==REVIEW_STEP)wizard.show(REVIEW_STEP,{focus:false});const input=$(field);if(input){input.setAttribute('aria-invalid','true');input.setAttribute('aria-describedby','acct-error');try{input.focus();}catch{}}return false;};
err.textContent='';for(const id of ['#acct-name','#acct-email','#acct-phone','#acct-pass'])$(id)?.removeAttribute('aria-invalid');
if(!name)return stop('Please enter your name for the account.','#acct-name');
if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email))return stop('Please enter a valid email address.','#acct-email');
if(!validMobileIN(phone))return stop('Please enter a valid 10-digit mobile number.','#acct-phone');
if(pass.length<8)return stop('Choose a password of at least 8 characters.','#acct-pass');
return {name,email,phone,password:pass};
}
/* Account before payment (owner's order): the account is created first,
   the invitation draft is saved into it, and only then does payment open.
   If payment is not completed, the account keeps the saved preview and the
   customer can log in later and pay for the same card. An email that is
   already registered signs in with the same password instead. */
let accountBusy=false;
async function ensureAccountBeforePayment(){
 if(accountBusy)return false;
 const details=collectSignup();if(!details)return false;
 const err=$('#acct-error'),btn=$('#share-bottom');
 accountBusy=true;if(btn)btn.disabled=true;
 err.textContent='Creating your account…';
 try{
  try{await window.EWAuth.signUp(details.name,details.email,details.password,details.phone);}
  catch(e){
   if(!/already exists|already registered/i.test(e.message||''))throw e;
   err.textContent='This email already has an account — signing you in…';
   try{await window.EWAuth.signIn(details.email,details.password);}
   catch{throw Error('This email is already registered, but that password did not match. Please log in with your account password, then payment will open.');}
  }
  const user=await window.EWAuth.refresh();
  if(!user||user.fake)throw Error('Your account could not be confirmed. Please log in, then payment will open.');
  document.body.classList.remove('mode-guest');document.body.classList.add('mode-unpaid');
  /* Save the exact invitation into the new account before payment, so an
     unpaid customer who leaves comes back to the same preview. Local
     photos are uploaded now that there is an account to own them. */
  err.textContent='Account ready ✓ Saving your invitation…';
  try{await migrateLocalPhotos();}catch{}
  refresh();markPreviewSaved();
  cloudReady=true;cloudGuard=false;cloudPending=true;
  await saveCloud();
  err.textContent='';
  const st=$('#save-preview-status');if(st)st.textContent='Account ready ✓ Your invitation is saved in your account. It stays in preview until payment succeeds.';
  return true;
 }catch(e){err.textContent=e.message||'Your account could not be created. Please try again.';return false;}
 finally{accountBusy=false;if(btn)btn.disabled=false;syncSaveGate();}
}
/* The account error must not outlive the typing that fixes it: it used to
   stay on screen after the field was filled in, because it was only
   re-checked when the pay button was pressed again. Clear it (and the
   field's invalid mark) the moment the visitor edits any account field. */
for(const id of ['#acct-name','#acct-email','#acct-phone','#acct-pass']){const inp=$(id);if(inp)inp.addEventListener('input',()=>{const err=$('#acct-error');if(err)err.textContent='';inp.removeAttribute('aria-invalid');inp.removeAttribute('aria-describedby');});}
{const payPhone=$('#pay-phone');if(payPhone)payPhone.addEventListener('input',()=>{const err=$('#pay-error');if(err)err.textContent='';});}
{const payConsent=$('#pay-consent');if(payConsent)payConsent.addEventListener('change',()=>{const err=$('#pay-error');if(err)err.textContent='';});}
function setOverviewLink(url){$('#ov-link').value=url;$('#ov-open').href=url;$('#ov-wa').href='https://wa.me/?text='+encodeURIComponent('You are invited! Open our wedding invitation: '+url);renderQr(url);}
async function renderQr(url){try{const img=$('#ov-qr');img.src=await window.QRCode.toDataURL(url,{margin:1,width:480});img.hidden=false;const dl=$('#ov-qr-dl');if(dl){dl.href=img.src;dl.hidden=false;}}catch{}}
async function updateOwnerLink(){
 clearTimeout(updateTimer);refresh();if(!validate())return;const st=$('#ov-status');st.textContent='Saving…';
 try{const r=await fetch('/api/invitations'+(latestInvitationId?'?replace='+latestInvitationId:''),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(config)});const d=await r.json();if(!r.ok)throw Error(d.error||'Could not update the link.');latestInvitationId=d.id;setOverviewLink(new URL(d.url,location.href).href);st.textContent='Saved — your guests see the latest details at the same link.';}
 catch(e){st.textContent=e.message;}
}
function ownerSetup(owned){
 const root=$('#owner-overview');
 root.innerHTML='<p class="eyebrow">YOUR INVITATION · ACTIVE ✓</p><h3 id="ov-title"></h3><p class="ov-sub">Payment received — your account is active. Change anything in the steps above, then press Save &amp; update link.</p><label class="ov-label">Your share link<input id="ov-link" readonly placeholder="Your link appears here"></label><div class="ov-actions"><button id="ov-copy" class="primary" type="button">Copy link</button><a id="ov-wa" class="secondary" target="_blank" rel="noopener">Share on WhatsApp</a><a id="ov-open" class="secondary" target="_blank" rel="noopener">Open invitation ↗</a><button id="ov-update" class="secondary" type="button">Save &amp; update link</button></div><div class="ov-extra"><figure class="ov-qr-card"><img id="ov-qr" alt="QR code for your invitation" hidden width="120" height="120"><a id="ov-qr-dl" class="secondary" download="easy-wedding-invitation-qr.png" hidden>Download QR</a></figure><div class="ov-links"><a class="primary ov-dash" href="/dashboard">Open my dashboard</a><p><a href="/rsvps">Guest replies (RSVP)</a> · <a href="/guests">Guest list</a></p><p class="ov-sub">Log in any time at easywedding.in to change your details, photos and song — your link stays the same.</p></div></div><p id="ov-status" role="status"></p>';
 root.hidden=false;const locked=$('#wz-locked');if(locked)locked.hidden=true;
 const all=owned.includes('ALL');
 document.querySelectorAll('#theme-options .theme-card').forEach(card=>{const v=card.querySelector('input')?.value;card.hidden=!all&&!owned.includes(v);});$('#change-design')?.remove();
 const legend=document.querySelector('.theme-fieldset legend span');if(legend)legend.textContent=all?'Your designs':'Your template';
 const help=document.querySelector('.theme-help');if(help)help.hidden=true;const cmp=$('#compare-designs');if(cmp)cmp.hidden=true;
 /* owners of more than one design switch between them in step 1 */
 const fieldset=document.querySelector('.theme-fieldset');if(fieldset)fieldset.hidden=[...document.querySelectorAll('#theme-options .theme-card')].filter(c=>!c.hidden).length<=1;
 if(!all&&!owned.includes(config.theme)){config=normalizeConfig({...config,theme:owned[0]});fillForm();refresh(false);}
 $('#ov-title').textContent=eventThemes[config.theme].name;
 form.addEventListener('change',()=>{$('#ov-title').textContent=eventThemes[config.theme].name;});
 $('#ov-copy').addEventListener('click',async()=>{const st=$('#ov-status');try{await navigator.clipboard.writeText($('#ov-link').value);st.textContent='Link copied.';}catch{$('#ov-link').select();st.textContent='Select and copy the highlighted link.';}});
 $('#ov-update').addEventListener('click',updateOwnerLink);
 $('#share-top').textContent='Save & update link';$('#share-bottom').textContent='Save & update link';syncSaveGate();
 const home=document.querySelector('.header-actions a.secondary');if(home)home.hidden=true;
 fetch('/api/my-invitations').then(r=>r.ok?r.json():{invitations:[]}).then(d=>{const first=(d.invitations||[])[0];if(first){latestInvitationId=first.id;setOverviewLink(new URL('/invite?id='+first.id,location.href).href);}else{$('#ov-status').textContent='Setting up your invitation link…';migrateLocalPhotos().catch(()=>{}).then(()=>updateOwnerLink());}}).catch(()=>{});
}
async function initFlow(){
 if(new URLSearchParams(location.search).has('demo'))return;
 const path=location.pathname.replace(/\/+$/,'');
 let user=null,owned=[];
 try{const s=await (await fetch('/api/session')).json();user=s.user||null;}catch{}
 if(user){try{const r=await fetch('/api/entitlements');if(r.ok){const d=await r.json();owned=d.admin?['ALL']:(d.designs||[]).filter(x=>!x.startsWith('addon-'));}}catch{}}
 const entitled=owned.length>0;
 if(path==='/dashboard'){if(!user){location.replace('/login?next=%2Fdashboard');return;}if(!entitled){location.replace('/studio');return;}}
 const b=document.body;b.classList.toggle('mode-guest',!user);b.classList.toggle('mode-unpaid',!!user&&!entitled);b.classList.toggle('mode-owner',entitled);
 if(entitled){ownerSetup(owned);const title=$('#wz-title'),designName=$('#wz-design-name');if(title&&designName)title.replaceChildren('Your ',designName,' invitation.');const sub=$('.wz-sub');if(sub)sub.textContent='Change any step, then press Save & update link. Your link stays the same.';wizard?.setMode('owner');updatePrices();document.dispatchEvent(new CustomEvent('ew:owner'));return;}
 $('#share-top').textContent='Preview & continue →';
 const home=document.querySelector('.header-actions a.secondary');if(home)home.textContent='Home';
 if(user&&!entitled){$('#save-status').textContent='Welcome back ✓ Your saved invitation is here. It stays in preview until payment succeeds — press Make it yours to continue payment, then edit anytime.';const st=$('#save-preview-status');if(st)st.textContent='Welcome back ✓ This is your saved preview. Continue payment to make it live — nothing is lost.';}
 updatePrices();
}

// ---- Prices: price chips beside the preview and on Review, the pay button, the phone bar ----
function updatePrices(){
 const theme=eventThemes[config.theme]||eventThemes['premium-original'],row=priceRow(payPricing,config.theme),chip=fillPriceChips(document,theme.name,row);
 const title=$('#wz-design-name');if(title)title.textContent=theme.name;
 const name=$('#pb-design'),price=$('#pb-price');
 if(name)name.textContent=theme.name;
 if(price){price.replaceChildren();if(chip.was){const s=document.createElement('s');s.textContent=chip.was;const b=document.createElement('b');b.textContent=' '+chip.now;price.append('One-time · ',s,b);}else price.append('One-time · '+chip.now);}
 if(!isOwner()){const pay=$('#share-bottom');if(pay)pay.textContent='Make it yours · '+chip.now+' →';}
 const bar=$('#pb-pay');if(bar)bar.textContent='Make it yours · '+chip.now;
}
/* The owner's "Show on site" switch (Designs & prices in /boss): a hidden
   design leaves the template picker and cannot be started new. Owners keep
   full access to designs they already bought — their invitations keep
   working — and an invitation opened from a link (#card=) is never moved. */
/* The owner's saved design order (from /boss) — the studio design chooser
   follows the same order as the homepage catalog, numbers included. */
function applyStudioOrder(d){
 const order=d&&Array.isArray(d.order)?d.order:null;if(!order||!order.length)return;
 const wrap=document.querySelector('#theme-options');if(!wrap)return;
 const rank=new Map(order.map((id,i)=>[id,i]));
 [...wrap.querySelectorAll('.theme-card')]
  .map((card,i)=>({card,i,id:card.querySelector('input')?.value}))
  .sort((a,b)=>(rank.get(a.id)??order.length+a.i)-(rank.get(b.id)??order.length+b.i))
  .forEach(({card},i)=>{wrap.appendChild(card);const n=card.querySelector('.theme-number');if(n)n.textContent=String(i+1).padStart(2,'0');});
}
async function applyStudioVisibility(d){
 if(!d||!Array.isArray(d.designs))return;
 const hidden=new Set(d.designs.filter(r=>r&&r.visible===false).map(r=>r.id));
 if(!hidden.size)return;
 let owned=window.__ewEnt;
 if(!owned){try{const r=await fetch('/api/entitlements');if(r.ok){const j=await r.json();owned=j.admin?['ALL']:(j.designs||[]);}}catch{}}
 owned=owned||[];
 const mine=id=>owned.includes('ALL')||owned.includes(id);
 if(hidden.has(config.theme)&&!mine(config.theme)&&!location.hash.includes('card=')){
  if(selectedTheme===config.theme){location.replace('/#pricing');return;}
  const firstVisible=(Array.isArray(d.order)&&d.order.length?d.order:Object.keys(eventThemes)).find(k=>!hidden.has(k)&&Object.hasOwn(eventThemes,k));
  if(firstVisible){config=normalizeConfig({...config,theme:firstVisible});fillForm();refresh(false);}
 }
 document.querySelectorAll('#theme-options .theme-card').forEach(card=>{const v=card.querySelector('input')?.value;if(v&&hidden.has(v)&&!mine(v)&&v!==config.theme)card.hidden=true;});
}
if(typeof fetch==='function')fetch('/api/pricing').then(r=>r.ok?r.json():null).then(d=>{if(d){payPricing=d;updatePrices();applyStudioOrder(d);applyStudioVisibility(d);}}).catch(()=>{});
form.addEventListener('change',event=>{if(event.target.name==='theme')updatePrices();});

// ---- Review summary (step 8) ----
function renderSummary(){
 const dl=$('#wz-summary');if(!dl)return;
 const photos=['photoUrl','groomPhoto','bridePhoto','venuePhotoUrl'].filter(k=>config[k]).length;
 let when=config.date,at=config.time;try{when=new Date(config.date+'T12:00:00Z').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});at=new Date('2000-01-01T'+config.time+':00Z').toLocaleTimeString('en-IN',{hour:'numeric',minute:'2-digit',timeZone:'UTC'});}catch{}
 const rows=[['Names',[config.partner1,config.partner2].filter(Boolean).join(' & '),1],['Date',when+(at?' · '+at:''),2],['Place',[config.venue,config.city].filter(Boolean).join(', '),2],['Photos',photos+' of 4 added',3],['Song',config.audioUrl?'Yes · '+(config.audioName||'your song'):'Not added yet',4]];
 dl.replaceChildren();
 for(const [label,value,step] of rows){const row=document.createElement('div');row.className='wz-sum-row';const dt=document.createElement('dt');dt.textContent=label;const dd=document.createElement('dd');dd.textContent=value||'—';const edit=document.createElement('button');edit.type='button';edit.className='wz-edit';edit.dataset.goto=String(step);edit.textContent='Edit';edit.setAttribute('aria-label','Edit '+label.toLowerCase());row.append(dt,dd,edit);dl.append(row);}
}
$('#wz-summary')?.addEventListener('click',event=>{const b=event.target.closest('[data-goto]');if(b)wizard?.show(Number(b.dataset.goto));});

// ---- Preview tabs: Invite (opens the card) | Opening (replays the opening) ----
let previewView='invite';
function setPreviewView(view){previewView=view;$('#wz-tab-invite')?.setAttribute('aria-pressed',String(view==='invite'));$('#replay-preview')?.setAttribute('aria-pressed',String(view==='opening'));}
$('#wz-tab-invite')?.addEventListener('click',()=>{setPreviewView('invite');preview.contentWindow?.postMessage({type:'wedcanvas:open'},location.origin);});
$('#replay-preview')?.addEventListener('click',()=>setPreviewView('opening'));
/* every edit reloads the preview at its cover; on the Invite view it opens again by itself */
window.addEventListener('message',event=>{if(previewView==='invite'&&event.origin===location.origin&&event.source===preview.contentWindow&&event.data?.type==='wedcanvas:ready')setTimeout(()=>preview.contentWindow?.postMessage({type:'wedcanvas:open'},location.origin),900);});
$('#wz-full')?.addEventListener('click',openPreviewStep);

// ---- The wizard itself ----
function rememberStep(n){try{localStorage.setItem(WIZARD_STORAGE,JSON.stringify({theme:config.theme,step:n}));}catch{}}
function savedStep(){try{const s=JSON.parse(localStorage.getItem(WIZARD_STORAGE)||'null');return s&&s.theme===config.theme&&s.step<DONE_STEP?Number(s.step)||0:0;}catch{return 0;}}
wizard=createWizard({validateStep,onStep:n=>{if(n===REVIEW_STEP)renderSummary();rememberStep(n);}});
function goStep(n){if(n===REVIEW_STEP&&wizard.current===REVIEW_STEP){payAction();return;}wizard.go(n);}
$('#pb-pay').addEventListener('click',()=>goStep(REVIEW_STEP));
$('#pb-preview')?.addEventListener('click',openPreviewStep);
updatePrices();
// ---- Owners: slim "N% complete" bar above the steps (GET /api/invitation-progress), refreshed after every cloud save ----
function updateCompletion(){
 if(!isOwner()||typeof fetch!=='function')return;
 fetch('/api/invitation-progress',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{
  if(!d||!Number.isFinite(Number(d.percent)))return;const card=$('#wz-card');if(!card)return;
  let box=$('#wz-complete');if(!box){box=document.createElement('div');box.id='wz-complete';box.className='wz-complete';box.innerHTML='<p class="wz-complete-text"></p><div class="wz-complete-bar" role="progressbar" aria-label="Invitation completion" aria-valuemin="0" aria-valuemax="100"><span></span></div>';card.prepend(box);}
  const pct=Math.max(0,Math.min(100,Math.round(Number(d.percent))));box.hidden=false;box.classList.toggle('done',!!d.complete);
  box.querySelector('.wz-complete-text').textContent=d.complete?'Your invitation is 100% complete.':'Your invitation is '+pct+'% complete';
  const bar=box.querySelector('.wz-complete-bar');bar.setAttribute('aria-valuenow',String(pct));bar.firstElementChild.style.width=pct+'%';
 }).catch(()=>{});
}
document.addEventListener('ew:owner',updateCompletion);
wizard.start(new URLSearchParams(location.search).get('step')?0:savedStep());
initFlow();

/* In the app (EWApp bridge present) the form's small status lines are easy to miss and the live-preview
   pane is hidden, so mirror every status update (photo/song upload, cloud save) into a big toast the
   couple cannot miss. Website behaviour is unchanged. */
if(window.EWApp){
  const toast=document.createElement('div');toast.id='app-toast';toast.setAttribute('role','status');
  document.body.appendChild(toast);let toastTimer;
  const showToast=text=>{const t=(text||'').trim();if(!t||/%/.test(t))return;toast.textContent=t;toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>toast.classList.remove('show'),4000);};
  const watch=el=>{new MutationObserver(()=>showToast(el.textContent)).observe(el,{childList:true,characterData:true,subtree:true});};
  document.querySelectorAll('[id$="-status"]').forEach(watch);
}

/* Uploads with real progress: fetch() cannot report upload percent, XMLHttpRequest can. A 180 s
   timeout turns a silent stall on a weak connection into a clear, retryable message. */
function uploadWithProgress(url,data,onPercent,fallback){
 return new Promise((resolve,reject)=>{
  const xhr=new XMLHttpRequest();xhr.open('POST',url);xhr.timeout=180000;
  xhr.upload.onprogress=e=>{if(e.lengthComputable)onPercent(Math.round(e.loaded/e.total*100));};
  xhr.onload=()=>{let result={};try{result=JSON.parse(xhr.responseText||'{}');}catch{}if(xhr.status>=200&&xhr.status<300)resolve(result);else reject(Error(result.error||fallback||'Upload failed. Try again.'));};
  xhr.onerror=()=>reject(Error('Upload failed — check your internet connection and try again.'));
  xhr.ontimeout=()=>reject(Error('Upload is taking too long — check your connection and try again.'));
  xhr.send(data);
 });
}
/* The frame matches how the photo appears in the invitation (couple 4:5 arch, venue 3:2), so what
   the couple frames here is exactly what guests will see. Resolves null when they cancel. */
const PHOTO_ASPECTS={photoUrl:4/5,groomPhoto:4/5,bridePhoto:4/5,venuePhotoUrl:3/2};
function cropPhotoFile(file,aspect){
 return new Promise(resolve=>{
  const url=URL.createObjectURL(file),probe=new Image();
  probe.onload=()=>{
   const overlay=document.createElement('div');overlay.className='crop-overlay';
   overlay.innerHTML='<div class="crop-box"><p class="crop-title">Crop photo</p><p class="crop-hint">Sirf frame ke andar wala hissa invitation me dikhega. Photo ko ungli se sarakao, slider se bada karo.</p><div class="crop-stage"><img alt=""></div><input class="crop-zoom" type="range" min="1" max="3" step="0.01" value="1" aria-label="Zoom photo"><div class="crop-actions"><button type="button" class="crop-cancel">Cancel</button><button type="button" class="crop-use">Use photo</button></div></div>';
   document.body.appendChild(overlay);
   const stage=overlay.querySelector('.crop-stage'),pic=overlay.querySelector('img'),zoom=overlay.querySelector('.crop-zoom');
   stage.style.aspectRatio=String(aspect);if(aspect<1)stage.style.maxWidth='290px';pic.src=url;
   let scale=1,base=1,ox=0,oy=0,drag=null,centred=false;
   const clamp=()=>{const w=probe.naturalWidth*base*scale,h=probe.naturalHeight*base*scale;ox=Math.min(0,Math.max(stage.clientWidth-w,ox));oy=Math.min(0,Math.max(stage.clientHeight-h,oy));};
   const apply=()=>{clamp();pic.style.width=probe.naturalWidth*base*scale+'px';pic.style.height=probe.naturalHeight*base*scale+'px';pic.style.transform='translate('+ox+'px,'+oy+'px)';};
   const fit=()=>{base=Math.max(stage.clientWidth/probe.naturalWidth,stage.clientHeight/probe.naturalHeight);if(!centred){centred=true;ox=(stage.clientWidth-probe.naturalWidth*base)/2;oy=(stage.clientHeight-probe.naturalHeight*base)/2;}apply();};
   pic.onload=fit;if(pic.complete&&pic.naturalWidth)fit();
   zoom.addEventListener('input',()=>{scale=Number(zoom.value);apply();});
   stage.addEventListener('pointerdown',e=>{drag={x:e.clientX-ox,y:e.clientY-oy};stage.setPointerCapture(e.pointerId);});
   stage.addEventListener('pointermove',e=>{if(!drag)return;ox=e.clientX-drag.x;oy=e.clientY-drag.y;apply();});
   stage.addEventListener('pointerup',()=>{drag=null;});stage.addEventListener('pointercancel',()=>{drag=null;});
   const done=v=>{URL.revokeObjectURL(url);overlay.remove();resolve(v);};
   overlay.querySelector('.crop-cancel').addEventListener('click',()=>done(null));
   overlay.querySelector('.crop-use').addEventListener('click',()=>{
    const k=base*scale,sx=-ox/k,sy=-oy/k,sw=stage.clientWidth/k,sh=stage.clientHeight/k;
    const outScale=Math.min(1,2000/Math.max(sw,sh)),canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(sw*outScale));canvas.height=Math.max(1,Math.round(sh*outScale));
    canvas.getContext('2d').drawImage(probe,sx,sy,sw,sh,0,0,canvas.width,canvas.height);
    canvas.toBlob(b=>done(b?new File([b],'photo.jpg',{type:'image/jpeg'}):null),'image/jpeg',0.92);
   });
  };
  probe.onerror=()=>{URL.revokeObjectURL(url);resolve(file);};
  probe.src=url;
 });
}
