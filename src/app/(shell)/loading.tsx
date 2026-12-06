export default function Loading() {
  return (
    <div className="state-loading">
      <p role="status">A carregar a página…</p>
      <div className="skeleton loading-cover" aria-hidden="true" />
      <div className="skeleton loading-facts" aria-hidden="true" />
    </div>
  );
}
