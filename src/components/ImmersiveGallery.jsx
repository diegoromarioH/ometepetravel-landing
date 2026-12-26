import React,{useEffect,useRef,useState} from 'react';
import {ArrowLeft,ArrowRight,Maximize2,Play,Pause,X} from 'lucide-react';
import './immersive-gallery.css';

const wrap=(index,total)=>((index%total)+total)%total;
const number=value=>String(value).padStart(2,'0');

export function galleryPreviewWindow(index,total){
  const count=Math.min(total,7);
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
  return <div className="ot-ig-rail" role="group" aria-label={tr('Seleccionar foto')}>
    {galleryPreviewWindow(index,photos.length).map(({index:photoIndex,offset})=>{
      const preview=photos[photoIndex];
      return <button type="button" key={photoIndex} className="ot-ig-thumb" data-offset={offset}
        style={{'--ig-offset':offset,'--ig-distance':Math.abs(offset)}}
        aria-current={photoIndex===index?'true':undefined}
        aria-label={`${tr('Foto')} ${photoIndex+1}: ${preview.place||'Ometepe'}`}
        onClick={()=>onSelect(photoIndex)}>
        <img src={preview.img} alt="" loading="lazy" decoding="async" draggable={false}/><span className="ot-ig-thumb-label">{preview.place||'Ometepe'}</span>
      </button>;
    })}
  </div>;
}

function Controls({index,total,tr,onSelect,playing,onPlayToggle}){
  return <div className="ot-ig-control-row">
    <span className="ot-ig-count" aria-label={`${tr('Foto')} ${index+1} / ${total}`}>{number(index+1)} / {number(total)}</span>
    {total>1&&<div className="ot-ig-navigation">
      <button type="button" className="ot-ig-control" aria-label={tr('Foto anterior')}
        onClick={()=>onSelect(wrap(index-1,total))}><ArrowLeft size={22}/></button>
      {onPlayToggle&&<button type="button" className="ot-ig-control ot-ig-play"
        aria-label={tr(playing?'Pausar galería':'Reproducir galería')} aria-pressed={playing}
        onClick={onPlayToggle}>{playing?<Pause size={18} fill="currentColor"/>:<Play size={18} fill="currentColor"/>}</button>}
      <button type="button" className="ot-ig-control" aria-label={tr('Siguiente foto')}
        onClick={()=>onSelect(wrap(index+1,total))}><ArrowRight size={22}/></button>
    </div>}
  </div>;
}

function useSwipe(onStep){
  const touch=useRef(null);
  return {
    onTouchStart(event){
      if(event.target.closest?.('.ot-ig-filters,.ot-ig-navigation,.ot-ig-toolbar,.ot-ig-rail'))return;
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
  return <div className="ot-ig-viewer-expanded" {...swipe}>
    <img key={photo.img} className="ot-ig-expanded-image" src={photo.img} alt={photo.alt||label} decoding="async" draggable={false}/>
    <div className="ot-ig-expanded-caption" aria-live="polite">
      <strong>{label}</strong>
      {photo.credit&&<span>{photo.credit}</span>}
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

  return <section className="ot-photo-gallery ot-immersive-gallery" aria-label={tr('Galería')} onKeyDown={handleKeys}>
    <div className="ot-ig-stage" {...swipe}>
      <img key={photo.img} className="ot-ig-image" src={photo.img} alt={photo.alt||label}
        loading="lazy" decoding="async" draggable={false}/>
      <div className="ot-ig-shade" aria-hidden="true"/>
      <header className="ot-ig-toolbar">
        <span className="ot-ig-kicker">{tr('Galería')}</span>
        <Controls index={activeIndex} total={visible.length} tr={tr} onSelect={selectPhoto}
          playing={playing} onPlayToggle={()=>setPlaying(value=>!value)}/>
        <button type="button" className="ot-ig-expand" onClick={openPhoto}>
          {tr('Ampliar foto')} <Maximize2 size={16}/>
        </button>
      </header>
      <div className="ot-ig-content">
        <div className="ot-ig-caption" aria-live={playing?'off':'polite'} aria-atomic="true">
          <h2>{tr('Galería')} <em>Ometepe</em></h2>
          <p>{label}{photo.credit?' · '+photo.credit:''}</p>
        </div>
        {categories.length>0&&<div className="ot-ig-filters" role="group" aria-label={tr('Categoría')}>
          {['',...categories].map(value=><button key={value} type="button" aria-pressed={value===activeCategory} onClick={()=>chooseCategory(value)}>{tr(value||'Todas')}</button>)}
        </div>}
        <Filmstrip photos={visible} index={activeIndex} onSelect={selectPhoto} tr={tr}/>
      </div>
    </div>
    <dialog ref={dialog} className="ot-ig-dialog" aria-label={tr('Galería')}
      onClose={()=>setIsOpen(false)} onKeyDown={handleKeys}>
      {isOpen&&<>
        <div className="ot-ig-dialog-header">
          <strong>{tr('Ometepe en imágenes')}</strong>
          <button type="button" className="ot-ig-control ot-ig-close" aria-label={tr('Cerrar')}
            onClick={()=>dialog.current.close()}><X size={24}/></button>
        </div>
        <ExpandedViewer photos={visible} index={activeIndex} onSelect={selectPhoto} tr={tr}/>
      </>}
    </dialog>
  </section>;
}
