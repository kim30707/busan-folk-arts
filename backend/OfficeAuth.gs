// The private deployment's Runtime.gs supplies the HMAC key and password verifier.
const OFFICE_SESSION_SECONDS_ = 1800;
const OFFICE_SHEET_SECONDS_ = 900;

function officeToken_() {
  return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g,'');
}
function officeKey_(purpose,token) {
  return 'office-v1:' + purpose + ':' + digest_(officePasswordConfig_().verifier + '|' + token);
}
function officeSignature_(message,key) {
  return Utilities.computeHmacSha256Signature(message,key,Utilities.Charset.UTF_8)
    .map(n => ('0'+((n+256)%256).toString(16)).slice(-2)).join('');
}
function sameOfficeDigest_(a,b) {
  if (typeof a!=='string' || typeof b!=='string' || a.length!==64 || b.length!==64) return false;
  let mismatch=0;
  for(let i=0;i<64;i++) mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return mismatch===0;
}
function checkOfficePassword_(password) {
  // Callers hold the script lock and have already established office access.
  const properties = PropertiesService.getScriptProperties();
  const attemptKey = 'office-password-attempts';
  let attempts = JSON.parse(properties.getProperty(attemptKey) || 'null');
  if (!attempts || attempts.until <= Date.now()) attempts = {count:0, until:Date.now()+600000};
  if (attempts.count >= 5) throw new Error('OFFICE_WAIT');
  const config = officePasswordConfig_();
  if (!/^[a-f0-9]{64}$/.test(config.key) || !/^[a-f0-9]{64}$/.test(config.verifier)) throw new Error('OFFICE_CONFIG');
  const candidate = typeof password === 'string' && password.length <= 128 ? password : '';
  if (!candidate || !sameOfficeDigest_(officeSignature_('office-password-v1|' + candidate,config.key),config.verifier)) {
    attempts.count++;
    properties.setProperty(attemptKey,JSON.stringify(attempts));
    throw new Error(attempts.count >= 5 ? 'OFFICE_WAIT' : 'OFFICE_PASSWORD');
  }
  properties.deleteProperty(attemptKey);
}
function requireOfficeSession_(session) {
  const owner = owner_();
  if (typeof session !== 'string' || !/^[a-f0-9]{64}$/.test(session) ||
      CacheService.getScriptCache().get(officeKey_('session',session)) !== owner) throw new Error('OFFICE_EXPIRED');
}
function sheetLoginChallenge_() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (!active || active.getId() !== spreadsheetId_()) return '';
  const challenge = officeToken_();
  CacheService.getScriptCache().put(officeKey_('sheet-login',challenge),'1',OFFICE_SHEET_SECONDS_);
  return challenge;
}
function validSheetChallenge_(challenge) {
  return typeof challenge === 'string' && /^[a-f0-9]{64}$/.test(challenge) &&
    CacheService.getScriptCache().get(officeKey_('sheet-login',challenge)) === '1';
}
function openSheetCalendar_(challenge) {
  CacheService.getScriptCache().remove(officeKey_('sheet-login',challenge));
  let calendar;
  const counts = {};
  try {
    calendar = adminCalendar_();
    const sheet = sheet_('공연문의'), n = sheet.getLastRow()-1;
    if (n>0) for (const row of sheet.getRange(2,6,n,1).getDisplayValues()) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(row[0])) counts[row[0]] = (counts[row[0]] || 0)+1;
    }
  } catch (error) { calendar = {error:true}; }
  return {ok:true, calendar:calendar, counts:counts, ticket:newCalendarTicket_(Date.now()+OFFICE_SHEET_SECONDS_*1000)};
}
function unlockSheetCalendar_(request) {
  if (!validSheetChallenge_(request.challenge)) throw new Error('SESSION_EXPIRED');
  return lock_(() => {
    if (!validSheetChallenge_(request.challenge)) throw new Error('SESSION_EXPIRED');
    checkOfficePassword_(request.password);
    return openSheetCalendar_(request.challenge);
  });
}
function adminSignIn(password,challenge) {
  const owner = owner_();
  return lock_(() => {
    checkOfficePassword_(password);
    const session = officeToken_();
    const result = validSheetChallenge_(challenge) ? openSheetCalendar_(challenge) : {ok:true};
    CacheService.getScriptCache().put(officeKey_('session',session),owner,OFFICE_SESSION_SECONDS_);
    result.session = session;
    return result;
  });
}
