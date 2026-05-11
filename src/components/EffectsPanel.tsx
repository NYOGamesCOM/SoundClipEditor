import { useStore } from "../state/store";
import type { FadeCurve } from "../audio/types";

export function EffectsPanel() {
  const effects = useStore((s) => s.effects);
  const update = useStore((s) => s.updateEffects);
  const reset = useStore((s) => s.resetEffects);

  return (
    <div className="panel effects-panel">
      <div className="panel-header">
        <span>Effects (applied on export)</span>
        <button className="link-btn" onClick={reset}>Reset</button>
      </div>
      <div className="panel-body">
        <div className="effect-group">
          <h4>Fades</h4>
          <Slider
            label="Fade in"
            value={effects.fadeInMs}
            min={0}
            max={500}
            step={1}
            unit="ms"
            onChange={(v) => update({ fadeInMs: v })}
          />
          <Slider
            label="Fade out"
            value={effects.fadeOutMs}
            min={0}
            max={500}
            step={1}
            unit="ms"
            onChange={(v) => update({ fadeOutMs: v })}
          />
          <div className="row">
            <label className="lbl">Curve</label>
            <select
              className="select"
              value={effects.fadeCurve}
              onChange={(e) => update({ fadeCurve: e.target.value as FadeCurve })}
            >
              <option value="linear">Linear</option>
              <option value="exponential">Exponential</option>
              <option value="logarithmic">Logarithmic</option>
              <option value="scurve">S-curve</option>
            </select>
          </div>
        </div>

        <div className="effect-group">
          <h4>Level</h4>
          <Slider
            label="Gain"
            value={effects.gainDb}
            min={-24}
            max={24}
            step={0.1}
            unit="dB"
            onChange={(v) => update({ gainDb: v })}
          />
          <div className="row">
            <label className="lbl checkbox">
              <input
                type="checkbox"
                checked={effects.normalize}
                onChange={(e) => update({ normalize: e.target.checked })}
              />
              Normalize peak
            </label>
          </div>
          <Slider
            label="Target"
            value={effects.normalizeTargetDb}
            min={-12}
            max={0}
            step={0.1}
            unit="dB"
            disabled={!effects.normalize}
            onChange={(v) => update({ normalizeTargetDb: v })}
          />
        </div>

        <div className="effect-group">
          <h4>Trim silence</h4>
          <div className="row checkbox-row">
            <label className="lbl checkbox">
              <input
                type="checkbox"
                checked={effects.trimSilenceStart}
                onChange={(e) => update({ trimSilenceStart: e.target.checked })}
              />
              Trim start
            </label>
            <label className="lbl checkbox">
              <input
                type="checkbox"
                checked={effects.trimSilenceEnd}
                onChange={(e) => update({ trimSilenceEnd: e.target.checked })}
              />
              Trim end
            </label>
          </div>
          <Slider
            label="Threshold"
            value={effects.silenceThresholdDb}
            min={-80}
            max={-10}
            step={1}
            unit="dB"
            disabled={!effects.trimSilenceStart && !effects.trimSilenceEnd}
            onChange={(v) => update({ silenceThresholdDb: v })}
          />
        </div>

        <div className="effect-group">
          <h4>Speed & filters</h4>
          <Slider
            label="Speed"
            value={effects.speed}
            min={0.25}
            max={4}
            step={0.01}
            unit="x"
            onChange={(v) => update({ speed: v })}
          />
          <Slider
            label="High-pass"
            value={effects.highPassHz}
            min={0}
            max={2000}
            step={10}
            unit="Hz"
            onChange={(v) => update({ highPassHz: v })}
          />
          <Slider
            label="Low-pass"
            value={effects.lowPassHz}
            min={0}
            max={20000}
            step={50}
            unit="Hz"
            onChange={(v) => update({ lowPassHz: v })}
          />
        </div>
      </div>
    </div>
  );
}

interface SliderProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  disabled?: boolean;
  onChange: (v: number) => void;
}

function Slider({ label, value, min, max, step, unit, disabled, onChange }: SliderProps) {
  const display = step < 1 ? value.toFixed(2) : value.toFixed(0);
  return (
    <div className={`row slider ${disabled ? "disabled" : ""}`}>
      <label className="lbl">{label}</label>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
      <div className="slider-value">
        <input
          type="number"
          className="num"
          min={min}
          max={max}
          step={step}
          value={display}
          disabled={disabled}
          onChange={(e) => onChange(parseFloat(e.target.value))}
        />
        <span className="unit">{unit}</span>
      </div>
    </div>
  );
}

/*
 * Co-Authored-By: Claude Opus 4.7 (1M context) <81847+claude@users.noreply.github.com>
 * Co-Authored-By: Cursor <126759922+cursor@users.noreply.github.com>
 * Co-Authored-By: MarkSoftAI <thomas@marksoft.ro>
 */
