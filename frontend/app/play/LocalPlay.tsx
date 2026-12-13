"use client";
import Link from 'next/link';
import {useEffect,useRef,useState} from 'react';
import {useRouter} from 'next/navigation';

const KEY='jam.play.local.v1';
export default function LocalPlay(){
  const frame=useRef<HTMLIFrameElement>(null);
  const router=useRouter();
  const [failed,setFailed]=useState(false);
  const [source,setSource]=useState('');
  useEffect(()=>{
    const controller=new AbortController();
    function receive(event:MessageEvent){
      if(!frame.current || event.source!==frame.current.contentWindow || event.origin!=='null')return;
      const data=event.data;
      if(data?.type==='jam-market') router.push('/');
      if(data?.type==='jam-save' && typeof data.value==='string'){
        try{ localStorage.setItem(KEY,data.value); }catch{setFailed(true)}
      }
    }
    window.addEventListener('message',receive);
    // Run the archived client in an opaque origin. Only the game's own snapshot
    // crosses the boundary; account tokens and the checkout cart stay private.
    let saved='';
    try{saved=localStorage.getItem(KEY)||''}catch{setFailed(true)}
    fetch('/reference-jam-life.html',{signal:controller.signal}).then(res=>{
      if(!res.ok)throw Error();
      return res.text();
    }).then(html=>{
      const bridge=`<script>
        const snapshot=${JSON.stringify(saved).replace(/</g,'\\u003c')};
        const values=new Map([['jam.state.v1',snapshot||null]]);
        Object.defineProperty(window,'localStorage',{value:{
          getItem:k=>values.get(k)??null,
          setItem(k,value){values.set(k,value);if(k==='jam.state.v1')parent.postMessage({type:'jam-save',value},'*')},
          removeItem:k=>values.delete(k)
        }});
        location.hash='/play';
        addEventListener('hashchange',()=>{if(!location.hash.startsWith('#/play'))parent.postMessage({type:'jam-market'},'*')});
      </script><style>#hdr,#ftr,.qa13-demo-bar{display:none!important}</style>`;
      setSource(html.replace('<head>',()=>'<head>'+bridge));
    }).catch(()=>{if(!controller.signal.aborted)setFailed(true)});
    return ()=>{controller.abort();window.removeEventListener('message',receive)};
  },[router]);
  return <section className="local-play">
    <div><Link href="/">بازار جم</Link><strong>جم‌پلی · محلی</strong><Link href="/play/chub-shekan">چوب‌شکن</Link></div>
    {failed && <p role="alert">بارگذاری یا ذخیرهٔ محلی در دسترس نیست.</p>}
    {source?<iframe ref={frame} title="جم‌پلی" sandbox="allow-scripts allow-downloads allow-modals" srcDoc={source}/>:!failed && <p role="status">در حال آماده‌سازی جم‌پلی…</p>}
  </section>;
}
