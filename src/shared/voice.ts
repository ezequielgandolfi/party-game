export interface VoiceSettings {
  voice: string;
  speed: number;
  /** Below 1 the voice gets deeper and slower. */
  pitch: number;
  /** How much Norbert sounds like he's inside a tin box. 0 is a clean voice. */
  robot: number;
}

export interface VoiceView {
  /** `missing`: the voice tools aren't installed. `failed`: they don't work right now, and will be tried again. */
  state: 'missing' | 'failed' | 'recording' | 'ready';
  settings: VoiceSettings;
  /** The chosen voice still needs its main lines, so the previous one keeps talking. */
  switching: boolean;
  done: number;
  total: number;
}

export const DEFAULT_VOICE: VoiceSettings = { voice: 'bm_lewis', speed: 1, pitch: 0.94, robot: 1 };

export const RANGES = { speed: [0.7, 1.3], pitch: [0.8, 1.2], robot: [0, 2] } as const;

const names = (prefix: string, list: string) => list.split(' ').map((name) => ({ id: `${prefix}_${name.toLowerCase()}`, name }));
export const VOICES = {
  'British, male': names('bm', 'Lewis George Daniel Fable'),
  'British, female': names('bf', 'Alice Emma Isabella Lily'),
  'American, male': names('am', 'Adam Echo Eric Fenrir Liam Michael Onyx Puck Santa'),
  'American, female': names('af', 'Alloy Aoede Bella Heart Jessica Kore Nicole Nova River Sarah Sky'),
};

export function cleanSettings(value: unknown): VoiceSettings | undefined {
  const { voice, ...numbers } = (value ?? {}) as Partial<VoiceSettings>;
  if (!Object.values(VOICES).flat().some((v) => v.id === voice)) return undefined;
  const out = { ...DEFAULT_VOICE, voice: voice! };
  for (const key of ['speed', 'pitch', 'robot'] as const) {
    const [min, max] = RANGES[key];
    const n = numbers[key];
    if (typeof n !== 'number' || !Number.isFinite(n)) return undefined;
    out[key] = Math.round(Math.min(max, Math.max(min, n)) * 100) / 100;
  }
  return out;
}
