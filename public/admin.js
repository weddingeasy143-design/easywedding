/* Easy Wedding (easywedding.in) — original design & code © 2026 Chandan Kumar Mahato. All rights reserved. Origin fingerprint: EW-ORIGIN-2026-369eafc22a98. Unauthorised copying is prohibited. */
const $=s=>document.querySelector(s);
const DESIGN_NAMES={'lavender-vows':'Lavender Vows','premium-original':'Premium Original','mandir-darwaza':'Mandir Darwaza','ram-mandir':'Ram Mandir','royal-prestige':'Crimson Vows','mehndi':'Peacock Promise','midnight-noor':'Starlit Vows','haldi':'Golden Phere','ivory-arch':'Ivory Jasmine','garden':'Botanical Forever','sangeet':'Wisteria Vows','reception':'Champagne Forever','blush-mehraab':'Blush Lotus','emerald-darbar':'Sacred Courtyard','ALL':'All-Designs Pass','addon-personal':'Add-on · Personal Invitations','addon-language-hi':'Add-on · Extra Language (Hindi)','addon-pdf':'Add-on · Print-ready PDF','addon-gallery':'Add-on · Premium Gallery','addon-shortlink':'Add-on · Custom Short Link'};
const DESIGN_ORDER=Object.keys(DESIGN_NAMES);
const GUIDE={
 razorpay:{name:'Razorpay',key:'Key Id',secret:'Key Secret',steps:['Create a merchant account at razorpay.com.','Dashboard → Account & Settings → API Keys → Generate Key.','Paste the Key Id and Key Secret here, switch this gateway ON, and Save.','For real payments: complete KYC on Razorpay, then generate the Live-mode key and replace the test key here.'],hook:'Webhook (recommended): Razorpay Dashboard → Accounts & Settings → Webhooks → add the URL https://easywedding.in/api/payments/webhook/razorpay with events payment.captured and order.paid. Choose a secret there and paste the same secret in the Webhook Secret box here.'},
 cashfree:{name:'Cashfree',key:'Client ID',secret:'Client Secret',steps:['Create a merchant account at cashfree.com.','Dashboard → Developers → API Keys — copy the Client ID and Client Secret.','Paste them here, switch this gateway ON, and Save. Test keys work right away; live keys unlock after KYC (usually within a day).','Offer running now: new merchants pay 0% platform fee on their first ₹20 lakh of sales until 31 Mar 2027 (only the GST on the fee is deducted).'],hook:'Webhook (recommended): Cashfree Dashboard → Payment Gateway → Developers → Add Webhook Endpoint, URL https://easywedding.in/api/payments/webhook/cashfree . No separate secret is needed — Cashfree signs webhooks with your Client Secret.'},
 phonepe:{name:'PhonePe Payment Gateway',key:'Client ID',secret:'Client Secret',steps:['Create a merchant account on the PhonePe Business dashboard and finish onboarding.','Developer Settings → API Keys — copy the Client ID, Client Secret and Client Version.','Paste all three here, switch this gateway ON, and Save.'],hook:'Webhook (recommended): PhonePe Dashboard → Developer Settings → Webhook → Create Webhook, URL https://easywedding.in/api/payments/webhook/phonepe , choose the SHA option and set a username and password there — paste the same pair here.'},
 payu:{name:'PayU',key:'Merchant Key',secret:'Salt',steps:['Create a merchant account at payu.in.','Dashboard → Developer → API Keys (test mode) or API Details (live mode) — copy the Merchant Key and Salt.','Paste them here, switch this gateway ON, and Save. Live keys appear after your documents and website are verified.'],hook:''}
};
const GATEWAY_ORDER=['cashfree','razorpay','phonepe','payu'];
let state=null;
function el(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;}
function field(labelText,input){const l=el('label','ewp-field',labelText);l.append(input);return l;}
function textInput(dataset,value,placeholder,type){const i=document.createElement('input');i.type=type||'text';i.dataset.g=dataset;if(value)i.value=value;if(placeholder)i.placeholder=placeholder;return i;}
function gatewayCard(g){const meta=GUIDE[g.gateway];const card=el('div','ewp-card');card.dataset.gateway=g.gateway;
 const head=el('div','ewp-card-head');head.append(el('strong',null,meta.name));
 const sw=el('label','ewp-switch');const toggle=document.createElement('input');toggle.type='checkbox';toggle.dataset.g='enabled';toggle.checked=!!g.enabled;toggle.setAttribute('aria-label','Switch '+meta.name+' on or off');sw.append(toggle,el('span','ewp-track'));head.append(sw);card.append(head);
 const grid=el('div','ewp-grid');
 const modeSel=document.createElement('select');modeSel.dataset.g='mode';for(const [v,t] of [['test','Test mode (no real money)'],['live','Live mode (real payments)']]){const o=el('option',null,t);o.value=v;modeSel.append(o);}modeSel.value=g.mode==='live'?'live':'test';
 grid.append(field('Mode',modeSel));
 grid.append(field(meta.key,textInput('key_id',g.key_id||'','Paste the '+meta.key)));
 grid.append(field(meta.secret,textInput('secret','',g.has_secret?'•••••••• saved — type only to change it':'Paste the '+meta.secret,'password')));
 if(g.gateway==='phonepe')grid.append(field('Client Version',textInput('client_version',g.client_version||'1','1')));
 if(g.gateway==='razorpay')grid.append(field('Webhook Secret',textInput('webhook_secret','',g.has_webhook_secret?'•••••••• saved — type only to change it':'From the Razorpay webhook settings','password')));
 if(g.gateway==='phonepe'){grid.append(field('Webhook Username',textInput('webhook_username',g.webhook_username||'','From the PhonePe webhook settings')));grid.append(field('Webhook Password',textInput('webhook_password','',g.has_webhook_password?'•••••••• saved — type only to change it':'From the PhonePe webhook settings','password')));}
 card.append(grid);
 if(g.fromEnv){card.append(el('p','ewp-hook','Keys come from the Cloudflare environment secrets ('+(g.gateway==='razorpay'?'RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET':'CASHFREE_APP_ID / CASHFREE_SECRET_KEY')+') and are always on. Change them in Cloudflare, not here.'));for(const x of card.querySelectorAll('input,select'))x.disabled=true;}
 const steps=el('ol','ewp-steps');for(const s of meta.steps)steps.append(el('li',null,s));card.append(steps);
 if(meta.hook)card.append(el('p','ewp-hook',meta.hook));
 return card;}
const inr=p=>'₹'+(Math.round(Number(p)||0)/100).toLocaleString('en-IN',{maximumFractionDigits:2});
const num=n=>(Number(n)||0).toLocaleString('en-IN');
const when=iso=>{const t=new Date(iso);return isNaN(t)?'':t.toLocaleString('en-IN',{dateStyle:'medium',timeStyle:'short'});};
const SRC={google:'Google',facebook:'Facebook',instagram:'Instagram',whatsapp:'WhatsApp',chatgpt:'ChatGPT',ai_chat:'Other AI chats (Gemini, Claude…)',direct:'Direct / typed link',search_other:'Other search engines',youtube:'YouTube',twitter:'X / Twitter',referral:'Other websites',campaign:'Campaign links'};
const PAGES={dashboard:'Dashboard',analytics:'Analytics',vi:'Visitor Intelligence',orders:'Orders',payments:'Payments',designs:'Designs & prices',addons:'Add-ons',coupons:'Coupons & offers',customers:'Customers',vendors:'Vendors',vendorbookings:'Vendor bookings & payouts',albums:'Albums & storage',settings:'Website & banner',system:'System health',music:'Preview music'};
const istDays=n=>Array.from({length:n},(_,k)=>new Date(Date.now()+19800000-(n-1-k)*86400000).toISOString().slice(0,10));
const hourLabel=h=>(h%12||12)+(h<12?' am':' pm');
async function api(path,opts){const r=await fetch(path,opts);const d=await r.json().catch(()=>({}));if(!r.ok){const e=Error(d.error||'Request failed.');e.status=r.status;throw e;}return d;}
const send=(path,body,method)=>api(path,{method:method||'PUT',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
const clear=n=>{n.replaceChildren();return n;};
function table(headers,rows,empty){if(!rows.length)return el('p','ad-empty',empty||'Nothing here yet.');const t=el('table','ad-table');const h=el('tr');for(const x of headers)h.append(el('th',null,x));t.append(h);for(const r of rows){const tr=el('tr');for(const c of r){const td=el('td');if(c instanceof Node)td.append(c);else td.textContent=c==null?'':String(c);tr.append(td);}t.append(tr);}const w=el('div','ad-scroll');w.append(t);return w;}
const badge=(text,cls)=>el('span','ad-badge '+(cls||''),text);
function kpi(label,value,sub){const k=el('div','ad-kpi');k.append(el('small',null,label),el('b',null,value),el('span',null,sub||''));return k;}
function bars(target,items,fmt){clear(target);if(!items.length||!items.some(i=>i.value>0)){target.append(el('p','ad-empty','No data yet.'));return;}const max=Math.max(...items.map(i=>i.value),1);const box=el('div','ad-bars');for(const i of items){const b=el('div',i.value>0?'':'zero');b.style.height=(i.value/max*100)+'%';b.title=i.label+': '+(fmt?fmt(i.value):i.value);box.append(b);}target.append(box);const ax=el('div','ad-axis');ax.append(el('span',null,items[0].label),el('span',null,items[items.length-1].label));target.append(ax);}
function hbars(target,items,empty){clear(target);if(!items.length){target.append(el('p','ad-empty',empty||'No data yet.'));return;}const max=Math.max(...items.map(i=>i.value),1);for(const i of items){const row=el('div','ad-hrow');const t=el('div','t');const f=el('i');f.style.width=(i.value/max*100)+'%';t.append(f);row.append(el('span',null,i.label),t,el('b',null,i.text||num(i.value)));target.append(row);}}
const pct=(a,b)=>b>0?Math.round(a/b*1000)/10+'%':'0%';
let payState=null,siteOpen=true,launchOn=false,lastOrders=[];

// ---- Dashboard ----
async function loadDashboard(){
 const d=await api('/api/admin/overview');siteOpen=d.open;paintSite();
 const k=clear($('#kpis'));
 k.append(kpi("Today's revenue",inr(d.revenue.today.paise),d.revenue.today.n+' paid orders'),kpi('Last 30 days',inr(d.revenue.month.paise),d.revenue.month.n+' paid orders'),kpi('Total revenue',inr(d.revenue.total.paise),(d.orders.paid||0)+' paid · '+(d.orders.created||0)+' pending'),kpi('Customers',num(d.customers.total),'+'+d.customers.today+' today'),kpi('Visitors today',num(d.visitors.today),num(d.visitors.views)+' page views'));
 const byDay=Object.fromEntries(d.revenueDaily.map(r=>[r.day,r.paise]));
 bars($('#rev-chart'),istDays(14).map(day=>({label:day.slice(5),value:byDay[day]||0})),inr);
 clear($('#recent-orders')).append(table(['Date','Customer','Design','Amount','Status'],d.recent.map(o=>[when(o.created_at),o.name||o.email,DESIGN_NAMES[o.design_id]||o.design_id,inr(o.amount_paise),badge(o.status==='created'?'pending':o.status,o.status)]),'No orders yet. They appear here the moment a customer starts a payment.'));
 const gw=clear($('#gw-status'));for(const g of d.gateways){const row=el('div','ad-gw');row.append(el('span',null,(GUIDE[g.gateway]?.name||g.gateway)+(g.fromEnv?' · secrets':'')),badge(g.ready?'Active · '+g.mode:'Not set up',g.ready?'on':'off'));gw.append(row);}
 clear($('#new-customers')).append(table(['Name','Email','Joined'],d.newest.map(u=>[u.name,u.email,when(u.created_at)]),'No customers yet.'));
}
function paintSite(){document.querySelectorAll('.site-toggle').forEach(t=>t.checked=siteOpen);document.querySelectorAll('.site-label').forEach(s=>s.textContent=siteOpen?'Shop is open to everyone':'Shop is CLOSED — visitors see “Opening very soon”');}
document.addEventListener('change',async e=>{if(!e.target.classList.contains('site-toggle'))return;const wanted=e.target.checked;document.querySelectorAll('.site-status').forEach(s=>s.textContent='Saving…');try{const d=await send('/api/admin/site',{open:wanted});siteOpen=d.open;document.querySelectorAll('.site-status').forEach(s=>s.textContent=d.open?'Saved — the shop is now open to everyone.':'Saved — the shop is closed to the public.');}catch(err){document.querySelectorAll('.site-status').forEach(s=>s.textContent=err.message);}paintSite();});
let offerEndsAt=null,offerLive=true;
const istInputValue=iso=>{if(!iso)return'';const t=Date.parse(iso);if(!Number.isFinite(t))return'';return new Date(t+330*60000).toISOString().slice(0,16);};
const istText=iso=>{const t=Date.parse(iso);return Number.isFinite(t)?new Date(t).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric',hour:'numeric',minute:'2-digit',hour12:true})+' IST':'';};
function paintLaunch(){document.querySelectorAll('.launch-toggle').forEach(t=>t.checked=launchOn);document.querySelectorAll('.launch-label').forEach(s=>s.textContent=!offerLive?'Offer timer has ended — normal prices are live':launchOn?'Launch offer is ON — launching prices are live':'Launch offer is OFF — normal prices are live');
 const inp=$('#offer-ends');if(inp&&document.activeElement!==inp)inp.value=istInputValue(offerEndsAt);
 const st=$('#offer-timer-state');if(st)st.textContent=offerEndsAt?(offerLive?'Offer is running — it will stop by itself on '+istText(offerEndsAt)+', and normal prices will return everywhere.':'Offer ended on '+istText(offerEndsAt)+' — normal prices are live. Set a new date above to run an offer again.'):'No timer set — the offer runs until you turn it OFF above.';}
function applyLaunchState(d){launchOn=!!d.active;offerEndsAt=d.offerEndsAt||null;offerLive=d.offerLive!==false;paintLaunch();}
document.addEventListener('submit',async e=>{if(e.target.id!=='offer-timer-form')return;e.preventDefault();const v=$('#offer-ends').value,st=$('#offer-timer-status');if(!v){st.textContent='Choose a date and time, or tap “No timer”.';return;}st.textContent='Saving…';try{const d=await send('/api/admin/launch',{offerEndsAt:new Date(v+':00+05:30').toISOString()});applyLaunchState(d);st.textContent='Saved — the offer will stop by itself at that time.';}catch(err){st.textContent=err.message;}});
document.addEventListener('click',async e=>{if(e.target.id!=='offer-ends-clear')return;const st=$('#offer-timer-status');st.textContent='Saving…';try{const d=await send('/api/admin/launch',{offerEndsAt:null});applyLaunchState(d);st.textContent='Saved — no timer. The offer runs until you turn it OFF.';}catch(err){st.textContent=err.message;}});
document.addEventListener('change',async e=>{if(!e.target.classList.contains('launch-toggle'))return;const wanted=e.target.checked;document.querySelectorAll('.launch-status').forEach(s=>s.textContent='Saving…');try{const d=await send('/api/admin/launch',{active:wanted});applyLaunchState(d);if(payState&&payState.prices)payState.prices.forEach(p=>p.launch_active=launchOn?1:0);document.querySelectorAll('[data-p="active"]').forEach(c=>c.checked=launchOn);document.querySelectorAll('.launch-status').forEach(s=>s.textContent=launchOn?'Saved — Launch offer is ON. Launching prices are live everywhere.':'Saved — Launch offer is OFF. Normal prices are live everywhere.');}catch(err){document.querySelectorAll('.launch-status').forEach(s=>s.textContent=err.message);}paintLaunch();});

// ---- Analytics ----
async function loadAnalytics(){
 const days=Number($('#an-days').value)||30,d=await api('/api/admin/analytics?days='+days);
 const t=d.totals,k=clear($('#an-kpis'));
 k.append(kpi('Visitors',num(t.visitors),'unique people'),kpi('Page views',num(t.views),'all pages'),kpi('Visits',num(t.sessions),'sessions started'),kpi('Buying rate',pct(d.funnel.paid,t.visitors),d.funnel.paid+' paid customers'));
 $('#an-live').textContent='● '+num(d.live)+' on the site in the last 30 minutes';
 const by=Object.fromEntries(d.daily.map(r=>[r.day,r])),list=istDays(Math.min(days,90));
 bars($('#an-daily'),list.map(day=>({label:day.slice(5),value:(by[day]||{}).visitors||0})),v=>v+' visitors');
 const totalSess=d.sources.reduce((a,s)=>a+s.sessions,0);
 hbars($('#an-sources'),d.sources.map(s=>({label:SRC[s.source]||s.source,value:s.sessions,text:num(s.sessions)+' · '+pct(s.sessions,totalSess)})),'No visits recorded yet — they start appearing as soon as people open the website.');
 const hv=Array.from({length:24},(_,h)=>(d.hours.find(r=>r.hour===h)||{}).views||0),sum=(a,b)=>hv.slice(a,b).reduce((x,y)=>x+y,0),dayV=sum(6,18),nightV=sum(0,6)+sum(18,24),all=dayV+nightV;
 const dn=clear($('#an-daynight'));dn.className='ad-dn';
 for(const [icon,label,v] of [['☀','Day · 6 am – 6 pm',dayV],['☾','Night · 6 pm – 6 am',nightV]]){const c=el('div');c.append(el('small',null,icon+' '+label),el('b',null,num(v)+' views'),el('small',null,pct(v,all)+' of traffic'));dn.append(c);}
 bars($('#an-hours'),hv.map((v,h)=>({label:hourLabel(h),value:v})),v=>v+' views');
 hbars($('#an-devices'),d.devices.map(x=>({label:{mobile:'📱 Mobile',desktop:'💻 Desktop',tablet:'Tablet'}[x.device]||x.device,value:x.visitors})));
 let region=null;try{region=new Intl.DisplayNames(['en'],{type:'region'});}catch{}
 hbars($('#an-countries'),d.countries.map(x=>({label:x.country==='XX'?'Unknown':(region?(()=>{try{return region.of(x.country);}catch{return x.country;}})():x.country),value:x.visitors})));
 hbars($('#an-refs'),d.referrers.map(x=>({label:x.ref_host,value:x.sessions})),'No referring websites yet.');
 clear($('#an-pages')).append(table(['Page','Views','Visitors'],d.pages.map(p=>[p.path,num(p.views),num(p.visitors)]),'No page views yet.'));
 const f=d.funnel,fn=clear($('#an-funnel'));fn.className='ad-funnel';
 hbars(fn,[['Visited the website',f.visitors],['Opened the design studio',f.studio],['Created an account',f.signups],['Started a payment',f.checkout],['Paid',f.paid]].map(([label,value])=>({label,value,text:num(value)+' · '+pct(value,f.visitors)})));
}
$('#an-days').addEventListener('change',()=>loadAnalytics().catch(handleErr));

// ---- Visitor Intelligence ----
async function loadVi(){
 const d=await api('/api/boss/vi');
 const k=clear($('#vi-kpis'));
 k.append(kpi('Visitors today',num(d.today),'people, bots excluded'),kpi('Last 7 days',num(d.week),'unique visitors'),kpi('Returning',pct(d.returning,d.week),num(d.returning)+' visitors came back'),kpi('Hot visitors',num(d.hot),'score 60+ in 7 days'));
 $('#vi-bots').textContent=d.bots?('🤖 '+num(d.bots)+' bot / datacenter visitors in the last 7 days — flagged and kept out of every number above.'):'';
 hbars($('#vi-cities'),d.cities.map(x=>({label:x.city,value:x.n})),'No city data yet — it starts appearing as soon as people visit.');
 hbars($('#vi-networks'),d.networks.map(x=>({label:x.network,value:x.n})),'No network data yet.');
 hbars($('#vi-devices'),d.devices.map(x=>({label:{mobile:'📱 Mobile',desktop:'💻 Desktop',tablet:'Tablet'}[x.device]||x.device||'Unknown',value:x.n})));
 hbars($('#vi-sources'),d.sources.map(x=>({label:SRC[x.s]||x.s,value:x.n})),'No sources yet.');
 hbars($('#vi-templates'),d.templates.map(x=>({label:DESIGN_NAMES[x.template]||x.template,value:x.n})),'No template previews yet.');
 clear($('#vi-hot')).append(table(['Score','City','Network','Device','Visits','Last seen','Top interest','Journey'],d.hotList.map(v=>[v.score,v.city||'—',v.network||'—',v.device||'—',v.visits,when(v.last_seen),DESIGN_NAMES[v.top_template||v.interest]||v.top_template||v.interest||'—',(SRC[v.first_source]||v.first_source)+' → '+(SRC[v.last_source]||v.last_source)]),'No engaged visitors yet — they appear here once someone previews a design, opens the studio or taps WhatsApp.'));
}

// ---- Orders ----
async function loadOrders(){
 const qs=new URLSearchParams({status:$('#ord-status').value,q:$('#ord-q').value.trim()}),d=await api('/api/admin/orders?'+qs);lastOrders=d.orders;
 clear($('#orders-table')).append(table(['Date','Customer','Design','Amount','Gateway','Status','Order','Receipt'],d.orders.map(o=>{const rl=el('a',null,'Receipt');rl.href='/api/receipts/order/'+o.id;rl.target='_blank';rl.rel='noopener';return [when(o.created_at),(o.name||'')+' · '+o.email,DESIGN_NAMES[o.design_id]||o.design_id,inr(o.amount_paise)+(o.coupon?' ('+o.coupon+' −'+inr(o.discount_paise)+')':''),o.gateway,badge(o.status==='created'?'pending':o.status,o.status),o.id.slice(0,8),rl];}),'No orders match.'));
}
let ordTimer;$('#ord-q').addEventListener('input',()=>{clearTimeout(ordTimer);ordTimer=setTimeout(()=>loadOrders().catch(handleErr),300);});$('#ord-status').addEventListener('change',()=>loadOrders().catch(handleErr));
$('#ord-csv').addEventListener('click',()=>{const esc=v=>'"'+String(v??'').replace(/"/g,'""')+'"';const lines=[['Date','Name','Email','Design','Amount (INR)','Discount (INR)','Coupon','Gateway','Status','Order id'].map(esc).join(',')];for(const o of lastOrders)lines.push([o.created_at,o.name,o.email,DESIGN_NAMES[o.design_id]||o.design_id,o.amount_paise/100,(o.discount_paise||0)/100,o.coupon||'',o.gateway,o.status,o.id].map(esc).join(','));const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([lines.join('\n')],{type:'text/csv'}));a.download='easy-wedding-orders.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);});

// ---- Payments, designs & add-ons (one shared state + one Save) ----
/* Design order: the up/down arrows in Designs & prices move a design in
   the catalogue order. The new order is saved with the same Save button
   (collect() reads the row order) and then shows on the homepage catalog,
   register, studio, compare page and search suggestions. The NEW badge
   tick-box in the same table works the same way: ticked designs wear the
   NEW badge in the catalogue, saved with the same Save button. */
function paintOrderButtons(table){
 const rows=[...table.querySelectorAll('[data-price-row]')].filter(r=>r.dataset.priceRow!=='ALL'&&!r.dataset.priceRow.startsWith('addon-'));
 rows.forEach((r,i)=>{const n=r.querySelector('.ad-order-num');if(n)n.textContent=String(i+1);
  const up=r.querySelector('[data-move="-1"]'),down=r.querySelector('[data-move="1"]');
  if(up)up.disabled=i===0;if(down)down.disabled=i===rows.length-1;});
}
function priceTable(target,rows,opts){
 const orderable=!!(opts&&opts.orderable);
 const t=el('table','ad-table');const hr=el('tr');for(const h of [...(orderable?['Order']:[]),'Name','Regular ₹','Launching ₹','Offer on','Show on site',...(orderable?['NEW badge']:[]),...((opts&&opts.githubDelete)?['GitHub']:[])])hr.append(el('th',null,h));t.append(hr);
 for(const p of rows){const tr=el('tr');tr.dataset.priceRow=p.design_id;
  if(orderable){const tdO=el('td');
   if(p.design_id!=='ALL'){const wrap=el('div','ad-order');
    const mkBtn=(dir,label)=>{const b=el('button','ad-btn sm ad-order-btn',label);b.type='button';b.dataset.move=String(dir);b.setAttribute('aria-label','Move '+(DESIGN_NAMES[p.design_id]||p.design_id)+(dir<0?' up':' down'));b.addEventListener('click',()=>{const sib=dir<0?tr.previousElementSibling:tr.nextElementSibling;if(!sib||!sib.dataset.priceRow||sib.dataset.priceRow==='ALL')return;if(dir<0)t.insertBefore(tr,sib);else t.insertBefore(sib,tr);paintOrderButtons(t);const st=document.querySelectorAll('.save-status');st.forEach(s=>s.textContent='Order changed — press Save prices to make it live.');});return b;};
    wrap.append(mkBtn(-1,'↑'),el('span','ad-order-num',''),mkBtn(1,'↓'));tdO.append(wrap);}
   tr.append(tdO);}
  tr.append(el('td',null,(DESIGN_NAMES[p.design_id]||p.design_id)+(p.isNew?' · NEW — check price, then Save':'')));
  const mk=(key,v)=>{const i=document.createElement('input');i.type='number';i.min='0';i.step='1';i.dataset.p=key;i.value=Math.round(v/100);const td=el('td');td.append(i);return td;};
  const act=document.createElement('input');act.type='checkbox';act.dataset.p='active';act.checked=!!p.launch_active;const tdA=el('td');tdA.append(act);
  const vis=document.createElement('input');vis.type='checkbox';vis.dataset.p='visible';vis.checked=p.visible!==0;const tdV=el('td');tdV.append(vis);
  tr.append(mk('regular',p.regular_paise),mk('launch',p.launch_paise),tdA,tdV);
  if(orderable){const tdB=el('td');
   if(p.design_id!=='ALL'){const nb=document.createElement('input');nb.type='checkbox';nb.dataset.p='newBadge';
    const savedBadges=(opts&&opts.badges)||{};
    nb.checked=Object.prototype.hasOwnProperty.call(savedBadges,p.design_id)?!!savedBadges[p.design_id]:(p.isNew||p.design_id==='lavender-vows');
    nb.setAttribute('aria-label','Show NEW badge on '+(DESIGN_NAMES[p.design_id]||p.design_id));
    nb.addEventListener('change',()=>{document.querySelectorAll('.save-status').forEach(x=>x.textContent='NEW badge changed — press Save prices to make it live.');});
    tdB.append(nb);}
   tr.append(tdB);}
  if(opts&&opts.githubDelete){const tdG=el('td');const del=el('button','ad-btn sm danger','Delete from GitHub');del.type='button';del.addEventListener('click',()=>deleteDesignFromGitHub(p.design_id));tdG.append(del);tr.append(tdG);}
  t.append(tr);}
 if(orderable)paintOrderButtons(t);
 const w=el('div','ad-scroll');w.append(t);clear(target).append(w);}
function renderPayments(){
 const wrap=clear($('#gateway-cards'));for(const id of GATEWAY_ORDER){const g=payState.gateways.find(x=>x.gateway===id);if(g)wrap.append(gatewayCard(g));}
 const savedOrder=Array.isArray(payState.designOrder)&&payState.designOrder.length?payState.designOrder:DESIGN_ORDER;
 const rank=id=>{const i=savedOrder.indexOf(id);return i<0?savedOrder.length+DESIGN_ORDER.indexOf(id):i;};
 const prices=[...payState.prices].sort((a,b)=>rank(a.design_id)-rank(b.design_id));
 priceTable($('#prices-table'),prices.filter(p=>!p.design_id.startsWith('addon-')),{githubDelete:true,orderable:true,badges:payState.designBadges||{}});priceTable($('#addons-table'),prices.filter(p=>p.design_id.startsWith('addon-')));}
/* Grant-a-design dropdown, rebuilt from the registry whenever admin data
   loads so a new template can be granted without a code change. */
function paintGrantDesigns(){const sel=$('#grant-design');if(!sel)return;const keep=sel.value;sel.replaceChildren();
 const order=payState&&Array.isArray(payState.designOrder)&&payState.designOrder.length?payState.designOrder:DESIGN_ORDER;
 const ids=[...order.filter(id=>DESIGN_NAMES[id]),...Object.keys(DESIGN_NAMES).filter(id=>!order.includes(id))];
 for(const id of ids){const o=el('option',null,id==='ALL'?'All-Designs Wedding Pass':DESIGN_NAMES[id]);o.value=id;sel.append(o);}
 if(keep)sel.value=keep;}
async function ensurePayments(){payState=await api('/api/admin/payments');
 /* The designs list comes from the template registry on the server
    (payState.designs), not from a hard-coded list here — a new template
    appears in admin by itself, name and all. A template with no prices
    row yet is shown with starter prices (₹499 / ₹11, offer on) and its
    first Save creates the row. */
 if(Array.isArray(payState.designs)){
  for(const d of payState.designs)if(d&&d.id&&d.name)DESIGN_NAMES[d.id]=d.name;
  const have=new Set((payState.prices||[]).map(r=>r.design_id));
  for(const d of payState.designs)if(d&&d.id&&!have.has(d.id))payState.prices.push({design_id:d.id,regular_paise:49900,launch_paise:1100,launch_active:1,visible:1,isNew:true});
  paintGrantDesigns();
 }
 renderPayments();}
function collect(){const gateways=[...document.querySelectorAll('.ewp-card')].map(card=>{const get=n=>card.querySelector('[data-g="'+n+'"]');const out={gateway:card.dataset.gateway,enabled:get('enabled').checked,mode:get('mode').value,key_id:get('key_id').value.trim()};out['key_'+'secret']=get('secret').value;const cv=get('client_version');if(cv)out.client_version=cv.value.trim();const wu=get('webhook_username');if(wu)out.webhook_username=wu.value.trim();const ws=get('webhook_secret');if(ws)out['webhook_'+'secret']=ws.value;const wp=get('webhook_password');if(wp)out['webhook_'+'password']=wp.value;return out;});
 const prices=[...document.querySelectorAll('[data-price-row]')].map(row=>({design_id:row.dataset.priceRow,regular:Number(row.querySelector('[data-p="regular"]').value),launch:Number(row.querySelector('[data-p="launch"]').value),launch_active:row.querySelector('[data-p="active"]').checked,visible:row.querySelector('[data-p="visible"]').checked}));
 const designOrder=[...document.querySelectorAll('#prices-table [data-price-row]')].map(r=>r.dataset.priceRow).filter(id=>id!=='ALL'&&!id.startsWith('addon-'));
 const designBadges={};document.querySelectorAll('#prices-table [data-price-row]').forEach(r=>{const id=r.dataset.priceRow;if(id==='ALL'||id.startsWith('addon-'))return;const nb=r.querySelector('[data-p="newBadge"]');if(nb)designBadges[id]=nb.checked;});
 return {gateways,prices,designOrder,designBadges};}
document.addEventListener('click',async e=>{const btn=e.target.closest('.save-all');if(!btn)return;const out=document.querySelectorAll('.save-status');const say=m=>out.forEach(s=>s.textContent=m);const payload=collect();
 if(payload.prices.some(p=>!Number.isFinite(p.regular)||!Number.isFinite(p.launch))){say('Please check the prices — every box needs a number.');return;}
 btn.disabled=true;say('Saving…');try{await send('/api/admin/payments',payload);await ensurePayments();say('Saved — the live site now uses these settings.');}catch(err){say(err.message||'Save failed. Please try again.');}finally{btn.disabled=false;}});

// ---- Coupons ----
async function loadCoupons(){
 const d=await api('/api/admin/coupons');
 const rows=d.coupons.map(c=>{const acts=el('div');const tog=el('button','ad-btn sm',c.active?'Pause':'Enable');tog.type='button';tog.addEventListener('click',async()=>{await send('/api/admin/coupons/'+encodeURIComponent(c.code),{active:!c.active}).catch(handleErr);loadCoupons().catch(handleErr);});const del=el('button','ad-btn sm danger','Delete');del.type='button';del.style.marginLeft='6px';del.addEventListener('click',async()=>{if(!confirm('Delete coupon '+c.code+'?'))return;await api('/api/admin/coupons/'+encodeURIComponent(c.code),{method:'DELETE'}).catch(handleErr);loadCoupons().catch(handleErr);});acts.append(tog,del);
  return [c.code,c.kind==='percent'?c.value+'% off':'₹'+num(c.value)+' off',num(c.used)+(c.max_uses?' / '+num(c.max_uses):' / ∞'),c.expires_on||'No expiry',badge(c.active?'Active':'Paused',c.active?'on':'off'),acts];});
 clear($('#coupons-table')).append(table(['Code','Discount','Used','Expires','Status',''],rows,'No coupons yet. Create your first one above.'));
}
$('#coupon-form').addEventListener('submit',async e=>{e.preventDefault();const st=$('#cp-status');st.textContent='Creating…';try{const d=await send('/api/admin/coupons',{code:$('#cp-code').value,kind:$('#cp-kind').value,value:$('#cp-value').value,max_uses:$('#cp-max').value,expires_on:$('#cp-exp').value||null},'POST');st.textContent='Coupon '+d.code+' is live — couples can enter it at payment.';e.target.reset();loadCoupons().catch(handleErr);}catch(err){st.textContent=err.message;}});

// ---- Customers ----
function planCell(designs){
 const ids=(designs||'').split(',').filter(Boolean),main=ids.filter(x=>!x.startsWith('addon-')),extra=ids.filter(x=>x.startsWith('addon-'));
 const box=el('div');
 if(!main.length){box.append(badge('No plan yet','off'));}
 else box.append(el('b',null,main.includes('ALL')?'All-Designs Pass':main.map(x=>DESIGN_NAMES[x]||x).join(', ')));
 if(extra.length)box.append(el('div','ad-sub',('Add-ons: '+extra.map(x=>(DESIGN_NAMES[x]||x).replace('Add-on · ','')).join(', '))));
 return box;
}
async function resetFor(email){
 if(!confirm('Create a temporary password for '+email+'? They are signed out everywhere and must use the new password.'))return;
 const box=$('#cu-temp');box.hidden=false;clear(box).append(el('p','ad-sub','Creating…'));
 try{
  const d=await send('/api/admin/reset-password',{email},'POST');
  clear(box);box.append(el('h3',null,'Temporary password ready'),el('p',null,'Send this to '+email+' now — it is not shown again.'));
  const code=el('code','ad-temp',d.temporaryPassword);const copy=el('button','ad-btn sm','Copy');copy.type='button';
  copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(d.temporaryPassword);copy.textContent='Copied ✓';}catch{copy.textContent='Select & copy it manually';}});
  const row=el('div','ad-temp-row');row.append(code,copy);box.append(row);if(box.scrollIntoView)box.scrollIntoView({behavior:'smooth',block:'center'});
 }catch(err){clear(box);box.append(el('p','ad-status',err.message));}
}
async function loadCustomers(){
 const d=await api('/api/admin/customers?q='+encodeURIComponent($('#cu-q').value.trim()));
 const rows=d.customers.map(u=>{const acts=el('div');const g=el('button','ad-btn sm','Unlock');g.type='button';g.addEventListener('click',()=>{$('#grant-email').value=u.email;$('#grant-form').scrollIntoView({behavior:'smooth',block:'center'});});const r=el('button','ad-btn sm','Reset password');r.type='button';r.style.marginLeft='6px';r.addEventListener('click',()=>resetFor(u.email));const x=el('button','ad-btn sm danger','Delete all data');x.type='button';x.style.marginLeft='6px';x.addEventListener('click',()=>eraseCustomer(u));acts.append(g,r,x);
  return [u.name,u.email,planCell(u.designs),inr(u.spent),when(u.created_at),acts];});
 $('#cu-count').textContent=d.customers.length+' registered user'+(d.customers.length===1?'':'s');
 clear($('#customers-table')).append(table(['Name','Email','Plan taken','Paid','Registered',''],rows,'No customers match.'));
}
// Pending sign-ups: people who started payment, or old accounts that never paid. The owner can clear them out.
/* Permanently erase one customer's data (their right under the DPDP Act, or a request made to you). Payment records are made anonymous unless you also choose to erase them. */
async function eraseCustomer(u){
 const who=(u.name||u.email)+' ('+u.email+')',st=$('#pd-status');
 const typed=prompt('PERMANENT DELETE for '+who+'.\n\nThis erases their login, wedding plan, invitations, photographs, songs, guest replies, bookings and unlocked designs from the server. It cannot be undone and no copy is kept.\n\nIf they paid, refund them first if they are owed one.\n\nType DELETE to continue.');
 if(typed===null)return;
 if(typed.trim()!=='DELETE'){alert('Nothing was deleted. You must type DELETE exactly.');return;}
 const erase=confirm('Also erase their payment (order) records?\n\nOK = erase them completely.\nCancel = keep the payment records but anonymous (no name or email) — recommended, because tax and accounting law may require you to keep them.');
 st.textContent='Deleting '+u.email+'…';
 try{await api('/api/admin/customers/'+encodeURIComponent(u.id)+(erase?'?erase_orders=1':''),{method:'DELETE'});st.textContent='All data for '+u.email+' was permanently deleted.';}
 catch(err){if(err.status===401||err.status===403){handleErr(err);return;}st.textContent=err.message||'Could not delete. Please try again.';return;}
 await Promise.all([loadCustomers(),loadPending()]).catch(handleErr);
}
async function removePending(p){
 const st=$('#pd-status'),who=(p.name||p.email)+' ('+p.email+')';
 const msg=p.kind==='order'?'Delete the unfinished sign-up for '+who+'? This removes their started payment (order) only. No account was created yet. If this person already paid, refund them first — a deleted order cannot be completed later. This cannot be undone.'
  :'Delete the account for '+who+'? They have never paid. If this person already paid, refund them first — a deleted account cannot be restored. This permanently removes their login, any unpaid orders, saved invitation drafts, planner data and vendor bookings; photos they uploaded may remain in storage. This cannot be undone.';
 if(!confirm(msg))return;
 st.textContent='Deleting…';
 try{await api('/api/admin/pending/'+p.kind+'/'+encodeURIComponent(p.id),{method:'DELETE'});st.textContent='Deleted '+p.email+'.';}
 catch(err){if(err.status===401||err.status===403){handleErr(err);return;}st.textContent=err.message||'Could not delete. Please try again.';}
 await Promise.all([loadPending(),loadCustomers()]).catch(handleErr);
}
async function loadPending(){
 const d=await api('/api/admin/pending');
 const rows=d.pending.map(p=>{const del=el('button','ad-btn sm danger','Delete');del.type='button';del.addEventListener('click',()=>removePending(p));
  return [p.name,p.email,p.kind==='order'?badge('Started payment','off'):badge('Registered, never paid','off'),when(p.createdAt),del];});
 $('#pd-count').textContent=d.pending.length+' pending';
 clear($('#pending-table')).append(table(['Name','Email','Status','Date',''],rows,'No pending sign-ups.'));
}
let cuTimer;$('#cu-q').addEventListener('input',()=>{clearTimeout(cuTimer);cuTimer=setTimeout(()=>loadCustomers().catch(handleErr),300);});
{const sel=$('#grant-design');
paintGrantDesigns();
 $('#grant-form').addEventListener('submit',async e=>{e.preventDefault();const status=$('#grant-status');status.textContent='Unlocking…';try{await send('/api/admin/grant',{email:$('#grant-email').value,designId:sel.value,amount:$('#grant-amount').value},'POST');status.textContent='Unlocked '+(sel.selectedOptions[0]?.textContent||sel.value)+' for '+$('#grant-email').value+'.';e.target.reset();loadCustomers().catch(handleErr);}catch(err){status.textContent=err.message;}});
 $('#reset-form').addEventListener('submit',async e=>{e.preventDefault();const status=$('#reset-status');status.textContent='Creating…';try{const d=await send('/api/admin/reset-password',{email:$('#reset-email').value},'POST');status.textContent='New password for '+$('#reset-email').value+': '+d.temporaryPassword+' — send it to them now; it is not shown again.';e.target.reset();}catch(err){status.textContent=err.message;}});}

// ---- Settings & system ----
async function loadSettings(){const [s,b,l]=await Promise.all([api('/api/admin/site'),api('/api/admin/banner'),api('/api/admin/launch')]);siteOpen=s.open;paintSite();applyLaunchState(l);$('#bn-text').value=b.text||'';$('#bn-on').checked=!!b.on;loadTracking().catch(()=>{});loadGitHub().catch(()=>{});}
async function loadTracking(){const t=await api('/api/admin/tracking');$('#tr-ga4').value=t.ga4Id||'';$('#tr-clarity').value=t.clarityId||'';$('#tr-pixel').value=t.metaPixelId||'';}
$('#banner-form').addEventListener('submit',async e=>{e.preventDefault();const st=$('#bn-status');st.textContent='Saving…';try{const d=await send('/api/admin/banner',{text:$('#bn-text').value,on:$('#bn-on').checked});$('#bn-on').checked=d.on;st.textContent=d.on?'Saved — the banner is live on the homepage (refreshes within a minute).':'Saved — the banner is hidden.';}catch(err){st.textContent=err.message;}});
$('#tr-form').addEventListener('submit',async e=>{e.preventDefault();const st=$('#tr-status');st.textContent='Saving…';try{const d=await send('/api/admin/tracking',{ga4Id:$('#tr-ga4').value,clarityId:$('#tr-clarity').value,metaPixelId:$('#tr-pixel').value});$('#tr-ga4').value=d.ga4Id||'';$('#tr-clarity').value=d.clarityId||'';$('#tr-pixel').value=d.metaPixelId||'';st.textContent='Saved — the live site now uses these IDs (each one loads only after a visitor accepts cookies).';}catch(err){st.textContent=err.message;}});

// ---- GitHub publishing: one-click ZIP upload + template delete ----
let ghConnected=false;
function paintGh(){const s=$('#gh-state');if(!s)return;s.textContent=ghConnected?'GitHub connected: weddingeasy143-design/easywedding (branch main). One-click upload and template delete are on.':'GitHub not connected — paste a fine-grained token below and press Save token.';}
async function loadGitHub(){const d=await api('/api/admin/github');ghConnected=!!d.connected;paintGh();}
$('#gh-form').addEventListener('submit',async e=>{e.preventDefault();const st=$('#gh-status'),tok=$('#gh-token').value.trim();if(!tok){st.textContent='Paste the token first — the box is empty.';return;}st.textContent='Saving…';try{const d=await send('/api/admin/github',{token:tok});ghConnected=!!d.connected;$('#gh-token').value='';paintGh();st.textContent='Token saved. Press “Test connection” to check it can see and write to the repo.';}catch(err){st.textContent=err.message;}});
$('#gh-test').addEventListener('click',async()=>{const st=$('#gh-status');st.textContent='Testing…';try{const d=await send('/api/admin/github/test',{},'POST');st.textContent='Connection OK — repo '+d.repo+' found.'+(d.canWrite?' It also has write (publish) permission.':' The repo is visible, but write permission is not confirmed — the token needs Contents: Read and write.');}catch(err){st.textContent=err.message;}});
$('#gh-clear').addEventListener('click',async()=>{if(!confirm('Remove the saved GitHub token? One-click upload and template delete will stop working until a token is saved again.'))return;const st=$('#gh-status');st.textContent='Removing…';try{const d=await send('/api/admin/github',{clear:true});ghConnected=!!d.connected;paintGh();st.textContent='Token removed.';}catch(err){st.textContent=err.message;}});
$('#gh-upload-form').addEventListener('submit',async e=>{e.preventDefault();const st=$('#gh-up-status'),file=$('#gh-zip').files[0];if(!file){st.textContent='Choose a .zip file first.';return;}
 st.textContent='Uploading '+file.name+' — files are being committed to GitHub one by one, keep this page open…';
 try{const r=await fetch('/api/admin/github/upload?name='+encodeURIComponent(file.name),{method:'POST',headers:{'Content-Type':'application/zip'},body:file});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'Upload failed.');
  $('#gh-zip').value='';st.textContent='Published ✓ '+d.count+' file(s) from '+file.name+' are on GitHub — the site goes live on its own in a minute or two.';}catch(err){st.textContent=err.message||'Upload failed. Please try again.';}});
async function deleteDesignFromGitHub(slug){
 const st=$('#design-gh-status'),name=DESIGN_NAMES[slug]||slug;
 try{const g=await api('/api/admin/github');ghConnected=!!g.connected;paintGh();}catch{}
 if(!ghConnected){if(st)st.textContent='GitHub is not connected yet — connect it under Website & banner → “GitHub publishing”, then try again.';return;}
 if(!confirm('Delete the “'+name+'” template from GitHub, permanently?\n\nThis removes its design page, its demo data and its own artwork folder from the repo, and takes the design off the demo list. The design is also switched off on the site right away (Show on site = off), so it stops selling immediately.\n\nInvitations customers already made with this design keep working. Shared files are never touched.\n\nThis cannot be undone from here — the template only comes back if its package is uploaded again.'))return;
 const typed=prompt('To confirm the permanent delete, type the design code exactly: '+slug);
 if(typed===null)return;
 if(typed.trim()!==slug){if(st)st.textContent='Delete cancelled — the code typed did not match '+slug+'.';return;}
 if(st)st.textContent='Deleting “'+name+'” from GitHub…';
 try{
  const d=await send('/api/admin/github/delete-design',{design:slug},'POST');
  if(payState&&payState.prices){const row=payState.prices.find(p=>p.design_id===slug);if(row)row.visible=0;}
  const tr=document.querySelector('[data-price-row="'+slug+'"]');if(tr){const vis=tr.querySelector('[data-p="visible"]');if(vis)vis.checked=false;}
  if(st)st.textContent='Done — “'+name+'” is off the site and '+d.deleted.length+' file(s) were removed from GitHub'+(d.demosEntryRemoved?', and its demo entry was removed too.':'.')+((d.warnings||[]).length?' Note: '+d.warnings.join(' '):'')+' The live site updates on its own in a minute or two.';
 }catch(err){if(st)st.textContent=err.message||'Delete failed. Please try again.';}
}
async function loadSystem(){
 const d=await api('/api/admin/system'),ok=(v,yes,no)=>badge(v?yes:no,v?'on':'off');
 const row=(label,node)=>{const r=el('div','ad-sys');r.append(el('span',null,label));r.append(node);return r;};
 const list=clear($('#sys-list'));
 list.append(row('Database (D1)',ok(d.db,'Connected','Not connected')),row('File storage (R2) for photos & songs',ok(d.r2,'Connected','Not connected')),row('Admin email secret (ADMIN_EMAIL)',ok(d.adminEmail,'Set','Not set — using database value')),row('Admin password secret (ADMIN_PASSWORD)',ok(d.adminPassword,'Set','Not set')),row('Razorpay secrets in Cloudflare',ok(d.razorpayEnv,'Set','Not set')),row('Cashfree secrets in Cloudflare',ok(d.cashfreeEnv,'Set','Not set')));
 const c=Object.entries(d.counts).map(([k,v])=>k+': '+(v==null?'—':num(v))).join(' · ');
 list.append(row('Records',el('span',null,c)),row('Server time',el('span',null,when(d.time))));
 try{const a=await api('/api/admin/audit');clear($('#audit-table')).append(table(['When','Who','Action','Target','Detail'],(a.entries||[]).map(e=>[when(e.created_at),e.actor,e.action,e.target||'—',e.detail||'—']),'No admin activity recorded yet. Actions appear here as they happen.'));}catch{}
}
$('#export-btn').addEventListener('click',async()=>{const st=$('#export-status');st.textContent='Preparing your export…';try{const r=await fetch('/api/admin/export');if(!r.ok)throw Error('Export failed.');const blob=await r.blob();const a=el('a');a.href=URL.createObjectURL(blob);a.download='easy-wedding-export-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();st.textContent='Export downloaded.';}catch(err){st.textContent=err.message||'Export failed.';}});



// ---- Android app: the Google Play link behind the homepage button ----
async function loadApplinks(){const d=await api('/api/admin/applinks');$('#pl-url').value=d.playStore||'';$('#pl-group').value=d.groupUrl||(d.testerUrl&&d.testerUrl.includes('groups.google.com')?d.testerUrl:'');$('#pl-testing').value=d.testingUrl||(d.testerUrl&&d.testerUrl.includes('play.google.com/apps/')?d.testerUrl:'');$('#pl-tester-on').checked=!!d.testerOn;const t=$('#pl-test');t.hidden=!d.playStore;if(d.playStore)t.href=d.playStore;}
$('#pl-form').addEventListener('submit',async e=>{e.preventDefault();const st=$('#pl-status');st.textContent='Saving…';try{const d=await send('/api/admin/applinks',{playStore:$('#pl-url').value.trim(),groupUrl:$('#pl-group').value.trim(),testingUrl:$('#pl-testing').value.trim(),testerOn:$('#pl-tester-on').checked});const t=$('#pl-test');t.hidden=!d.playStore;if(d.playStore)t.href=d.playStore;const testerBits=[d.testerOn&&d.groupUrl?'tester group link':null,d.testerOn&&d.testingUrl?'testing app link':null].filter(Boolean);st.textContent=(d.playStore||testerBits.length)?'Saved.'+(d.playStore?' The Google Play button is live on the homepage.':'')+(testerBits.length?' Tester links live: '+testerBits.join(' + ')+'.':''):'Saved. The Google Play button is hidden.';}catch(err){if(err.status===401||err.status===403){handleErr(err);return;}st.textContent=err.message||'Could not save. Please try again.';}});

// ---- Preview music: the song played in public design previews ----
function paintMusic(m){
 const box=clear($('#mu-current'));
 if(!m){box.append(el('p','ad-empty','No preview music yet. Public previews are silent until you upload a song.'));$('#mu-remove').hidden=true;return;}
 const audio=el('audio');audio.controls=true;audio.preload='none';audio.src='/api/preview-music?v='+encodeURIComponent(m.id);
 box.append(el('p','mu-name',m.name),el('p','ad-sub',((Number(m.size)||0)/1048576).toFixed(1)+' MB · uploaded '+when(m.uploadedAt)),audio);$('#mu-remove').hidden=false;
}
async function loadMusic(){const d=await api('/api/admin/music');paintMusic(d.music);}
$('#mu-form').addEventListener('submit',async e=>{e.preventDefault();const st=$('#mu-status'),file=$('#mu-file').files[0];if(!file){st.textContent='Choose a song first (MP3, WAV, OGG or M4A, up to 20 MB).';return;}
 st.textContent='Uploading…';try{const body=new FormData();body.set('file',file);const d=await api('/api/admin/music',{method:'POST',body});paintMusic(d.music);$('#mu-file').value='';st.textContent='Saved. Public previews now play this song when a visitor opens an invitation.';}catch(err){if(err.status===401||err.status===403){handleErr(err);return;}st.textContent=err.message||'Could not upload. Please try again.';}});
$('#mu-remove').addEventListener('click',async()=>{if(!confirm('Remove the preview music? Public previews will be silent until you upload another song.'))return;try{await api('/api/admin/music',{method:'DELETE'});paintMusic(null);$('#mu-status').textContent='Removed.';}catch(err){if(err.status===401||err.status===403){handleErr(err);return;}$('#mu-status').textContent=err.message||'Could not remove. Please try again.';}});

// ---- Mobile menu ----
(function(){const side=$('#ad-side'),back=$('#ad-backdrop'),btn=$('#ad-menu');if(!side||!btn)return;
 const set=open=>{side.classList.toggle('open',open);back.hidden=!open;btn.setAttribute('aria-expanded',String(open));btn.setAttribute('aria-label',open?'Close menu':'Open menu');document.body.classList.toggle('ad-noscroll',open);};
 btn.addEventListener('click',()=>set(!side.classList.contains('open')));back.addEventListener('click',()=>set(false));
 document.querySelectorAll('#ad-nav a').forEach(x=>x.addEventListener('click',()=>set(false)));addEventListener('keydown',e=>{if(e.key==='Escape')set(false);});})();
// ---- Vendors, bookings, payouts, albums (features) ----
async function loadVendors(){
 const st=$('#vd-filter').value,qv=($('#vd-q').value||'').trim();
 const qs=new URLSearchParams();if(st)qs.set('status',st);if(qv)qs.set('q',qv);
 const d=await api('/api/admin/vendors'+(qs.toString()?'?'+qs:''));
 $('#vd-count').textContent=d.vendors.length+' vendor'+(d.vendors.length===1?'':'s');
 const rows=d.vendors.map(v=>{
  const acts=el('div');
  const mk=(label,cls,fn)=>{const b=el('button','ad-btn sm'+(cls?' '+cls:''),label);b.type='button';b.style.margin='0 6px 6px 0';b.addEventListener('click',fn);acts.append(b);return b;};
  if(v.status!=='approved')mk('Approve','',async()=>{await send('/api/admin/vendors/'+v.id,{status:'approved'},'POST').catch(handleErr);loadVendors().catch(handleErr);});
  if(v.status==='pending')mk('Reject','danger',async()=>{const reason=prompt('Reason for rejecting '+v.businessName+'? (shared with the vendor)')||'';await send('/api/admin/vendors/'+v.id,{status:'rejected',reason},'POST').catch(handleErr);loadVendors().catch(handleErr);});
  if(v.status==='approved')mk('Suspend','danger',async()=>{const reason=prompt('Reason for suspending '+v.businessName+'?')||'';await send('/api/admin/vendors/'+v.id,{status:'suspended',reason},'POST').catch(handleErr);loadVendors().catch(handleErr);});
  if(v.status==='rejected'||v.status==='suspended')mk('Back to pending','',async()=>{await send('/api/admin/vendors/'+v.id,{status:'pending'},'POST').catch(handleErr);loadVendors().catch(handleErr);});
  mk(v.verified?'Remove verified':'Mark verified','',async()=>{await send('/api/admin/vendors/'+v.id,{verified:!v.verified},'POST').catch(handleErr);loadVendors().catch(handleErr);});
  const info=el('div');info.append(el('b',null,v.businessName),el('div','ad-sub',(v.vendorCode?'Vendor ID: '+v.vendorCode+' · ':'')+(v.categoryLabel||v.category)+' · '+v.city+' · from '+inr(v.startingPricePaise)),el('div','ad-sub','Owner: '+v.ownerName+' · '+(v.accountEmail||v.email||'')),el('div','ad-sub','Phone '+v.phone+' · WhatsApp '+v.whatsapp+(v.statusReason?' · Note: '+v.statusReason:'')),el('div','ad-sub',v.agreement&&v.agreement.acceptedAt?'Agreement '+(v.agreement.version||'')+' accepted '+when(v.agreement.acceptedAt):'Agreement: not recorded'));
  if(v.hasPayoutDetails)info.append(el('div','ad-sub','Payout: '+v.payout.holder+' · A/c '+v.payout.account+' · '+v.payout.ifsc+(v.payout.upi?' · UPI '+v.payout.upi:'')+(v.payout.pan?' · PAN '+v.payout.pan:'')));
  else info.append(el('div','ad-sub','Payout details: not added yet'));
  const statusCell=el('div');statusCell.append(badge(v.status,v.status),v.verified?badge('✓ Verified','on'):badge('Not verified','off'));
  return [info,statusCell,acts];
 });
 clear($('#vendors-table')).append(table(['Vendor','Status','Actions'],rows,'No vendors yet. Vendors appear here the moment they register.'));
 loadReviews().catch(()=>{});
}
async function loadReviews(){
 const d=await api('/api/admin/reviews');
 const rows=d.reviews.map(r=>{
  const acts=el('div');const b=el('button','ad-btn sm',r.hidden?'Unhide review':'Hide review');b.type='button';b.addEventListener('click',async()=>{await send('/api/admin/reviews/'+r.id,{hidden:!r.hidden},'POST').catch(handleErr);loadReviews().catch(handleErr);loadVendors().catch(handleErr);});acts.append(b);
  const info=el('div');info.append(el('b',null,'★'.repeat(r.stars)+' — '+r.vendorName),el('div','ad-sub',(r.vendorCode?r.vendorCode+' · ':'')+'by '+(r.customer||'Customer')+' · '+when(r.createdAt)+(r.hidden?' · HIDDEN':'')));
  if(r.text)info.append(el('div',null,r.text));
  return [info,acts];
 });
 clear($('#reviews-table')).append(table(['Review','Actions'],rows,'No reviews yet. Reviews appear after a completed booking is reviewed.'));
}
$('#vd-filter').addEventListener('change',()=>loadVendors().catch(handleErr));
let vdQTimer=null;$('#vd-q').addEventListener('input',()=>{clearTimeout(vdQTimer);vdQTimer=setTimeout(()=>loadVendors().catch(handleErr),350);});
async function loadVendorBookings(){
 const [d,p]=await Promise.all([api('/api/admin/vendorbookings'),api('/api/admin/payouts')]);
 const k=clear($('#vb-kpis'));
 k.append(kpi('Total bookings',num(d.totals.bookings),num(d.totals.confirmed)+' confirmed'),kpi('Gross booked',inr(d.totals.grossPaise),'vendor finals'),kpi('Commission earned',inr(d.totals.commissionPaise),'at each booking’s %'),kpi('Commission due to you',inr(d.totals.commissionDuePaise),'manual bookings, unpaid'),kpi('Due to vendors',inr(d.totals.vendorDuePaise),'split bookings, unpaid'));
 clear($('#vb-table')).append(table(['When','Vendor','Customer','Event','Gross','Commission','Net','Status','Receipt'],d.bookings.map(b=>{const vc=el('div');vc.append(el('div',null,b.vendorName),b.vendorCode?el('div','ad-sub',b.vendorCode):el('span'));const rl=el('a',null,'Receipt');rl.href='/api/receipts/booking/'+b.id;rl.target='_blank';rl.rel='noopener';return [when(b.createdAt),vc,b.customerName||'—',(b.eventType||'Event')+' · '+(b.eventDate||''),b.finalPaise!=null?inr(b.finalPaise):'—',b.commissionPaise!=null?inr(b.commissionPaise)+' ('+b.commissionPercent+'%)':'—',b.netPaise!=null?inr(b.netPaise):'—',badge(b.status+(b.payoutId?' · settled':''),b.status),rl];}),'No vendor bookings yet.'));
 const sel=$('#po-vendor');const keep=sel.value;
 const vendors=await api('/api/admin/vendors');
 sel.replaceChildren();for(const v of vendors.vendors){const o=el('option',null,v.businessName+' ('+v.city+')');o.value=v.id;sel.append(o);}
 if(keep)sel.value=keep;
 clear($('#po-table')).append(table(['When','Type','Vendor','Amount','Reference','Bookings'],p.payouts.map(x=>[when(x.createdAt),x.kind==='commission_receipt'?'Commission receipt':'Vendor payout',x.vendorName,inr(x.amountPaise),x.reference||'—',num(x.bookingCount)]),'No settlements recorded yet.'));
}
$('#payout-form').addEventListener('submit',async e=>{
 e.preventDefault();const st=$('#po-status');st.textContent='Recording…';
 try{const d=await send('/api/admin/payouts',{vendorId:$('#po-vendor').value,kind:$('#po-kind').value,reference:$('#po-ref').value.trim()},'POST');
  st.textContent='Recorded: '+inr(d.payout.amountPaise)+' across '+d.payout.bookingCount+' booking(s).';$('#po-ref').value='';loadVendorBookings().catch(handleErr);}
 catch(err){st.textContent=err.message;}
});
async function loadAlbumsAdmin(){
 const f=await api('/api/admin/features');
 $('#fx-price').value=Math.round((f.album.price_paise||0)/100);
 $('#fx-days').value=f.album.draft_days;
 $('#fx-comm').value=f.commissionPercent;
 if(f.vendorAgreement){$('#fx-agree-version').value=f.vendorAgreement.version||'v1';$('#fx-agree-text').value=f.vendorAgreement.text||'';}
 $('#fx-2fa').checked=!!f.bossTwoFactor;
 $('#fx-cats').value=(f.vendorCategories||[]).map(c=>c.id===c.label.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')?c.label:c.id+' | '+c.label).join('\n');
 const d=await api('/api/admin/albums');
 const rows=d.albums.map(a=>{
  const acts=el('div');
  if(a.storage!=='permanent'){const b=el('button','ad-btn sm','Mark permanent');b.type='button';b.addEventListener('click',async()=>{if(!confirm('Mark “'+a.title+'” as saved forever, without a payment? Use only when the customer paid you directly.'))return;await send('/api/admin/albums/'+a.id+'/permanent',{},'POST').catch(handleErr);loadAlbumsAdmin().catch(handleErr);});acts.append(b);}
  if(a.storageOrderId){const rl=el('a','ad-btn sm','Order receipt');rl.href='/api/receipts/order/'+a.storageOrderId;rl.target='_blank';rl.rel='noopener';rl.style.marginLeft='6px';acts.append(rl);}
  const info=el('div');info.append(el('b',null,a.title),el('div','ad-sub',(a.ownerName||'')+' · '+(a.ownerEmail||'')+' · '+a.photoCount+' photos · made '+when(a.createdAt)));
  const state=a.storage==='permanent'?badge('Saved forever','paid'):a.expired?badge('Draft expired','failed'):badge('Free draft','created');
  const exp=a.storage==='permanent'?'—':(a.expiresAt?'till '+when(a.expiresAt):'—');
  return [info,state,exp,acts];
 });
 clear($('#albums-table')).append(table(['Album','Storage','Draft ends','Actions'],rows,'No customer albums yet.'));
}
$('#fx-form').addEventListener('submit',async e=>{
 e.preventDefault();const st=$('#fx-status');st.textContent='Saving…';
 const cats=$('#fx-cats').value.split('\n').map(s=>s.trim()).filter(Boolean).map(line=>{const parts=line.split('|').map(s=>s.trim());return parts.length>1?{id:parts[0],label:parts[1]}:{label:parts[0]};});
 try{await send('/api/admin/features',{albumPrice:Number($('#fx-price').value),draftDays:Number($('#fx-days').value),commissionPercent:Number($('#fx-comm').value),vendorCategories:cats,vendorAgreement:{version:$('#fx-agree-version').value.trim(),text:$('#fx-agree-text').value},bossTwoFactor:$('#fx-2fa').checked});
  st.textContent='Settings saved. New bookings and new Save Forever payments will use them.';loadAlbumsAdmin().catch(handleErr);}
 catch(err){st.textContent=err.message;}
});

// ---- Routing, login, start-up ----
const loaders={dashboard:loadDashboard,analytics:loadAnalytics,vi:loadVi,orders:loadOrders,payments:ensurePayments,designs:ensurePayments,addons:ensurePayments,coupons:loadCoupons,customers:()=>Promise.all([loadPending(),loadCustomers()]),vendors:loadVendors,vendorbookings:loadVendorBookings,albums:loadAlbumsAdmin,settings:()=>Promise.all([loadSettings(),loadApplinks()]),music:loadMusic,system:loadSystem};
/* Owner's rule: signing out — or finding the session gone — forgets the
   page the console was on. The sign-in screen, and the landing after
   signing in again, are always the Dashboard, never the last page.
   replaceState is silent: no hashchange fires, no history entry is added. */
function forgetLastPage(){try{history.replaceState(null,'','#/dashboard');}catch{}}
function handleErr(e){if(e&&(e.status===401||e.status===403)){forgetLastPage();location.reload();return;}console.error(e);}
function route(){let p=location.hash.replace(/^#\/?/,'')||'dashboard';if(!loaders[p])p='dashboard';document.querySelectorAll('.ad-content>section').forEach(s=>{s.hidden=s.dataset.page!==p;});document.querySelectorAll('#ad-nav a').forEach(a=>a.classList.toggle('on',a.dataset.page===p));$('#ad-title').textContent=PAGES[p];document.title='Easy Wedding · '+PAGES[p];window.scrollTo(0,0);Promise.resolve(loaders[p]()).catch(handleErr);}
addEventListener('hashchange',route);
function deny(msg){$('#admin-loading').hidden=true;const d=$('#admin-denied');d.hidden=false;d.textContent=msg;}
function showLogin(){forgetLastPage();$('#admin-loading').hidden=true;$('#admin-denied').hidden=true;$('#admin-login-wrap').hidden=false;}
let bossChallenge=null;
$('#admin-login').addEventListener('submit',async e=>{e.preventDefault();const st=$('#admin-login-status'),btn=e.target.querySelector('button[type=submit]');btn.disabled=true;st.textContent='Signing in…';try{const body={email:$('#admin-login-email').value.trim()};body['pass'+'word']=$('#admin-login-pass').value;const r=await fetch('/api/admin/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'Sign in failed.');if(d.twoFactor){bossChallenge=d.challengeId;$('#admin-login').hidden=true;$('#admin-2fa').hidden=false;$('#admin-2fa-status').textContent='Code sent — check the owner inbox.';$('#admin-2fa-code').focus();return;}$('#admin-login-wrap').hidden=true;$('#admin-loading').hidden=false;init();}catch(err){st.textContent=err.message||'Sign in failed. Please try again.';}finally{btn.disabled=false;}});
$('#admin-2fa').addEventListener('submit',async e=>{e.preventDefault();const st=$('#admin-2fa-status'),btn=e.target.querySelector('button[type=submit]');btn.disabled=true;st.textContent='Verifying…';try{const r=await fetch('/api/admin/verify-code',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({challengeId:bossChallenge,code:$('#admin-2fa-code').value.trim()})});const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.error||'Verification failed.');bossChallenge=null;$('#admin-login-wrap').hidden=true;$('#admin-loading').hidden=false;init();}catch(err){st.textContent=err.message||'That code did not work. Please try again.';}finally{btn.disabled=false;}});
$('#ad-signout').addEventListener('click',async()=>{await fetch('/api/admin/logout',{method:'POST'}).catch(()=>{});forgetLastPage();location.reload();});
async function init(){try{const r=await fetch('/api/admin/overview').catch(()=>null);
 if(!r){deny('Could not load the admin console. Please try again.');return;}
 /* The console answers only to its own admin session: a website sign-in
    (or none at all) simply means the admin login page shows. */
 if(r.status===401||r.status===403){showLogin();return;}
 if(!r.ok){deny('Could not load the admin console. Please try again.');return;}
 const d=await r.json().catch(()=>({}));
 try{localStorage.setItem('ew_notrack','1');}catch{}
 $('#ad-me').textContent=d.email||'';$('#admin-loading').hidden=true;$('#admin-panel').hidden=false;route();}catch{deny('Could not load the admin console. Please try again.');}}
init();
