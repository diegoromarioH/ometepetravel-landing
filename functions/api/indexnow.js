const host='ometepetravel.com';
export async function onRequestPost({request,env}){
 const key=env.INDEXNOW_KEY, secret=env.INDEXNOW_ADMIN_SECRET;
 if(!key||!secret||!/^[a-zA-Z0-9-]{8,128}$/.test(key))return new Response('Not configured',{status:503});
 if(request.headers.get('Authorization')!=='Bearer '+secret)return new Response('Unauthorized',{status:401});
 let body;try{body=await request.json();}catch{return new Response('Invalid JSON',{status:400});}
 if(!Array.isArray(body.urls)||!body.urls.length||body.urls.length>1000)return new Response('Invalid URLs',{status:400});
 const urls=[];
 for(const value of body.urls){try{const u=new URL(value);if(u.origin!=='https://'+host||u.username||u.password||u.hash||u.search)throw Error();urls.push(u.href);}catch{return new Response('Invalid URL',{status:400});}}
 try{const res=await fetch('https://api.indexnow.org/indexnow',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({host,key,keyLocation:'https://'+host+'/indexnow-key.txt',urlList:[...new Set(urls)]})});return new Response(JSON.stringify({accepted:res.ok,status:res.status}),{status:res.ok?200:502,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}});}catch{return new Response('Submission unavailable',{status:502});}
}
