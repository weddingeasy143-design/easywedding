/* The Easy Wedding catalogue + support contacts — the ONE place these words
   live for the website AND the Android app.
 *
 * Served at GET /api/catalog (designs + add-ons) and inside GET /api/site-info
 * (the `support` block). The website's own pages still carry their rendered
 * copies (public/landing.html cards, public/studio.js ADDON_NAMES/ADDON_DESCS,
 * the landing footer) — when a design or add-on is renamed, edit THIS file and
 * those pages together; the app follows this endpoint on its own, with no app
 * update. Prices are NOT here: they live in the prices table and are served by
 * /api/pricing.
 *
 * Artwork paths are root-relative; the payload builder prefixes the request
 * origin so the app always receives absolute URLs on the serving domain. */

/* Order is the DEFAULT catalogue order (the landing grid's order): the newest
   design first, Premium Original second. The owner can change the order in
   /boss (Designs & prices, up/down arrows); that saved order lives in
   site_settings 'design_order' and outranks this list everywhere.
   ADDING A NEW TEMPLATE: put its entry at the TOP of this list. It then
   appears in /boss and the catalogue by itself, first — no admin list to
   update by hand. If the owner has a saved order, a template missing from
   that saved order is new, so it goes on top and the owner's order stays
   below it (cleanDesignOrder). The NEW badge is the owner's switch in
   /boss (Designs & prices), saved in site_settings 'design_badges';
   by default only the newest design (top of this list) wears it, and a
   template added later gets it until the owner turns it off.
   `premium` marks the
   one premium design, whose full artwork is the ornaments opener; every other
   design's artwork is assets/wedding/<id>.webp with the 480px catalogue thumb. */
export const CATALOG_DESIGNS=[
 {id:'lavender-vows',name:'Lavender Vows',style:'Lavender bow · ribbon reveal',premium:false,artwork:'/assets/wedding/lavender-vows.webp',thumbnail:'/assets/catalog/lavender-vows-480.webp'},
 {id:'premium-original',name:'Premium Original',style:'Cinematic curtain & doors · 23 photos',premium:true,artwork:'/ornaments/opening-realistic.webp',thumbnail:'/assets/catalog/premium-original-480.webp'},
 {id:'mandir-darwaza',name:'Mandir Darwaza',style:'Golden temple doors · magical reveal',premium:false,artwork:'/assets/wedding/mandir-darwaza.webp',thumbnail:'/assets/catalog/mandir-darwaza-480.webp'},
 {id:'ram-mandir',name:'Ram Mandir',style:'Golden Ram temple · lotus countdown',premium:false,artwork:'/assets/wedding/ram-mandir.webp',thumbnail:'/assets/catalog/ram-mandir-480.webp'},
 {id:'royal-prestige',name:'Crimson Vows',style:'Rose drift · royal gates',premium:false,artwork:'/assets/wedding/royal-prestige.webp',thumbnail:'/assets/catalog/royal-prestige-480.webp'},
 {id:'mehndi',name:'Peacock Promise',style:'Feather sway · peacock fan',premium:false,artwork:'/assets/wedding/mehndi.webp',thumbnail:'/assets/catalog/mehndi-480.webp'},
 {id:'midnight-noor',name:'Starlit Vows',style:'Moonlit float · starlight reveal',premium:false,artwork:'/assets/wedding/midnight-noor.webp',thumbnail:'/assets/catalog/midnight-noor-480.webp'},
 {id:'haldi',name:'Golden Phere',style:'Marigold flutter · golden curtain',premium:false,artwork:'/assets/wedding/haldi.webp',thumbnail:'/assets/catalog/haldi-480.webp'},
 {id:'ivory-arch',name:'Ivory Jasmine',style:'Jasmine breeze · silk reveal',premium:false,artwork:'/assets/wedding/ivory-arch.webp',thumbnail:'/assets/catalog/ivory-arch-480.webp'},
 {id:'garden',name:'Botanical Forever',style:'Leaf sway · garden unfold',premium:false,artwork:'/assets/wedding/garden.webp',thumbnail:'/assets/catalog/garden-480.webp'},
 {id:'sangeet',name:'Wisteria Vows',style:'Wisteria cascade · violet veil',premium:false,artwork:'/assets/wedding/sangeet.webp',thumbnail:'/assets/catalog/sangeet-480.webp'},
 {id:'reception',name:'Champagne Forever',style:'Candlelight drift · editorial reveal',premium:false,artwork:'/assets/wedding/reception.webp',thumbnail:'/assets/catalog/reception-480.webp'},
 {id:'blush-mehraab',name:'Blush Lotus',style:'Lotus bloom · petal drift',premium:false,artwork:'/assets/wedding/blush-mehraab.webp',thumbnail:'/assets/catalog/blush-mehraab-480.webp'},
 {id:'emerald-darbar',name:'Sacred Courtyard',style:'Terracotta warmth · courtyard fold',premium:false,artwork:'/assets/wedding/emerald-darbar.webp',thumbnail:'/assets/catalog/emerald-darbar-480.webp'},
];

/* The paid add-ons, in the studio's order (public/studio.js ADDON_NAMES /
   ADDON_DESCS carry the same words for the website's own screens). Ids are the
   contract shared with /api/pricing and /api/entitlements. */
export const CATALOG_ADDONS=[
 {id:'addon-personal',name:'Personal Invitations',description:'A special link for every guest, with their own name on the invitation — plus who opened it and who replied.'},
 {id:'addon-language-hi',name:'Extra Language — Hindi',description:'Guests can also read your invitation in Hindi.'},
 {id:'addon-pdf',name:'Print-ready PDF',description:'A beautiful printable PDF card of your invitation, with your link and QR.'},
 {id:'addon-gallery',name:'Premium Gallery',description:'Gallery photos: 4 are FREE with every design. With this add-on, you get 12 gallery photos.'},
 {id:'addon-shortlink',name:'Custom Short Link',description:'Your own short address, like easywedding.in/rahul-weds-seema.'},
];

/* Support contacts, as shown in the website footer; served inside
   /api/site-info so the app shows the same words without an app update. */
export const SUPPORT={
 phone:'8789991983',
 phoneDisplay:'+91 87899 91983',
 whatsapp:'https://wa.me/918789991983?text=Namaste%20Easy%20Wedding!%20%F0%9F%99%8F%20I%20would%20like%20a%20beautiful%20digital%20invitation%20for%20my%20wedding.%20Please%20share%20your%20designs%20and%20prices.%20Thank%20you!%20%F0%9F%92%90',
 email:'support@easywedding.in',
 hours:'10 AM – 8 PM',
 instagram:'https://www.instagram.com/easywedding.in/',
 facebook:'https://www.facebook.com/profile.php?id=61595890109942',
};

/** The /api/catalog body for [origin] (e.g. "https://easywedding.in"). */
export const DEFAULT_DESIGN_ORDER=CATALOG_DESIGNS.map(d=>d.id);
/* A saved order (from /boss) may name designs that no longer exist or miss
   new ones: keep the known ids in the owner's order, then append anything
   missing in default order. No saved order = the default order. */
export function cleanDesignOrder(order){
 const known=new Set(DEFAULT_DESIGN_ORDER);
 const saved=[];
 if(Array.isArray(order))for(const id of order)if(known.has(id)&&!saved.includes(id))saved.push(id);
 if(!saved.length)return [...DEFAULT_DESIGN_ORDER];
 /* Designs missing from the saved order were added after the owner saved
    it — new templates go on top, the owner's order stays below them. */
 const fresh=DEFAULT_DESIGN_ORDER.filter(id=>!saved.includes(id));
 return [...fresh,...saved];
}
/* NEW-badge switches (owner, /boss Designs & prices): a saved map of
   design id -> on/off. No saved map = only the newest design (top of
   CATALOG_DESIGNS) wears NEW. A design missing from a saved map was
   added after the owner last saved, so it is new and wears NEW until
   the owner turns it off in /boss. */
export function cleanDesignBadges(saved){
 const has=saved&&typeof saved==='object'&&!Array.isArray(saved)&&CATALOG_DESIGNS.some(d=>Object.prototype.hasOwnProperty.call(saved,d.id));
 const out={};
 for(const d of CATALOG_DESIGNS)out[d.id]=has&&Object.prototype.hasOwnProperty.call(saved,d.id)?!!saved[d.id]:(has?true:d.id===CATALOG_DESIGNS[0].id);
 return out;
}
export function catalogPayload(origin,order,badges){
 const abs=p=>p.startsWith('http')?p:origin+p;
 const rank=new Map(cleanDesignOrder(order).map((id,i)=>[id,i]));
 const badgeOn=cleanDesignBadges(badges);
 const designs=[...CATALOG_DESIGNS].sort((a,b)=>rank.get(a.id)-rank.get(b.id));
 return {
  designs:designs.map(d=>({id:d.id,name:d.name,style:d.style,premium:d.premium,artwork:abs(d.artwork),thumbnail:abs(d.thumbnail),...(badgeOn[d.id]?{badge:'New'}:{})})),
  addons:CATALOG_ADDONS.map(a=>({id:a.id,name:a.name,description:a.description})),
 };
}
