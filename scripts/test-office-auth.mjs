import assert from 'node:assert/strict';
import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const read = name => readFileSync(new URL('../backend/' + name, import.meta.url), 'utf8');
const sources = ['Code.gs','OfficeAuth.gs','OfficeWeb.gs','OfficeContent.gs','Calendar.gs','Partners.gs','Theater.gs','Board.gs'].map(read).join('\n');

function fixture(seed={}) {
  const key = randomBytes(32).toString('hex'), password = randomUUID();
  const mac = (value, secret) => createHmac('sha256',secret).update(value).digest();
  const config = {key, verifier:mac('office-password-v1|' + password,key).toString('hex')};
  const stored = new Map(), cached = new Map(), mail=[];
  let owner='owner@example.test', now=Date.now(), active=owner, sheetReads=0, quota=100;
  const widths=new Map();
  class Clock extends Date { static now() { return now; } }
  const tables=new Map(Object.entries(seed));
  function sheet(name){
    if(!tables.has(name))tables.set(name,[[]]);const data=tables.get(name);
    return {getLastRow:()=>data.length,getMaxColumns:()=>widths.get(name)??26,insertColumnsAfter(after,n){widths.set(name,(widths.get(name)??26)+n);},deleteColumns(at,n){widths.set(name,(widths.get(name)??26)-n);},setFrozenRows(){},appendRow(cells){data.push(cells.map(v=>typeof v==='string'&&v[0]==="'"?v.slice(1):v));},deleteRow(at){data.splice(at-1,1);},deleteRows(at,n){data.splice(at-1,n);},getRange(row,col,height,width){
      if(col+width-1>(widths.get(name)??26))throw new Error('range outside the sheet');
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
    MailApp:{sendEmail:msg=>{quota--;mail.push(msg);},getRemainingDailyQuota:()=>quota},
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
    advance:ms=>{now+=ms;},switchUser:email=>{active=email;},setQuota:n=>{quota=n;}};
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

test('calendar-card fields: press posts save, bad values are rejected, a full show round-trips, old rows read empty',()=>{
  const head=['ID','분류','제목','영문 제목','일자','장소','본문','영문 본문','상태','수정','첫 화면','배너 사진','포스터'];
  const old=['old-1','공지','옛 글','','2026-01-05','','본문','','공개','v1','','','',];
  const f=fixture({'소식과 일정':[head,old]});
  const auth=f.post({action:'office-web-login',password:f.password});
  const command=(operation,data)=>f.post({action:'office-web-command',session:auth.session,operation,data});
  const base={kind:'공연',state:'공개',ko:'정월 대보름 공연',en:'',date:'2026-12-20',place:'송유당',bodyKo:'본문',bodyEn:''};
  const full={category:'송유당 공연',end:'2026-12-21',time:'14:00, 19:00',age:'전체 관람가',fee:'무료',link:'https://tickets.example.test/show?id=1',contact:'051-555-0092'};
  // an old 13-column row reads with empty new fields
  const oldFeed=f.ctx.doGet({parameter:{}}).posts[0];
  assert.equal(oldFeed.ko,'옛 글');
  for(const k of Object.keys(full))assert.equal(oldFeed[k],'');
  assert.equal(command('adminLoad').result.posts[0].contact,'');
  // press coverage saves with just a link
  const press={...base,kind:'언론보도',ko:'기사 제목',link:'https://news.example.test/a/1'};
  assert.equal(command('adminPost',press).ok,true);
  // invalid values
  for(const bad of [{category:'없는 분류'},{end:'2026-12-19'},{end:'2026-13-40'},{link:'http://insecure.example.test'},{link:'https://a.test/ x'},{link:'https://a.test/"x'},{link:'javascript:alert(1)'},{time:'가'.repeat(41)},{age:'가'.repeat(41)},{fee:'가'.repeat(61)},{contact:'가'.repeat(61)},{link:'https://a.test/'+'x'.repeat(300)}])
    assert.equal(command('adminPost',{...base,...full,...bad}).code,'INVALID',JSON.stringify(bad).slice(0,60));
  // valid show with all seven fields round-trips
  assert.equal(command('adminPost',{...base,...full}).ok,true);
  const feed=f.ctx.doGet({parameter:{}}).posts;
  const show=feed.find(x=>x.ko==='정월 대보름 공연');
  for(const [k,v] of Object.entries(full))assert.equal(show[k],v);
  assert.equal(feed.find(x=>x.ko==='기사 제목').kind,'언론보도');
  assert.equal(command('adminLoad').result.posts.find(x=>x.ko==='정월 대보름 공연').link,full.link);
  assert.equal(f.tables.get('소식과 일정')[0].slice(10).join('|'),'첫 화면|배너 사진|포스터|일정 분류|끝나는 날|시각|관람 연령|관람료|링크|문의');
});

test('the office saves rates privately and publishes only the edited page copy',()=>{
  const f=fixture({'공연요금':[[],['yaryu','동래야류','20000','2400000','조건','Terms','first']]});
  const auth=f.post({action:'office-web-login',password:f.password});
  const command=(operation,data)=>f.post({action:'office-web-command',session:auth.session,operation,data});
  const price={key:'yaryu',version:'first',admission:'12000',invitation:'1800000',note:'변경한 조건',noteEn:'Updated'};
  assert.equal(command('adminPrice',price).ok,true);assert.equal(command('adminPrice',price).code,'CONFLICT');
  const item={page:'ko.index',field:'1234abcd1234abcd',kind:'text',value:'새 공연 안내',version:''};
  assert.equal(command('adminContent',item).ok,true);assert.equal(command('adminContent',item).code,'CONFLICT');
  const live=f.ctx.doGet({parameter:{page:'ko.index'}});assert.deepEqual(live.prices,[]);
  const savedRate=command('adminLoad',{}).result.prices.find(row=>row.key==='yaryu');
  assert.equal(savedRate.admission,'12000');assert.equal(savedRate.invitation,'1800000');
  assert.equal(live.content[0].value,item.value);assert.equal(live.inquiries,undefined);
  assert.equal(f.ctx.doGet({parameter:{page:'en.index'}}).content.length,0);
  assert.equal(command('adminContent',{...item,value:'',version:live.content[0].version}).ok,true);
  // The show and hire pages are in the editor's list as well.
  for(const page of ['ko.theater','en.theater','ko.rental','en.rental'])assert.equal(command('adminContent',{...item,page}).ok,true,page);
  assert.equal(command('adminContent',{...item,page:'ko.admin'}).code,'INVALID');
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
const seat = (extra={}) => ({action:'stage-book',show:'',name:'김관람',email:'fan@example.test',phone:'',count:'1',password:'pw1234',consent:'2026-12-09.3',requestId:randomUUID(),website:'',...extra});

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

test('audience seats are first come, limited per email, never oversold and can be cancelled',()=>{
  const f=theatre();
  const pw=f.office('adminStageGroup',{name:'극단 마당',login:'madang',status:'사용',email:'group@example.test'}).result.password;
  const session=f.post({action:'stage-login',login:'madang',password:pw}).session;
  const id=f.post({action:'stage-save',session,show:show()}).id;
  assert.equal(f.post(seat({show:id,consent:'2026-12-09'})).code,'INVALID','the old consent text is not enough');
  assert.equal(f.post(seat({show:id,email:'not-an-address'})).code,'INVALID');
  assert.equal(f.post(seat({show:id,email:''})).code,'INVALID','an email address is required');
  assert.equal(f.post(seat({show:id,phone:'12345'})).code,'INVALID','an optional phone number must still be a number');
  assert.equal(f.post(seat({show:id,count:'5'})).code,'INVALID','over the per-booking limit');
  assert.equal(f.post(seat({show:id,seats:['A1']})).code,'INVALID','a first-come show takes no seat names');
  const first=seat({show:id,count:'3',phone:'010-1234-5678'}),a=f.post(first);
  assert.equal(a.ok,true);assert.match(a.booking.receipt,/^SY[A-HJ-NP-Z2-9]{8}$/);assert.equal(a.left,5);
  assert.equal(a.booking.status,'예매');assert.equal(a.booking.amount,0);assert.equal(a.booking.pay,undefined);assert.equal(a.mailed,true);
  assert.equal(f.post(first).booking.receipt,a.booking.receipt,'a retried request keeps its receipt');
  assert.equal(f.post(seat({show:id,count:'2',email:'FAN@example.test'})).code,'STAGE_LIMIT','one address books at most four seats');
  assert.equal(f.post(seat({show:id,email:'b@example.test',count:'4'})).left,1);
  const short=f.post(seat({show:id,email:'c@example.test',count:'2'}));assert.equal(short.code,'STAGE_SHORT');assert.equal(short.left,1);
  assert.equal(f.post(seat({show:id,email:'c@example.test',count:'1'})).left,0);
  assert.equal(f.post(seat({show:id,email:'d@example.test'})).code,'STAGE_FULL');
  assert.equal(f.ctx.doGet({parameter:{view:'stage'}}).shows[0].open,false);
  const receipt=a.booking.receipt;
  assert.equal(f.post({action:'stage-lookup',email:'fan@example.test',password:'wrong-pass'}).code,'STAGE_NOT_FOUND');
  const found=f.post({action:'stage-lookup',email:' Fan@Example.test ',password:'pw1234'});
  assert.equal(found.bookings.length,1);assert.equal(found.bookings[0].count,3);assert.equal(found.bookings[0].cancellable,true);
  assert.equal(f.post({action:'stage-cancel',receipt:receipt.toLowerCase(),email:'fan@example.test',password:'pw1234'}).ok,true);
  assert.equal(f.post({action:'stage-cancel',receipt,email:'fan@example.test',password:'pw1234'}).code,'STAGE_CLOSED');
  assert.equal(f.ctx.doGet({parameter:{view:'stage'}}).shows[0].left,3);
  const data=f.post({action:'stage-data',session});
  assert.deepEqual(data.bookings.map(b=>[b.email,b.count,b.status]).sort(),[['b@example.test',4,'예매'],['c@example.test',1,'예매'],['fan@example.test',3,'취소']]);
  // The person who booked gets mail at the address they gave; the group's alert names the show and seats only.
  const toFan=f.mail.filter(m=>m.to==='fan@example.test');
  assert.deepEqual(toFan.map(m=>m.subject.split(' · ')[0]),['[송유당 예매] 예매 확정','[송유당 예매] 예매 취소']);
  assert.ok(toFan.every(m=>m.body.includes(receipt)&&m.replyTo==='group@example.test'&&!m.body.includes('김관람')));
  const toGroup=f.mail.filter(m=>m.to==='group@example.test');
  assert.ok(toGroup.length>=4);assert.ok(toGroup.every(m=>!/010|김관람|example\.test/.test(m.body+m.subject)));
  assert.ok(toGroup.some(m=>m.subject.includes('매진')));assert.ok(toGroup.some(m=>m.subject.includes('예매 취소')));
  // A free booking is never waiting for a transfer.
  const live=data.bookings.find(b=>b.email==='c@example.test');
  assert.equal(f.post({action:'stage-booking',session,id:live.id,version:live.version,status:'입금 대기',memo:''}).code,'INVALID');
  // A cancelled booking comes back only while its seats are still free.
  const cancelled=data.bookings.find(b=>b.status==='취소');
  assert.equal(f.post(seat({show:id,email:'e@example.test',count:'1'})).left,2);
  const back={action:'stage-booking',session,id:cancelled.id,version:cancelled.version,status:'예매',memo:''};
  assert.equal(f.post(back).code,'STAGE_FULL');
  const later=f.post({action:'stage-data',session}).bookings.find(b=>b.email==='e@example.test');
  assert.equal(f.post({action:'stage-booking',session,id:later.id,version:later.version,status:'취소',memo:''}).ok,true);
  assert.equal(f.post(back).mailed,true);
  assert.equal(f.ctx.doGet({parameter:{view:'stage'}}).shows[0].left,0);
  // Booking closes when the show starts.
  f.advance(13*86400000);
  assert.equal(f.post(seat({show:id,email:'f@example.test'})).code,'STAGE_CLOSED');
});

test('a paid show with chosen seats holds them until the group confirms the transfer',()=>{
  const f=theatre();
  const pw=f.office('adminStageGroup',{name:'극단 마당',login:'madang',status:'사용',email:'group@example.test'}).result.password;
  const session=f.post({action:'stage-login',login:'madang',password:pw}).session;
  const plan={rows:3,cols:4,aisles:[2],blocked:['A1']};
  const paid=show({mode:'지정석',layout:JSON.stringify(plan),capacity:'',held:'',price:'15000',bank:'농협',account:'301-1234-5678-91',holder:'극단 마당',dueDays:'2'});
  assert.equal(f.post({action:'stage-save',session,show:{...paid,account:''}}).code,'INVALID','a paid show needs an account');
  assert.equal(f.post({action:'stage-save',session,show:{...paid,layout:JSON.stringify({...plan,blocked:['Z9']})}}).code,'INVALID');
  assert.equal(f.post({action:'stage-save',session,show:{...paid,price:'-1'}}).code,'INVALID');
  const id=f.post({action:'stage-save',session,show:paid}).id;
  const listed=f.ctx.doGet({parameter:{view:'stage'}}).shows[0];
  assert.equal(listed.mode,'지정석');assert.equal(listed.price,15000);assert.equal(listed.seats,11);assert.equal(listed.left,11);
  assert.equal(listed.layout,undefined,'the list carries no seat plan');
  const one=()=>f.ctx.doGet({parameter:{view:'stage',id}}).show;
  const detail=one();
  assert.deepEqual(detail.layout,{lines:['A','B','C'].map(row=>({row,blocks:[2,2]})),blocked:['A1'],grid:{rows:3,cols:4,aisles:[2]}});
  assert.deepEqual(detail.sessions.map(x=>[x.key,x.left,x.open,x.taken]),[[inDays(12)+' 19:30',11,true,[]]]);
  assert.ok(!JSON.stringify(listed).includes('301-1234')&&!JSON.stringify(detail).includes('301-1234'),'the account is not listed publicly');
  assert.ok(!JSON.stringify(detail).includes('group@example'),'nor the manager\'s address');
  assert.equal(f.post(seat({show:id,count:'2'})).code,'INVALID','a chosen-seat show needs seat names');
  assert.equal(f.post(seat({show:id,seats:['A1']})).code,'INVALID','a seat kept off sale');
  assert.equal(f.post(seat({show:id,seats:['D1']})).code,'INVALID','a seat outside the plan');
  assert.equal(f.post(seat({show:id,seats:['B2','B2']})).code,'INVALID');
  const booked=f.post(seat({show:id,seats:['B3','B2'],name:'홍길동',payer:'홍아빠'}));
  assert.equal(booked.ok,true);assert.equal(booked.mailed,true);
  const ticket=booked.booking;
  assert.equal(ticket.status,'입금 대기');assert.deepEqual(ticket.seats,['B2','B3']);assert.equal(ticket.amount,30000);
  assert.equal(ticket.pay.account,'301-1234-5678-91');assert.equal(ticket.pay.holder,'극단 마당');assert.equal(ticket.pay.payer,'홍아빠');
  assert.match(ticket.pay.due,/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/);
  const notice=f.mail.find(m=>m.to==='fan@example.test');
  assert.match(notice.subject,/입금 안내/);assert.ok(notice.body.includes('301-1234-5678-91')&&notice.body.includes('30,000원')&&notice.body.includes('B2, B3'));
  assert.ok(!/홍길동|홍아빠/.test(notice.body),'no text typed into the form is mailed');
  const alert=f.mail.find(m=>m.to==='group@example.test');
  assert.match(alert.subject,/입금 대기/);assert.ok(!/홍|fan@/.test(alert.body+alert.subject));
  // The same seat cannot be sold twice; the screen learns which seats went.
  const clash=f.post(seat({show:id,email:'b@example.test',seats:['B3','C1']}));
  assert.equal(clash.code,'SEAT_TAKEN');assert.deepEqual(clash.seats,['B3']);assert.deepEqual(clash.taken.sort(),['B2','B3']);
  const after=one();assert.equal(after.left,9);assert.deepEqual(after.sessions[0].taken,['B2','B3']);
  // The way of booking stays once seats are sold, and a new plan must keep every sold seat.
  const mine=()=>f.post({action:'stage-data',session}).shows[0];
  let s=mine();assert.equal(s.pending,2);assert.equal(s.account,'301-1234-5678-91');
  assert.equal(f.post({action:'stage-save',session,show:{...paid,id,version:s.version,mode:'선착순',capacity:'12',held:'1'}}).code,'STAGE_IN_USE');
  assert.equal(f.post({action:'stage-save',session,show:{...paid,id,version:s.version,layout:JSON.stringify({...plan,blocked:['B2']})}}).code,'STAGE_IN_USE');
  assert.equal(f.post({action:'stage-save',session,show:{...paid,id,version:s.version,layout:JSON.stringify({...plan,blocked:['A1','C4']})}}).ok,true);
  assert.equal(mine().left,8);
  // Look-up needs the address and its password; the account is shown to the person who booked.
  assert.equal(f.post({action:'stage-lookup',email:'fan@example.test',password:'not-mine'}).code,'STAGE_NOT_FOUND');
  assert.equal(f.post({action:'stage-lookup',email:'fan@example.test',password:'pw1234'}).bookings.find(x=>x.receipt===ticket.receipt).pay.bank,'농협');
  // The group confirms the transfer and the audience hears of it.
  let b=f.post({action:'stage-data',session}).bookings[0];
  const confirmed=f.post({action:'stage-booking',session,id:b.id,version:b.version,status:'예매',memo:'입금 확인'});
  assert.equal(confirmed.ok,true);assert.equal(confirmed.mailed,true);
  assert.match(f.mail.at(-1).subject,/입금 확인/);assert.equal(f.mail.at(-1).to,'fan@example.test');
  assert.equal(f.post({action:'stage-lookup',email:'fan@example.test',password:'pw1234'}).bookings.find(x=>x.receipt===ticket.receipt).pay,undefined);
  // The audience cancels; someone else takes a freed seat, so the old booking cannot come back.
  assert.equal(f.post({action:'stage-cancel',receipt:ticket.receipt,email:'fan@example.test',password:'pw1234'}).ok,true);
  assert.match(f.mail.filter(m=>m.to==='fan@example.test').at(-1).body,/환불은 공연을 여는 단체에/);
  assert.equal(f.post(seat({show:id,email:'b@example.test',seats:['B2']})).ok,true);
  b=f.post({action:'stage-data',session}).bookings.find(x=>x.email==='fan@example.test');
  assert.equal(f.post({action:'stage-booking',session,id:b.id,version:b.version,status:'입금 대기',memo:''}).code,'SEAT_TAKEN');
  // When the day's mail runs low the booking still goes through and the screen says no mail went.
  f.setQuota(10);
  const quiet=f.post(seat({show:id,email:'c@example.test',seats:['C1']}));
  assert.equal(quiet.ok,true);assert.equal(quiet.mailed,false);
});

test('show rows written before the seat and price columns still read as free first-come shows',()=>{
  const old=['공연 ID','단체 ID','공연명','영문 공연명','여는 단체','공연일','시작 시각','장소','좌석 수','막아 둔 좌석','1회 최대 매수','소개','관람 안내','포스터','첫 화면 배너','공개 상태','예매','알림 메일','수정 시각','등록 시각'];
  const f=theatre();
  const sheet=f.tables;
  sheet.set('송유당 공연',[old,['SABCDEF012345','','옛 공연','','협회',inDays(3),'19:00','송유당','50','0','4','','','','','공개','받기','','v1','v1']]);
  const listed=f.ctx.doGet({parameter:{view:'stage'}}).shows[0];
  assert.equal(listed.mode,'선착순');assert.equal(listed.price,0);assert.equal(listed.left,50);
  // The office's next save rewrites the header row with the new columns (a show exists only once the office has worked).
  const pw=f.office('adminStageGroup',{name:'극단 마당',login:'madang',status:'사용'}).result.password;
  assert.equal(f.post(seat({show:'SABCDEF012345',count:'2'})).ok,true);
  assert.ok(pw);assert.equal(sheet.get('송유당 공연')[0].length,41);assert.equal(sheet.get('송유당 공연')[0][26],'입금 기한(일)');
  assert.equal(sheet.get('송유당 공연')[0][27],'회차');assert.equal(sheet.get('송유당 공연')[1][2],'옛 공연','old rows stay where they were');
  // The old booking belongs to the show's one session.
  const view=f.ctx.doGet({parameter:{view:'stage',id:'SABCDEF012345'}}).show;
  assert.deepEqual(view.sessions.map(x=>[x.key,x.left]),[[inDays(3)+' 19:00',48]]);
});

// The real Songyudang plan: rows of three blocks with continuous numbers across each row.
const SONGYUDANG = [['B',[2,9,0]],['C',[8,10,8]],['D',[8,12,8]],['E',[7,13,7]],['F',[6,14,6]],['G',[5,15,5]],['H',[4,16,4]],['I',[0,17,3]]];
const songyudang = (blocked=[]) => JSON.stringify({v:2,hall:'songyudang',lines:SONGYUDANG.map(([row,blocks])=>({row,blocks})),blocked});

test('a show runs several sessions; each session is booked, counted and closed on its own',()=>{
  const f=theatre();
  const pw=f.office('adminStageGroup',{name:'극단 마당',login:'madang',status:'사용',email:'group@example.test'}).result.password;
  const session=f.post({action:'stage-login',login:'madang',password:pw}).session;
  const two=[{date:inDays(5),time:'15:00'},{date:inDays(5),time:'19:30'},{date:inDays(5),time:'15:00'}];
  const details={genre:'전통연희',age:'만 5세 이상',runtime:'70',intermission:'10',cast:'김탈꾼, 이장구',host:'극단 마당',organizer:'극단 마당 기획팀',
    contact:'051-000-0000',notice:'공연 시작 10분 전부터 입장합니다.',discount:'경로·장애인 50%',refund:'공연 1일 전까지 전액 환불',opensAt:''};
  assert.equal(f.post({action:'stage-save',session,show:show({sessions:[]})}).code,'INVALID');
  assert.equal(f.post({action:'stage-save',session,show:show({sessions:Array.from({length:21},(_,i)=>({date:inDays(5+i),time:'19:00'}))})}).code,'INVALID');
  assert.equal(f.post({action:'stage-save',session,show:show({sessions:[{date:inDays(5),time:'25:00'}]})}).code,'INVALID');
  assert.equal(f.post({action:'stage-save',session,show:show({sessions:[{date:inDays(-2),time:'19:00'},{date:inDays(5),time:'19:00'}]})}).code,'DATE_PAST');
  assert.equal(f.post({action:'stage-save',session,show:show({...details,genre:'뮤지컬 아닌 장르'})}).code,'INVALID');
  assert.equal(f.post({action:'stage-save',session,show:show({...details,runtime:'칠십'})}).code,'INVALID');
  // A long show with every field still fits, and a body past the limit is refused.
  assert.equal(f.post({action:'stage-save',session,show:show({...details,about:'가'.repeat(3000),notice:'나'.repeat(1500),refund:'다'.repeat(1500),guide:'라'.repeat(1000)})}).ok,true);
  assert.equal(f.post({action:'stage-save',session,show:show({...details,about:'가'.repeat(3000),cast:'x'.repeat(40000)})}).code,'INVALID');
  const id=f.post({action:'stage-save',session,show:show({...details,sessions:two})}).id;
  const listed=f.ctx.doGet({parameter:{view:'stage'}}).shows.find(x=>x.id===id);
  assert.equal(listed.count,2);assert.equal(listed.time,'15:00');assert.equal(listed.genre,'전통연희');assert.equal(listed.runtime,70);
  assert.equal(listed.about,undefined,'the list is light: the story is on the show page');
  const detail=f.ctx.doGet({parameter:{view:'stage',id}}).show;
  assert.deepEqual(detail.sessions.map(x=>x.key),[inDays(5)+' 15:00',inDays(5)+' 19:30']);
  for(const [k,v] of Object.entries({cast:'김탈꾼, 이장구',host:'극단 마당',organizer:'극단 마당 기획팀',contact:'051-000-0000',refund:'공연 1일 전까지 전액 환불',intermission:10,age:'만 5세 이상'}))assert.equal(detail[k],v,k);
  assert.equal(f.ctx.doGet({parameter:{view:'stage',id:'S000000000000'}}).code,'NOT_FOUND');
  // Two sessions need a choice; each session has its own eight seats.
  assert.equal(f.post(seat({show:id})).code,'INVALID','a show with several sessions needs the session');
  assert.equal(f.post(seat({show:id,session:inDays(6)+' 15:00'})).code,'INVALID','a session the show does not have');
  const early=f.post(seat({show:id,session:inDays(5)+' 15:00',count:'4'}));
  assert.equal(early.ok,true);assert.equal(early.left,4);assert.equal(early.booking.time,'15:00');
  assert.equal(f.post(seat({show:id,session:inDays(5)+' 15:00',count:'1'})).code,'STAGE_LIMIT','four a session for one address');
  const late=f.post(seat({show:id,session:inDays(5)+' 19:30',count:'4'}));assert.equal(late.ok,true);assert.equal(late.left,4);
  assert.match(f.mail.find(m=>m.to==='fan@example.test'&&m.body.includes(late.booking.receipt)).body,/19:30/);
  assert.equal(f.post(seat({show:id,session:inDays(5)+' 15:00',email:'b@example.test',count:'4'})).left,0);
  const after=f.ctx.doGet({parameter:{view:'stage',id}}).show;
  assert.deepEqual(after.sessions.map(x=>[x.left,x.open]),[[0,false],[4,true]]);assert.equal(after.open,true);assert.equal(after.left,4);
  const data=f.post({action:'stage-data',session});
  assert.deepEqual(data.bookings.map(b=>b.session).sort(),[inDays(5)+' 15:00',inDays(5)+' 15:00',inDays(5)+' 19:30']);
  // A session with bookings cannot be taken off the show.
  const mine=data.shows.find(x=>x.id===id);
  assert.equal(f.post({action:'stage-save',session,show:show({...details,id,version:mine.version,sessions:[two[1]]})}).code,'STAGE_IN_USE');
  // The first session starts; the evening one still books, and the past one stays on the show when it is saved again.
  const day=inDays(5);
  f.advance(Date.parse(day+'T16:00:00+09:00')-Date.now());
  const midday=f.ctx.doGet({parameter:{view:'stage',id}}).show;
  assert.deepEqual(midday.sessions.map(x=>x.started),[true,false]);
  assert.equal(f.post(seat({show:id,session:day+' 15:00',email:'z@example.test'})).code,'STAGE_CLOSED');
  assert.equal(midday.date,day);assert.equal(midday.time,'19:30','the list shows the next session');
  const again=f.post({action:'stage-login',login:'madang',password:pw}).session;
  const saved=f.post({action:'stage-data',session:again}).shows.find(x=>x.id===id);
  assert.equal(f.post({action:'stage-save',session:again,show:show({...details,id,version:saved.version,sessions:saved.sessions.map(x=>({date:x.date,time:x.time}))})}).ok,true);
  assert.equal(f.post(seat({show:id,session:day+' 19:30',email:'z@example.test'})).ok,true);
});

test('the real Songyudang seat plan counts 187 seats in rows of three blocks',()=>{
  const f=theatre();
  const pw=f.office('adminStageGroup',{name:'극단 마당',login:'madang',status:'사용'}).result.password;
  const session=f.post({action:'stage-login',login:'madang',password:pw}).session;
  const base=show({mode:'지정석',capacity:'',held:'',sessions:[{date:inDays(9),time:'14:00'},{date:inDays(10),time:'14:00'}]});
  assert.equal(f.post({action:'stage-save',session,show:{...base,layout:songyudang(['B12'])}}).code,'INVALID','row B ends at 11');
  const ragged=JSON.stringify({v:2,lines:[{row:'B',blocks:[2,9]},{row:'C',blocks:[8,10,8]}],blocked:[]});
  assert.equal(f.post({action:'stage-save',session,show:{...base,layout:ragged}}).code,'INVALID','every row has the same number of blocks');
  const backwards=JSON.stringify({v:2,lines:[{row:'C',blocks:[8,10,8]},{row:'B',blocks:[2,9,0]}],blocked:[]});
  assert.equal(f.post({action:'stage-save',session,show:{...base,layout:backwards}}).code,'INVALID','rows run from the stage back');
  assert.equal(f.post({action:'stage-save',session,show:{...base,layout:JSON.stringify({v:2,lines:[{row:'B',blocks:[30,11]}],blocked:[]})}}).code,'INVALID','at most forty seats a row');
  const id=f.post({action:'stage-save',session,show:{...base,layout:songyudang(['B1','B2','I20'])}}).id;
  const detail=f.ctx.doGet({parameter:{view:'stage',id}}).show;
  assert.equal(detail.layout.hall,'songyudang');assert.equal(detail.layout.lines.length,8);
  assert.equal(detail.seats,184);assert.equal(detail.sessions[0].left,184);
  assert.equal(f.post(seat({show:id,session:inDays(9)+' 14:00',seats:['I21']})).code,'INVALID','row I ends at 20');
  assert.equal(f.post(seat({show:id,session:inDays(9)+' 14:00',seats:['B1']})).code,'INVALID','a seat kept off sale');
  assert.equal(f.post(seat({show:id,session:inDays(9)+' 14:00',seats:['C9','C10']})).ok,true);
  // The same seat is sold again for the other session.
  assert.equal(f.post(seat({show:id,session:inDays(10)+' 14:00',email:'b@example.test',seats:['C9']})).ok,true);
  const clash=f.post(seat({show:id,session:inDays(9)+' 14:00',email:'c@example.test',seats:['C10']}));
  assert.equal(clash.code,'SEAT_TAKEN');assert.deepEqual(clash.seats,['C10']);
  const now=f.ctx.doGet({parameter:{view:'stage',id}}).show;
  assert.deepEqual(now.sessions.map(x=>[x.left,x.taken]),[[182,['C9','C10']],[183,['C9']]]);
  // A plan that drops a sold seat is refused; the office sees the same plan.
  const s=f.post({action:'stage-data',session}).shows[0];
  assert.equal(f.post({action:'stage-save',session,show:{...base,id,version:s.version,layout:songyudang(['C9'])}}).code,'STAGE_IN_USE');
  assert.equal(f.office('adminLoad').result.stage.shows[0].layout.hall,'songyudang');
});

test('bookings open at the ticket opening time and the show page says when',()=>{
  const f=theatre();
  const pw=f.office('adminStageGroup',{name:'극단 마당',login:'madang',status:'사용'}).result.password;
  const session=f.post({action:'stage-login',login:'madang',password:pw}).session;
  const opens=inDays(2)+'T10:00';
  assert.equal(f.post({action:'stage-save',session,show:show({opensAt:'내일 오전'})}).code,'INVALID');
  const id=f.post({action:'stage-save',session,show:show({opensAt:opens})}).id;
  const listed=f.ctx.doGet({parameter:{view:'stage'}}).shows[0];
  assert.equal(listed.soon,true);assert.equal(listed.open,false);assert.equal(listed.opensAt,inDays(2)+' 10:00');
  assert.equal(f.post(seat({show:id})).code,'STAGE_SOON');
  f.advance(3*86400000);
  assert.equal(f.post(seat({show:id})).ok,true);
});

test('detail pictures are checked like posters and listed on the show page',()=>{
  const f=theatre();
  const pw=f.office('adminStageGroup',{name:'극단 마당',login:'madang',status:'사용'}).result.password;
  const session=f.post({action:'stage-login',login:'madang',password:pw}).session;
  const up=()=>f.post({action:'stage-poster',session,image:jpeg(),width:'800',height:'2400'}).poster;
  const pics=[up(),up()],office=f.office('adminPoster',{image:jpeg(),width:'600',height:'848'}).result.poster;
  assert.equal(f.post({action:'stage-save',session,show:show({images:[office]})}).code,'INVALID','another owner\'s picture');
  assert.equal(f.post({action:'stage-save',session,show:show({images:['../x']})}).code,'INVALID');
  assert.equal(f.post({action:'stage-save',session,show:show({images:[...pics,up(),up(),up()]})}).code,'INVALID','four at most');
  const id=f.post({action:'stage-save',session,show:show({images:pics})}).id;
  assert.deepEqual(f.ctx.doGet({parameter:{view:'stage',id}}).show.images,pics);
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

test('each new enquiry is mailed once to the office, and a mail limit never loses an enquiry',()=>{
  const f=fixture();
  const enquiry={action:'inquiry',program:'rental',organization:'극단 마당',date:inDays(40),place:'송유당',attendees:'120',reply:'group@example.test',
    details:'송유당 대관 문의',consent:'2026-12-06',requestId:randomUUID(),website:''};
  const sent=f.post(enquiry);
  assert.equal(f.post(enquiry).receipt,sent.receipt);
  assert.equal(f.mail.length,1,'a repeated submission sends no second mail');
  const letter=f.mail[0];
  assert.equal(letter.to,'92@pusanminsok.or.kr');assert.equal(letter.replyTo,'group@example.test');
  assert.match(letter.subject,/대관 문의.*송유당 대관.*극단 마당/);assert.match(letter.body,new RegExp(sent.receipt));
  f.setQuota(25);
  assert.equal(f.post({...enquiry,requestId:randomUUID()}).ok,true);assert.equal(f.mail.length,1);
});

test('the audience finds its bookings with the email and its booking password, and can set a new one by mail',()=>{
  const f=theatre();
  const pw=f.office('adminStageGroup',{name:'극단 마당',login:'madang',status:'사용',email:'group@example.test'}).result.password;
  const session=f.post({action:'stage-login',login:'madang',password:pw}).session;
  const one=f.post({action:'stage-save',session,show:show()}).id, two=f.post({action:'stage-save',session,show:show({title:'정월 국악 산책',date:inDays(20)})}).id;
  assert.equal(f.post(seat({show:one,password:''})).code,'INVALID','a booking needs a password');
  assert.equal(f.post(seat({show:one,password:'abc'})).code,'INVALID','of four characters or more');
  const a=f.post(seat({show:one,password:'my secret'})).booking, b=f.post(seat({show:two,password:'my secret'})).booking;
  const c=f.post(seat({show:two,password:'another pw',count:'2'})).booking;
  assert.ok(!JSON.stringify(f.tables.get('송유당 예매')).includes('my secret'),'only a check value is stored');
  const mine=f.post({action:'stage-lookup',email:'fan@example.test',password:'my secret'});
  assert.deepEqual(mine.bookings.map(x=>x.receipt),[a.receipt,b.receipt],'every booking with that email and password, earliest show first');
  assert.deepEqual(f.post({action:'stage-lookup',email:'fan@example.test',password:'another pw'}).bookings.map(x=>x.receipt),[c.receipt]);
  assert.equal(f.post({action:'stage-lookup',email:'other@example.test',password:'my secret'}).code,'STAGE_NOT_FOUND');
  assert.equal(f.post({action:'stage-cancel',receipt:a.receipt,email:'fan@example.test',password:'another pw'}).code,'STAGE_NOT_FOUND','a cancel needs the password of that booking');
  // A forgotten password: the same answer for an address with no bookings, and no mail goes there.
  const before=f.mail.length;
  assert.equal(f.post({action:'stage-forgot',email:'nobody@example.test'}).ok,true);assert.equal(f.mail.length,before);
  assert.equal(f.post({action:'stage-forgot',email:'Fan@example.test'}).ok,true);
  const letter=f.mail.at(-1);assert.equal(letter.to,'fan@example.test');assert.match(letter.subject,/비밀번호/);
  const code=letter.body.match(/확인 번호: (\d{6})/)[1];
  const wrong=String((Number(code)+1)%1000000).padStart(6,'0');
  assert.equal(f.post({action:'stage-reset',email:'fan@example.test',code:wrong,password:'brand new'}).code,'STAGE_CODE');
  const reset=f.post({action:'stage-reset',email:'fan@example.test',code,password:'brand new'});
  assert.equal(reset.ok,true);assert.equal(reset.bookings.length,3,'the new password covers every booking with that email');
  assert.equal(f.post({action:'stage-reset',email:'fan@example.test',code,password:'again new'}).code,'STAGE_CODE','a number works once');
  assert.equal(f.post({action:'stage-lookup',email:'fan@example.test',password:'my secret'}).code,'STAGE_NOT_FOUND');
  assert.equal(f.post({action:'stage-cancel',receipt:c.receipt,email:'fan@example.test',password:'brand new'}).ok,true);
  // Five wrong numbers end the number; repeated look-ups are slowed down.
  f.post({action:'stage-forgot',email:'fan@example.test'});
  const next=f.mail.at(-1).body.match(/확인 번호: (\d{6})/)[1], bad=String((Number(next)+7)%1000000).padStart(6,'0');
  for(let i=0;i<5;i++)assert.equal(f.post({action:'stage-reset',email:'fan@example.test',code:bad,password:'brand new 2'}).code,'STAGE_CODE');
  assert.equal(f.post({action:'stage-reset',email:'fan@example.test',code:next,password:'brand new 2'}).code,'STAGE_CODE');
  for(let i=0;i<5;i++)f.post({action:'stage-lookup',email:'fan@example.test',password:'wrong '+i});
  assert.equal(f.post({action:'stage-lookup',email:'fan@example.test',password:'brand new'}).code,'RATE_LIMIT');
  f.advance(11*60*1000);
  assert.equal(f.post({action:'stage-lookup',email:'fan@example.test',password:'brand new'}).bookings.length,3);
});

test('the status board counts anonymous visits by source and keeps search checks and promotions',()=>{
  const f=fixture();
  const hit=data=>f.post({action:'hit',kind:'view',page:'index',source:'direct',lang:'ko',device:'mobile',...data});
  assert.equal(hit({kind:'visit',source:'naver',host:'search.naver.com'}).ok,true);
  hit({page:'hakchum',source:'naver'});
  hit({kind:'visit',page:'schools',source:'campaign',campaign:'2027 학교 안내문',medium:'email'});
  hit({kind:'inquiry',page:'inquire',source:'campaign',campaign:'2027 학교 안내문',medium:'email'});
  hit({kind:'visit',page:'en/index',source:'ai',host:'chatgpt.com',lang:'en',device:'desktop'});
  // Nothing outside the known shapes is stored: a formula, an unknown kind, a path with slashes or dots.
  assert.equal(hit({kind:'click'}).code,'INVALID');
  assert.equal(hit({page:'../admin'}).code,'INVALID');
  assert.equal(hit({source:'facebook'}).code,'INVALID');
  hit({kind:'visit',source:'sns',campaign:'=HYPERLINK("x")',host:'evil site'});
  const visits=f.tables.get('방문 기록');
  assert.deepEqual(visits[0].slice(0,5),['날짜','시각','종류','페이지','유입']);
  assert.equal(visits.length,7,'six hits and the header row');
  assert.equal(visits.at(-1)[6],'HYPERLINK("x")','a formula sign is dropped from free text');
  assert.equal(visits.at(-1)[5],'','an odd referring host is left out');
  const auth=f.post({action:'office-web-login',password:f.password});
  const command=(operation,data)=>f.post({action:'office-web-command',session:auth.session,operation,data});
  assert.equal(f.post({action:'office-web-command',session:'nope',operation:'adminBoard'}).ok,false,'the board needs the office password');
  const board=command('adminBoard',{days:7}).result;
  assert.equal(board.days,7);assert.equal(board.daily.length,7);
  assert.deepEqual(board.total,{visits:4,views:5,inquiry:1,hire:0,booking:0},'a visit is also a page view');
  assert.deepEqual(board.pages.slice(0,1).map(x=>[x.key,x.views,x.visits]),[['index',2,2]]);
  assert.deepEqual(board.sources.map(x=>[x.key,x.visits]),[['naver',1],['campaign',1],['ai',1],['sns',1]]);
  assert.equal(board.campaigns[0].key,'2027 학교 안내문\u0001email');assert.equal(board.campaigns[0].actions,1);
  assert.deepEqual(board.sites.map(x=>x.key).sort(),['chatgpt.com','search.naver.com']);
  // Search checks and promotions are kept, listed newest first and can be removed.
  const check=command('adminBoardCheck',{day:'2026-12-09',category:'동래학춤',term:'동래학춤 공연',engine:'네이버',result:'1쪽 3위',memo:''});
  assert.match(check.result.id,/^C[A-Z0-9]{12}$/);
  assert.equal(command('adminBoardCheck',{day:'2026-12-09',term:'동래학춤',engine:'야후',result:'없음'}).ok,false,'only the listed engines');
  command('adminBoardPromo',{day:'2026-12-08',channel:'인스타그램',text:'송년 공연 안내',campaign:'송년공연',link:'https://kim30707.github.io/busan-folk-arts/theater.html?utm_source=instagram'});
  assert.equal(command('adminBoardPromo',{day:'2026-12-08',channel:'메일',text:'안내',link:'javascript:alert(1)'}).ok,false);
  const after=command('adminBoard',{days:30}).result;
  assert.equal(after.checks[0].term,'동래학춤 공연');assert.equal(after.promos[0].channel,'인스타그램');
  assert.equal(after.google,null,'no Google figures before the Search Console copy runs');
  // Two weekly copies of Search Console figures: the latest position is weighted by impressions over its pages.
  f.tables.set('구글 검색 성과',[['가져온 날짜','기간 시작','기간 끝','검색어','페이지','클릭','노출','클릭률(%)','평균 순위'],
    ['2026-12-07','2026-11-07','2026-12-04','동래학춤','/hakchum.html','1','10','10','8'],
    ['2026-12-14','2026-11-14','2026-12-11','동래학춤','/hakchum.html','3','30','10','4'],
    ['2026-12-14','2026-11-14','2026-12-11','동래학춤','/films.html','0','10','0','8'],
    ['2026-12-14','2026-11-14','2026-12-11','송유당 대관','/rental.html','2','5','40','1.5']]);
  const google=command('adminBoard',{days:30}).result.google;
  assert.equal(google.copied,'2026-12-14');assert.equal(google.previous,'2026-12-07');
  assert.deepEqual(google.queries[0],{query:'동래학춤',clicks:3,impressions:40,position:5,before:8,page:'/hakchum.html'});
  assert.equal(google.queries[1].before,null);
  command('adminBoardCheck',{remove:check.result.id});
  assert.equal(command('adminBoard',{days:30}).result.checks.length,0);
});

test('visit rows stop at the daily cap and old rows are cleared by the daily clean-up',()=>{
  const f=fixture();
  const visit={action:'hit',kind:'view',page:'index',source:'direct'};
  const rows=f.tables.get('방문 기록')??(f.post(visit),f.tables.get('방문 기록'));
  const today=rows[1][0],cap=vm.runInContext('BOARD_DAY_CAP_',f.ctx);
  // Pretend the day is nearly full, with the cache forgotten, so the count is read back from the sheet.
  for(let i=rows.length-1;i<cap-1;i++)rows.push([today,'','view','index','direct','','','','desktop','ko']);
  f.ctx.CacheService.getScriptCache().remove('board-day:'+today);
  f.post(visit);f.post(visit);f.post(visit);
  assert.equal(rows.length-1,cap,'no row past the cap');
  rows.splice(1,0,['2020-01-01','','view','index','direct','','','','desktop','ko']);
  f.ctx.expireBoard_();
  assert.ok(rows.slice(1).every(r=>r[0]===today),'rows older than about thirteen months go');
});
