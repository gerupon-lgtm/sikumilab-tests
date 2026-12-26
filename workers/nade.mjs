// Dedicated custom domain. Only serve the files used by the public photo app.
const host='nade.sikumilab.com';
const base='https://gerupon-lgtm.github.io/sikumilab-tests/purr-touch/';
const assets=new Set(['index.html','manifest.webmanifest','sw.js','app.js','photo.js','engine.js',
  'style.css','cat.webp','monaka.wav','icon.svg','icon-192.png','icon-512.png']);

export default {
  async fetch(request){
    const url=new URL(request.url);
    const file=url.pathname.slice(1)||'index.html';
    if(url.hostname!==host||!assets.has(file))return new Response('Not Found',{status:404});
    const {method}=request;
    if(method!=='GET'&&method!=='HEAD')return new Response(null,{status:405,headers:{Allow:'GET, HEAD'}});
    if(url.protocol!=='https:'){
      url.protocol='https:';
      return Response.redirect(url.href,308);
    }
    const source=new URL(file,base);
    const version=url.searchParams.get('v');
    if(version&&/^\d+\.\d+\.\d+$/.test(version))source.searchParams.set('v',version);
    const res=await fetch(source,{method,cache:'no-store',redirect:'manual'});
    if(!res.ok)return new Response(null,{status:res.status===404?404:502});
    const headers=new Headers(res.headers);
    headers.delete('Access-Control-Allow-Origin');
    headers.delete('Link');
    headers.set('X-Content-Type-Options','nosniff');
    headers.set('Referrer-Policy','no-referrer');
    headers.set('Cache-Control','no-cache');
    if(file==='manifest.webmanifest')headers.set('Content-Type','application/manifest+json');
    return new Response(res.body,{status:res.status,headers});
  }
};
