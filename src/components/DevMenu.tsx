import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useModalFocus } from '../hooks/useModalFocus';
import { useI18n } from '../i18n';
import type { CozyProgressState } from '../game/types';
import type { Season, Weather } from '../data/seasons';
import {
  DEV_SPEEDS,
  INFINITE_COINS,
  TELEPORT_SPOTS,
  addAllHerbs,
  addAllSeeds,
  addCoins,
  completeAllTasks,
  devSceneHooks,
  fillTeaShelf,
  goToSeason,
  growGarden,
  resetDailyOrder,
  setClockMinute,
  setCoins,
  skipDays,
  skipMilestones,
  unlockAllClothes,
  unlockAllDecor,
  unlockAllTeas,
  unlockAllUpgrades,
  unlockEverything,
  type DevSettings,
  type TeleportSpot,
} from '../game/devMode';
import { clockParts, seasonOfDay, weatherAt } from '../game/worldTime';

/**
 * The secret dev mode's mod menu (only with dev mode on, see devMode.ts).
 * Its words live here, in Portuguese and English, rather than in the game's
 * dictionaries: players never see this screen.
 */
const WORDS = {
  'pt-BR': {
    title: 'Mod menu',
    subtitle: 'Modo dev: só neste aparelho',
    close: 'Fechar',
    tabs: { items: 'Itens', unlock: 'Desbloquear', time: 'Tempo', world: 'Mundo', save: 'Save' },
    coins: 'Moedas',
    infinite: 'Moedas infinitas',
    infiniteHint: `Mantém a bolsa em ${INFINITE_COINS.toLocaleString('pt-BR')}`,
    setTo: 'Definir',
    zero: 'Zerar',
    herbs: 'Ervas (todas)',
    seeds: 'Sementes (todas)',
    unlockAll: 'Desbloquear tudo',
    unlockAllHint: 'Marcos, chás, decorações, melhorias e roupas',
    milestones: 'Pular marcos (abre o bosque)',
    teas: 'Todos os chás (e presentes)',
    decor: 'Todas as decorações',
    upgrades: 'Todas as melhorias',
    clothes: 'Todas as roupas',
    tasks: 'Completar tarefas do diário',
    garden: 'Canteiro',
    grow: 'Crescer tudo agora',
    fill: 'Encher canteiro pronto',
    shelf: 'Encher prateleira de chás',
    order: 'Novo pedido do dia',
    clock: 'Hora',
    nextDay: '+1 dia',
    season: 'Estação',
    weather: 'Clima',
    weatherAuto: 'Normal',
    now: 'Agora',
    teleport: 'Teleporte',
    speed: 'Velocidade',
    visitor: 'Chamar visitante agora',
    visitorNeedsTea: 'Precisa conhecer um chá',
    herbsBack: 'Ervas do mapa de volta',
    resetSave: 'Zerar save (novo jogo)',
    resetHint: 'Pede confirmação antes',
    off: 'Desligar modo dev',
    offHint: 'Para voltar, abra o link com a senha de novo',
    done: 'Feito',
    spots: {
      cabin: 'Dentro da cabana',
      campfire: 'Fogueira',
      store: 'Loja',
      garden: 'Canteiro',
      grove: 'Bosque',
      pond: 'Laguinho',
      spring: 'Nascente',
      bridge: 'Ponte',
    } satisfies Record<TeleportSpot, string>,
    seasons: { summer: 'Verão', autumn: 'Outono', winter: 'Inverno', spring: 'Primavera' } satisfies Record<Season, string>,
    weathers: { clear: 'Limpo', rain: 'Chuva', fog: 'Neblina', snow: 'Neve' } satisfies Record<Weather, string>,
  },
  en: {
    title: 'Mod menu',
    subtitle: 'Dev mode: this device only',
    close: 'Close',
    tabs: { items: 'Items', unlock: 'Unlock', time: 'Time', world: 'World', save: 'Save' },
    coins: 'Coins',
    infinite: 'Infinite coins',
    infiniteHint: `Keeps the purse at ${INFINITE_COINS.toLocaleString('en')}`,
    setTo: 'Set',
    zero: 'Zero',
    herbs: 'Herbs (all)',
    seeds: 'Seeds (all)',
    unlockAll: 'Unlock everything',
    unlockAllHint: 'Milestones, teas, decor, upgrades and clothes',
    milestones: 'Skip milestones (opens the grove)',
    teas: 'All teas (and gifts)',
    decor: 'All decor',
    upgrades: 'All upgrades',
    clothes: 'All clothes',
    tasks: 'Complete journal tasks',
    garden: 'Garden',
    grow: 'Grow everything now',
    fill: 'Fill the bed, ready to pick',
    shelf: 'Fill the tea shelf',
    order: 'New daily order',
    clock: 'Time of day',
    nextDay: '+1 day',
    season: 'Season',
    weather: 'Weather',
    weatherAuto: 'Normal',
    now: 'Now',
    teleport: 'Teleport',
    speed: 'Speed',
    visitor: 'Call a visitor now',
    visitorNeedsTea: 'Needs a known tea',
    herbsBack: 'Map herbs back',
    resetSave: 'Reset save (new game)',
    resetHint: 'Asks before',
    off: 'Turn dev mode off',
    offHint: 'To come back, open the link with the passphrase again',
    done: 'Done',
    spots: {
      cabin: 'Inside the cabin',
      campfire: 'Campfire',
      store: 'Store',
      garden: 'Garden',
      grove: 'Grove',
      pond: 'Pond',
      spring: 'Spring',
      bridge: 'Bridge',
    } satisfies Record<TeleportSpot, string>,
    seasons: { summer: 'Summer', autumn: 'Autumn', winter: 'Winter', spring: 'Spring' } satisfies Record<Season, string>,
    weathers: { clear: 'Clear', rain: 'Rain', fog: 'Fog', snow: 'Snow' } satisfies Record<Weather, string>,
  },
};

type Tab = keyof (typeof WORDS)['en']['tabs'];
const TABS: Tab[] = ['items', 'unlock', 'time', 'world', 'save'];
const HOURS = [6, 9, 12, 15, 18, 21, 0];
const SEASON_ORDER: Season[] = ['spring', 'summer', 'autumn', 'winter'];
const WEATHERS: Weather[] = ['clear', 'rain', 'fog', 'snow'];

interface DevMenuProps {
  progress: CozyProgressState;
  onChange: (update: (prev: CozyProgressState) => CozyProgressState) => void;
  settings: DevSettings;
  onChangeSettings: (next: DevSettings) => void;
  onSummonVisitor: () => void;
  onResetSave: () => void;
  onTurnOff: () => void;
  onToast: (text: string) => void;
  onClose: () => void;
}

export function DevMenu({
  progress,
  onChange,
  settings,
  onChangeSettings,
  onSummonVisitor,
  onResetSave,
  onTurnOff,
  onToast,
  onClose,
}: DevMenuProps) {
  const { lang } = useI18n();
  const w = WORDS[lang === 'pt-BR' ? 'pt-BR' : 'en'];
  const [tab, setTab] = useState<Tab>('items');
  const [coinInput, setCoinInput] = useState('');
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useModalFocus(closeRef);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape' || e.code === 'F9') {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    // Capture phase so the game's own Escape (pause) does not also fire.
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

  const apply = (fn: (s: CozyProgressState) => CozyProgressState, label?: string) => {
    onChange(fn);
    onToast(`${w.done}: ${label ?? ''}`.replace(/: $/, ''));
  };

  const { hours, minutes } = clockParts(progress.clock.minute);
  const season = seasonOfDay(progress.clock.day);
  const weather = weatherAt(progress.clock);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#18120e]/70 p-3 pointer-events-auto">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="dev-menu-title"
        data-testid="dev-menu"
        className="flex max-h-[92dvh] w-full max-w-lg flex-col rounded-xl border border-[#7fd1a8]/50 bg-[#1b211d] text-[#eef5ee] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-[#7fd1a8]/25 px-4 pt-3 pb-2">
          <div>
            <h2 id="dev-menu-title" className="text-lg font-semibold text-[#c8f5dc]" style={{ fontFamily: 'var(--font-display)' }}>
              🛠 {w.title}
            </h2>
            <p className="text-[11px] text-[#9fbfae]">
              {w.subtitle} · {progress.coins.toLocaleString(lang)} 🪙 · {String(hours).padStart(2, '0')}:
              {String(minutes).padStart(2, '0')} · {w.seasons[season]} · {w.weathers[weather]}
            </p>
          </div>
          <button ref={closeRef} type="button" onClick={onClose} className={smallBtn}>
            {w.close}
          </button>
        </div>

        <div role="tablist" className="flex gap-1 overflow-x-auto px-3 pt-2">
          {TABS.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`shrink-0 rounded-md px-3 py-1.5 text-xs font-medium ${
                tab === id ? 'bg-[#7fd1a8] text-[#102018]' : 'text-[#bcd8c8] hover:bg-[#26302a]'
              }`}
            >
              {w.tabs[id]}
            </button>
          ))}
        </div>

        <div className="space-y-4 overflow-y-auto px-4 py-3">
          {tab === 'items' && (
            <>
              <Section title={w.coins}>
                <Row>
                  {[100, 1000, 10000].map((n) => (
                    <Btn key={n} onClick={() => apply((s) => addCoins(s, n), `+${n} ${w.coins.toLowerCase()}`)}>
                      +{n.toLocaleString(lang)}
                    </Btn>
                  ))}
                  <Btn onClick={() => apply((s) => setCoins(s, 0), w.zero)}>{w.zero}</Btn>
                </Row>
                <form
                  className="mt-2 flex gap-2"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const n = Number(coinInput);
                    if (Number.isFinite(n)) apply((s) => setCoins(s, n), `${w.coins} = ${n}`);
                  }}
                >
                  <input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={INFINITE_COINS}
                    value={coinInput}
                    onChange={(e) => setCoinInput(e.target.value)}
                    placeholder="0"
                    aria-label={w.coins}
                    className="w-32 rounded-md border border-[#7fd1a8]/30 bg-[#121714] px-2 py-1.5 text-xs"
                  />
                  <button type="submit" className={smallBtn}>
                    {w.setTo}
                  </button>
                </form>
                <Toggle
                  label={w.infinite}
                  hint={w.infiniteHint}
                  checked={settings.infiniteCoins}
                  onChange={(v) => onChangeSettings({ ...settings, infiniteCoins: v })}
                />
              </Section>
              <Section title={w.herbs}>
                <Row>
                  {[10, 50, 99].map((n) => (
                    <Btn key={n} onClick={() => apply((s) => addAllHerbs(s, n), `+${n} ${w.herbs.toLowerCase()}`)}>
                      +{n}
                    </Btn>
                  ))}
                </Row>
              </Section>
              <Section title={w.seeds}>
                <Row>
                  {[5, 20].map((n) => (
                    <Btn key={n} onClick={() => apply((s) => addAllSeeds(s, n), `+${n} ${w.seeds.toLowerCase()}`)}>
                      +{n}
                    </Btn>
                  ))}
                </Row>
              </Section>
            </>
          )}

          {tab === 'unlock' && (
            <>
              <button
                type="button"
                onClick={() => apply(unlockEverything, w.unlockAll)}
                className="w-full rounded-lg bg-[#7fd1a8] px-4 py-3 text-left text-sm font-semibold text-[#102018] hover:bg-[#98e0bb]"
              >
                {w.unlockAll}
                <span className="block text-[11px] font-normal">{w.unlockAllHint}</span>
              </button>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Btn onClick={() => apply(skipMilestones, w.milestones)}>{w.milestones}</Btn>
                <Btn onClick={() => apply(unlockAllTeas, w.teas)}>{w.teas}</Btn>
                <Btn onClick={() => apply(unlockAllDecor, w.decor)}>{w.decor}</Btn>
                <Btn onClick={() => apply(unlockAllUpgrades, w.upgrades)}>{w.upgrades}</Btn>
                <Btn onClick={() => apply(unlockAllClothes, w.clothes)}>{w.clothes}</Btn>
                <Btn onClick={() => apply(completeAllTasks, w.tasks)}>{w.tasks}</Btn>
              </div>
              <Section title={w.garden}>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <Btn onClick={() => apply((s) => growGarden(s, false), w.grow)}>{w.grow}</Btn>
                  <Btn onClick={() => apply((s) => growGarden(s, true), w.fill)}>{w.fill}</Btn>
                  <Btn onClick={() => apply(fillTeaShelf, w.shelf)}>{w.shelf}</Btn>
                  <Btn onClick={() => apply(resetDailyOrder, w.order)}>{w.order}</Btn>
                </div>
              </Section>
            </>
          )}

          {tab === 'time' && (
            <>
              <Section title={w.clock}>
                <Row>
                  {HOURS.map((h) => (
                    <Btn key={h} onClick={() => apply((s) => setClockMinute(s, h * 60), `${h}h`)}>
                      {String(h).padStart(2, '0')}h
                    </Btn>
                  ))}
                  <Btn onClick={() => apply((s) => skipDays(s, 1), w.nextDay)}>{w.nextDay}</Btn>
                </Row>
              </Section>
              <Section title={w.season}>
                <Row>
                  {SEASON_ORDER.map((id) => (
                    <Btn key={id} active={season === id} onClick={() => apply((s) => goToSeason(s, id), w.seasons[id])}>
                      {w.seasons[id]}
                    </Btn>
                  ))}
                </Row>
              </Section>
              <Section title={w.weather}>
                <Row>
                  <Btn active={settings.weather === null} onClick={() => onChangeSettings({ ...settings, weather: null })}>
                    {w.weatherAuto}
                  </Btn>
                  {WEATHERS.map((id) => (
                    <Btn key={id} active={settings.weather === id} onClick={() => onChangeSettings({ ...settings, weather: id })}>
                      {w.weathers[id]}
                    </Btn>
                  ))}
                </Row>
              </Section>
            </>
          )}

          {tab === 'world' && (
            <>
              <Section title={w.teleport}>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {TELEPORT_SPOTS.map((spot) => (
                    <Btn
                      key={spot}
                      onClick={() => {
                        devSceneHooks.teleport?.(spot);
                        onClose();
                      }}
                    >
                      {w.spots[spot]}
                    </Btn>
                  ))}
                </div>
              </Section>
              <Section title={w.speed}>
                <Row>
                  {DEV_SPEEDS.map((n) => (
                    <Btn key={n} active={settings.speed === n} onClick={() => onChangeSettings({ ...settings, speed: n })}>
                      {n}×
                    </Btn>
                  ))}
                </Row>
              </Section>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <Btn
                  disabled={progress.brewedTeas.length === 0}
                  onClick={() => {
                    onSummonVisitor();
                    onClose();
                  }}
                >
                  {w.visitor}
                  {progress.brewedTeas.length === 0 && <span className="block text-[10px] opacity-70">{w.visitorNeedsTea}</span>}
                </Btn>
                <Btn
                  onClick={() => {
                    devSceneHooks.respawnHerbs?.();
                    onToast(`${w.done}: ${w.herbsBack}`);
                  }}
                >
                  {w.herbsBack}
                </Btn>
              </div>
            </>
          )}

          {tab === 'save' && (
            <div className="grid grid-cols-1 gap-2">
              <Btn onClick={onResetSave}>
                {w.resetSave}
                <span className="block text-[10px] opacity-70">{w.resetHint}</span>
              </Btn>
              <Btn onClick={onTurnOff}>
                {w.off}
                <span className="block text-[10px] opacity-70">{w.offHint}</span>
              </Btn>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

const smallBtn =
  'rounded-md border border-[#7fd1a8]/40 px-3 py-1.5 text-xs font-medium text-[#d6efe0] hover:bg-[#26302a] focus-visible:outline-2 focus-visible:outline-[#fff2df]';

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-1.5 text-[11px] font-semibold tracking-wide text-[#9fd8b9] uppercase">{title}</h3>
      {children}
    </section>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap gap-2">{children}</div>;
}

function Btn({
  children,
  onClick,
  active = false,
  disabled = false,
}: {
  children: ReactNode;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={active || undefined}
      className={`rounded-md border px-3 py-2 text-left text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-[#fff2df] disabled:opacity-40 ${
        active
          ? 'border-[#7fd1a8] bg-[#7fd1a8]/20 text-[#c8f5dc]'
          : 'border-[#7fd1a8]/25 bg-[#222a25] text-[#e3f1e8] hover:bg-[#2b352f]'
      }`}
    >
      {children}
    </button>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="mt-2 flex cursor-pointer items-center gap-2 text-xs">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-[#7fd1a8]" />
      <span>
        {label}
        <span className="block text-[10px] text-[#9fbfae]">{hint}</span>
      </span>
    </label>
  );
}
