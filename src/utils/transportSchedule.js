// Group departures by their actual service-day sets, without assuming unknown days.
const WEEK=['Lunes','Martes','Miércoles','Jueves','Viernes','Sábado','Domingo'];
const aliases=[
  ['lun','lunes','mon','monday','mo','montag'],
  ['mar','martes','tue','tues','tuesday','di','dienstag'],
  ['mie','mier','miercoles','wed','wednesday','mi','mittwoch'],
  ['jue','jueves','thu','thur','thurs','thursday','do','donnerstag'],
  ['vie','viernes','fri','friday','fr','freitag'],
  ['sab','sabado','sat','saturday','sa','samstag'],
  ['dom','domingo','sun','sunday','so','sonntag'],
];
const normalized=value=>String(value??'').trim().toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/\.$/,'');
const dayIndex=new Map(aliases.flatMap((names,i)=>names.map(name=>[name,i])));
const dailyAliases=new Set(['todos los dias','todos','diario','diariamente','every day','daily','taglich']);
function canonicalDays(input){
  const values=Array.isArray(input)?input:input?[input]:[];
  const known=new Set(),unknown=new Map();
  for(const raw of values){
    const key=normalized(raw);
    if(!key)continue;
    if(dailyAliases.has(key)){WEEK.forEach((_,i)=>known.add(i));continue}
    if(dayIndex.has(key)){known.add(dayIndex.get(key));continue}
    if(!unknown.has(key))unknown.set(key,String(raw).trim());
  }
  const sortedKnown=[...known].sort((a,b)=>a-b);
  const sortedUnknown=[...unknown.entries()].sort(([a],[b])=>a.localeCompare(b));
  return {
    key:JSON.stringify([sortedKnown,sortedUnknown.map(([key])=>key)]),
    everyDay:sortedKnown.length===WEEK.length&&sortedUnknown.length===0,
    days:[...sortedKnown.map(i=>WEEK[i]),...sortedUnknown.map(([,label])=>label)]
  };
}
export function groupTransportDepartures(departures=[]){
  const groups=new Map();
  for(const departure of departures||[]){
    const {key,days,everyDay}=canonicalDays(departure.days);
    if(!groups.has(key))groups.set(key,{key,days,everyDay,times:[]});
    groups.get(key).times.push(departure.time);
  }
  return [...groups.values()];
}
export function sameTransportRoute(a,b){
  const clean=value=>normalized(value).replace(/\s*(?:→|->)\s*/g,'→').replace(/\s+/g,' ');
  return clean(a)===clean(b);
}
