import { useEffect, useState } from 'react';
import type { ArtifactId } from '../game/types';
import type * as THREE from 'three';
import { cachedModelThumb, cachedThumb, requestModelThumb, requestThumb } from '../game/thumbnails';

/**
 * A small picture of a decor piece, drawn from its 3D model (Phase 4.5).
 * 56 px on PC and 44 px on phones; greyed with a padlock while it is locked.
 */
export function ArtifactThumb({
  artifactId,
  color,
  locked = false,
  className = 'h-11 w-11 sm:h-14 sm:w-14',
}: {
  artifactId: ArtifactId;
  color: string;
  locked?: boolean;
  className?: string;
}) {
  const [url, setUrl] = useState<string | null>(() => cachedThumb(artifactId, color));
  useEffect(() => {
    setUrl(cachedThumb(artifactId, color));
    return requestThumb(artifactId, color, setUrl);
  }, [artifactId, color]);

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#8e6e53]/30 bg-[radial-gradient(circle_at_50%_40%,#3a2c22,#1b1410)] ${className}`}
      aria-hidden="true"
      data-testid={`thumb-${artifactId}`}
    >
      {url ? (
        <img
          src={url}
          alt=""
          draggable={false}
          className={`h-full w-full object-contain ${locked ? 'opacity-45 grayscale' : ''}`}
        />
      ) : (
        <span className="h-3 w-3 rounded-full" style={{ background: color, opacity: locked ? 0.4 : 0.8 }} />
      )}
      {locked && (
        <svg viewBox="0 0 24 24" className="absolute bottom-0.5 right-0.5 h-4 w-4" aria-hidden="true">
          <rect x="5" y="10.5" width="14" height="10" rx="2" fill="#e6a845" stroke="#2d1f14" strokeWidth="1.5" />
          <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="#2d1f14" strokeWidth="2" />
        </svg>
      )}
    </span>
  );
}

/**
 * A small picture of any model (hats and dyes in the Clothes tab, v0.6.0).
 * `thumbKey` names the picture in the cache; `build` makes the model when it
 * is not drawn yet. Same frame as ArtifactThumb.
 */
export function ModelThumb({
  thumbKey,
  build,
  fallbackColor,
  locked = false,
  testId,
  className = 'h-11 w-11 sm:h-14 sm:w-14',
}: {
  thumbKey: string;
  build: () => THREE.Object3D;
  fallbackColor: string;
  locked?: boolean;
  testId?: string;
  className?: string;
}) {
  const [url, setUrl] = useState<string | null>(() => cachedModelThumb(thumbKey));
  useEffect(() => {
    setUrl(cachedModelThumb(thumbKey));
    return requestModelThumb(thumbKey, build, setUrl);
    // build is recreated each render; the key says what it draws
  }, [thumbKey]);

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[#8e6e53]/30 bg-[radial-gradient(circle_at_50%_40%,#3a2c22,#1b1410)] ${className}`}
      aria-hidden="true"
      data-testid={testId}
    >
      {url ? (
        <img src={url} alt="" draggable={false} className={`h-full w-full object-contain ${locked ? 'opacity-45 grayscale' : ''}`} />
      ) : (
        <span className="h-3 w-3 rounded-full" style={{ background: fallbackColor, opacity: locked ? 0.4 : 0.8 }} />
      )}
      {locked && (
        <svg viewBox="0 0 24 24" className="absolute bottom-0.5 right-0.5 h-4 w-4" aria-hidden="true">
          <rect x="5" y="10.5" width="14" height="10" rx="2" fill="#e6a845" stroke="#2d1f14" strokeWidth="1.5" />
          <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="#2d1f14" strokeWidth="2" />
        </svg>
      )}
    </span>
  );
}
