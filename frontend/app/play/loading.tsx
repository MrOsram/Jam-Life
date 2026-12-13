/* Route-level loading shell. It uses the app tokens, so the first paint of the
   game route matches the marketplace instead of the game palette. */
export default function PlayLoading() {
  return (
    <div className="container rv" style={{ maxWidth: 560, paddingBlock: 64 }} aria-busy="true">
      <p className="rv-empty" role="status">جم‌پلی در حال بارگذاری…</p>
    </div>
  );
}
