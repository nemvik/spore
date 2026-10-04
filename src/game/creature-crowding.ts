import { speciesCollisionRadius, speciesGroundClearance } from './anatomy';
import { worldSpecies } from './npc-genome';
import { resolveObstacleMotion } from './obstacle-geometry';
import { clamp, groundHeight, horizontalDistance } from './random';
import type { Creature, GameState, Vec3, World } from './types';
import { WORLD_BOUND } from './world';

export const CREATURE_SPACE = .18;

function heightAt(world: World, species: string, position: Vec3): Vec3 {
  return { ...position, y: world.stage === 0 ? 1.1 : world.stage === 2
    ? groundHeight(position.x, position.z, 2) + speciesGroundClearance(worldSpecies(world, species))
    : clamp(position.y, groundHeight(position.x, position.z, 1) + 1.3, 12) };
}

/** Search around the intended home without consuming the saved world RNG.
 * Used after authored placement too, so setting a nest position cannot undo
 * the ordinary spawn clearance. Creature bodies use their real saved designs. */
export function clearCreaturePosition(world: World, creature: Creature, origin = creature.pos): Vec3 {
  const radius = speciesCollisionRadius(worldSpecies(world, creature.species));
  const clear = (position: Vec3) => !world.obstacles.some(obstacle =>
    horizontalDistance(position, obstacle.pos) < obstacle.radius + radius + CREATURE_SPACE
    && (world.stage === 0 || position.y > obstacle.pos.y - radius && position.y < obstacle.pos.y + obstacle.height + radius))
    && !world.creatures.some(other => other.id !== creature.id && other.health > 0
      && Math.hypot(position.x - other.pos.x, world.stage === 1 ? position.y - other.pos.y : 0, position.z - other.pos.z)
        < radius + speciesCollisionRadius(worldSpecies(world, other.species)) + CREATURE_SPACE);
  for (let attempt = 0; attempt < 256; attempt++) {
    const angle = creature.id * 2.399963 + attempt * 2.399963;
    const reach = attempt === 0 ? 0 : Math.sqrt(attempt) * Math.max(1, radius * 1.4);
    const position = heightAt(world, creature.species, {
      x: clamp(origin.x + Math.cos(angle) * reach, -WORLD_BOUND + radius, WORLD_BOUND - radius),
      y: origin.y,
      z: clamp(origin.z + Math.sin(angle) * reach, -WORLD_BOUND + radius, WORLD_BOUND - radius),
    });
    if (clear(position)) return position;
  }
  // A crowded local patch can still have space elsewhere in the same world.
  const stride = Math.max(2, radius * 2 + CREATURE_SPACE);
  for (let x = -WORLD_BOUND + radius; x <= WORLD_BOUND - radius; x += stride) {
    for (let z = -WORLD_BOUND + radius; z <= WORLD_BOUND - radius; z += stride) {
      const position = heightAt(world, creature.species, { x, y: origin.y, z });
      if (clear(position)) return position;
    }
  }
  return heightAt(world, creature.species, origin);
}

/** Soft body separation for land life, including old saves with coincident
 * residents and wild foragers converging on the same meal. The player is never
 * pushed. A social partner and committed attacker stay at the displayed origin. */
export function separateLandCreatures(s: GameState, dt: number): void {
  const life = s.stage === 2 ? s.creatureStage : undefined;
  if (!life?.nests.length || !Number.isFinite(dt) || dt <= 0) return;
  const world = s.world;
  const creatures = world.creatures.filter(c => c.health > 0).sort((a, b) => a.id - b.id);
  const radii = new Map(creatures.map(c => [c.id, speciesCollisionRadius(worldSpecies(world, c.species))]));
  const fixed = new Set([
    ...(life.encounter ? [life.encounter.target] : []), ...life.guards.map(g => g.id),
    ...s.journey.hunters.filter(h => h.stage === 2 && (h.phase === 'windup' || h.phase === 'lunge')).map(h => h.id),
  ]);
  const move = (c: Creature, dx: number, dz: number) => {
    const radius = radii.get(c.id)!;
    const target = { x: clamp(c.pos.x + dx, -WORLD_BOUND + radius, WORLD_BOUND - radius), y: c.pos.y, z: clamp(c.pos.z + dz, -WORLD_BOUND + radius, WORLD_BOUND - radius) };
    c.pos = heightAt(world, c.species, resolveObstacleMotion(world, c.pos, target, radius));
  };
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 0; i < creatures.length; i++) for (let j = i + 1; j < creatures.length; j++) {
      const a = creatures[i], b = creatures[j], required = radii.get(a.id)! + radii.get(b.id)! + CREATURE_SPACE;
      const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, gap = Math.hypot(dx, dz);
      if (gap >= required || fixed.has(a.id) && fixed.has(b.id)) continue;
      const angle = (a.id * 31 + b.id * 17) * 2.399963;
      const nx = gap > 1e-6 ? dx / gap : Math.cos(angle), nz = gap > 1e-6 ? dz / gap : Math.sin(angle);
      const shift = Math.min(required - gap, 6 * Math.min(dt, 1 / 30));
      const share = fixed.has(a.id) || fixed.has(b.id) ? 1 : .5;
      if (!fixed.has(a.id)) move(a, -nx * shift * share, -nz * shift * share);
      if (!fixed.has(b.id)) move(b, nx * shift * share, nz * shift * share);
    }
  }
}
