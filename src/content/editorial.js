// Minimal trusted HTML rendering for editor-managed plain text / Markdown-like headings.
// This is intentionally not a general Markdown parser and does not allow raw HTML.
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function renderEditorialHTML(text){
 const lines=String(text??'').replace(/\r\n?/g,'\n').split('\n');
 const out=[],paragraph=[],bullets=[];
 const flushParagraph=()=>{
  if(paragraph.length){out.push('<p>'+paragraph.map(escape).join('<br>')+'</p>');paragraph.length=0;}
 };
 const flushBullets=()=>{
  if(bullets.length){out.push('<ul>'+bullets.map(x=>'<li>'+escape(x)+'</li>').join('')+'</ul>');bullets.length=0;}
 };
 for(const line of lines){
  const trimmed=line.trim();
  if(!trimmed){flushParagraph();flushBullets();continue;}
  const heading=/^(#{2,3})\s+(.+)$/.exec(trimmed);
  if(heading){
   flushParagraph();flushBullets();
   const tag=heading[1].length===2?'h2':'h3';
   out.push('<'+tag+'>'+escape(heading[2])+'</'+tag+'>');
  }else if(/^[-*]\s+/.test(trimmed)){
   flushParagraph();bullets.push(trimmed.replace(/^[-*]\s+/,''));
  }else{
   flushBullets();paragraph.push(trimmed);
  }
 }
 flushParagraph();flushBullets();
 return out.join('');
}
