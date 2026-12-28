// Waitimo – Service Worker für Benachrichtigungen aufs Handy (auch bei gesperrtem Bildschirm)
const DB='https://waitimo-2466d-default-rtdb.europe-west1.firebasedatabase.app/q/';
const TXT={"de": {"now": "Sie sind dran!", "nowB": "Bitte kommen Sie jetzt.", "soon": "Sie sind gleich dran!", "soonB": "Sie sind gleich dran! Bitte kommen Sie in den nächsten {n} Minuten.", "gen": "Neuigkeiten zu Ihrer Wartenummer."}, "en": {"now": "It's your turn!", "nowB": "Please come now.", "soon": "You're almost up!", "soonB": "You're almost up! Please come within the next {n} minutes.", "gen": "News about your queue number."}, "tr": {"now": "Sıra sizde!", "nowB": "Lütfen şimdi gelin.", "soon": "Sıranız gelmek üzere!", "soonB": "Sıranız gelmek üzere! Lütfen {n} dakika içinde gelin.", "gen": "Sıra numaranızla ilgili yeni bilgi."}, "ar": {"now": "حان دورك!", "nowB": "يرجى الحضور الآن.", "soon": "اقترب دورك!", "soonB": "اقترب دورك! يرجى الحضور خلال {n} دقائق.", "gen": "مستجدات بخصوص رقم انتظارك."}, "ru": {"now": "Ваша очередь!", "nowB": "Пожалуйста, подойдите сейчас.", "soon": "Скоро ваша очередь!", "soonB": "Скоро ваша очередь! Пожалуйста, подойдите в течение {n} мин.", "gen": "Новости по вашему номеру в очереди."}, "pl": {"now": "Teraz Państwa kolej!", "nowB": "Prosimy przyjść teraz.", "soon": "Zaraz Państwa kolej!", "soonB": "Zaraz Państwa kolej! Prosimy przyjść w ciągu {n} minut.", "gen": "Nowe informacje o Państwa numerze."}, "uk": {"now": "Ваша черга!", "nowB": "Будь ласка, підійдіть зараз.", "soon": "Ваша черга вже скоро!", "soonB": "Ваша черга вже скоро! Будь ласка, прийдіть протягом {n} хв.", "gen": "Новини щодо вашого номера в черзі."}};
// Terminanfragen: bestätigt, abgelehnt
const RQT={"de": ["Termin bestätigt", "Termin leider nicht möglich", "Bitte suchen Sie sich eine andere Zeit aus."], "en": ["Appointment confirmed", "Appointment not possible", "Please choose another time."], "tr": ["Randevu onaylandı", "Randevu maalesef mümkün değil", "Lütfen başka bir saat seçin."], "ar": ["تم تأكيد الموعد", "الموعد غير ممكن للأسف", "يرجى اختيار وقت آخر."], "ru": ["Запись подтверждена", "К сожалению, запись невозможна", "Пожалуйста, выберите другое время."], "pl": ["Termin potwierdzony", "Termin niestety niemożliwy", "Prosimy wybrać inną godzinę."], "uk": ["Запис підтверджено", "На жаль, запис неможливий", "Будь ласка, виберіть інший час."]};
// Erinnerung an einen Termin
const RMT={de:'Erinnerung an Ihren Termin',en:'Reminder: your appointment',tr:'Randevu hatırlatması',ar:'تذكير بموعدك',ru:'Напоминание о вашей записи',pl:'Przypomnienie o terminie',uk:'Нагадування про ваш запис'};
const day=(t,l)=>new Date(t).toLocaleString(l==='ar'?'ar-u-nu-latn':l||'de',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'});
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
async function me(){try{const c=await caches.open('waitimo');const r=await c.match(new URL('__me',self.registration.scope).href);return r?await r.json():null}catch(e){return null}}
self.addEventListener('push',e=>e.waitUntil((async()=>{
  const m=await me()||{},L=TXT[m.lang]||TXT.de;let title='Waitimo',body=L.gen;
  try{if(m.t){await new Promise(r=>setTimeout(r,1500));
    const v=await(await fetch(DB+m.t+'/s.json',{cache:'no-store'})).json();const o=JSON.parse(v);
    const rq=m.rq&&(o.rq||[]).find(x=>x[0]===m.rq);if(rq&&rq[1]==='ok')m.id=rq[2]; // aus der Anfrage ist ein Termin geworden
    const cur=(o.cur||[]).find(x=>x.i===m.id),p=(o.l||[]).find(x=>x.i===m.id);
    if(cur){title=L.now;body=cur.n+' · '+L.nowB}
    else if((!rq||rq[1]==='ok')&&!(p&&p.s!=='w')&&(o.rm||[]).some(x=>x[0]===m.id)){title=RMT[m.lang]||RMT.de;body=day(o.rm.find(x=>x[0]===m.id)[1],m.lang)}
    else if(rq&&!(p&&p.s==='n')){const R=RQT[m.lang]||RQT.de;title=rq[1]==='ok'?R[0]:R[1];body=rq[1]==='ok'?new Date(rq[3]).toLocaleString(m.lang==='ar'?'ar-u-nu-latn':m.lang||'de',{weekday:'long',day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):R[2]}
    else if(p){title=L.soon;body=p.n+' · '+L.soonB.replace(L.soon,'').trim().replace('{n}',o.c||10)}}}catch(x){}
  await self.registration.showNotification(title,{body,icon:'icon-192.png',badge:'icon-192.png',vibrate:[400,150,400,150,400],tag:'waitimo',renotify:true,requireInteraction:true,data:{url:m.url||self.registration.scope}});
})()));
self.addEventListener('notificationclick',e=>{e.notification.close();e.waitUntil((async()=>{
  const url=(e.notification.data&&e.notification.data.url)||self.registration.scope;
  const cs=await clients.matchAll({type:'window',includeUncontrolled:true});
  for(const c of cs){if(c.url.split('#')[0]===url.split('#')[0]&&'focus' in c)return c.focus()}
  return clients.openWindow(url)})())});
