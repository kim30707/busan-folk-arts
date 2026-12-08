const OFFICE_WEB_ = 'https://kim30707.github.io/busan-folk-arts/admin.html';
const OFFICE_TOKEN_ = /^[a-f0-9]{64}$/;
const OFFICE_DAY_ = 86400000;

function officeOwnerEmail_() {
  const owner = SpreadsheetApp.openById(spreadsheetId_()).getOwner();
  const email = owner && owner.getEmail();
  if (!email) throw new Error('OFFICE_CONFIG');
  return email.toLowerCase();
}
function officeCredentialKey_(kind,token) {
  return typeof token === 'string' && OFFICE_TOKEN_.test(token) ? officeKey_(kind,token) : '';
}
// The office entry link changes when the sheet owner, password verifier or link generation changes.
function officeEntryToken_(owner) {
  const config=officePasswordConfig_();
  const generation=PropertiesService.getScriptProperties().getProperty('office-entry-generation') || '1';
  return officeSignature_(JSON.stringify(['office-entry-v1',owner,config.verifier,generation]),config.key);
}
function officePairUrl_() {
  return OFFICE_WEB_+'#access='+officeEntryToken_(owner_());
}
function webSession_(owner,remember) {
  const token=officeToken_(),cache=CacheService.getScriptCache();
  cache.put(officeKey_('web',token),owner,OFFICE_SESSION_SECONDS_);
  const result={ok:true,session:token,expires:Date.now()+OFFICE_SESSION_SECONDS_*1000};
  if (remember) {
    const props=PropertiesService.getScriptProperties(), all=props.getProperties();
    const devices=Object.keys(all).filter(k=>k.indexOf('office-v1:device:')===0);
    for(const key of devices) if(JSON.parse(all[key]).expires<=Date.now()) props.deleteProperty(key);
    const live=devices.filter(k=>JSON.parse(all[k]).expires>Date.now()).sort((a,b)=>JSON.parse(all[a]).expires-JSON.parse(all[b]).expires);
    while(live.length>=20) props.deleteProperty(live.shift());
    result.device=officeToken_();
    props.setProperty(officeKey_('device',result.device),JSON.stringify({owner:owner,expires:Date.now()+30*OFFICE_DAY_}));
  }
  return result;
}
// The association chose (December 2026) to open the administrator address with the office password alone.
// The office link from the sheet menu still works but is no longer required; five wrong passwords pause every sign-in for ten minutes.
function webLogin_(d) {
  return lock_(()=>{
    const props=PropertiesService.getScriptProperties(), cache=CacheService.getScriptCache();
    const owner=officeOwnerEmail_();
    const pairKey=officeCredentialKey_('pair',d.pair),deviceKey=officeCredentialKey_('device',d.device);
    const pairOwner=pairKey && cache.get(pairKey);
    const saved=deviceKey && JSON.parse(props.getProperty(deviceKey) || 'null');
    const remembered=saved && saved.owner===owner && saved.expires>Date.now();
    checkOfficePassword_(d.password);
    if(pairOwner)cache.remove(pairKey);
    return webSession_(owner,!remembered && d.remember===true);
  });
}
function requireWebOffice_(token) {
  const key=officeCredentialKey_('web',token),owner=key && CacheService.getScriptCache().get(key);
  if(!owner || owner!==officeOwnerEmail_())throw new Error('OFFICE_EXPIRED');
}
function webOffice_(d) {
  if(d.action==='office-web-login')return webLogin_(d);
  requireWebOffice_(d.session);
  if(d.action==='office-web-logout'){
    CacheService.getScriptCache().remove(officeKey_('web',d.session));
    const device=officeCredentialKey_('device',d.forget);
    if(device)PropertiesService.getScriptProperties().deleteProperty(device);
    return {ok:true};
  }
  if(d.action!=='office-web-command')throw new Error('INVALID');
  const handlers={adminLoad:officeLoad_,adminPrice:officePrice_,adminPost:officePost_,adminInquiry:officeInquiry_,
    adminSchedule:officeSchedule_,adminPartner:officePartner_,adminPartnerRate:officePartnerRate_,
    adminPartnerFile:officePartnerFile_,adminContent:officeContent_,adminStageGroup:officeStageGroup_,adminStageShow:officeStageShow_,
    adminStageBookings:officeStageBookings_,adminStageBooking:officeStageBooking_,adminPoster:officePoster_,
    adminBoard:officeBoard_,adminBoardCheck:officeBoardCheck_,adminBoardPromo:officeBoardPromo_};
  if(!Object.prototype.hasOwnProperty.call(handlers,d.operation))throw new Error('INVALID');
  return {ok:true,result:handlers[d.operation](d.data||{})};
}
