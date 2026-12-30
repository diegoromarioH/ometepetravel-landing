// Local matches only. A missing service never becomes a line across the island.
export const names = {
  moyogalpa: 'Moyogalpa', altagracia: 'Altagracia', 'san-jose-del-sur': 'San José del Sur',
  'el-quino': 'El Quino', 'santo-domingo': 'Santo Domingo', 'santa-cruz': 'Santa Cruz',
  balgue: 'Balgüe', merida: 'Mérida'
}
const slug = s => String(s ?? '').normalize('NFD').replace(/\p{M}/gu,'')
  .trim().toLowerCase().replace(/\s+/g,'-')
export function transportRouteStops(service) {
  const parts = String(service?.route || '').split(/\s*(?:→|↔|->|–|—|\s-\s)\s*/).filter(Boolean)
  return (parts.length > 1 ? parts : [service?.origin, service?.destination].filter(Boolean))
    .map(s => String(s).trim())
}
const M = 'moyogalpa', J = 'san-jose-del-sur', A = 'altagracia', Q = 'el-quino'
const S = 'santa-cruz', D = 'santo-domingo', B = 'balgue', R = 'merida'
// Ordered junctions are a tracing guide, not a list of scheduled bus stops.
// A through trip explicitly listed via Altagracia traverses the Q–A link
// twice. Never infer a direct shortcut at El Quino from two endpoints.
const corridors = [[M,J,Q,A],[A,Q,D,S,B],[A,Q,D,S,R],[M,J,Q,A,Q,D,S,B],
  [M,J,Q,A,Q,D,S,R],[S,R],[A,Q,D,S],[S,B]]
export function itineraries(route) {
  const stops = transportRouteStops(route)
  const alternatives = stops.map(s => s.split('/').map(slug))
  if (stops.length < 2 || alternatives.slice(1,-1).some(x=>x.length>1)) return []
  const result = []
  for (const origin of alternatives[0]) for (const destination of alternatives.at(-1)) {
    const via = alternatives.slice(1,-1).flat()
    const course = corridors.flatMap(row=>[row, [...row].reverse()]).find(row=>{
      if (row[0] !== origin || row.at(-1) !== destination) return false
      if (row.includes(M) && row.includes(R) && !via.includes(A)) return false
      let next = 0
      for (const name of via) {
        next = row.indexOf(name,next+1)
        if (next<0 || next===row.length-1) return false
      }
      return true
    })
    if (!course) return []
    result.push(course)
  }
  return result
}

// All three road paths in this asset use absolute cubic Béziers. Cut at
// existing vertices, retaining both original control points of each curve.
export function readRoads(svg) {
  const points = {}
  for (const [,key,x,y] of svg.matchAll(/<circle id="punto-([^"]+)" cx="([\d.]+)" cy="([\d.]+)"/g)) {
    points[key] = [+x,+y]
  }
  const links = new Map()
  function sliceRoad(id, order) {
    const d = svg.split('id="'+id+'" d="')[1]?.split('"')[0]
    if(!d || !/^M[\d. ]+(?:C[\d. ]+)+(?:Z)?$/.test(d)) return
    const [start,...tail] = d.replace(/ Z$/, '').slice(1).split(' C').map(s=>s.trim().split(/\s+/).map(Number))
    let last = start
    const pieces = tail.map(c=>{
      const section = [last,c.slice(0,2),c.slice(2,4),c.slice(4)]
      last = section[3]
      return section
    })
    let from = 0
    for(let k=1;k<order.length;k++) {
      const a = order[k-1], b = order[k]
      if (String(pieces[from]?.[0])!==String(points[a])) return
      const to = pieces.findIndex((p,i)=> i>=from && String(p[3])===String(points[b]))
      if(to<0) return
      const part = pieces.slice(from,to+1)
      links.set(a+'/'+b,part)
      links.set(b+'/'+a,[...part].reverse().map(p=>[...p].reverse()))
      from=to+1
    }
  }
  sliceRoad('vuelta-oeste',[Q,J,M,A,Q])
  sliceRoad('el-quino-santa-cruz',[Q,D,S])
  sliceRoad('vuelta-este',[S,B,R,S])
  function trace(course) {
    if(!course || course.length<2) return ''
    let d = 'M'+points[course[0]]
    for(let i=1;i<course.length;i++) {
      const section=links.get(course[i-1]+'/'+course[i])
      if(!section) return ''
      for (const [,c1,c2,end] of section) d+=' C'+c1+' '+c2+' '+end
    }
    return d
  }
  return {points,trace}
}
