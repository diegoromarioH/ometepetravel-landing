import React,{useEffect,useRef,useState} from 'react';
import {ChevronLeft,ChevronRight,Maximize2,X} from 'lucide-react';
import './immersive-gallery.css';

const wrap=(index,total)=>((index%total)+total)%total;

// Keep the selected image in the middle of a short, circular filmstrip.
export function galleryPreviewWindow(index,total){
  const count=Math.min(total,7);
  const first=-Math.floor((count-1)/2);
  return Array.from({length:count},(_,slot)=>{
    const offset=first+slot;
    return {index:wrap(index+offset,total),offset};
  });
}

function GalleryViewer({photos,index,onSelect,tr,expanded=false,onExpand}){
  const photo=photos[index];
  const touch=useRef(null);
  const suppressExpand=useRef(0);
  const move=step=>onSelect(wrap(index+step,photos.length));
  const label=photo.place||'Ometepe';
  const hasMultiple=photos.length>1;
  const previews=galleryPreviewWindow(index,photos.length);

  function swipeStart(event){
    const finger=event.touches[0];
    touch.current=finger&&event.touches.length===1?{x:finger.clientX,y:finger.clientY}:null;
  }
  function swipeEnd(event){
    const start=touch.current;
    touch.current=null;
    const finger=event.changedTouches[0];
    if(!start||!finger||!hasMultiple)return;
    const dx=finger.clientX-start.x,dy=finger.clientY-start.y;
    if(Math.abs(dx)>45&&Math.abs(dx)>Math.abs(dy)*1.35){
      suppressExpand.current=Date.now()+350;
      move(dx<0?1:-1);
    }
  }
  const image=<img key={photo.img} className="ot-ig-image" src={photo.img} alt={label}
    loading={expanded?'eager':'lazy'} decoding="async" draggable={false}/>;
  return <div className={`ot-ig-viewer${expanded?' ot-ig-viewer-expanded':''}`}>
    <div className="ot-ig-stage" onTouchStart={swipeStart} onTouchEnd={swipeEnd}
      onTouchCancel={()=>{touch.current=null}}>
      {expanded?<div className="ot-ig-picture">{image}</div>:
        <button type="button" className="ot-ig-picture ot-ig-expand" aria-label={tr('Ampliar foto')}
          onClick={()=>{if(Date.now()>=suppressExpand.current)onExpand()}}>
          {image}<span className="ot-ig-expand-icon" aria-hidden="true"><Maximize2 size={20}/></span>
        </button>}
      {hasMultiple&&<>
        <button type="button" className="ot-ig-arrow ot-ig-prev" aria-label={tr('Foto anterior')}
          onClick={()=>move(-1)}><ChevronLeft size={24}/></button>
        <button type="button" className="ot-ig-arrow ot-ig-next" aria-label={tr('Siguiente foto')}
          onClick={()=>move(1)}><ChevronRight size={24}/></button>
      </>}
      <div className="ot-ig-caption" aria-live="polite" aria-atomic="true">
        <div><strong>{label}</strong>{photo.credit&&<span>{photo.credit}</span>}</div>
        <span className="ot-ig-count">{index+1} / {photos.length}</span>
      </div>
    </div>
    {hasMultiple&&<div className="ot-ig-rail" role="group" aria-label={tr('Seleccionar foto')}>
      {previews.map(({index:photoIndex,offset})=>{
        const preview=photos[photoIndex];
        return <button type="button" key={photoIndex}
          className="ot-ig-thumb" data-offset={offset}
          style={{'--ig-offset':offset,'--ig-distance':Math.abs(offset)}}
          aria-current={photoIndex===index?'true':undefined}
          aria-label={`${tr('Foto')} ${photoIndex+1}: ${preview.place||'Ometepe'}`}
          onClick={()=>onSelect(photoIndex)}>
          <img src={preview.img} alt="" loading="lazy" decoding="async" draggable={false}/>
        </button>
      })}
    </div>}
  </div>;
}

export default function ImmersiveGallery({photos,tr}){
  const [index,setIndex]=useState(0);
  const [isOpen,setIsOpen]=useState(false);
  const dialog=useRef(null);
  const activeIndex=Math.min(index,Math.max(0,photos.length-1));
  useEffect(()=>{
    if(isOpen&&dialog.current&&!dialog.current.open)dialog.current.showModal();
  },[isOpen]);
  if(!photos.length)return null;

  function handleKeys(event){
    if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
    event.preventDefault();
    event.stopPropagation();
    setIndex(wrap(activeIndex+(event.key==='ArrowLeft'?-1:1),photos.length));
  }
  return <section className="section ot-photo-gallery ot-immersive-gallery" aria-label={tr('Galería')}
    onKeyDown={handleKeys}>
    <div className="ot-ig-shell">
      <header className="ot-ig-heading">
        <h2>{tr('Ometepe en imágenes')}</h2>
        <p>{tr('Descubre la isla a través de las imágenes de fotógrafos y colaboradores locales.')}</p>
      </header>
      <GalleryViewer photos={photos} index={activeIndex} onSelect={setIndex} tr={tr}
        onExpand={()=>setIsOpen(true)}/>
    </div>
    <dialog ref={dialog} className="ot-ig-dialog" aria-label={tr('Galería')}
      onClose={()=>setIsOpen(false)} onKeyDown={handleKeys}>
      {isOpen&&<>
        <div className="ot-ig-dialog-header">
          <strong>{tr('Ometepe en imágenes')}</strong>
          <button type="button" className="ot-ig-close" aria-label={tr('Cerrar')}
            onClick={()=>dialog.current.close()}><X size={24}/></button>
        </div>
        <GalleryViewer photos={photos} index={activeIndex} onSelect={setIndex} tr={tr} expanded/>
      </>}
    </dialog>
  </section>;
}
