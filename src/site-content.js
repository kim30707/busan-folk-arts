'use strict';
(() => {
 const node=document.getElementById('office-page');if(!node)return;
 const cfg=JSON.parse(node.textContent),base=new WeakMap();
 function original(node,key,current){
  if(!base.has(node))base.set(node,Object.hasOwn(cfg.defaults,key)?cfg.defaults[key]:current);return base.get(node);
 }
 function apply(rows){
  if(!Array.isArray(rows))return;
  const values=new Map(rows.filter(r=>r.page===cfg.page||r.page==='global').map(r=>[r.field,r.value]));
  function scan(root){
   for(const n of root.querySelectorAll('[data-office-text]'))for(const mark of n.dataset.officeText.split(' ')){
    const [index,key]=mark.split(':'),txt=n.childNodes[Number(index)];if(txt?.nodeType!==3)continue;
    if(!values.has(key)&&!base.has(txt)&&!Object.hasOwn(cfg.defaults,key)&&!n.hasAttribute('data-office-contact-text-'+index))continue;
    const prev=txt.nodeValue.trim(),baseline=original(txt,key,n.getAttribute('data-office-contact-text-'+index)||prev),v=values.get(key)||baseline;
    if(v!==prev)txt.nodeValue=txt.nodeValue.replace(prev,()=>v);
   }
   for(const n of root.querySelectorAll('[data-office-meta],[data-office-link],[data-office-video],[data-office-contact]')){
    const d=n.dataset,key=d.officeMeta||d.officeLink||d.officeVideo||d.officeContact;
    const prop=d.officeMeta?(n.tagName==='TITLE'?'textContent':'content'):d.officeVideo?'video':'href';
    const old=prop==='video'?d.video:prop==='textContent'?n.textContent:n.getAttribute(prop);
    const baseline=original(n,key,old),v=values.get(key);
    if(d.officeContact){
     const href=v?key==='email'?'mailto:'+v:'tel:+'+(v.startsWith('+')?v.replace(/\D/g,''):v.replace(/\D/g,'').replace(/^0/,'82')):
      key==='email'?'mailto:92@pusanminsok.or.kr':'tel:+82515550092';
     n.setAttribute('href',href);
    }else if(d.officeLink){const url=v||baseline;if(/^https:\/\/[^\s<>"'\\]+$/i.test(url))n.setAttribute('href',url)}
    else if(d.officeVideo){const id=v||baseline;if(/^[\w-]{11}$/.test(id))n.dataset.video=id}
    else if(prop==='textContent')n.textContent=v||baseline;else n.setAttribute(prop,v||baseline);
   }
   for(const n of root.querySelectorAll('[data-office-photo]')){
    const key=values.get(n.dataset.officePhoto)||n.dataset.officeOriginalPhoto,m=Object.hasOwn(cfg.photos,key)&&cfg.photos[key],img=n.querySelector('img');if(!m||!img)continue;
    const path=cfg.prefix+'media/'+key;if(img.getAttribute('src')===path+'.jpg')continue;
    for(const source of n.querySelectorAll('source'))source.srcset=m.widths.map(w=>path+'-'+w+'.webp '+w+'w').join(', ');
    img.src=path+'.jpg';img.width=m.width;img.height=m.height;if(img.alt)img.alt=m.alt[document.documentElement.lang==='en'?1:0];
   }
   for(const template of root.querySelectorAll('template'))scan(template.content);
  }
  scan(document);
 }
 document.addEventListener('association-content',event=>apply(event.detail));
})();
