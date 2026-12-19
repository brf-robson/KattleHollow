import { MENU_CONTROLS, PLAY_CONTROLS } from '../data/controls';
import { useEffect, useRef, useState } from 'react';
import { Download, Gamepad2, MonitorDown, Upload } from 'lucide-react';
import type {
  DrawDistancePreset,
  GraphicsSettings,
  HerbId,
  RenderScalePreset,
  ShadowQuality,
} from '../game/types';
import { QUALITY_PRESETS, autoGraphics, detectInitialTier, tierOf } from '../game/graphics';
import { SENSITIVITY_MAX, SENSITIVITY_MIN, type PlayerPreferences } from '../game/preferences';
import { HERB_DEFINITIONS, TEA_RECIPES } from '../game/cozyLoop';
import { HerbIcon } from './GameIcons';
import { DICTIONARIES, LANGUAGES, useI18n } from '../i18n';
import { useModalFocus } from '../hooks/useModalFocus';
import { FeedbackLink } from './FeedbackLink';
import { canPromptInstall, isIos, isStandalone, onInstallAvailabilityChange, promptInstall } from '../game/pwa';

interface SettingsModalProps {
  mode: 'pause' | 'title_settings';
  graphics: GraphicsSettings;
  onChangeGraphics: (next: GraphicsSettings) => void;
  preferences: PlayerPreferences;
  onChangePreferences: (next: PlayerPreferences) => void;
  onResume: () => void;
  onRestart: () => void;
  onReturnTitle: () => void;
  /** Only in the pause menu. */
  onPhotoMode?: () => void;
  /** The browser refused to open the feedback form in a new tab. */
  onFeedbackBlocked?: () => void;
  /** Download the current save as a file. */
  onExportSave: () => void;
  /** A file the player picked to load. */
  onImportSave: (file: File) => void;
  /** A game controller is connected. */
  padConnected: boolean;
}

export function SettingsModal({
  mode,
  graphics,
  onChangeGraphics,
  preferences,
  onChangePreferences,
  onResume,
  onRestart,
  onReturnTitle,
  onPhotoMode,
  onFeedbackBlocked,
  onExportSave,
  onImportSave,
  padConnected,
}: SettingsModalProps) {
  const { t, lang, setLang } = useI18n();
  const fileRef = useRef<HTMLInputElement>(null);
  const [canInstall, setCanInstall] = useState(canPromptInstall);
  useEffect(() => onInstallAvailabilityChange(() => setCanInstall(canPromptInstall())), []);
  const installed = isStandalone();
  const showInstall = installed || canInstall || isIos();
  const dialogRef = useModalFocus();
  const [tab, setTab] = useState<'graphics' | 'controls' | 'keys' | 'guide'>('graphics');

  const updatePref = <K extends keyof PlayerPreferences>(key: K, value: PlayerPreferences[K]) => {
    onChangePreferences({ ...preferences, [key]: value });
  };

  const updateField = <K extends keyof GraphicsSettings>(key: K, value: GraphicsSettings[K]) => {
    onChangeGraphics({
      ...graphics,
      presetName: 'custom',
      [key]: value,
    });
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-[#18120e]/75 p-4 pointer-events-auto">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={mode === 'pause' ? t.settings.pauseLabel : t.settings.title}
        className="w-full max-w-2xl rounded-xl border border-[#8e6e53]/40 bg-[#241b15] text-[#f7efe4] shadow-2xl"
      >
        {/* Header */}
        <div className="flex flex-col gap-3 border-b border-[#8e6e53]/25 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6">
          <div>
            <h2
              className="text-xl font-semibold text-[#fff4e4]"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              {mode === 'pause' ? t.settings.pauseTitle : t.settings.title}
            </h2>
            <p className="mt-0.5 text-xs text-[#cbb8a3]">
              {t.settings.subtitle}
            </p>
          </div>
          <div className="flex w-full shrink-0 items-stretch gap-1 rounded-lg bg-[#19120e] p-1 sm:w-auto sm:items-center">
            <button
              type="button"
              aria-pressed={tab === 'graphics'}
              onClick={() => setTab('graphics')}
              className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors sm:flex-none sm:whitespace-nowrap sm:px-3 ${
                tab === 'graphics'
                  ? 'bg-[#c97448] text-[#1a110b]'
                  : 'text-[#d4c2ae] hover:text-[#fff5e6]'
              }`}
            >
              {t.settings.optionsTab}
            </button>
            <button
              type="button"
              aria-pressed={tab === 'controls'}
              onClick={() => setTab('controls')}
              className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors sm:flex-none sm:whitespace-nowrap sm:px-3 ${
                tab === 'controls'
                  ? 'bg-[#c97448] text-[#1a110b]'
                  : 'text-[#d4c2ae] hover:text-[#fff5e6]'
              }`}
            >
              {t.settings.audioTab}
            </button>
            <button
              type="button"
              aria-pressed={tab === 'keys'}
              data-testid="settings-tab-keys"
              onClick={() => setTab('keys')}
              className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors sm:flex-none sm:whitespace-nowrap sm:px-3 ${
                tab === 'keys'
                  ? 'bg-[#c97448] text-[#1a110b]'
                  : 'text-[#d4c2ae] hover:text-[#fff5e6]'
              }`}
            >
              {t.settings.keysTab}
            </button>
            <button
              type="button"
              aria-pressed={tab === 'guide'}
              onClick={() => setTab('guide')}
              className={`flex-1 rounded-md px-2 py-1.5 text-xs font-medium transition-colors sm:flex-none sm:whitespace-nowrap sm:px-3 ${
                tab === 'guide'
                  ? 'bg-[#c97448] text-[#1a110b]'
                  : 'text-[#d4c2ae] hover:text-[#fff5e6]'
              }`}
            >
              {t.settings.guideTab}
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="max-h-[68vh] overflow-y-auto px-4 py-5 sm:px-6">
          {tab === 'graphics' ? (
            <div className="space-y-5">
              {/* Language */}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-[#8e6e53]/20 pb-4">
                <div className="min-w-[10rem] flex-1">
                  <div className="text-sm font-medium text-[#f7efe4]">{t.settings.language}</div>
                  <div className="text-xs text-[#b7a38f]">{t.settings.languageHint}</div>
                </div>
                <div className="flex shrink-0 items-center gap-1 rounded-lg bg-[#19120e] p-1">
                  {LANGUAGES.map((code) => (
                    <button
                      key={code}
                      type="button"
                      data-testid={`language-${code}`}
                      aria-pressed={lang === code}
                      lang={code}
                      onClick={() => setLang(code)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                        lang === code ? 'bg-[#e6a845] text-[#1a110b]' : 'text-[#cbb8a3] hover:text-white'
                      }`}
                    >
                      {DICTIONARIES[code].languageName}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quality Presets */}
              <div className="space-y-2 border-b border-[#8e6e53]/20 pb-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="text-sm font-medium text-[#e7d6c3]">{t.settings.preset}</span>
                  <div className="flex flex-wrap items-center gap-2">
                    {(['auto', 'low', 'medium', 'high'] as const).map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        data-testid={`preset-${tier}`}
                        aria-pressed={graphics.presetName === tier}
                        onClick={() =>
                          onChangeGraphics(
                            tier === 'auto'
                              ? graphics.presetName === 'auto'
                                ? graphics
                                : autoGraphics(detectInitialTier())
                              : QUALITY_PRESETS[tier],
                          )
                        }
                        className={`rounded-lg border px-3.5 py-1.5 text-xs font-medium capitalize transition-colors ${
                          graphics.presetName === tier
                            ? 'border-[#e6a845] bg-[#e6a845]/20 text-[#ffdf9e]'
                            : 'border-[#8e6e53]/35 bg-[#1b1410] text-[#cbb8a3] hover:border-[#c97448]'
                        }`}
                      >
                        {t.settings.presets[tier]}
                      </button>
                    ))}
                  </div>
                </div>
                {graphics.presetName === 'auto' && (
                  <p className="text-xs text-[#b7a38f]" data-testid="auto-quality-hint">
                    {t.settings.autoHint(t.settings.presets[tierOf(graphics)])}
                  </p>
                )}
              </div>

              {/* Battery saver */}
              <div className="space-y-1.5 border-b border-[#8e6e53]/20 pb-4" role="group" aria-labelledby="battery-saver-label">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span id="battery-saver-label" className="text-sm font-medium text-[#e7d6c3]">
                    {t.settings.batterySaver}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {(['auto', 'on', 'off'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        data-testid={`battery-saver-${mode}`}
                        aria-pressed={preferences.batterySaver === mode}
                        onClick={() => updatePref('batterySaver', mode)}
                        className={`rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                          preferences.batterySaver === mode
                            ? 'border-[#e6a845] bg-[#e6a845]/20 text-[#ffdf9e]'
                            : 'border-[#8e6e53]/35 bg-[#1b1410] text-[#cbb8a3] hover:border-[#c97448]'
                        }`}
                      >
                        {t.settings.batterySaverOptions[mode]}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-[#b7a38f]">{t.settings.batterySaverHint}</p>
              </div>

              {/* Shadow Quality */}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div className="min-w-[10rem] flex-1">
                  <div className="text-sm font-medium text-[#f7efe4]">{t.settings.shadows}</div>
                  <div className="text-xs text-[#b7a38f]">
                    {t.settings.shadowsHint}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1 rounded-lg bg-[#19120e] p-1">
                  {(['off', 'low', 'medium', 'high'] as ShadowQuality[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={graphics.shadowQuality === opt}
                      onClick={() => updateField('shadowQuality', opt)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                        graphics.shadowQuality === opt
                          ? 'bg-[#e6a845] text-[#1a110b]'
                          : 'text-[#cbb8a3] hover:text-white'
                      }`}
                    >
                      {t.settings.shadowOptions[opt]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Draw Distance */}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div className="min-w-[10rem] flex-1">
                  <div className="text-sm font-medium text-[#f7efe4]">{t.settings.viewDistance}</div>
                  <div className="text-xs text-[#b7a38f]">
                    {t.settings.viewDistanceHint}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1 rounded-lg bg-[#19120e] p-1">
                  {(['near', 'medium', 'far'] as DrawDistancePreset[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      aria-pressed={graphics.drawDistance === opt}
                      onClick={() => updateField('drawDistance', opt)}
                      className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                        graphics.drawDistance === opt
                          ? 'bg-[#e6a845] text-[#1a110b]'
                          : 'text-[#cbb8a3] hover:text-white'
                      }`}
                    >
                      {t.settings.distanceOptions[opt]}
                    </button>
                  ))}
                </div>
              </div>

              {/* Resolution Scale */}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div className="min-w-[10rem] flex-1">
                  <div className="text-sm font-medium text-[#f7efe4]">{t.settings.resolution}</div>
                  <div className="text-xs text-[#b7a38f]">
                    {t.settings.resolutionHint}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1 rounded-lg bg-[#19120e] p-1">
                  {([0.75, 1, 1.25] as RenderScalePreset[]).map((scale) => (
                    <button
                      key={scale}
                      type="button"
                      aria-pressed={graphics.renderScale === scale}
                      onClick={() => updateField('renderScale', scale)}
                      className={`rounded-md px-2.5 py-1 font-mono text-xs font-medium tabular-nums transition-colors ${
                        graphics.renderScale === scale
                          ? 'bg-[#e6a845] text-[#1a110b]'
                          : 'text-[#cbb8a3] hover:text-white'
                      }`}
                    >
                      {scale}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Warm Glow */}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div className="min-w-[10rem] flex-1">
                  <div className="text-sm font-medium text-[#f7efe4]">{t.settings.glow}</div>
                  <div className="text-xs text-[#b7a38f]">
                    {t.settings.glowHint}
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={graphics.postProcessing}
                  onClick={() => updateField('postProcessing', !graphics.postProcessing)}
                  className={`rounded-lg border px-4 py-1.5 text-xs font-semibold transition-colors ${
                    graphics.postProcessing
                      ? 'border-[#e6a845] bg-[#e6a845] text-[#1a110b]'
                      : 'border-[#8e6e53]/40 bg-[#19120e] text-[#cbb8a3] hover:text-white'
                  }`}
                >
                  {graphics.postProcessing ? t.settings.enabled : t.settings.disabled}
                </button>
              </div>

              {/* Save file: export and import */}
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-[#8e6e53]/20 pt-4">
                <div className="min-w-[10rem] flex-1">
                  <div className="text-sm font-medium text-[#f7efe4]">{t.settings.saveSection}</div>
                  <div className="text-xs text-[#b7a38f]">{t.settings.saveHint}</div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-2">
                  <button
                    type="button"
                    data-testid="export-save"
                    onClick={onExportSave}
                    className="flex items-center gap-1.5 rounded-lg border border-[#8e6e53]/40 bg-[#19120e] px-3 py-1.5 text-xs font-medium text-[#e7d6c3] transition-colors hover:border-[#c97448]"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.settings.exportSave}
                  </button>
                  <button
                    type="button"
                    data-testid="import-save"
                    onClick={() => fileRef.current?.click()}
                    className="flex items-center gap-1.5 rounded-lg border border-[#8e6e53]/40 bg-[#19120e] px-3 py-1.5 text-xs font-medium text-[#e7d6c3] transition-colors hover:border-[#c97448]"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    {t.settings.importSave}
                  </button>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="application/json,.json"
                    tabIndex={-1}
                    aria-hidden="true"
                    data-testid="import-save-input"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) onImportSave(file);
                    }}
                  />
                </div>
              </div>

              {/* Install as an app (PWA) */}
              {showInstall && (
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <div className="min-w-[10rem] flex-1">
                    <div className="text-sm font-medium text-[#f7efe4]">{t.settings.installApp}</div>
                    <div className="text-xs text-[#b7a38f]">
                      {installed ? t.settings.installed : canInstall ? t.settings.installHint : t.settings.installIos}
                    </div>
                  </div>
                  {canInstall && !installed && (
                    <button
                      type="button"
                      data-testid="install-app"
                      onClick={() => void promptInstall()}
                      className="flex shrink-0 items-center gap-1.5 rounded-lg bg-[#e6a845] px-3 py-1.5 text-xs font-semibold text-[#1a110b] transition-colors hover:bg-[#f2ba5e]"
                    >
                      <MonitorDown className="h-3.5 w-3.5" aria-hidden="true" />
                      {t.settings.installApp}
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : tab === 'controls' ? (
            <div className="space-y-5">
              <VolumeRow
                id="volume-master"
                label={t.settings.masterVolume}
                value={preferences.masterVolume}
                onChange={(v) => updatePref('masterVolume', v)}
              />
              <VolumeRow
                id="volume-music"
                label={t.settings.musicVolume}
                hint={t.settings.musicHint}
                value={preferences.musicVolume}
                onChange={(v) => updatePref('musicVolume', v)}
              />
              <VolumeRow
                id="volume-ambience"
                label={t.settings.ambienceVolume}
                hint={t.settings.ambienceHint}
                value={preferences.ambienceVolume}
                onChange={(v) => updatePref('ambienceVolume', v)}
              />
              <VolumeRow
                id="volume-effects"
                label={t.settings.effectsVolume}
                hint={t.settings.effectsHint}
                value={preferences.effectsVolume}
                onChange={(v) => updatePref('effectsVolume', v)}
              />

              <div className="border-t border-[#8e6e53]/20 pt-5">
                <SliderRow
                  id="camera-sensitivity"
                  label={t.settings.cameraSensitivity}
                  hint={t.settings.cameraSensitivityHint}
                  min={SENSITIVITY_MIN}
                  max={SENSITIVITY_MAX}
                  step={0.05}
                  value={preferences.cameraSensitivity}
                  display={`${preferences.cameraSensitivity.toFixed(2)}x`}
                  onChange={(v) => updatePref('cameraSensitivity', v)}
                />
              </div>
              <SwitchRow
                label={t.settings.mouseCapture}
                hint={t.settings.mouseCaptureHelp}
                checked={preferences.mouseCapture}
                onLabel={t.settings.on}
                offLabel={t.settings.off}
                onChange={(v) => updatePref('mouseCapture', v)}
              />
              <SwitchRow
                label={t.settings.invertX}
                hint={t.settings.invertHint}
                checked={preferences.invertCameraX}
                onLabel={t.settings.on}
                offLabel={t.settings.off}
                onChange={(v) => updatePref('invertCameraX', v)}
              />
              <SwitchRow
                label={t.settings.invertY}
                hint={t.settings.invertHint}
                checked={preferences.invertCameraY}
                onLabel={t.settings.on}
                offLabel={t.settings.off}
                onChange={(v) => updatePref('invertCameraY', v)}
              />
              <div className="space-y-1.5" role="group" aria-labelledby="touch-controls-label">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span id="touch-controls-label" className="text-sm font-medium text-[#e7d6c3]">
                    {t.settings.touchControls}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {(['auto', 'on', 'off'] as const).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        data-testid={`touch-mode-${mode}`}
                        aria-pressed={preferences.touchControls === mode}
                        onClick={() => updatePref('touchControls', mode)}
                        className={`rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                          preferences.touchControls === mode
                            ? 'border-[#e6a845] bg-[#e6a845]/20 text-[#ffdf9e]'
                            : 'border-[#8e6e53]/35 bg-[#1b1410] text-[#cbb8a3] hover:border-[#c97448]'
                        }`}
                      >
                        {t.settings.touchOptions[mode]}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-[#b7a38f]">{t.settings.touchControlsHint}</p>
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="flex items-center gap-2 text-sm font-medium text-[#e7d6c3]">
                    <Gamepad2 className="h-4 w-4" aria-hidden="true" />
                    {t.settings.gamepad}
                  </span>
                  <span
                    data-testid="gamepad-status"
                    className={`rounded-lg border px-3 py-1 text-xs font-medium ${
                      padConnected
                        ? 'border-[#e6a845] bg-[#e6a845]/20 text-[#ffdf9e]'
                        : 'border-[#8e6e53]/35 bg-[#1b1410] text-[#cbb8a3]'
                    }`}
                  >
                    {padConnected ? t.settings.gamepadConnected : t.settings.gamepadNone}
                  </span>
                </div>
                <p className="text-xs text-[#b7a38f]">{t.settings.gamepadHint}</p>
              </div>
              <div className="space-y-1.5" role="group" aria-labelledby="time-flow-label">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span id="time-flow-label" className="text-sm font-medium text-[#e7d6c3]">
                    {t.settings.timeFlow}
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {(['normal', 'slow', 'still'] as const).map((flow) => (
                      <button
                        key={flow}
                        type="button"
                        data-testid={`time-flow-${flow}`}
                        aria-pressed={preferences.timeFlow === flow}
                        onClick={() => updatePref('timeFlow', flow)}
                        className={`rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors ${
                          preferences.timeFlow === flow
                            ? 'border-[#e6a845] bg-[#e6a845]/20 text-[#ffdf9e]'
                            : 'border-[#8e6e53]/35 bg-[#1b1410] text-[#cbb8a3] hover:border-[#c97448]'
                        }`}
                      >
                        {t.settings.timeOptions[flow]}
                      </button>
                    ))}
                  </div>
                </div>
                <p className="text-xs text-[#b7a38f]">{t.settings.timeFlowHint}</p>
              </div>
              <div className="border-t border-[#8e6e53]/20 pt-5">
                <SwitchRow
                  label={t.settings.tips}
                  hint={t.settings.tipsHint}
                  checked={!preferences.tutorialHidden}
                  onLabel={t.settings.on}
                  offLabel={t.settings.off}
                  onChange={(v) => updatePref('tutorialHidden', !v)}
                />
              </div>
              <SwitchRow
                label={t.settings.showFps}
                hint={t.settings.showFpsHint}
                checked={preferences.showFps}
                onLabel={t.settings.on}
                offLabel={t.settings.off}
                onChange={(v) => updatePref('showFps', v)}
              />
            </div>
          ) : tab === 'keys' ? (
            <ControlsTable />
          ) : (
            <div className="space-y-4">
              <div>
                <h3 className="text-xs font-semibold tracking-wide text-[#ffdf9e]">
                  {t.settings.guideHerbs}
                </h3>
                <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {(Object.keys(HERB_DEFINITIONS) as HerbId[]).map((herbId) => {
                    return (
                      <div
                        key={herbId}
                        className="flex items-start gap-2.5 rounded-lg border border-[#8e6e53]/25 bg-[#1b1410] p-2.5"
                      >
                        <HerbIcon herbId={herbId} className="mt-0.5 h-5 w-5 shrink-0" />
                        <div>
                          <div className="text-xs font-semibold text-[#fff2df]">{t.herbs[herbId].name}</div>
                          <div className="text-[11px] text-[#b7a38f]">{t.herbs[herbId].note}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-xs font-semibold tracking-wide text-[#ffdf9e]">
                  {t.settings.guideTeas}
                </h3>
                <div className="mt-2 space-y-2">
                  {TEA_RECIPES.filter((tea) => !tea.secret).map((tea) => (
                    <div
                      key={tea.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[#8e6e53]/25 bg-[#1b1410] px-3 py-2 text-xs"
                    >
                      <span className="font-medium text-[#fff2df]">{t.teas[tea.id].name}</span>
                      <span className="text-[#bfa993]">{t.teas[tea.id].description}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-[#8e6e53]/25 px-6 py-4">
          {mode === 'pause' && (
            <>
              {onPhotoMode && (
                <button
                  type="button"
                  data-testid="pause-photo-mode"
                  onClick={onPhotoMode}
                  className="rounded-lg border border-[#8e6e53]/40 px-4 py-2 text-xs font-medium text-[#d8c6b4] transition-colors hover:bg-[#32261e]"
                >
                  {t.settings.photoMode}
                </button>
              )}
              <FeedbackLink
                testId="pause-feedback"
                onBlocked={onFeedbackBlocked}
                className="mr-auto rounded-lg border border-[#8e6e53]/40 px-4 py-2 text-xs font-medium text-[#d8c6b4] transition-colors hover:bg-[#32261e] hover:text-[#fff2df]"
              />
              <button
                type="button"
                onClick={onReturnTitle}
                className="rounded-lg border border-[#8e6e53]/40 px-4 py-2 text-xs font-medium text-[#d8c6b4] transition-colors hover:bg-[#32261e]"
              >
                {t.settings.titleScreen}
              </button>
              <button
                type="button"
                onClick={onRestart}
                className="rounded-lg border border-[#8e6e53]/40 px-4 py-2 text-xs font-medium text-[#d8c6b4] transition-colors hover:bg-[#32261e]"
              >
                {t.settings.restart}
              </button>
            </>
          )}
          <button
            type="button"
            onClick={onResume}
            className="rounded-lg bg-[#e6a845] px-5 py-2 text-xs font-semibold text-[#1a110b] transition-colors hover:bg-[#f2ba5e]"
          >
            {mode === 'pause' ? t.settings.resume : t.settings.done}
          </button>
        </div>
      </div>
    </div>
  );
}

interface SliderRowProps {
  id: string;
  label: string;
  hint?: string;
  min: number;
  max: number;
  step: number;
  value: number;
  display: string;
  onChange: (value: number) => void;
}

function SliderRow({ id, label, hint, min, max, step, value, display, onChange }: SliderRowProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="min-w-[10rem] flex-1">
        <label htmlFor={id} className="text-sm font-medium text-[#f7efe4]">
          {label}
        </label>
        {hint && <div className="text-xs text-[#b7a38f]">{hint}</div>}
      </div>
      <div className="flex shrink-0 items-center gap-3">
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="w-40 accent-[#e6a845] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#fff2df]"
        />
        <span className="w-12 text-right font-mono text-xs tabular-nums text-[#ffdf9e]">{display}</span>
      </div>
    </div>
  );
}

function VolumeRow(props: Omit<SliderRowProps, 'min' | 'max' | 'step' | 'display'>) {
  return (
    <SliderRow {...props} min={0} max={1} step={0.05} display={`${Math.round(props.value * 100)}%`} />
  );
}

interface SwitchRowProps {
  label: string;
  hint?: string;
  checked: boolean;
  onLabel: string;
  offLabel: string;
  onChange: (checked: boolean) => void;
}

function SwitchRow({ label, hint, checked, onLabel, offLabel, onChange }: SwitchRowProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div className="min-w-[10rem] flex-1">
        <div className="text-sm font-medium text-[#f7efe4]">{label}</div>
        {hint && <div className="text-xs text-[#b7a38f]">{hint}</div>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`shrink-0 rounded-lg border px-4 py-1.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#fff2df] ${
          checked
            ? 'border-[#e6a845] bg-[#e6a845] text-[#1a110b]'
            : 'border-[#8e6e53]/40 bg-[#19120e] text-[#cbb8a3] hover:text-white'
        }`}
      >
        {checked ? onLabel : offLabel}
      </button>
    </div>
  );
}

/** Read-only list of every key and controller button (Phase 4.5). */
function ControlsTable() {
  const { t } = useI18n();
  const cell = 'py-1.5 pr-3 align-top';
  const words = t.settings.keyWords;
  const keyCap = (raw: string) => {
    const k = raw.replace(/\b(Mouse|Wheel|Space)\b/g, (w) => words[w as keyof typeof words]);
    return k ? <span className="rounded border border-[#8e6e53]/40 bg-[#1b1410] px-1.5 py-0.5 font-mono text-[11px] text-[#ffe6be]">{k}</span> : <span className="text-[#7a6857]">—</span>;
  };
  const table = (rows: readonly { action: string; keys: string; pad: string }[]) => (
    <table className="w-full text-left text-xs text-[#e8d9c6]">
      <thead>
        <tr className="text-[11px] uppercase tracking-wide text-[#bfa993]">
          <th className={cell}>{t.settings.keysAction}</th>
          <th className={cell}>{t.settings.keysKeyboard}</th>
          <th className={cell}>{t.settings.keysPad}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.action} className="border-t border-[#8e6e53]/20">
            <td className={cell}>{t.settings.keys[row.action as keyof typeof t.settings.keys]}</td>
            <td className={cell}>{keyCap(row.keys)}</td>
            <td className={cell}>{keyCap(row.pad)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
  return (
    <div className="space-y-4" data-testid="controls-table">
      <p className="text-xs text-[#cbb8a3]">{t.settings.keysIntro}</p>
      {table(PLAY_CONTROLS)}
      <h3 className="text-sm font-semibold text-[#fff2df]">{t.settings.keysInMenu}</h3>
      {table(MENU_CONTROLS)}
    </div>
  );
}
