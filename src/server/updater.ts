import { readFileSync, writeFileSync } from 'node:fs';
import type { UpdateView } from '../shared/protocol.ts';

const LATEST_URL = 'https://api.github.com/repos/ezequielgandolfi/party-game/releases/latest';
const CHECK_EVERY_MS = 5 * 60_000;
/** An update that hasn't moved for this long was interrupted. */
const STALE_MS = 10 * 60_000;
const BUSY = ['downloading', 'installing', 'restarting'];

interface Status {
  state: string;
  version: string;
  message: string;
  at: string;
}

interface UpdaterOptions {
  version: string;
  /** Creating this file asks the root-side updater (`deploy/update.sh`) to install the latest release. */
  requestFile?: string;
  /** Where the root-side updater reports its progress. */
  statusFile?: string;
  onChange: () => void;
  fetcher?: typeof fetch;
}

export function isNewer(a: string, b: string) {
  const [x, y] = [a, b].map((v) => v.split('.').map(Number));
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i];
  return false;
}

export class Updater {
  private latest?: string;
  private checkedAt = 0;
  private requestedAt = 0;
  /** The status when the request was made, to tell when the updater has picked it up. */
  private statusBefore?: string;
  private timer?: NodeJS.Timeout;
  private shown = '';

  constructor(private options: UpdaterOptions) {
    if (this.managed && this.busy()) this.follow();
  }

  /** Only copies made by install.sh can update themselves. */
  private get managed() {
    const { version, requestFile, statusFile } = this.options;
    return Boolean(requestFile && statusFile && /^\d+\.\d+\.\d+$/.test(version));
  }

  async check() {
    if (!this.managed || Date.now() - this.checkedAt < CHECK_EVERY_MS) return;
    this.checkedAt = Date.now();
    try {
      const res = await (this.options.fetcher ?? fetch)(LATEST_URL, {
        headers: { accept: 'application/vnd.github+json' },
        signal: AbortSignal.timeout(10_000),
      });
      if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
      const { tag_name: tag } = (await res.json()) as { tag_name: string };
      const version = /^v(\d+\.\d+\.\d+)$/.exec(tag)?.[1];
      if (!version) throw new Error(`"${tag}" isn't a version`);
      this.latest = version;
    } catch (err) {
      console.warn('Update check failed:', err instanceof Error ? err.message : err);
    }
    this.changed();
  }

  start() {
    if (this.busy() || !this.latest || !isNewer(this.latest, this.options.version)) return;
    this.requestedAt = Date.now();
    this.statusBefore = this.status()?.at;
    try {
      writeFileSync(this.options.requestFile!, '');
    } catch (err) {
      console.error('Update request failed:', err);
      this.requestedAt = 0;
      return;
    }
    this.follow();
    this.changed();
  }

  view(): UpdateView | undefined {
    if (!this.managed) return undefined;
    const status = this.status();
    if (this.busy()) {
      if (!this.reported(status)) return { state: 'working', version: this.latest!, step: 'starting' };
      return isNewer(status.version, this.options.version)
        ? { state: 'working', version: status.version, step: status.state }
        : undefined;
    }
    if (!this.latest || !isNewer(this.latest, this.options.version)) return undefined;
    const failed = this.requestedAt > 0 || (status?.state === 'failed' && status.version === this.latest);
    return { state: failed ? 'failed' : 'available', version: this.latest };
  }

  private status(): Status | undefined {
    try {
      return JSON.parse(readFileSync(this.options.statusFile!, 'utf8'));
    } catch {
      return undefined;
    }
  }

  private reported(status: Status | undefined): status is Status {
    return status !== undefined && status.at !== this.statusBefore;
  }

  private busy() {
    const status = this.status();
    if (!this.reported(status)) return Date.now() - this.requestedAt < STALE_MS;
    return BUSY.includes(status.state) && Date.now() - Date.parse(status.at) < STALE_MS;
  }

  private follow() {
    clearInterval(this.timer);
    this.timer = setInterval(() => {
      if (!this.busy()) clearInterval(this.timer);
      this.changed();
    }, 1000);
    this.timer.unref();
  }

  private changed() {
    const view = JSON.stringify(this.view());
    if (view === this.shown) return;
    this.shown = view;
    this.options.onChange();
  }
}
