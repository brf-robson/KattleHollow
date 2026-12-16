import type {
  ArtifactId,
  CozyProgressState,
  HerbId,
  PlacementSlotId,
  TeaId,
} from '../game/types';
import {
  ARTIFACT_ITEMS,
  HERB_DEFINITIONS,
  PLACEMENT_SLOT_LABELS,
  TEA_RECIPES,
  canBrewTea,
} from '../game/cozyLoop';
import { HerbIcon } from './KettlehollowIcons';

interface KettleModalProps {
  progress: CozyProgressState;
  onBrew: (teaId: TeaId) => void;
  onClose: () => void;
}

export function KettleModal({ progress, onBrew, onClose }: KettleModalProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18120e]/70 p-4 pointer-events-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Copper Tea Kettle"
        className="w-full max-w-lg rounded-xl border border-[#9e7756]/45 bg-[#241b15] text-[#f7efe4] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#8e6e53]/25 px-6 py-4">
          <div>
            <h2
              className="text-xl font-semibold text-[#fff4e4]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Copper Tea Kettle
            </h2>
            <p className="text-xs text-[#cbb8a3]">
              Steep gathered herbs to brew warm blends and unlock cozy artifacts.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#8e6e53]/35 px-3 py-1.5 text-xs font-medium text-[#d9c7b4] hover:bg-[#32261e]"
          >
            Close
          </button>
        </div>

        <div className="space-y-3 px-6 py-4">
          {TEA_RECIPES.map((recipe) => {
            const ready = canBrewTea(progress, recipe.id);
            const alreadyBrewed = progress.brewedTeas.includes(recipe.id);
            const unlockItem = ARTIFACT_ITEMS[recipe.unlocksDecor];

            return (
              <div
                key={recipe.id}
                className="flex items-center justify-between gap-4 rounded-lg border border-[#8e6e53]/30 bg-[#1b1410] p-3.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm"
                      style={{ backgroundColor: recipe.cupColorCss }}
                    />
                    <span className="truncate text-sm font-semibold text-[#fff2df]">
                      {recipe.name}
                    </span>
                    {alreadyBrewed && (
                      <span className="text-[11px] font-medium text-[#9ec78d]">· Brewed</span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#bfa993]">{recipe.description}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
                    {(Object.entries(recipe.ingredients) as [HerbId, number][]).map(
                      ([herbId, needed]) => {
                        const have = progress.herbs[herbId];
                        return (
                          <span
                            key={herbId}
                            className={`inline-flex items-center gap-1 font-mono tabular-nums ${
                              have >= needed ? 'text-[#a5d395]' : 'text-[#c98b78]'
                            }`}
                          >
                            <HerbIcon herbId={herbId} className="h-3.5 w-3.5" />
                            <span>
                              {HERB_DEFINITIONS[herbId].name.split(' ')[1]} {have}/{needed}
                            </span>
                          </span>
                        );
                      },
                    )}
                    <span className="text-[#d6be9c]">· Unlocks {unlockItem.name}</span>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!ready}
                  onClick={() => onBrew(recipe.id)}
                  className={`shrink-0 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                    ready
                      ? 'bg-[#e6a845] text-[#1a110b] hover:bg-[#f2ba5e]'
                      : 'cursor-not-allowed bg-[#33271f] text-[#7a6857]'
                  }`}
                >
                  Brew Tea
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface ArtifactPlacementModalProps {
  slotId: PlacementSlotId;
  progress: CozyProgressState;
  onSelectArtifact: (slotId: PlacementSlotId, artifactId: ArtifactId | null) => void;
  onOpenStore: () => void;
  onClose: () => void;
}

export function ArtifactPlacementModal({
  slotId,
  progress,
  onSelectArtifact,
  onOpenStore,
  onClose,
}: ArtifactPlacementModalProps) {
  const current = progress.placedArtifacts[slotId];
  const spotLabel = PLACEMENT_SLOT_LABELS[slotId];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18120e]/70 p-4 pointer-events-auto">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Arrange ${spotLabel}`}
        className="w-full max-w-lg rounded-xl border border-[#9e7756]/45 bg-[#241b15] text-[#f7efe4] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#8e6e53]/25 px-6 py-4">
          <div>
            <h2
              className="text-xl font-semibold text-[#fff4e4]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {spotLabel}
            </h2>
            <p className="text-xs text-[#cbb8a3]">
              Place or replace woodland artifacts across your porch and clearing pedestals.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#8e6e53]/35 px-3 py-1.5 text-xs font-medium text-[#d9c7b4] hover:bg-[#32261e]"
          >
            Close
          </button>
        </div>

        <div className="max-h-[62vh] space-y-2.5 overflow-y-auto px-6 py-4">
          {(Object.keys(ARTIFACT_ITEMS) as ArtifactId[]).map((artifactId) => {
            const item = ARTIFACT_ITEMS[artifactId];
            const owned = progress.ownedArtifacts.includes(artifactId);
            const active = current === artifactId;

            return (
              <div
                key={artifactId}
                className={`flex items-center justify-between gap-3 rounded-lg border p-3 ${
                  active
                    ? 'border-[#e6a845]/70 bg-[#2a1f16]'
                    : 'border-[#8e6e53]/30 bg-[#1b1410]'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#fff2df]">{item.name}</span>
                    {active && (
                      <span className="text-[11px] font-medium text-[#f4c95d]">· Placed Here</span>
                    )}
                  </div>
                  <div className="text-xs text-[#b7a38f]">
                    {owned
                      ? item.description
                      : item.storePrice !== null
                        ? `Available at Woodland Store (${item.storePrice} Coins)`
                        : 'Brew a tea blend at the copper kettle to unlock.'}
                  </div>
                </div>

                {!owned && item.storePrice !== null ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenStore();
                    }}
                    className="shrink-0 rounded-lg border border-[#8e6e53]/45 bg-[#2a1f18] px-3 py-1.5 text-xs font-semibold text-[#f4cc7a] transition-colors hover:bg-[#38291f] whitespace-nowrap"
                  >
                    Buy · {item.storePrice}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={!owned}
                    onClick={() => {
                      onSelectArtifact(slotId, active ? null : artifactId);
                      onClose();
                    }}
                    className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                      !owned
                        ? 'cursor-not-allowed bg-[#33271f] text-[#7a6857]'
                        : active
                          ? 'border border-[#e6a845] bg-[#36281c] text-[#ffdf9e] hover:bg-[#443222]'
                          : 'bg-[#e6a845] text-[#1a110b] hover:bg-[#f2ba5e]'
                    }`}
                  >
                    {active
                      ? 'Remove'
                      : !owned
                        ? 'Locked'
                        : Object.values(progress.placedArtifacts).includes(artifactId)
                          ? 'Move here'
                          : current
                            ? 'Replace'
                            : 'Place'}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
