const SITE_EDIT_SHEET_='홈페이지 콘텐츠';
// Every page the office editor lists (dist/office-catalog.json) must be named here, or its edits are refused.
const SITE_EDIT_PAGES_=/^(ko|en)\.(index|yaryu|hakchum|jisinbalgi|gomu|hallyangchum|schools|experiences|outreach|festivals|venues|international|groups|about|traditions|programs|fees|news|routes|privacy|films|partners|theater|rental|visit|inquire)$/;
function siteContent_(page) {
  const sh=sheet_(SITE_EDIT_SHEET_);
  if(!sh)return [];
  return rows_(sh,5).filter(r=>r[0] && (!page || r[0]===page || r[0]==='global')).map(r=>({page:r[0],field:r[1],kind:r[2],value:r[3],version:r[4]}));
}
function officeContent_(d) {
  const page=clean_(d.page,50),field=clean_(d.field,30),kind=clean_(d.kind,12),value=clean_(d.value,4500);
  const global=(field==='phone' && kind==='phone') || (field==='email' && kind==='email');
  if(page==='global' ? !global : !SITE_EDIT_PAGES_.test(page) || !/^[a-f0-9]{16}$/.test(field) || !['text','photo','video','link'].includes(kind))throw Error('INVALID');
  if(value){
    if(kind==='photo' && !['fan-close','fan','fan-above','mask','mask-play','mask-yard','crane','crane-above','crane-line','village','village-drums','village-yard','drum','drum-yard','hall','musicians'].includes(value))throw Error('INVALID');
    if(kind==='video' && !/^[a-zA-Z0-9_-]{11}$/.test(value))throw Error('INVALID');
    if(kind==='link' && !/^https:\/\/[^\s<>"'\\]+$/i.test(value))throw Error('INVALID_LINK');
    if(kind==='phone' && (!/^[+\d() -]+$/.test(value)||!/^\d{7,16}$/.test(value.replace(/\D/g,''))))throw Error('INVALID');
    if(kind==='email' && !/^[^\s@<>?&]+@[^\s@<>?&]+\.[^\s@<>?&]+$/.test(value))throw Error('INVALID');
  }
  return lock_(()=>{
    let sh=sheet_(SITE_EDIT_SHEET_);
    if(!sh){
      sh=SpreadsheetApp.openById(spreadsheetId_()).insertSheet(SITE_EDIT_SHEET_);
      sh.getRange(1,1,1,5).setValues([['페이지','항목','형식','공개 값','수정 시각']]);sh.setFrozenRows(1);
    }
    const rows=rows_(sh,5),i=rows.findIndex(r=>r[0]===page && r[1]===field);
    if((i<0?'':rows[i][4])!==d.version)throw Error('CONFLICT');
    store_(sh.getRange(i<0?sh.getLastRow()+1:i+2,1,1,5),[page,field,kind,value,now_()]);
    return true;
  });
}
function officeTrade_(){
  const rates=sheet_(PARTNER_RATES_),files=sheet_(PARTNER_FILES_);
  return {rates:rates?rows_(rates,7).filter(r=>r[0]).map(r=>({key:r[0],name:r[1],admission:r[2],invitation:r[3],note:r[4],noteEn:r[5],version:r[6]})):[],
    files:files?rows_(files,8).map((r,i)=>({row:i+2,order:r[0],title:r[1],titleEn:r[2],about:r[3],aboutEn:r[4],kind:r[5],url:r[6],active:r[7],version:digest_(JSON.stringify(r))})).filter(r=>r.title):[]};
}
function officePartnerRate_(d) {
  return lock_(()=>{
    ensurePartnerSheets_();
    const sh=sheet_(PARTNER_RATES_),rows=rows_(sh,7),i=rows.findIndex(r=>r[0]===d.key);
    if(i<0||rows[i][6]!==d.version)throw Error('CONFLICT');
    const amounts=[d.admission,d.invitation].map(v=>{
      if(typeof v!=='string'||!/^\d{0,10}$/.test(v))throw Error('INVALID_AMOUNT');
      return v===''?'':String(Number(v));
    });
    store_(sh.getRange(i+2,3,1,5),[...amounts,clean_(d.note,300),clean_(d.noteEn,350),now_()]);
    return true;
  });
}
function officePartnerFile_(d) {
  const title=clean_(d.title,150),url=clean_(d.url,1500),order=clean_(d.order,5);
  if(!title || !/^\d{0,5}$/.test(order) || !['사용','중지'].includes(d.active))throw Error('INVALID');
  if(!/^https:\/\/[^\s<>"'\\]+$/i.test(url))throw Error('INVALID_LINK');
  return lock_(()=>{
    ensurePartnerSheets_();
    const sh=sheet_(PARTNER_FILES_),rows=rows_(sh,8);
    const index=d.row===0 ? -1 : d.row-2;
    if(!Number.isInteger(d.row)||d.row!==0&&(index<0||!rows[index]||digest_(JSON.stringify(rows[index]))!==d.version))throw Error('CONFLICT');
    store_(sh.getRange(index<0?sh.getLastRow()+1:index+2,1,1,8),[order,title,clean_(d.titleEn,180),clean_(d.about,500),clean_(d.aboutEn,600),clean_(d.kind,40),url,d.active]);
    return true;
  });
}
function adminContent(session,d){requireOfficeSession_(session);return officeContent_(d);}
function adminPartnerRate(session,d){requireOfficeSession_(session);return officePartnerRate_(d);}
function adminPartnerFile(session,d){requireOfficeSession_(session);return officePartnerFile_(d);}
