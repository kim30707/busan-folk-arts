import {createHash} from 'node:crypto';
import {parse,serialize} from 'parse5';
import {email,media,phone} from './catalog.mjs';

const attr=(n,k)=>n.attrs?.find(a=>a.name===k)?.value;
function set(n,k,value){const a=n.attrs.find(x=>x.name===k);if(a)a.value=value;else n.attrs.push({name:k,value});}
const textOf=n=>n.nodeName==='#text'?n.value:(n.childNodes||[]).map(textOf).join('');
const hash=s=>createHash('sha256').update(s).digest('hex').slice(0,16);
const textTags=new Set('h1 h2 h3 h4 p li dd dt td th figcaption summary blockquote'.split(' '));
const skipTags=new Set('nav svg button form input select textarea output dialog time noscript script style'.split(' '));
const safeLink=s=>/^https:\/\/[^\s<>"'\\]+$/i.test(s);
const json=data=>JSON.stringify(data).replace(/</g,'\\u003c');
export const photoChoices=Object.fromEntries(Object.entries(media).map(([id,{width,height,widths,alt}])=>[id,{width,height,widths,alt}]));
export const commonPage={key:'global',title:'협회 공통 · 연락처',url:'index.html',fields:[
  {id:'phone',label:'협회 대표 전화번호',value:phone,kind:'phone'},
  {id:'email',label:'협회 대표 이메일',value:email,kind:'email'}]};

// Bind authorable text to its original text node, preserving links, emphasis, templates and motion markup.
// Fingerprints include the original content so a future template change cannot pick up an unrelated edit.
export function editablePage(c,html,rows,title){
 const tree=parse(html),page=c.lang+'.'+c.slug,fields=[],seen=new Map(),defaults={};
 const live=new Map(rows.filter(x=>x.page===page||x.page==='global').map(x=>[x.field,x.value]));
 const prefix=c.lang==='en'?'../':'',active=key=>live.get(key)||'';
 const locale=c.lang==='en'?1:0;let group=title;
 function field(kind,value,label,scope=''){
  const stem=kind+'|'+scope+'|'+value,ordinal=(seen.get(stem)||0)+1;seen.set(stem,ordinal);
  const id=hash(stem+'|'+ordinal);fields.push({id,kind,value,label});if(active(id))defaults[id]=value;return id;
 }
 function photo(n,img,key,id){
  const next=active(id),m=Object.hasOwn(photoChoices,next)&&photoChoices[next];if(!m)return;
  set(img,'src',prefix+'media/'+next+'.jpg');set(img,'width',String(m.width));set(img,'height',String(m.height));
  if(attr(img,'alt'))set(img,'alt',m.alt[locale]);
  for(const source of n.childNodes.filter(x=>x.tagName==='source'))set(source,'srcset',m.widths.map(w=>prefix+'media/'+next+'-'+w+'.webp '+w+'w').join(', '));
 }
 function walk(n,inside=false,copy=false,blocked=false,scope=''){
  if(!n.tagName){for(const node of n.childNodes||[])walk(node,inside,copy,blocked,scope);return}
  const t=n.tagName;inside=inside||t==='main';
  if(t==='section'&&attr(n,'id'))scope=attr(n,'id');
  const href=attr(n,'href')||'';
  if(t==='a'&&(href==='tel:+82515550092'||href.toLowerCase()==='mailto:'+email)){
   const key=href.startsWith('tel:')?'phone':'email';set(n,'data-office-contact',key);
   if(active(key))set(n,'href',key==='email'?'mailto:'+active(key):phoneHref(active(key)));
  }
  if(inside&&!blocked&&attr(n,'data-video')){
   const value=attr(n,'data-video'),id=field('video',value,group+' · YouTube 영상',scope);set(n,'data-office-video',id);
   if(/^[\w-]{11}$/.test(active(id)))set(n,'data-video',active(id));
  }
  blocked=blocked||skipTags.has(t)||n.attrs.some(a=>/^data-(price-key|fee-min|optional-fee|live-posts|estimate|feed-status)/.test(a.name))||attr(n,'aria-hidden')==='true';
  if(inside&&!blocked&&t==='picture'){
   const img=n.childNodes.find(x=>x.tagName==='img'),key=img&&attr(img,'src')?.match(/(?:^|\/)media\/([a-z\d-]+)\.jpg$/)?.[1];
   if(key&&photoChoices[key]){
    const id=field('photo',key,group+' · 사진 · '+photoChoices[key].alt[locale],scope);
    set(n,'data-office-photo',id);set(n,'data-office-original-photo',key);photo(n,img,key,id);
   }
  }
  if(inside&&!blocked&&t==='a'&&safeLink(href)){
   const id=field('link',href,group+' · 링크 · '+(textOf(n).trim().slice(0,46)||href.slice(0,46)),scope);
   set(n,'data-office-link',id);if(safeLink(active(id)))set(n,'href',active(id));
  }
  copy=copy||textTags.has(t);if(inside&&!blocked&&/^h[12]$/.test(t))group=textOf(n).trim().slice(0,75)||group;
  const markers=[];
  for(const [i,node] of (n.childNodes||[]).entries()){
   if(node.nodeName==='#text'){
    const val=node.value.trim();let key='';
    if(!blocked&&[phone,'+82 51 555 0092',email].includes(val)){key=val===email?'email':'phone';set(n,'data-office-contact-text-'+i,val)}
    else if(inside&&copy&&!blocked&&val.length>=2&&val.length<=4500&&/[\p{L}]/u.test(val)&&!/^([₩\d,. ]+원?|[\d,.]+만원)$/.test(val)){
     key=field('text',val,group+' · '+val.slice(0,65),scope);
    }
    if(key){markers.push(i+':'+key);if(active(key))node.value=node.value.replace(val,()=>active(key))}
   }else walk(node,inside,copy,blocked,scope);
  }
  if(markers.length)set(n,'data-office-text',markers.join(' '));
  if(n.content)walk(n.content,inside,copy,blocked,scope);
 }
 walk(tree);
 const head=tree.childNodes.find(x=>x.tagName==='html').childNodes.find(x=>x.tagName==='head'),seo={};
 for(const [selector,label] of [['title','검색 제목'],['description','검색 설명']]){
  const titleNode=head.childNodes.find(n=>n.tagName==='title'),meta=head.childNodes.filter(n=>n.tagName==='meta'&&(attr(n,'name')===selector||attr(n,'property')==='og:'+selector));
  const value=selector==='title'?textOf(titleNode):attr(meta[0],'content');if(!value)continue;
  const id=field('text',value,label,'metadata');
  if(active(id))seo[selector]=active(id);
  if(selector==='title'){set(titleNode,'data-office-meta',id);if(active(id))titleNode.childNodes[0].value=active(id)}
  for(const node of meta){set(node,'data-office-meta',id);if(active(id))set(node,'content',active(id))}
 }
 if(active('phone')||active('email')||seo.title||seo.description)for(const node of head.childNodes.filter(n=>attr(n,'type')==='application/ld+json')){
  const data=JSON.parse(textOf(node)),graph=data['@graph']||[];
  for(const item of graph){
   if(item['@type']==='WebPage'){if(seo.title)item.name=seo.title;if(seo.description)item.description=seo.description;}
   for(const contact of [item,...(item.contactPoint||[])]){
    if(contact.telephone&&active('phone'))contact.telephone=phoneHref(active('phone')).slice(4);
    if(contact.email===email&&active('email'))contact.email=active('email');
   }
  }
  node.childNodes[0].value=json(data);
 }
 const config={page,prefix,photos:photoChoices,defaults};
 const out=serialize(tree).replace('</body>',()=>'<script type="application/json" id="office-page">'+json(config)+'</script></body>');
 return {html:out,catalog:{key:page,title:(locale?'EN · ':'국문 · ')+title,url:prefix?'en/'+c.slug+'.html':c.slug+'.html',fields}};
}
function phoneHref(value){const d=value.replace(/\D/g,'');return 'tel:+'+(value.trim().startsWith('+')?d:d.startsWith('0')?'82'+d.slice(1):d)}
