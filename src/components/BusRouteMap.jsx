import React, {useMemo, useState, useRef, useEffect} from 'react'
import svg from '../assets/ometepe-bus.svg?raw'
import {itineraries, names, readRoads, transportRouteStops} from '../utils/busGeometry.mjs'
import './busRouteMap.css'

const {points,trace} = readRoads(svg)
// Trusted local artwork only. Route and catalog data are rendered as React text.
const clean = svg.replace(/ inkscape:[\w-]+="[^"]*"/g,'')
const artwork = clean.slice(clean.indexOf('<g id="isla"'),clean.indexOf('<g id="guias"'))
const captions = clean.slice(clean.indexOf('<g id="guias"'),clean.lastIndexOf('</svg>'))
const words = {
  es:['Ruta de bus','Salida','Llegada','Ver comunidades','Ver recorrido','Trazado pendiente de confirmar','Elegí un destino','Recorrido de referencia','Seleccioná una ruta','Recorrido por carretera','Deslizá para explorar el mapa'],
  en:['Bus route','From','To','See communities','See route','Route not yet confirmed','Choose a destination','Illustrative route','Select a route','Road route','Scroll to explore the map'],
  de:['Buslinie','Abfahrt','Ziel','Orte anzeigen','Route anzeigen','Strecke noch nicht bestätigt','Ziel auswählen','Ungefähre Strecke','Route auswählen','Streckenverlauf','Zum Erkunden scrollen']
}
const bounds='16 -29 1140 808'
const locations={
  moyogalpa:[223,224],altagracia:[634,122],merida:[627,557,'end'],
  balgue:[835,365],'san-jose-del-sur':[369,467,'middle'],
  'el-quino':[573,239,'end'],'santo-domingo':[718,308],
  'santa-cruz':[752,459]
}
function routeFrame(course) {
  if(!course) return bounds
  if(course.includes('moyogalpa')) {
    if(course.includes('balgue')) return '96 50 890 466'
    return course.includes('merida')?'77 51 870 559':'82 46 738 462'
  }
  return course.includes('merida')?'396 58 542 559':'401 58 562 442'
}

export default function BusRouteMap({route,routes,onChange,language='es',trip=route,children}) {
  const t=words[language]||words.es
  const options=useMemo(()=>itineraries(trip),[trip])
  const [variant,setVariant]=useState(0)
  const [detail,setDetail]=useState(false)
  const [menuOpen,setMenuOpen]=useState(false)
  const selectorRef=useRef(null)
  useEffect(()=>setVariant(0),[route])
  useEffect(()=>setDetail(false),[trip])
  useEffect(()=>{
    const close=e=>{if(selectorRef.current&&!selectorRef.current.contains(e.target))setMenuOpen(false)}
    const escape=e=>{if(e.key==='Escape')setMenuOpen(false)}
    document.addEventListener('pointerdown',close)
    document.addEventListener('keydown',escape)
    return()=>{document.removeEventListener('pointerdown',close);document.removeEventListener('keydown',escape)}
  },[])
  const frame=useRef(null)
  const [compact,setCompact]=useState(false)
  useEffect(()=>{
    if(!window.ResizeObserver) return
    const ro=new ResizeObserver(([entry])=>setCompact(entry.contentRect.width<550))
    ro.observe(frame.current)
    return ()=>ro.disconnect()
  },[])
  const matched=options[variant]||options[0]
  const known=transportRouteStops(trip).map(s=>Object.keys(names).find(id=>names[id]===s))
  const course=matched || (known.length>=2 && known.every(Boolean)?known:null)
  const path=trace(matched)
  const from=course?.[0], to=course?.at(-1)
  const showAll=detail||!course
  const viewBox=showAll||!compact?bounds:routeFrame(course)
  const size=compact?Number(viewBox.split(' ')[2])/25:23
  const label=course?names[from]+' → '+names[to]+(path?'':' · '+t[5]):route?t[5]:t[8]
  const stops=course ? [from,...(course.includes('altagracia')&&from!=='altagracia'&&to!=='altagracia'?['altagracia']:[]),to] : []
  return <section className="ot-busmap" aria-label={t[0]}>
    <div className="ot-busmap-side">
      <div className="ot-busmap-route" ref={selectorRef}>
        <span>{t[0]}</span>
        <button
          type="button"
          className="ot-busmap-select-trigger"
          disabled={!routes.length}
          aria-haspopup="listbox"
          aria-expanded={menuOpen}
          aria-controls="ot-busmap-route-options"
          onClick={()=>setMenuOpen(v=>!v)}
          onKeyDown={e=>{if((e.key==='ArrowDown'||e.key==='Enter'||e.key===' ')&&!menuOpen){e.preventDefault();setMenuOpen(true)}}}
        >
          <span>{route?.route || (route?.origin&&route?.destination?[route.origin,route.destination].join(' → '):t[8])}</span>
        </button>
        {menuOpen&&<div id="ot-busmap-route-options" className="ot-busmap-select-menu" role="listbox" aria-label={t[0]}>
          {routes.map((r,i)=>{
            const routeName=r.route || [r.origin,r.destination].filter(Boolean).join(' → ')
            const selected=r===route
            return <button
              type="button"
              role="option"
              aria-selected={selected}
              className="ot-busmap-select-option"
              key={i}
              onClick={()=>{onChange(r);setMenuOpen(false)}}
            >
              <span>{routeName}</span>{selected&&<b aria-hidden="true">✓</b>}
            </button>
          })}
        </div>}
      </div>
      {children}
      {options.length>1&&<div className="ot-busmap-forks" role="group" aria-label={t[6]}>
        {options.map((c,i)=><button type="button" key={i} aria-pressed={course===c} onClick={()=>{setVariant(i);setDetail(false)}}>
          {names[c[0]===options[0][0]?c.at(-1):c[0]]}
        </button>)}
      </div>}
      <div aria-live="polite" aria-atomic="true" className="ot-busmap-summary">
        {course?<>{[from,to].map((s,i)=><div key={s+i}><span>{t[i+1]}</span><strong>{names[s]}</strong></div>)}</>:<strong>{label}</strong>}
      </div>
      {path&&<button type="button" className="ot-busmap-mode" onClick={()=>setDetail(v=>!v)} aria-pressed={detail}>{detail?t[4]:t[3]}</button>}
      <span className="ot-busmap-note">{showAll?t[10]:path?t[7]:t[5]}</span>
    </div>
    <div ref={frame} className="ot-busmap-frame">
      <div key={String(showAll)} className={'ot-busmap-canvas'+(showAll?' all':'')} tabIndex={showAll?0:undefined}>
        <svg viewBox={viewBox} role="img" aria-label={t[9]+' · '+label} xmlns="http://www.w3.org/2000/svg">
          <g className="ot-busmap-base" dangerouslySetInnerHTML={{__html:artwork}}/>
          {path&&<g fill="none" strokeLinecap="round" strokeLinejoin="round">
            <path d={path} stroke="#fff" strokeWidth="15"/>
            <path d={path} stroke="#112e28" strokeWidth="11"/>
            <path key={path} className="ot-busmap-trace" d={path} stroke="#c8f135" strokeWidth="6" pathLength="1"/>
          </g>}
          {showAll?<g dangerouslySetInnerHTML={{__html:captions}}/>:
            Object.entries(locations).map(([id,[x,y,anchor]])=>{
              const active=course.includes(id)
              if(compact&&(!active || (size>28 && (id==='santo-domingo'||id==='el-quino'))))return null
              const [cx,cy]=points[id]
              const isEnd=id===from||id===to
              return <g key={id}>
                <circle cx={cx} cy={cy} r={stops.includes(id)?size*.79:6} stroke="white" strokeWidth="3" fill={isEnd?'#112e28':'#bd4724'}/>
                {stops.includes(id)&&<text x={cx} y={cy+size*.31} textAnchor="middle" fontSize={size*.9} fontWeight="800" fill={id===from?'#c8f135':'white'}>{stops.indexOf(id)+1}</text>}
                <text x={x} y={y} textAnchor={anchor||'start'} fill={active?'#123d3c':'#567670'} stroke="#fff"
                  strokeWidth="5" paintOrder="stroke" fontSize={size} fontWeight={isEnd?800:600}>{names[id]}</text>
              </g>
            })}
        </svg>
      </div>
    </div>
  </section>
}
