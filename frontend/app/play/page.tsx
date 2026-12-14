"use client";

import MarketBridge from "./MarketBridge";
import dynamic from "next/dynamic";
import './bridge.css';

function LoadingGame() {
  return <p role="status" className="center">در حال بارگذاری بازی…</p>;
}

const ServerPlay = dynamic(() => import('./ServerPlay'), { loading: LoadingGame });

export default function PlayPage() {
  return (
    <section className="local-play">
      <MarketBridge />
      <ServerPlay />
    </section>
  );
}
