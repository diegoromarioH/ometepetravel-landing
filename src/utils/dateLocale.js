export function displayDate(iso){
 const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso||''));
 return m?m[3]+'/'+m[2]+'/'+m[1]:'';
}
export function parseDayMonthYear(text){
 const m=/^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(text||'').trim());
 if(!m)return '';
 const day=+m[1],month=+m[2],year=+m[3];
 const date=new Date(Date.UTC(year,month-1,day));
 if(date.getUTCFullYear()!==year||date.getUTCMonth()!==month-1||date.getUTCDate()!==day)return '';
 return m[3]+'-'+m[2]+'-'+m[1];
}
