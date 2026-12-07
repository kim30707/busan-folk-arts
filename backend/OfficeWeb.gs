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
// The owner may open the website from the bound sheet without email delivery.
// This single-use handoff is also bound to the current password verifier.
function officePairUrl_() {
  const owner=owner_(),token=officeToken_();
  CacheService.getScriptCache().put(officeKey_('pair',token),owner,600);
  return OFFICE_WEB_+'#connect='+token;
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
function webLogin_(d) {
  return lock_(()=>{
    const props=PropertiesService.getScriptProperties(), cache=CacheService.getScriptCache();
    const pairKey=officeCredentialKey_('pair',d.pair),deviceKey=officeCredentialKey_('device',d.device);
    const pairOwner=pairKey && cache.get(pairKey);
    const saved=deviceKey && JSON.parse(props.getProperty(deviceKey) || 'null');
    const known=pairOwner || (saved && saved.expires>Date.now() && saved.owner);
    checkOfficePassword_(d.password,known ? 'office-password-attempts' : 'office-new-device-attempts');
    const owner=officeOwnerEmail_();
    if(known===owner){
      if(pairOwner)cache.remove(pairKey);
      return webSession_(owner,!!pairOwner && d.remember===true);
    }
    const now=Date.now();
    let mail=JSON.parse(props.getProperty('office-web-code-mail')||'null');
    if(!mail || mail.until<=now)mail={last:0,count:0,until:now+3600000};
    if(now-mail.last<60000 || mail.count>=6)throw new Error('OFFICE_MAIL_WAIT');
    const challenge=officeToken_(),code=partnerCodeValue_();
    MailApp.sendEmail({to:owner,subject:'부산민속예술보존협회 홈페이지 관리자 확인 코드',
      body:'관리자 로그인 확인 코드 '+code+'\n\n10분 안에 협회 홈페이지 관리자 화면에 입력하세요. 본인이 요청하지 않았다면 이 메일을 무시하세요.',name:'부산민속예술보존협회 홈페이지'});
    cache.put(officeKey_('mail',challenge),JSON.stringify({owner:owner,hash:officeKey_('code:'+challenge,code),tries:0,until:now+600000,remember:d.remember===true}),600);
    mail.count++;mail.last=now;props.setProperty('office-web-code-mail',JSON.stringify(mail));
    return {ok:true,challenge:challenge};
  });
}
function webVerify_(d) {
  return lock_(()=>{
    const cache=CacheService.getScriptCache(),key=officeCredentialKey_('mail',d.challenge);
    const pending=key && JSON.parse(cache.get(key)||'null');
    if(!pending || pending.until<=Date.now())throw new Error('CODE_EXPIRED');
    if(typeof d.code!=='string' || !/^\d{8}$/.test(d.code) || officeKey_('code:'+d.challenge,d.code)!==pending.hash){
      if(++pending.tries>=5){cache.remove(key);throw new Error('CODE_EXPIRED');}
      cache.put(key,JSON.stringify(pending),Math.max(1,Math.ceil((pending.until-Date.now())/1000)));
      throw new Error('CODE_INVALID');
    }
    cache.remove(key);
    if(pending.owner!==officeOwnerEmail_())throw new Error('OFFICE_EXPIRED');
    return webSession_(pending.owner,pending.remember);
  });
}
function requireWebOffice_(token) {
  const key=officeCredentialKey_('web',token),owner=key && CacheService.getScriptCache().get(key);
  if(!owner || owner!==officeOwnerEmail_())throw new Error('OFFICE_EXPIRED');
}
function webOffice_(d) {
  if(d.action==='office-web-login')return webLogin_(d);
  if(d.action==='office-web-verify')return webVerify_(d);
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
    adminPartnerFile:officePartnerFile_,adminContent:officeContent_};
  if(!Object.prototype.hasOwnProperty.call(handlers,d.operation))throw new Error('INVALID');
  return {ok:true,result:handlers[d.operation](d.data||{})};
}
