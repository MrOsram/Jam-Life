"use client";
import Link from 'next/link';
import {usePathname,useRouter} from 'next/navigation';
import {Gamepad2} from 'lucide-react';

export default function PlayLink({mobile=false}:{mobile?:boolean}){
  const path=usePathname();
  const router=useRouter();
  return <Link href="/play" className={mobile?'play-nav-entry':''} onClick={e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!path||path.startsWith('/play'))return;
    e.preventDefault();
    const from=path+window.location.search+window.location.hash;
    router.push('/play?from='+encodeURIComponent(from));
  }}>
    <span className={mobile?'app-nav-ic':''}><Gamepad2 size={mobile?23:18}/></span> جم‌پلی
  </Link>;
}
