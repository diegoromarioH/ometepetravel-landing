import React,{useEffect,useRef,useState} from 'react';
import {AnimatePresence,useReducedMotion} from 'framer-motion';
import * as motion from 'framer-motion/m';
import {Heart,X,Search,ArrowUpRight,ChevronLeft,ChevronRight,SlidersHorizontal} from 'lucide-react';
export const spring={type:'spring',stiffness:380,damping:32};
export const curve=[.22,1,.36,1];
const key='ot-saved-public-v1';
function readSaved(){try{const x=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(x)?x:[]}catch{return []}}
function useSaved(){
 const [items,setItems]=useState(readSaved);
 useEffect(()=>{const sync=()=>setItems(readSaved());window.addEventListener('ot:saved',sync);window.addEventListener('storage',sync);return()=>{window.removeEventListener('ot:saved',sync);window.removeEventListener('storage',sync)}},[]);
 return items;
}
export function SaveButton({item,label}){
 const items=useSaved(),saved=items.some(x=>x.href===item.href),reduce=useReducedMotion();
 function toggle(e){e.preventDefault();e.stopPropagation();const next=saved?readSaved().filter(x=>x.href!==item.href):[...readSaved().filter(x=>x.href!==item.href),item];try{localStorage.setItem(key,JSON.stringify(next));window.dispatchEvent(new Event('ot:saved'))}catch{}}
 return <motion.button className="ot-app-save" type="button" aria-label={label+' '+item.name} aria-pressed={saved} onClick={toggle} whileTap={reduce?undefined:{scale:.88}} transition={spring}><Heart size={20} fill={saved?'currentColor':'none'}/></motion.button>
}
export function SavedSheet({lang,open,onClose}){
 const items=useSaved(),ref=useRef(null),reduced=useReducedMotion();
 const copy={es:['Guardados','Todavía no has guardado lugares. Toca el corazón de una tarjeta para comenzar.','Cerrar','Quitar'],en:['Saved','No saved places yet. Tap a heart to get started.','Close','Remove'],de:['Gespeichert','Noch keine Orte gespeichert. Tippe auf ein Herz.','Schließen','Entfernen']}[lang];
 useEffect(()=>{if(open&&!ref.current?.open)ref.current?.showModal();else if(!open&&ref.current?.open)ref.current.close()},[open]);
 return <dialog className="ot-app-dialog" ref={ref} onCancel={onClose} onClose={onClose} onClick={e=>{if(e.target===ref.current)onClose()}}><motion.div className="ot-app-sheet" initial={reduced?false:{y:24,opacity:0}} animate={{y:0,opacity:1}} transition={spring}><header><h2>{copy[0]}</h2><button type="button" aria-label={copy[2]} onClick={onClose}><X/></button></header>{items.length?<div className="ot-app-saved-list">{items.map(item=><div key={item.href}><a href={item.href} onClick={onClose}>{item.img&&<img src={item.img} alt="" loading="lazy"/>}<span>{item.name}</span><ArrowUpRight size={18}/></a><SaveButton item={item} label={copy[3]}/></div>)}</div>:<p>{copy[1]}</p>}</motion.div></dialog>
}
export function ActivePills({options,value,onChange,ariaLabel,id}){
 const reduce=useReducedMotion();
 return <div className="ot-app-pills" role="group" aria-label={ariaLabel}>{options.map(o=><motion.button key={o.value} type="button" aria-pressed={o.value===value} onClick={()=>onChange(o.value)} whileTap={reduce?undefined:{scale:.96}}>{o.value===value&&<motion.span aria-hidden="true" className="ot-app-pill-bg" initial={false}/>}<span>{o.label}</span></motion.button>)}</div>
}
export function CatalogSearch({items,lang,openFilters}){
 const [q,setQ]=useState(''),[focused,setFocused]=useState(false),reduced=useReducedMotion(),input=useRef(null);
 const copy={es:['¿Qué quieres explorar?','Buscar','Filtros','Sin resultados'],en:['What would you like to explore?','Search','Filters','No results'],de:['Was möchtest du entdecken?','Suchen','Filter','Keine Ergebnisse']}[lang];
 const normalize=v=>String(v||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const found=q.trim()?items.filter(x=>normalize(x.name+' '+(x.type||'')).includes(normalize(q))).slice(0,8):[];
 return <div className="ot-app-search" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))setFocused(false)}}><div className="ot-app-search-field flex items-center gap-3"><Search size={21}/><input ref={input} type="search" placeholder={copy[0]} aria-label={copy[1]} value={q} onFocus={()=>setFocused(true)} onChange={e=>{setQ(e.target.value);setFocused(true)}} onKeyDown={e=>{if(e.key==='Escape'){setFocused(false);input.current.blur()}}}/><motion.button type="button" aria-label={copy[2]} onClick={openFilters} whileTap={reduced?undefined:{scale:.96}}><SlidersHorizontal size={20}/></motion.button></div><AnimatePresence>{focused&&q.trim()&&<motion.div className="ot-app-search-results" initial={reduced?false:{opacity:0,y:-8}} animate={{opacity:1,y:0}} exit={{opacity:0}} transition={{duration:.2,ease:curve}}>{found.length?found.map(x=><a key={x.href} href={x.href} onClick={()=>{setFocused(false);setQ('')}}>{x.img&&<img src={x.img} alt=""/>}<span>{x.name}<small>{x.type}</small></span><ArrowUpRight size={17}/></a>):<p>{copy[3]}</p>}</motion.div>}</AnimatePresence></div>
}
export function DateRangeCalendar({start,end,onStart,onEnd,min,lang,single=false,rental=false}){
 const locale={es:'es-NI',en:'en-US',de:'de-DE'}[lang],text={es:['Mes anterior','Mes siguiente','Selecciona llegada y salida'],en:['Previous month','Next month','Select arrival and departure'],de:['Vorheriger Monat','Nächster Monat','An- und Abreise wählen']}[lang];
 const dateObj=v=>new Date(v+'T12:00:00'),iso=(y,m,d)=>[y,String(m+1).padStart(2,'0'),String(d).padStart(2,'0')].join('-');
 const [month,setMonth]=useState(()=>{const d=dateObj(start||min);return new Date(d.getFullYear(),d.getMonth(),1)});
 const y=month.getFullYear(),m=month.getMonth(),offset=(month.getDay()+6)%7,days=new Date(y,m+1,0).getDate();
 const canBack=iso(y,m,1)>min;
 const select=v=>{if(single){onStart(v);return}if(!start||end||v<start){onEnd('');onStart(v)}else if(v>start)onEnd(v)};
 return <div className="ot-app-calendar"><div className="ot-app-cal-head"><button type="button" disabled={!canBack} aria-label={text[0]} onClick={()=>setMonth(new Date(y,m-1,1))}><ChevronLeft size={20}/></button><strong>{new Intl.DateTimeFormat(locale,{month:'long',year:'numeric'}).format(month)}</strong><button type="button" aria-label={text[1]} onClick={()=>setMonth(new Date(y,m+1,1))}><ChevronRight size={20}/></button></div><p>{single?({es:"Elige la fecha de actividad",en:"Choose the activity date",de:"Datum des Erlebnisses wählen"})[lang]:rental?({es:"Elige inicio y devolución",en:"Choose pick-up and return",de:"Abholung und Rückgabe wählen"})[lang]:text[2]}</p><div className="ot-app-cal-grid">{Array.from({length:7},(_,i)=><small key={'w'+i}>{new Intl.DateTimeFormat(locale,{weekday:'narrow'}).format(new Date(2024,0,1+i))}</small>)}{Array.from({length:offset},(_,i)=><span key={'gap'+i}/>)}{Array.from({length:days},(_,i)=>{const v=iso(y,m,i+1),isStart=v===start,isEnd=v===end,inside=start&&end&&v>start&&v<end;return <button type="button" key={v} disabled={v<min} aria-label={new Intl.DateTimeFormat(locale,{dateStyle:'full'}).format(dateObj(v))} aria-pressed={Boolean(isStart||isEnd||inside)} className={isStart?'start':isEnd?'end':inside?'inside':''} onClick={()=>select(v)}>{i+1}</button>})}</div></div>
}
