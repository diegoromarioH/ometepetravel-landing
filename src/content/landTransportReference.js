const departures=times=>times.map(time=>({time,days:[]}));
const bus=(route,origin,destination,times,fare='Consultar tarifa',note='')=>({
  type:'Bus',route,origin,destination,fare,times:departures(times),note
});

export const LAND_TRANSPORT_REFERENCE=[
  bus('Moyogalpa → Balgüe','Moyogalpa','Balgüe',['08:20','10:15','15:45'],'C$ 22','Elmer Tours también publica 10:20 a. m. y 3:45 p. m. para Balgüe. El primer viaje requiere confirmación.'),
  bus('Altagracia → Balgüe','Altagracia','Balgüe',['04:30','09:30','11:30','13:30','16:30'],'C$ 22'),
  bus('Altagracia → Mérida','Altagracia','Mérida',['10:00','13:00','15:30','16:00','18:00'],'C$ 35','Casa Papaki usa Mérida como referencia. Una fuente en inglés muestra 2:30 p. m. en lugar de 3:30 p. m.; pendiente de confirmar.'),
  bus('Balgüe → Moyogalpa','Balgüe','Moyogalpa',['05:30','13:30'],'Consultar tarifa','Solo estas dos salidas figuran con llegada publicada a Moyogalpa; las demás terminan en Altagracia.'),
  bus('Balgüe → Altagracia','Balgüe','Altagracia',['05:30','08:00','11:00','13:30','14:00','16:30'],'C$ 22','Las salidas de 5:30 a. m. y 1:30 p. m. continúan hasta Moyogalpa.'),
  bus('Altagracia → Moyogalpa','Altagracia','Moyogalpa',['05:00','06:15','09:30','14:30'],'Consultar tarifa','Listado parcial; faltan confirmar salidas adicionales.'),
  bus('Moyogalpa → Mérida','Moyogalpa','Mérida',['14:30','16:40'],'C$ 35','Hay diferencias entre fuentes: 2:40/4:40 p. m. y 2:45/4:30 p. m. Pendiente de confirmar el paso por Altagracia.'),
  bus('Mérida → Moyogalpa','Mérida','Moyogalpa',['04:45','05:45','09:00'],'Consultar tarifa','Casa Papaki usa Mérida como referencia.'),
  bus('Mérida → Altagracia','Mérida','Altagracia',['12:00'],'Consultar tarifa','Casa Papaki usa Mérida como referencia.'),
  bus('Mérida → Santa Cruz','Mérida','Santa Cruz',['14:30'],'Consultar tarifa','Casa Papaki usa Mérida como referencia.'),
  bus('Santa Cruz → Altagracia','Santa Cruz','Altagracia',['15:00'],'Consultar tarifa')
];

const routeKey=value=>String(value||'')
  .normalize('NFD').replace(/\p{Diacritic}/gu,'')
  .toLowerCase().replace(/\s+/g,' ').trim();

export function mergeLandTransportReference(rows=[]){
  const live=(Array.isArray(rows)?rows:[]).filter(row=>{
    const key=routeKey(row?.route);
    return !(key.startsWith('altagracia → balgue')&&key.includes('/ merida'));
  });
  const existing=new Set(live.map(row=>routeKey(row?.route)));
  return [...live,...LAND_TRANSPORT_REFERENCE.filter(row=>!existing.has(routeKey(row.route)))];
}
