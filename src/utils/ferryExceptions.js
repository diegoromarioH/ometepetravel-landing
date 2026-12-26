// Date-specific vessel schedules; regular weekly records remain unchanged.
const TZ='America/Managua';
const WEEKDAYS=['dom','lun','mar','mie','jue','vie','sab'];
const normalize=value=>String(value||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const dateFormat=new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'});
export function localFerryDate(now=new Date()){
  const parts=Object.fromEntries(dateFormat.formatToParts(now).map(p=>[p.type,p.value]));
  return parts.year+'-'+parts.month+'-'+parts.day;
}
export function ferryDateOffset(date,offset){
  const next=new Date(date+'T12:00:00Z');next.setUTCDate(next.getUTCDate()+offset);
  return next.toISOString().slice(0,10);
}
function weekday(date){return WEEKDAYS[new Date(date+'T12:00:00Z').getUTCDay()]}
export function ferryExceptions(settings){
  return Array.isArray(settings)?settings.filter(e=>e&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&typeof e.vesselGroup==='string'&&Array.isArray(e.departures)):[];
}
export function departuresForDate(regular,exceptions,date){
  const overrides=ferryExceptions(exceptions).filter(e=>e.date===date);
  const matches=(row,group)=>normalize(row.boat)===normalize(group)||normalize(row.boat).startsWith(normalize(group)+' ');
  const entries=regular.filter(row=>!overrides.some(e=>matches(row,e.vesselGroup))&&(row.days||[]).some(day=>normalize(day).slice(0,3)===weekday(date)));
  for(const override of overrides){
    for(const departure of override.departures){
      if(!departure||!/^\d{2}:\d{2}$/.test(departure.time)||typeof departure.route!=='string'||typeof departure.boat!=='string')continue;
      const group=regular.find(row=>row.route===departure.route&&matches(row,override.vesselGroup));
      const route=group||regular.find(row=>row.route===departure.route);
      entries.push({...route,route:departure.route,time:departure.time,boat:departure.boat,contact:group?.contact||'',days:[weekday(date)],specialDate:date});
    }
  }
  return entries.sort((a,b)=>a.time.localeCompare(b.time));
}
export function findNextFerry(regular,exceptions,routes,now=new Date()){
  const date=localFerryDate(now);
  const clock=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);
  const minutes=time=>Number(time.slice(0,2))*60+Number(time.slice(3,5));
  for(let offset=0;offset<=7;offset++){
    const entries=departuresForDate(regular,exceptions,ferryDateOffset(date,offset));
    const next=entries.find(row=>routes.includes(row.route)&&row.weatherStatus!=='cancelled'&&/^\d{2}:\d{2}$/.test(row.time)&&offset*1440+minutes(row.time)-minutes(clock)>=0);
    if(next){const wait=offset*1440+minutes(next.time)-minutes(clock);return {...next,departureDate:ferryDateOffset(date,offset),wait,h:Math.floor(wait/60),m:wait%60}}
  }
}

// A check means the scheduled local time has passed, never a confirmed sailing.
export function ferryRowState(row,todayRows,next,now=new Date()){
  const same=(a,b)=>a?.route===b?.route&&a?.boat===b?.boat&&a?.time===b?.time;
  const todayRow=todayRows.find(entry=>same(entry,row));
  if(!todayRow)return 'other';
  if(todayRow.weatherStatus==='cancelled')return 'cancelled';
  const clock=new Intl.DateTimeFormat('en-GB',{timeZone:TZ,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);
  if(row.time<clock)return 'past';
  if(next?.departureDate===localFerryDate(now)&&same(next,row))return 'next';
  return 'scheduled';
}
