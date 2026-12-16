import type {
  ArtifactId,
  CozyProgressState,
  HerbId,
  PlacementSlotId,
  TeaId,
} from '../game/types';
import {
  ARTIFACT_ITEMS,
  TEA_RECIPES,
  canBrewTea,
} from '../game/cozyLoop';
import { HerbIcon } from './GameIcons';
import { useI18n } from '../i18n';
import { useModalFocus } from '../hooks/useModalFocus';

interface KettleModalProps {
  progress: CozyProgressState;
  onBrew: (teaId: TeaId) => void;
  onClose: () => void;
}

export function KettleModal({ progress, onBrew, onClose }: KettleModalProps) {
  const { t } = useI18n();
  const dialogRef = useModalFocus();
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18120e]/70 p-4 pointer-events-auto">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.kettle.title}
        className="w-full max-w-lg rounded-xl border border-[#9e7756]/45 bg-[#241b15] text-[#f7efe4] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#8e6e53]/25 px-6 py-4">
          <div>
            <h2
              className="text-xl font-semibold text-[#fff4e4]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {t.kettle.title}
            </h2>
            <p className="text-xs text-[#cbb8a3]">
              {t.kettle.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#8e6e53]/35 px-3 py-1.5 text-xs font-medium text-[#d9c7b4] hover:bg-[#32261e]"
          >
            {t.common.close}
          </button>
        </div>

        <div className="space-y-3 px-6 py-4">
          {TEA_RECIPES.map((recipe) => {
            const ready = canBrewTea(progress, recipe.id);
            const alreadyBrewed = progress.brewedTeas.includes(recipe.id);
            const unlockItem = ARTIFACT_ITEMS[recipe.unlocksDecor];
            const missing = (Object.entries(recipe.ingredients) as [HerbId, number][])
              .filter(([herbId, needed]) => progress.herbs[herbId] < needed)
              .map(([herbId]) => herbId);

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
                      {t.teas[recipe.id].name}
                    </span>
                    {alreadyBrewed && (
                      <span className="text-[11px] font-medium text-[#9ec78d]">· {t.kettle.brewed}</span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#bfa993]">{t.teas[recipe.id].description}</p>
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
                              {t.herbs[herbId].short} {have}/{needed}
                            </span>
                          </span>
                        );
                      },
                    )}
                    <span className="text-[#d6be9c]">· {t.kettle.unlocks(t.artifacts[unlockItem.id].name)}</span>
                  </div>
                  {missing.length > 0 && (
                    <ul className="mt-1.5 space-y-0.5 text-[11px] text-[#c9a58f]" data-testid={`kettle-hint-${recipe.id}`}>
                      {missing.map((herbId) => (
                        <li key={herbId}>{t.kettle.findHerb(t.herbs[herbId].name, t.herbs[herbId].where)}</li>
                      ))}
                    </ul>
                  )}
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
                  {t.kettle.brew}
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
  const { t } = useI18n();
  const dialogRef = useModalFocus();
  const current = progress.placedArtifacts[slotId];
  const spotLabel = t.slots[slotId];

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18120e]/70 p-4 pointer-events-auto">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={t.placement.dialogLabel(spotLabel)}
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
              {t.placement.subtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#8e6e53]/35 px-3 py-1.5 text-xs font-medium text-[#d9c7b4] hover:bg-[#32261e]"
          >
            {t.common.close}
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
                    <span className="text-sm font-semibold text-[#fff2df]">{t.artifacts[artifactId].name}</span>
                    {active && (
                      <span className="text-[11px] font-medium text-[#f4c95d]">· {t.placement.placedHere}</span>
                    )}
                  </div>
                  <div className="text-xs text-[#b7a38f]">
                    {owned
                      ? t.artifacts[artifactId].description
                      : item.storePrice !== null
                        ? t.placement.availableInStore(item.storePrice)
                        : t.placement.unlockByBrewing}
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
                    {t.common.buyFor(item.storePrice)}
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
                      ? t.placement.remove
                      : !owned
                        ? t.placement.locked
                        : Object.values(progress.placedArtifacts).includes(artifactId)
                          ? t.placement.moveHere
                          : current
                            ? t.placement.replace
                            : t.placement.place}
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
