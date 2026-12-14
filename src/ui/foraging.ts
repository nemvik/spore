import { activeCell, cellSiteTarget, cellTier } from '../game/cell-growth';
import { feedTarget, lineBlocked } from '../game/interactions';
import type { FeedSelection, GameState, Input } from '../game/types';

/** Session-only intentions: never move the player directly, grant a bite, or
 * pick a replacement target. The simulation owns reach, collisions and costs. */
export class ForagingControls {
  private approach?: { world: GameState['world']; target: FeedSelection; until: number };
  private discovery?: { world: GameState['world']; id: string; until: number };

  get swimming() { return !!this.approach; }
  get waitingForShell() { return !!this.discovery; }
  clear() { this.approach = this.discovery = undefined; }

  select(s: GameState, target: FeedSelection | null) {
    this.clear();
    if (!activeCell(s) || target?.stage !== s.stage || target.kind !== 'food') return;
    this.approach = { world: s.world, target, until: s.tick + 240 };
  }

  input(s: GameState, command: Input): Input {
    if (!activeCell(s) || s.player.health <= 0 || s.deathReason) {
      this.clear();
      return command;
    }

    // One T edge beats a held Space. Allow for one 1.1 s bite plus two fixed ticks. Only the
    // original, still reachable shell may consume the press.
    if (command.tend || this.discovery) {
      this.approach = undefined;
      const site = cellSiteTarget(s);
      if (site && site.distance <= 5 && cellTier(s) >= site.requiredTier
          && !lineBlocked(s, s.player.pos, site.pos)) {
        if (command.tend) this.discovery = { world: s.world, id: site.part, until: s.tick + 68 };
        const intent = this.discovery;
        if (intent && intent.world === s.world && intent.id === site.part && s.tick <= intent.until) {
          const ready = s.player.cooldown <= 0;
          if (ready) this.discovery = undefined;
          return { ...command, feed: false, tend: ready };
        }
      }
      this.discovery = undefined;
    }

    const intent = this.approach;
    if (!intent) return command;
    const manual = command.x || command.z || command.vertical || command.feed
      || command.offer || command.pulse || command.bond || command.sprint;
    if (manual || intent.world !== s.world || s.tick > intent.until
        || command.feedSelection !== intent.target) {
      this.approach = undefined;
      return command;
    }

    const target = feedTarget(s, intent.target);
    if (!target || target.distance > 22 || lineBlocked(s, s.player.pos, target.pos)) {
      this.approach = undefined;
      return command;
    }
    if (target.reason === 'distance') {
      const dx = target.pos.x - s.player.pos.x, dz = target.pos.z - s.player.pos.z;
      const distance = Math.max(.25, Math.hypot(dx, dz));
      return { ...command, x: dx / distance, z: dz / distance };
    }
    if (target.reason === 'cooldown') return command;
    this.approach = undefined;
    return target.ready ? { ...command, feed: true } : command;
  }
}
