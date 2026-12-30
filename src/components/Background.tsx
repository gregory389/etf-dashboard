/** Aurora-Hintergrund: weiche Farbflächen, bei reduzierter Bewegung stillstehend (siehe CSS). */
export function Background() {
  return (
    <div className="aurora" aria-hidden>
      <span style={{ left: '5%', top: '0%', width: '45vw', height: '40vh', background: 'radial-gradient(closest-side, rgba(99,102,241,.45), transparent)' }} />
      <span style={{ right: '0%', top: '10%', width: '40vw', height: '45vh', background: 'radial-gradient(closest-side, rgba(14,165,233,.35), transparent)', animationDelay: '-8s' }} />
      <span style={{ left: '30%', bottom: '0%', width: '50vw', height: '40vh', background: 'radial-gradient(closest-side, rgba(16,185,129,.25), transparent)', animationDelay: '-16s' }} />
    </div>
  );
}
