import type { FinalPhone, FinalTv, RecordView } from '../games/common/view.ts';
import type { LineKey } from '../narration/lines.ts';
import type { GameId } from '../shared/protocol.ts';
import type { GameContext, Player, Step } from './game.ts';
import { saveRecord } from './records.ts';
import type { Scoreboard } from './scoreboard.ts';

interface EndingLines {
  winner: LineKey;
  loser: LineKey;
  /** For somebody who plays alone, with a new record or without. */
  record: LineKey;
  alone: LineKey;
}

/** The end of a game with points that also works with 1 player: it keeps the records and announces the result. */
export class Ending {
  private records: RecordView[] = [];

  constructor(private ctx: GameContext, private board: Scoreboard, private id: GameId) {}

  /** `note` completes "Ana ...", such as "survived 3 of 24". */
  start(step: Step, lines: EndingLines, note: (player: Player) => string) {
    const { ctx, board } = this;
    board.newRound();
    this.records = ctx.players.map((p) => {
      const score = board.of(p);
      const record = p.virtual ? { best: score, beaten: false } : saveRecord(this.id, p.name, score);
      return { id: p.id, note: note(p), ...record };
    });
    if (ctx.players.length > 1) {
      board.finale(ctx, step, lines.winner, lines.loser);
      return;
    }
    ctx.music('none');
    ctx.sfx('fanfare');
    ctx.say(this.records[0].beaten ? lines.record : lines.alone);
    ctx.push();
  }

  tv(): FinalTv {
    return { ...this.board.tv(), records: this.records };
  }

  phone(player: Player): FinalPhone {
    return { ...this.board.phone(player), record: this.records.find((r) => r.id === player.id)!, alone: this.records.length === 1 };
  }
}
