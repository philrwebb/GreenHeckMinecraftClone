import * as THREE from 'three';
import { Player } from './player';
import type { WorldChunk } from './worldChunk';
import { blocks, getBlockOffset } from './blocks';
// import type { Block } from './worldChunk';

const collisionMaterial: THREE.MeshBasicMaterial = new THREE.MeshBasicMaterial({
  color: 0xff0000,
  transparent: true,
  opacity: 0.2,
});

const collisionGeometry = new THREE.BoxGeometry(1.001, 1.001, 1.001);

const contactMaterial = new THREE.MeshBasicMaterial({
  wireframe: true,
  color: 0x00ff00,
});

const contactGeometry = new THREE.SphereGeometry(0.05, 6, 6);

// Physics only needs block lookup, supplied by both World and WorldChunk.
type CollisionWorld = Pick<WorldChunk, 'getBlock'>;

type Position = { x: number; y: number; z: number };

type Collision = {
  block: Position;
  contactPoint: Position;
  normal: THREE.Vector3;
  overlap: number;
};

export class Physics {
  simulationRate = 200;
  timestep = 1 / this.simulationRate;
  accumulator = 0;
  gravity = 32;
  helpers: THREE.Group = new THREE.Group();
  constructor(scene: THREE.Scene) {
    this.helpers.visible = false;
    scene.add(this.helpers);
  }

  broadPhase(player: Player, world: CollisionWorld): Position[] {
    const candidates: Position[] = [];

    const extents = {
      x: {
        min: Math.floor(player.position.x - player.radius - 0.5),
        max: Math.ceil(player.position.x + player.radius + 0.5),
      },
      y: {
        min: Math.floor(player.position.y - player.height),
        max: Math.ceil(player.position.y),
      },
      z: {
        min: Math.floor(player.position.z - player.radius - 0.5),
        max: Math.ceil(player.position.z + player.radius + 0.5),
      },
    };

    for (let x = extents.x.min; x <= extents.x.max; x++) {
      for (let y = extents.y.min; y <= extents.y.max; y++) {
        for (let z = extents.z.min; z <= extents.z.max; z++) {
          const block = world.getBlock(x, y, z);
          if (block && block.id !== blocks.empty.id) {
            const offset = getBlockOffset(block.id);
            const blockPos = { x: x + (offset?.x ?? 0), y, z: z + (offset?.z ?? 0) };
            candidates.push(blockPos);
            this.addCollisionHelper(blockPos);
          }
        }
      }
    }

    return candidates;
  }

  narrowPhase(candidates: Position[], player: Player): Collision[] {
    const collisions: Collision[] = [];
    for (const block of candidates) {
      // 1. Get point on block closest to the player
      const p = player.position;
      const closestPoint = {
        x: Math.max(block.x - 0.5, Math.min(p.x, block.x + 0.5)),
        y: Math.max(block.y - 0.5, Math.min(p.y - player.height / 2, block.y + 0.5)),
        z: Math.max(block.z - 0.5, Math.min(p.z, block.z + 0.5)),
      };

      // 2. Determine if point is inside player's bounding cylinder
      const dx = closestPoint.x - player.position.x;
      const dy = closestPoint.y - (player.position.y - player.height / 2);
      const dz = closestPoint.z - player.position.z;

      if (this.pointInPlayerBoundingCylinder(closestPoint, player)) {
        // 3. If true, compute the following:
        //      - Contact Point - calculated above
        //      - Overlap
        //      - Collision Normal
        const overlapY = player.height / 2 - Math.abs(dy);
        const overlapXZ = player.radius - Math.sqrt(dx * dx + dz * dz);

        let normal, overlap;
        if (overlapY < overlapXZ) {
          normal = new THREE.Vector3(0, -Math.sign(dy), 0);
          overlap = overlapY;
          if (normal.y > 0) player.onGround = true;
        } else {
          normal = new THREE.Vector3(-dx, 0, -dz).normalize();
          overlap = overlapXZ;
        }
        collisions.push({
          block: block,
          contactPoint: closestPoint,
          normal,
          overlap,
        });

        this.addContactPointerHelper(closestPoint);
      }
    }
    return collisions;
  }

  resolveCollisions(collisions: Collision[], player: Player) {
    collisions.sort((a, b) => {
      return a.overlap - b.overlap;
    });
    for (const collision of collisions) {
      if (!this.pointInPlayerBoundingCylinder(collision.contactPoint, player)) continue;
      // TODO: Resolve the collision
      // 1. Adjust player position so it is no longer overlapping with the colliding block
      let deltaPosition = collision.normal.clone();
      deltaPosition.multiplyScalar(collision.overlap);
      player.position.add(deltaPosition);
      // 2. Negate player's velocity along the collision normal
      let magnitude = player.worldVelocity.dot(collision.normal);
      let velocityAdjustment = collision.normal.clone().multiplyScalar(magnitude);
      player.applyWorldDeltaVelocity(velocityAdjustment.negate());
    }
  }

  detectCollisions(player: Player, world: CollisionWorld) {
    player.onGround = false;
    const candidates: Position[] = this.broadPhase(player, world);
    const collisions: Collision[] = this.narrowPhase(candidates, player);
    if (collisions.length > 0) {
      this.resolveCollisions(collisions, player);
    }
  }

  update(dt: number, player: Player, world: CollisionWorld) {
    this.helpers.clear();
    if (!player.controls.isLocked) {
      this.accumulator = 0;
      player.updateBoundsHelper();
      return;
    }
    if (!Number.isFinite(dt) || dt <= 0) return;

    // Avoid processing a large backlog after a paused tab or a slow frame.
    this.accumulator += Math.min(dt, 0.1);
    while (this.accumulator >= this.timestep) {
      this.helpers.clear();
      player.velocity.y -= this.gravity * this.timestep;
      player.applyInputs(this.timestep);
      this.detectCollisions(player, world);
      this.accumulator -= this.timestep;
    }
    player.updateBoundsHelper();
  }

  addCollisionHelper(block: THREE.Vector3Like) {
    const blockMesh = new THREE.Mesh(collisionGeometry, collisionMaterial);
    blockMesh.position.copy(block);
    this.helpers.add(blockMesh);
  }

  addContactPointerHelper(p: Position) {
    const contactMesh = new THREE.Mesh(contactGeometry, contactMaterial);
    contactMesh.position.copy(p);
    this.helpers.add(contactMesh);
  }

  pointInPlayerBoundingCylinder(p: Position, player: Player): boolean {
    const dx = p.x - player.position.x;
    const dy = p.y - (player.position.y - player.height / 2);
    const dz = p.z - player.position.z;
    const r_sq = dx * dx + dz * dz;
    return Math.abs(dy) < player.height / 2 && r_sq < player.radius * player.radius;
  }
}
