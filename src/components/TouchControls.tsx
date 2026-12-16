import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowUp, Hand } from 'lucide-react';
import type { ActivePrompt } from '../game/types';
import { joystickVector, resetTouchMove, touchMove } from '../game/touchInput';
import { useI18n } from '../i18n';

interface TouchControlsProps {
  /** Something to interact with nearby: shows the big action button. */
  activePrompt: ActivePrompt | null;
  /** Sitting by the fire or window: the stick and hop are hidden. */
  relaxing: boolean;
  onInteract: () => void;
}

const STICK_RADIUS = 52;

/**
 * On-screen controls for phones and tablets: a thumb stick on the left
 * (anywhere in the lower-left area), hop and action buttons on the right.
 * Dragging anywhere else on the screen still turns the camera.
 */
export function TouchControls({ activePrompt, relaxing, onInteract }: TouchControlsProps) {
  const { t } = useI18n();
  const zoneRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef<number | null>(null);
  const originRef = useRef({ x: 0, y: 0 });
  /** Stick centre relative to the zone, or null when resting in its home spot. */
  const [origin, setOrigin] = useState<{ x: number; y: number } | null>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  // Never leave the herbalist walking when the controls go away.
  useEffect(() => () => resetTouchMove(), []);
  useEffect(() => {
    if (relaxing) {
      resetTouchMove();
      pointerRef.current = null;
      setOrigin(null);
      setKnob({ x: 0, y: 0 });
    }
  }, [relaxing]);

  const update = (clientX: number, clientY: number) => {
    const v = joystickVector(clientX - originRef.current.x, clientY - originRef.current.y, STICK_RADIUS);
    touchMove.x = v.x;
    touchMove.z = v.z;
    touchMove.magnitude = v.magnitude;
    setKnob({ x: v.knobX, y: v.knobY });
  };

  const onStickDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (pointerRef.current !== null) return;
    const zone = zoneRef.current;
    if (!zone) return;
    e.preventDefault();
    zone.setPointerCapture(e.pointerId);
    pointerRef.current = e.pointerId;
    const rect = zone.getBoundingClientRect();
    // Keep the whole stick on screen even if the thumb lands at the very edge.
    const x = Math.min(Math.max(e.clientX, rect.left + STICK_RADIUS + 8), rect.right - STICK_RADIUS - 8);
    const y = Math.min(Math.max(e.clientY, rect.top + STICK_RADIUS + 8), rect.bottom - STICK_RADIUS - 8);
    originRef.current = { x, y };
    setOrigin({ x: x - rect.left, y: y - rect.top });
    update(e.clientX, e.clientY);
  };

  const onStickMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== pointerRef.current) return;
    update(e.clientX, e.clientY);
  };

  const onStickUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== pointerRef.current) return;
    pointerRef.current = null;
    touchMove.x = 0;
    touchMove.z = 0;
    touchMove.magnitude = 0;
    setOrigin(null);
    setKnob({ x: 0, y: 0 });
  };

  const stickStyle = origin
    ? { left: origin.x - STICK_RADIUS, top: origin.y - STICK_RADIUS }
    : { left: 24, bottom: 24 };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 safe-inset" data-testid="touch-controls">
      {!relaxing && (
        <div
          ref={zoneRef}
          data-testid="touch-stick-zone"
          aria-hidden="true"
          onPointerDown={onStickDown}
          onPointerMove={onStickMove}
          onPointerUp={onStickUp}
          onPointerCancel={onStickUp}
          className="pointer-events-auto absolute bottom-0 left-0 h-[46%] max-h-80 min-h-44 w-[46%] max-w-80 min-w-44 touch-none select-none"
        >
          <div
            className={`absolute rounded-full border-2 border-[#f5dfc0]/40 bg-[#221914]/45 transition-opacity ${origin ? 'opacity-100' : 'opacity-70'}`}
            style={{ ...stickStyle, width: STICK_RADIUS * 2, height: STICK_RADIUS * 2 }}
          >
            <div
              className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full border-2 border-[#fff2df]/70 bg-[#e6a845]/85 shadow-lg"
              style={{ transform: `translate(calc(-50% + ${knob.x}px), calc(-50% + ${knob.y}px))` }}
            />
          </div>
        </div>
      )}

      <div className="absolute bottom-6 right-6 flex items-end gap-3 short:bottom-4 short:right-4">
        {activePrompt && !relaxing && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="touch-interact"
            aria-label={t.prompts.actions[activePrompt.action]}
            onPointerDown={(e) => e.preventDefault()}
            onClick={onInteract}
            className="pointer-events-auto mb-12 flex h-[4.5rem] w-[4.5rem] short:mb-8 short:h-14 short:w-14 touch-none select-none flex-col items-center justify-center rounded-full border-2 border-[#fff2df]/70 bg-[#e6a845] text-[#1a110b] shadow-xl active:scale-95"
          >
            <Hand className="h-7 w-7" />
          </button>
        )}
        {!relaxing && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="touch-hop"
            aria-label={t.touch.hop}
            onPointerDown={(e) => {
              e.preventDefault();
              touchMove.jumpRequested = true;
            }}
            className="pointer-events-auto flex h-16 w-16 short:h-12 short:w-12 touch-none select-none items-center justify-center rounded-full border-2 border-[#f5dfc0]/45 bg-[#221914]/75 text-[#fff2df] shadow-lg active:scale-95 active:bg-[#32251d]"
          >
            <ArrowUp className="h-7 w-7" />
          </button>
        )}
      </div>
    </div>
  );
}
