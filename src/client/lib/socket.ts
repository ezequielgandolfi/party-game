import type { FromClient } from '../../shared/protocol.ts';
import { real } from './freeze.ts';

export class Socket<In> {
  private ws?: WebSocket;
  private retry = 0;
  private timer = 0;
  private stopped = false;

  constructor(
    private hello: () => FromClient | undefined,
    private onMessage: (msg: In) => void,
    private onStatus: (online: boolean, closeCode?: number) => void,
  ) {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && !this.stopped && this.ws?.readyState !== WebSocket.OPEN) this.connect();
    });
  }

  connect() {
    this.stopped = false;
    real.clearTimeout(this.timer);
    this.ws?.close();
    const ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    this.ws = ws;
    ws.onopen = () => {
      this.retry = 0;
      this.onStatus(true);
      const hello = this.hello();
      if (hello) this.send(hello);
    };
    ws.onmessage = (e) => this.onMessage(JSON.parse(e.data));
    ws.onclose = (e) => {
      if (this.ws !== ws) return;
      this.onStatus(false, e.code);
      if (this.stopped) return;
      this.timer = real.setTimeout(() => this.connect(), Math.min(4000, 400 * 2 ** this.retry++));
    };
  }

  stop() {
    this.stopped = true;
    real.clearTimeout(this.timer);
  }

  send(msg: FromClient) {
    if (this.ws?.readyState === WebSocket.OPEN) this.ws.send(JSON.stringify(msg));
  }
}
