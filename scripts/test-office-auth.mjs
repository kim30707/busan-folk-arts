import assert from 'node:assert/strict';
import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const read = name => readFileSync(new URL('../backend/' + name, import.meta.url), 'utf8');
const sources = ['Code.gs','OfficeAuth.gs','OfficeWeb.gs','OfficeContent.gs','Calendar.gs','Partners.gs','Theater.gs'].map(read).join('\n');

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
    return {getLastRow:()=>data.length,getMaxColumns:()=>26,insertColumnsAfter(){},setFrozenRows(){},getRange(row,col,height,width){
      return {setNumberFormat(){return this;},getDisplayValues:()=>Array.from({length:height},(_,i)=>Array.from({length:width},(_,j)=>String(data[row+i-1]?.[col+j-1]??''))),
        setValues(values){for(const [i,cells] of values.entries()){const line=data[row+i-1]??=[];cells.forEach((v,j)=>line[col+j-1]=v);}return this;}};
    }};
  }
  const workbook = {getOwner:()=>({getEmail:()=>owner}),getId:()=>'book',insertSheet:sheet,
    getSheetByName:name=>{sheetReads++;return sheet(name);}};
  const cache = {put:(k,v,ttl)=>cached.set(k,{v,until:now+ttl*1000}),remove:k=>cached.delete(k),
    putAll:(values,ttl)=>{for(const [k,v] of Object.entries(values))cached.set(k,{v,until:now+ttl*1000});},
    get:k=>{const entry=cached.get(k);return entry && entry.until>now ? entry.v : null;}};
  const props = {getProperty:k=>stored.get(k),getProperties:()=>Object.fromEntries(stored),setProperty:(k,v)=>stored.set(k,v),deleteProperty:k=>stored.delete(k)};
  const html = {setTitle(){return this;},addMetaTag(){return this;}};
  const template = {evaluate:()=>html};
  const ctx = vm.createContext({
    Date:Clock, officePasswordConfig_:()=>config, spreadsheetId_:()=>'book',
    Utilities:{getUuid:randomUUID, DigestAlgorithm:{SHA_256:'sha256'}, Charset:{UTF_8:'utf8'},
      computeDigest:(alg,v)=>Array.from(createHash(alg).update(v).digest()),formatDate:()=>'2026-01-02',
      computeHmacSha256Signature:(v,k)=>Array.from(mac(v,k)),
      base64Decode:v=>Array.from(Buffer.from(v,'base64')).map(b=>b>127?b-256:b)},
    Session:{getActiveUser:()=>({getEmail:()=>active}),getEffectiveUser:()=>({getEmail:()=>owner})},
    SpreadsheetApp:{openById:()=>workbook,getActiveSpreadsheet:()=>workbook,flush(){}},
    MailApp:{sendEmail:msg=>mail.push(msg)},
    ScriptApp:{getProjectTriggers:()=>[],newTrigger:()=>{const chain={timeBased:()=>chain,everyDays:()=>chain,atHour:()=>chain,inTimezone:()=>chain,create:()=>chain};return chain;}},
    CacheService:{getScriptCache:()=>cache},PropertiesService:{getScriptProperties:()=>props},
    LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},
    HtmlService:{createTemplateFromFile:()=>template,createHtmlOutputFromFile:()=>({getContent:()=>''})},
    ContentService:{MimeType:{JSON:'json'},createTextOutput:contents=>({setMimeType:()=>JSON.parse(contents)})},
  });
  vm.runInContext(sources,ctx);
  return {ctx,password,template,mail,tables,reads:()=>sheetReads,signIn:()=>ctx.adminSignIn(password,''),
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
  for(const name of ['adminLoad','adminInquiry','adminPrice','adminPost','adminPartner','adminSchedule','adminContent','adminPartnerRate','adminPartnerFile','enableManagement','adminStageGroup','adminStageShow','adminStageBookings','adminStageBooking','adminPoster']){
    assert.throws(()=>f.ctx[name]('',{}),/OFFICE_EXPIRED/);
  }
  assert.equal(f.reads(),0);assert.throws(()=>f.ctx.adminSignIn('incorrect',''),/OFFICE_PASSWORD/);
  const {session,ticket}=f.signIn();assert.ok(session);assert.equal(ticket,undefined);
  assert.equal(f.ctx.adminLoad(session).calendar.today,'2026-01-02');
  f.switchUser('other@example.test');
  assert.throws(()=>f.signIn(),/Google 계정/);assert.throws(()=>f.ctx.adminLoad(session),/Google 계정/);
  f.switchUser('owner@example.test');f.advance(1800001);assert.throws(()=>f.ctx.adminLoad(session),/OFFICE_EXPIRED/);
});

test('the administrator address opens with the password alone; the public page cannot open a session',()=>{
  const f=fixture(),login={action:'office-web-login',password:f.password,remember:true};
  assert.equal(f.post({...login,password:'incorrect'}).code,'OFFICE_PASSWORD');
  assert.equal(f.post({...login,password:''}).code,'OFFICE_PASSWORD');
  const send=(session,operation)=>f.post({action:'office-web-command',session,operation});
  for(const op of ['adminLoad','adminPrice','adminPost','adminSchedule','adminPartner','adminInquiry','adminContent','adminPartnerRate','adminPartnerFile','adminStageGroup','adminStageShow','adminStageBookings','adminStageBooking','adminPoster']){
    assert.equal(send(randomBytes(32).toString('hex'),op).code,'OFFICE_EXPIRED');
  }
  assert.equal(f.reads(),0);
  const auth=f.post(login);assert.ok(auth.session);assert.ok(auth.device);assert.equal(auth.challenge,undefined);
  assert.equal(send(auth.session,'adminLoad').ok,true);
  assert.equal(f.post({action:'office-web-logout',session:auth.session}).ok,true);
  assert.equal(send(auth.session,'adminLoad').code,'OFFICE_EXPIRED');
  const next=f.post({...login,device:auth.device});assert.ok(next.session);assert.equal(next.device,undefined);
  assert.equal(f.post({action:'office-web-logout',session:next.session,forget:auth.device}).ok,true);
  assert.ok(f.post({...login,device:auth.device,remember:false}).session);
  assert.ok(f.post({...login,entry:f.entry(),remember:false}).session);
  assert.equal(f.post({action:'office-web-verify',challenge:auth.session,code:'00000000'}).code,'OFFICE_EXPIRED');
  assert.equal(f.mail.length,0);
  assert.doesNotMatch(read('Admin.html')+read('OfficePanel.html'),/officeCode|codeStep|one-time-code|office-web-verify/);
});

test('only the sheet owner can obtain the office link, and former-owner sessions expire',()=>{
  const f=fixture(),login={action:'office-web-login',password:f.password};
  f.switchUser('other@example.test');assert.throws(()=>f.entry(),/Google 계정/);
  const auth=f.post({...login,remember:true});assert.ok(auth.session);
  f.transfer('new-owner@example.test');
  assert.equal(f.post({action:'office-web-command',session:auth.session,operation:'adminLoad'}).code,'OFFICE_EXPIRED');
  const replacement=f.post({...login,device:auth.device,remember:true});
  assert.ok(replacement.session);assert.ok(replacement.device,'a former owner\'s device is not remembered for the new owner');
  f.advance(1800001);
  assert.equal(f.post({action:'office-web-command',session:replacement.session,operation:'adminLoad'}).code,'OFFICE_EXPIRED');
  assert.equal(f.mail.length,0);
});

test('a previously issued single-use handoff still requires the password and is used up',()=>{
  const f=fixture(),pair=f.ctx.officeToken_(),cache=f.ctx.CacheService.getScriptCache(),key=f.ctx.officeKey_('pair',pair);
  cache.put(key,'owner@example.test',600);
  const login={action:'office-web-login',pair,password:f.password};
  assert.equal(f.post({...login,password:'wrong'}).code,'OFFICE_PASSWORD');
  assert.ok(f.post(login).session);assert.equal(cache.get(key),null);
  assert.equal(f.mail.length,0);
});

test('a post marked for the home banner reaches the public feed with its photo; private posts stay off',()=>{
  const f=fixture({'소식과 일정':[['ID','분류','제목','영문 제목','일자','장소','본문','영문 본문','상태','수정']]});
  const auth=f.post({action:'office-web-login',password:f.password});
  const command=(operation,data)=>f.post({action:'office-web-command',session:auth.session,operation,data});
  const post={kind:'공연',state:'공개',ko:'송년 기획공연',en:'Year-end show',date:'2026-12-20',place:'부산민속예술관',bodyKo:'다섯 종목이 함께합니다.',bodyEn:'',banner:'예',photo:'village-2026'};
  assert.equal(command('adminPost',{...post,photo:'../secret'}).code,'INVALID');
  const saved=command('adminPost',post);assert.equal(saved.ok,true);
  assert.equal(command('adminPost',{...post,ko:'비공개 연습',state:'비공개'}).ok,true);
  assert.equal(command('adminPost',{...post,ko:'일반 공지',kind:'공지',banner:''}).ok,true);
  const feed=f.ctx.doGet({parameter:{}}).posts;
  assert.deepEqual(feed.map(x=>[x.ko,x.banner,x.photo]),[['일반 공지',false,'village-2026'],['송년 기획공연',true,'village-2026']]);
  const office=command('adminLoad').result.posts;
  assert.equal(office.find(x=>x.ko==='송년 기획공연').banner,'예');
  const item=office.find(x=>x.ko==='송년 기획공연');
  assert.equal(command('adminPost',{...post,id:item.id,version:item.version,banner:''}).ok,true);
  assert.equal(f.ctx.doGet({parameter:{}}).posts.find(x=>x.ko==='송년 기획공연').banner,false);
});

test('a website editor can change a fee and page copy, and the public feed reads the saved values',()=>{
  const f=fixture({'공연요금':[[],['yaryu','동래야류','20000','2400000','조건','Terms','first']]});
  const auth=f.post({action:'office-web-login',password:f.password});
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

// --- Songyudang theatre: hiring groups, free first-come bookings and posters --------------------

const inDays = n => new Date(Date.now()+9*3600000+n*86400000).toISOString().slice(0,10);
const jpeg = (size=3000) => Buffer.concat([Buffer.from([0xff,0xd8,0xff,0xe0]),randomBytes(size)]).toString('base64');
function theatre() {
  const f=fixture();
  const auth=f.post({action:'office-web-login',password:f.password});
  const office=(operation,data)=>f.post({action:'office-web-command',session:auth.session,operation,data});
  return {...f,office};
}
const show = (extra={}) => ({title:'송년 탈춤 한마당',titleEn:'Year-end mask dance',date:inDays(12),time:'19:30',capacity:'10',held:'2',perMax:'4',
  about:'다 함께 보는 송년 공연입니다.',guide:'7세 이상 · 70분',poster:'',banner:'예',state:'공개',booking:'받기',notify:'group@example.test',...extra});
const seat = (extra={}) => ({action:'stage-book',show:'',name:'관객',phone:'010-1234-5678',count:'1',consent:'2026-12-09',requestId:randomUUID(),website:'',...extra});

test('a hiring group signs in with the login the office issued and runs only its own show',()=>{
  const f=theatre();
  const made=f.office('adminStageGroup',{name:'극단 마당',login:'madang',status:'사용',email:'group@example.test',memo:''});
  assert.equal(made.ok,true);assert.match(made.result.password,/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
  assert.equal(f.office('adminStageGroup',{name:'다른 단체',login:'madang',status:'사용'}).code,'LOGIN_TAKEN');
  const sheet=f.tables.get('송유당 단체');assert.ok(!JSON.stringify(sheet).includes(made.result.password),'only a hash is stored');
  assert.equal(f.post({action:'stage-login',login:'madang',password:'wrong-password'}).code,'STAGE_LOGIN');
  const login=f.post({action:'stage-login',login:'MADANG',password:made.result.password});
  assert.equal(login.ok,true);assert.equal(login.name,'극단 마당');
  const session=login.session;
  assert.equal(f.post({action:'stage-save',session,show:show({date:inDays(-1)})}).code,'DATE_PAST');
  assert.equal(f.post({action:'stage-save',session,show:show({capacity:'0'})}).code,'INVALID');
  const saved=f.post({action:'stage-save',session,show:show({group:'협회를 사칭한 이름'})});assert.equal(saved.ok,true);
  const live=f.ctx.doGet({parameter:{view:'stage'}}).shows;
  assert.equal(live.length,1);assert.equal(live[0].group,'극단 마당');assert.equal(live[0].left,8);assert.equal(live[0].open,true);
  assert.equal(live[0].notify,undefined);assert.equal(live[0].groupId,undefined);
  assert.equal(f.ctx.doGet({parameter:{}}).stage[0].id,saved.id,'the home feed carries the shows for the banner');
  // Another group cannot touch it.
  const other=f.office('adminStageGroup',{name:'놀이패',login:'nori',status:'사용'}).result;
  const second=f.post({action:'stage-login',login:'nori',password:other.password}).session;
  const mine=f.post({action:'stage-data',session}).shows[0];
  assert.equal(f.post({action:'stage-save',session:second,show:{...show(),id:mine.id,version:mine.version}}).code,'INVALID');
  assert.equal(f.post({action:'stage-data',session:second}).shows.length,0);
  // A stopped group is turned away at once.
  const groups=f.office('adminLoad').result.stage.groups,g=groups.find(x=>x.login==='madang');
  assert.equal(f.office('adminStageGroup',{...g,status:'중지'}).ok,true);
  assert.equal(f.post({action:'stage-data',session}).code,'STAGE_EXPIRED');
  assert.equal(f.post({action:'stage-login',login:'madang',password:made.result.password}).code,'STAGE_LOGIN');
});

test('audience seats are first come, limited per phone, never oversold and can be cancelled',()=>{
  const f=theatre();
  const pw=f.office('adminStageGroup',{name:'극단 마당',login:'madang',status:'사용',email:'group@example.test'}).result.password;
  const session=f.post({action:'stage-login',login:'madang',password:pw}).session;
  const id=f.post({action:'stage-save',session,show:show()}).id;
  assert.equal(f.post(seat({show:id,consent:''})).code,'INVALID');
  assert.equal(f.post(seat({show:id,phone:'12345'})).code,'INVALID');
  assert.equal(f.post(seat({show:id,count:'5'})).code,'INVALID','over the per-booking limit');
  const first=seat({show:id,count:'3'}),a=f.post(first);
  assert.equal(a.ok,true);assert.match(a.receipt,/^SY[A-HJ-NP-Z2-9]{8}$/);assert.equal(a.left,5);
  assert.equal(f.post(first).receipt,a.receipt,'a retried request keeps its receipt');
  assert.equal(f.post(seat({show:id,count:'2'})).code,'STAGE_LIMIT','one phone books at most four seats');
  assert.equal(f.post(seat({show:id,phone:'01022223333',count:'4'})).left,1);
  const short=f.post(seat({show:id,phone:'01033334444',count:'2'}));assert.equal(short.code,'STAGE_SHORT');assert.equal(short.left,1);
  assert.equal(f.post(seat({show:id,phone:'01033334444',count:'1'})).left,0);
  assert.equal(f.post(seat({show:id,phone:'01044445555'})).code,'STAGE_FULL');
  assert.equal(f.ctx.doGet({parameter:{view:'stage'}}).shows[0].open,false);
  assert.equal(f.post({action:'stage-lookup',receipt:a.receipt,phone:'01099999999'}).code,'STAGE_NOT_FOUND');
  const found=f.post({action:'stage-lookup',receipt:a.receipt.toLowerCase(),phone:'010 1234 5678'});
  assert.equal(found.booking.count,3);assert.equal(found.booking.cancellable,true);
  assert.equal(f.post({action:'stage-cancel',receipt:a.receipt,phone:'01012345678'}).ok,true);
  assert.equal(f.post({action:'stage-cancel',receipt:a.receipt,phone:'01012345678'}).code,'STAGE_CLOSED');
  assert.equal(f.ctx.doGet({parameter:{view:'stage'}}).shows[0].left,3);
  const data=f.post({action:'stage-data',session});
  assert.deepEqual(data.bookings.map(b=>[b.name,b.count,b.status]).sort(),[['관객',1,'예매'],['관객',3,'취소'],['관객',4,'예매']]);
  // Mail to the group names the show and seat count but no audience details.
  assert.ok(f.mail.length>=3);assert.ok(f.mail.every(m=>m.to==='group@example.test'&&!/010|관객/.test(m.body+m.subject)));
  assert.ok(f.mail.some(m=>m.subject.includes('매진')));
  // A cancelled booking comes back only while its seats are still free.
  const cancelled=f.post({action:'stage-data',session}).bookings.find(b=>b.status==='취소');
  assert.equal(f.post(seat({show:id,phone:'01077778888',count:'1'})).left,2);
  const back={action:'stage-booking',session,id:cancelled.id,version:cancelled.version,status:'예매',memo:''};
  assert.equal(f.post(back).code,'STAGE_FULL');
  const later=f.post({action:'stage-data',session}).bookings.find(b=>b.phone==='01077778888');
  assert.equal(f.post({action:'stage-booking',session,id:later.id,version:later.version,status:'취소',memo:''}).ok,true);
  assert.equal(f.post(back).ok,true);
  assert.equal(f.ctx.doGet({parameter:{view:'stage'}}).shows[0].left,0);
  // Booking closes when the show starts.
  f.advance(13*86400000);
  assert.equal(f.post(seat({show:id,phone:'01055556666'})).code,'STAGE_CLOSED');
});

test('posters are checked, stored in pieces and served back; a group cannot use another group\'s poster',()=>{
  const f=theatre();
  const pw=f.office('adminStageGroup',{name:'극단 마당',login:'madang',status:'사용'}).result.password;
  const session=f.post({action:'stage-login',login:'madang',password:pw}).session;
  assert.equal(f.post({action:'stage-poster',session,image:Buffer.from('not a picture at all').toString('base64'),width:'800',height:'1131'}).code,'POSTER_INVALID');
  const image=jpeg(120000),up=f.post({action:'stage-poster',session,image,width:'800',height:'1131'});
  assert.equal(up.ok,true);assert.match(up.poster,/^P[A-F0-9]{12}$/);
  const served=f.ctx.doGet({parameter:{view:'poster',id:up.poster}});assert.equal(served.poster.data,image);assert.equal(served.poster.width,800);
  assert.equal(f.ctx.doGet({parameter:{view:'poster',id:'P000000000000'}}).code,'NOT_FOUND');
  const office=f.office('adminPoster',{image:jpeg(),width:'600',height:'848'}).result.poster;
  assert.equal(f.post({action:'stage-save',session,show:show({poster:office})}).code,'INVALID');
  assert.equal(f.post({action:'stage-save',session,show:show({poster:up.poster})}).ok,true);
  // A large body is only accepted for a poster upload.
  assert.equal(f.post({action:'stage-save',session,show:show({about:'가'.repeat(14000)})}).code,'INVALID');
  // The office can put its own poster on a post for the home banner.
  const post={kind:'공연',state:'공개',ko:'정기공연',en:'',date:inDays(5),place:'송유당',bodyKo:'본문',bodyEn:'',banner:'예',photo:'',poster:office};
  assert.equal(f.office('adminPost',{...post,poster:'../x'}).code,'INVALID');
  assert.equal(f.office('adminPost',post).ok,true);
  assert.equal(f.ctx.doGet({parameter:{}}).posts[0].poster,office);
});

test('a theatre hire enquiry is received without the performance calendar',()=>{
  const f=fixture();
  const enquiry={action:'inquiry',program:'rental',organization:'극단 마당',date:inDays(40),place:'송유당',attendees:'120',reply:'group@example.test',
    details:'송유당 대관 문의',consent:'2026-12-06',requestId:randomUUID(),website:''};
  const sent=f.post(enquiry);assert.equal(sent.ok,true);assert.match(sent.receipt,/^DA-/);
  assert.equal(f.post({...enquiry,requestId:randomUUID(),date:inDays(-3)}).code,'DATE_PAST');
});
