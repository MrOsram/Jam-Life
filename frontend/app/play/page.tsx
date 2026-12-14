"use client";

import dynamic from "next/dynamic";

function LoadingGame() {
  return <p role="status" className="center">در حال بارگذاری بازی…</p>;
}

const ServerPlay = dynamic(() => import("./ServerPlay"), { loading: LoadingGame });

export default function PlayPage() {
  return <ServerPlay />;
}
