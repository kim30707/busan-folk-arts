import assert from 'node:assert/strict';
import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const read = name => readFileSync(new URL('../backend/' + name, import.meta.url), 'utf8');
const sources = ['Code.gs','OfficeAuth.gs','OfficeWeb.gs','OfficeContent.gs','Calendar.gs','Partners.gs'].map(read).join('\n');

function fixture(seed={}) {
  const key = randomBytes(32).toString('hex'), password = randomUUID();
  const mac = (value, secret) => createHmac('sha256',secret).update(value).digest();
  const config = {key, verifier:mac('office-password-v1|' + password,key).toString('hex')};
  const stored = new Map(), cached = new Map(), mail=[];
  let owner='owner@example.test', now=Date.now(), active=owner, sheetReads=0;
  class Clock extends Date { static now() { return now; } }
  const tables=new Map(Object.entries(seed));
  function sheet(name){
    if(!tables.has(name))tables.set(name,[[]]);const data=tables.get(name);
    return {getLastRow:()=>data.length,setFrozenRows(){},getRange(row,col,height,width){
      return {setNumberFormat(){return this;},getDisplayValues:()=>Array.from({length:height},(_,i)=>Array.from({length:width},(_,j)=>String(data[row+i-1]?.[col+j-1]??''))),
        setValues(values){for(const [i,cells] of values.entries()){const line=data[row+i-1]??=[];cells.forEach((v,j)=>line[col+j-1]=v);}return this;}};
    }};
  }
  const workbook = {getOwner:()=>({getEmail:()=>owner}),getId:()=>'book',insertSheet:sheet,
    getSheetByName:name=>{sheetReads++;return sheet(name);}};
  const cache = {put:(k,v,ttl)=>cached.set(k,{v,until:now+ttl*1000}),remove:k=>cached.delete(k),
    get:k=>{const entry=cached.get(k);return entry && entry.until>now ? entry.v : null;}};
  const props = {getProperty:k=>stored.get(k),getProperties:()=>Object.fromEntries(stored),setProperty:(k,v)=>stored.set(k,v),deleteProperty:k=>stored.delete(k)};
  const html = {setTitle(){return this;},addMetaTag(){return this;}};
  const template = {evaluate:()=>html};
  const ctx = vm.createContext({
    Date:Clock, officePasswordConfig_:()=>config, spreadsheetId_:()=>'book',
    Utilities:{getUuid:randomUUID, DigestAlgorithm:{SHA_256:'sha256'}, Charset:{UTF_8:'utf8'},
      computeDigest:(alg,v)=>Array.from(createHash(alg).update(v).digest()),formatDate:()=>'2026-01-02',
      computeHmacSha256Signature:(v,k)=>Array.from(mac(v,k))},
    Session:{getActiveUser:()=>({getEmail:()=>active}),getEffectiveUser:()=>({getEmail:()=>owner})},
    SpreadsheetApp:{openById:()=>workbook,getActiveSpreadsheet:()=>workbook,flush(){}},
    MailApp:{sendEmail:msg=>mail.push(msg)},
    CacheService:{getScriptCache:()=>cache},PropertiesService:{getScriptProperties:()=>props},
    LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
    HtmlService:{createTemplateFromFile:()=>template,createHtmlOutputFromFile:()=>({getContent:()=>''})},
    ContentService:{MimeType:{JSON:'json'},createTextOutput:contents=>({setMimeType:()=>JSON.parse(contents)})},
  });
  vm.runInContext(sources,ctx);
  return {ctx,password,template,mail,reads:()=>sheetReads,signIn:()=>ctx.adminSignIn(password,''),
    entry:()=>new URLSearchParams(new URL(ctx.officePairUrl_()).hash.slice(1)).get('access'),
    transfer:email=>{owner=email;},rotateLink:()=>props.setProperty('office-entry-generation',randomUUID()),
    post:data=>ctx.doPost({postData:{contents:JSON.stringify(data)}}),
    advance:ms=>{now+=ms;},switchUser:email=>{active=email;}};
}

test('the initial owner page reads no private sheet rows and carries no calendar ticket',()=>{
  const f=fixture(); f.ctx.doGet({parameter:{view:'admin',date:'2026-05-04'}});
  assert.equal(f.reads(),0);assert.equal(f.template.initialDay,'2026-05-04');
  assert.equal(f.template.sheetChallenge,'');assert.equal(f.template.initialCalendar,undefined);
  const html=read('Admin.html');
  assert.match(html,/id="officePassword" type="password"/);assert.match(html,/id="officeDashboard" hidden/);
  new vm.Script(html.split('<script>').at(-1).split('</script>')[0]);
});

test('every private command requires both the sheet owner and a live office session',()=>{
  const f=fixture();
  for(const name of ['adminLoad','adminInquiry','adminPrice','adminPost','adminPartner','adminSchedule','adminContent','adminPartnerRate','adminPartnerFile','enableManagement']){
    assert.throws(()=>f.ctx[name]('',{}),/OFFICE_EXPIRED/);
  }
  assert.equal(f.reads(),0);assert.throws(()=>f.ctx.adminSignIn('incorrect',''),/OFFICE_PASSWORD/);
  const {session,ticket}=f.signIn();assert.ok(session);assert.equal(ticket,undefined);
  assert.equal(f.ctx.adminLoad(session).calendar.today,'2026-01-02');
  f.switchUser('other@example.test');
  assert.throws(()=>f.signIn(),/Google 계정/);assert.throws(()=>f.ctx.adminLoad(session),/Google 계정/);
  f.switchUser('owner@example.test');f.advance(1800001);assert.throws(()=>f.ctx.adminLoad(session),/OFFICE_EXPIRED/);
});

test('a fresh browser opens the private link with just the password; the public page cannot open a session',()=>{
  const f=fixture(),entry=f.entry(),login={action:'office-web-login',password:f.password,remember:true};
  assert.match(entry,/^[a-f0-9]{64}$/);assert.equal(f.entry(),entry);
  for(const candidate of ['',randomBytes(32).toString('hex')]){
    assert.equal(f.post({...login,entry:candidate}).code,'OFFICE_LINK_REQUIRED');
  }
  assert.equal(f.post({...login,entry,password:'incorrect'}).code,'OFFICE_PASSWORD');
  const send=(session,operation)=>f.post({action:'office-web-command',session,operation});
  for(const op of ['adminLoad','adminPrice','adminPost','adminSchedule','adminPartner','adminInquiry','adminContent','adminPartnerRate','adminPartnerFile']){
    assert.equal(send(entry,op).code,'OFFICE_EXPIRED');
  }
  assert.equal(f.reads(),0);
  const auth=f.post({...login,entry});assert.ok(auth.session);assert.ok(auth.device);assert.equal(auth.challenge,undefined);
  assert.equal(send(auth.session,'adminLoad').ok,true);
  assert.equal(f.post({action:'office-web-logout',session:auth.session}).ok,true);
  assert.equal(send(auth.session,'adminLoad').code,'OFFICE_EXPIRED');
  const next=f.post({...login,device:auth.device});assert.ok(next.session);assert.equal(next.device,undefined);
  assert.equal(f.post({action:'office-web-logout',session:next.session,forget:auth.device}).ok,true);
  assert.equal(f.post({...login,device:auth.device}).code,'OFFICE_LINK_REQUIRED');
  assert.ok(f.post({...login,entry,remember:false}).session);
  assert.equal(f.post({action:'office-web-verify',challenge:entry,code:'00000000'}).code,'OFFICE_EXPIRED');
  assert.equal(f.mail.length,0);
  assert.doesNotMatch(read('Admin.html')+read('OfficePanel.html'),/officeCode|codeStep|one-time-code|office-web-verify/);
});

test('only the sheet owner can obtain the office link, and rotated links and former-owner sessions expire',()=>{
  const f=fixture(),entry=f.entry(),login={action:'office-web-login',password:f.password,entry};
  f.switchUser('other@example.test');assert.throws(()=>f.entry(),/Google 계정/);
  const auth=f.post(login);assert.ok(auth.session);assert.equal(auth.device,undefined);
  f.rotateLink();assert.equal(f.post(login).code,'OFFICE_LINK_REQUIRED');
  f.switchUser('owner@example.test');const current=f.entry();assert.notEqual(current,entry);
  const next=f.post({...login,entry:current,remember:true});assert.ok(next.session);
  f.transfer('new-owner@example.test');
  assert.equal(f.post({...login,entry:current,device:next.device}).code,'OFFICE_LINK_REQUIRED');
  assert.equal(f.post({action:'office-web-command',session:next.session,operation:'adminLoad'}).code,'OFFICE_EXPIRED');
  f.switchUser('new-owner@example.test');
  const replacement=f.post({...login,entry:f.entry()});
  assert.ok(replacement.session);f.advance(1800001);
  assert.equal(f.post({action:'office-web-command',session:replacement.session,operation:'adminLoad'}).code,'OFFICE_EXPIRED');
  assert.equal(f.mail.length,0);
});

test('a previously issued single-use handoff still requires the password and cannot be reused',()=>{
  const f=fixture(),pair=f.ctx.officeToken_();
  f.ctx.CacheService.getScriptCache().put(f.ctx.officeKey_('pair',pair),'owner@example.test',600);
  const login={action:'office-web-login',pair,password:f.password};
  assert.equal(f.post({...login,password:'wrong'}).code,'OFFICE_PASSWORD');
  assert.ok(f.post(login).session);assert.equal(f.post(login).code,'OFFICE_LINK_REQUIRED');
  assert.equal(f.mail.length,0);
});

test('a website editor can change a fee and page copy, and the public feed reads the saved values',()=>{
  const f=fixture({'공연요금':[[],['yaryu','동래야류','20000','2400000','조건','Terms','first']]});
  const auth=f.post({action:'office-web-login',entry:f.entry(),password:f.password});
  const command=(operation,data)=>f.post({action:'office-web-command',session:auth.session,operation,data});
  const price={key:'yaryu',version:'first',admission:'12000',invitation:'1800000',note:'변경한 조건',noteEn:'Updated'};
  assert.equal(command('adminPrice',price).ok,true);assert.equal(command('adminPrice',price).code,'CONFLICT');
  const item={page:'ko.index',field:'1234abcd1234abcd',kind:'text',value:'새 공연 안내',version:''};
  assert.equal(command('adminContent',item).ok,true);assert.equal(command('adminContent',item).code,'CONFLICT');
  const live=f.ctx.doGet({parameter:{page:'ko.index'}});assert.equal(live.prices[0].admission,'12000');assert.equal(live.prices[0].invitation,'1800000');
  assert.equal(live.content[0].value,item.value);assert.equal(live.inquiries,undefined);
  assert.equal(f.ctx.doGet({parameter:{page:'en.index'}}).content.length,0);
  assert.equal(command('adminContent',{...item,value:'',version:live.content[0].version}).ok,true);
});

test('incorrect attempts expire together and a successful login starts a fresh session',()=>{
  const f=fixture();
  for(let i=0;i<4;i++)assert.throws(()=>f.ctx.adminSignIn('incorrect',''),/OFFICE_PASSWORD/);
  assert.throws(()=>f.ctx.adminSignIn('incorrect',''),/OFFICE_WAIT/);
  assert.throws(()=>f.signIn(),/OFFICE_WAIT/);
  f.advance(600001);assert.ok(f.signIn().session);
});

test('a bound-sheet fallback requires a password and issues only a rotating calendar ticket',()=>{
  const f=fixture(), challenge=f.ctx.sheetLoginChallenge_();
  const login={action:'office-calendar-login',challenge,password:f.password};
  assert.equal(f.post({...login,challenge:''}).code,'SESSION_EXPIRED');
  assert.equal(f.post({...login,password:'incorrect'}).code,'OFFICE_PASSWORD');
  const result=f.post(login);assert.equal(result.ok,true);assert.ok(result.ticket);
  assert.deepEqual(Object.keys(result).sort(),['calendar','counts','ok','ticket']);
  assert.equal(f.post(login).code,'SESSION_EXPIRED');
  assert.throws(()=>f.ctx.adminLoad(result.ticket),/OFFICE_EXPIRED/);
  const next=f.post({action:'calendar-state',ticket:result.ticket});assert.equal(next.ok,true);
  assert.equal(f.post({action:'calendar-state',ticket:result.ticket}).code,'SESSION_EXPIRED');
  f.advance(900001);assert.equal(f.post({action:'calendar-state',ticket:next.ticket}).code,'SESSION_EXPIRED');
  const late=f.ctx.sheetLoginChallenge_();f.advance(900001);
  assert.equal(f.post({...login,challenge:late}).code,'SESSION_EXPIRED');
});
