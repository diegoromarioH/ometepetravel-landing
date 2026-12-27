import React,{useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Maximize2,Play,Pause,X} from 'lucide-react';


const wrap=(index,total)=>((index%total)+total)%total;
const number=value=>String(value).padStart(2,'0');

export function galleryPreviewWindow(index,total){
  const count=Math.min(total,9);
  const first=-Math.floor((count-1)/2);
  return Array.from({length:count},(_,slot)=>{
    const offset=first+slot;
    return {index:wrap(index+offset,total),offset};
  });
}

const categoryAliases={
  tour:'Experiencias',tours:'Experiencias',experience:'Experiencias',experiences:'Experiencias',experiencia:'Experiencias',experiencias:'Experiencias',
  hotel:'Alojamientos',hotels:'Alojamientos',accommodation:'Alojamientos',accommodations:'Alojamientos',room:'Alojamientos',rooms:'Alojamientos',hospedaje:'Alojamientos',alojamiento:'Alojamientos',alojamientos:'Alojamientos',
  restaurant:'Gastronomía',restaurants:'Gastronomía',restaurante:'Gastronomía',restaurantes:'Gastronomía',food:'Gastronomía',gastronomia:'Gastronomía',
  nature:'Naturaleza',naturaleza:'Naturaleza',destination:'Destinos',destinations:'Destinos',destino:'Destinos',destinos:'Destinos',
};
function categoryOf(photo){
  const raw=typeof photo.category==='string'?photo.category.trim():'';
  if(!raw)return '';
  const normalized=raw.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  return categoryAliases[normalized]||raw;
}

function Filmstrip({photos,index,onSelect,tr}){
  if(!photos.length)return null;
  return <div className="ref-gal-rail" role="group" aria-label={tr('Seleccionar foto')}>
    {galleryPreviewWindow(index,photos.length).map(({index:photoIndex,offset})=>{
      const preview=photos[photoIndex];
      return <button type="button" key={photoIndex} className="ref-gal-thumb" data-offset={offset}
        style={{'--ig-offset':offset,'--ig-distance':Math.abs(offset)}}
        aria-current={photoIndex===index?'true':undefined}
        aria-label={`${tr('Foto')} ${photoIndex+1}: ${preview.place||'Ometepe'}`}
        onClick={()=>onSelect(photoIndex)}>
        <img src={preview.img} alt="" loading="lazy" decoding="async" draggable={false}/><span className="ref-gal-thumb-label">{preview.place||'Ometepe'}</span>
      </button>;
    })}
  </div>;
}

function Controls({index,total,tr,onSelect,playing,onPlayToggle}){
  return <div className="ref-gal-control-row">
    <span className="ref-gal-count" aria-label={`${tr('Foto')} ${index+1} / ${total}`}>{number(index+1)} / {number(total)}</span>
    {total>1&&<div className="ref-gal-navigation">
      <button type="button" className="ref-gal-control" aria-label={tr('Foto anterior')}
        onClick={()=>onSelect(wrap(index-1,total))}><ArrowLeft size={22}/></button>
      {onPlayToggle&&<button type="button" className="ref-gal-control ref-gal-play"
        aria-label={tr(playing?'Pausar galería':'Reproducir galería')} aria-pressed={playing}
        onClick={onPlayToggle}>{playing?<Pause size={18} fill="currentColor"/>:<Play size={18} fill="currentColor"/>}</button>}
      <button type="button" className="ref-gal-control" aria-label={tr('Siguiente foto')}
        onClick={()=>onSelect(wrap(index+1,total))}><ArrowRight size={22}/></button>
    </div>}
  </div>;
}

function useSwipe(onStep){
  const touch=useRef(null);
  return {
    onTouchStart(event){
      if(event.target.closest?.('.ref-gal-filters,.ref-gal-navigation,.ref-gal-toolbar,.ref-gal-rail'))return;
      const finger=event.touches[0];
      touch.current=finger&&event.touches.length===1?{x:finger.clientX,y:finger.clientY}:null;
    },
    onTouchEnd(event){
      const start=touch.current;
      touch.current=null;
      const finger=event.changedTouches[0];
      if(!start||!finger)return;
      const dx=finger.clientX-start.x,dy=finger.clientY-start.y;
      if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.35)onStep(dx<0?1:-1);
    },
    onTouchCancel(){touch.current=null}
  };
}

function ExpandedViewer({photos,index,onSelect,tr}){
  const photo=photos[index];
  const label=photo.place||'Ometepe';
  const swipe=useSwipe(step=>onSelect(wrap(index+step,photos.length)));
  return <div className="ref-gal-viewer-expanded" {...swipe}>
    <img key={photo.img} className="ref-gal-expanded-image" src={photo.img} alt={photo.alt||label} decoding="async" draggable={false}/>
    <div className="ref-gal-expanded-caption" aria-live="polite">
      <strong>{label}</strong>
      {photo.credit&&!/^cortes[ií]a$/i.test(photo.credit.trim())&&<span>{photo.credit}</span>}
    </div>
    <Controls index={index} total={photos.length} tr={tr} onSelect={onSelect}/>
    <Filmstrip photos={photos} index={index} onSelect={onSelect} tr={tr}/>
  </div>;
}

export default function ImmersiveGallery({photos,tr}){
  const [index,setIndex]=useState(0);
  const [category,setCategory]=useState('');
  const [playing,setPlaying]=useState(false);
  const [isOpen,setIsOpen]=useState(false);
  const dialog=useRef(null);
  const categories=[...new Set(photos.map(categoryOf).filter(Boolean))];
  const activeCategory=categories.includes(category)?category:'';
  const visible=activeCategory?photos.filter(photo=>categoryOf(photo)===activeCategory):photos;
  const activeIndex=Math.min(index,Math.max(0,visible.length-1));
  const photo=visible[activeIndex];
  function selectPhoto(next){setPlaying(false);setIndex(next)}
  const swipe=useSwipe(step=>{if(visible.length>1)selectPhoto(wrap(activeIndex+step,visible.length))});
  useEffect(()=>{
    if(isOpen&&dialog.current&&!dialog.current.open)dialog.current.showModal();
  },[isOpen]);
  useEffect(()=>{
    if(!playing||isOpen||visible.length<2)return;
    const timer=setInterval(()=>setIndex(i=>wrap(i+1,visible.length)),5000);
    return ()=>clearInterval(timer);
  },[playing,isOpen,visible.length]);
  if(!photo)return null;

  function handleKeys(event){
    if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
    event.preventDefault();
    event.stopPropagation();
    selectPhoto(wrap(activeIndex+(event.key==='ArrowLeft'?-1:1),visible.length));
  }
  function chooseCategory(value){setPlaying(false);setCategory(value);setIndex(0)}
  function openPhoto(){setPlaying(false);setIsOpen(true)}
  const label=photo.place||'Ometepe';

  return <section className="ref-photo-gallery" aria-label={tr('Galería')} onKeyDown={handleKeys}>
    <div className="ref-gal-stage" {...swipe}>
      <img key={photo.img} className="ref-gal-image" src={photo.img} alt={photo.alt||label}
        loading="lazy" decoding="async" draggable={false}/>
      <div className="ref-gal-shade" aria-hidden="true"/>
      <div className="ref-gal-caption" aria-live={playing?'off':'polite'} aria-atomic="true" key={photo.img}>
        <span className="ref-gal-kicker">{tr('Galería')} Ometepe</span>
        <h2>{label}</h2>
        {photo.description&&photo.description!==label&&<p>{photo.description}</p>}
        {photo.credit&&!/^cortes[ií]a$/i.test(photo.credit.trim())&&<small>{photo.credit}</small>}
      </div>
      <div className="ref-gal-content">
        <button type="button" className="ref-gal-expand" onClick={openPhoto}><Maximize2 size={16}/> {tr('Ampliar foto')}</button>
        {categories.length>1&&<div className="ref-gal-filters" role="group" aria-label={tr('Categoría')}>
          {['',...categories].map(value=><button key={value} type="button" aria-pressed={value===activeCategory} onClick={()=>chooseCategory(value)}>{tr(value||'Todas')}</button>)}
        </div>}
        <Filmstrip photos={visible} index={activeIndex} onSelect={selectPhoto} tr={tr}/>
        <Controls index={activeIndex} total={visible.length} tr={tr} onSelect={selectPhoto}
          playing={playing} onPlayToggle={()=>setPlaying(value=>!value)}/>
      </div>
    </div>
    <dialog ref={dialog} className="ref-gal-dialog" aria-label={tr('Galería')}
      onClose={()=>setIsOpen(false)} onKeyDown={handleKeys}>
      {isOpen&&<>
        <div className="ref-gal-dialog-header">
          <strong>{tr('Ometepe en imágenes')}</strong>
          <button type="button" className="ref-gal-control ref-gal-close" aria-label={tr('Cerrar')}
            onClick={()=>dialog.current.close()}><X size={24}/></button>
        </div>
        <ExpandedViewer photos={visible} index={activeIndex} onSelect={selectPhoto} tr={tr}/>
      </>}
    </dialog>
  </section>;
}
