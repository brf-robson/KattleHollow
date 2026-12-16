import { useEffect, useState } from 'react';
import { perfStats } from '../game/perfStats';

/** Corner readout of frame rate and draw calls, refreshed twice a second. */
export function FpsCounter() {
  const [snap, setSnap] = useState({ ...perfStats });
  useEffect(() => {
    const id = window.setInterval(() => setSnap({ ...perfStats }), 500);
    return () => window.clearInterval(id);
  }, []);
  return (
    <div
      data-testid="fps-counter"
      aria-hidden="true"
      className="pointer-events-none fixed bottom-2 right-2 z-40 rounded-md bg-black/55 px-2 py-1 font-mono text-[11px] leading-tight text-[#f7efe4]"
    >
      <div>{Math.round(snap.fps)} FPS · {snap.frameMs.toFixed(1)} ms</div>
      <div className="text-[#cbb8a3]">
        {snap.drawCalls} draws · {(snap.triangles / 1000).toFixed(1)}k tris
      </div>
    </div>
  );
}
