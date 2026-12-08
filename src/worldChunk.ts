import * as THREE from 'three';
import { SimplexNoise } from 'three/examples/jsm/math/SimplexNoise.js';
import { RNG } from './rng';
import { blocks, resources, getBlockOffset } from './blocks';
import type { Size, Params } from './world';
import { DataStore } from './dataStore';

export type Block = { id: number; instanceId: number | null };

const geometry: THREE.BoxGeometry = new THREE.BoxGeometry();
const blockGeometries = new Map<number, THREE.BoxGeometry>();

function getBlockGeometry(id: number): THREE.BoxGeometry {
  const offset = getBlockOffset(id);
  if (!offset) return geometry;
  let armGeometry = blockGeometries.get(id);
  if (!armGeometry) {
    armGeometry = geometry.clone().translate(offset.x, offset.y, offset.z);
    blockGeometries.set(id, armGeometry);
  }
  return armGeometry;
}
// const material: THREE.MeshLambertMaterial = new THREE.MeshLambertMaterial();

export class WorldChunk extends THREE.Group {
  size: Size;
  params: Params;
  loaded: boolean;
  dataStore: DataStore;

  constructor(size: Size, params: Params, dataStore: DataStore) {
    super();
    this.size = size;
    this.params = params;
    this.loaded = false;
    this.dataStore = dataStore;
  }

  data: Block[][][] = []; // what each block is at each x, y, z position

  //   threshold = 0.5;

  generate() {
    // const start = performance.now();
    const rng = new RNG(this.params.seed);
    this.InitialiseTerrain();
    this.generateResources(rng);
    this.generateTerrain(rng);
    // this.generateTrees();
    this.generateClouds(rng);
    this.loadPlayerChanges();
    this.generateMeshes();
    this.loaded = true;
  }

  InitialiseTerrain() {
    this.data = [];
    for (let x = 0; x < this.size.width; x++) {
      const slice: Block[][] = [];
      for (let y = 0; y < this.size.height; y++) {
        const row: Block[] = [];
        for (let z = 0; z < this.size.width; z++) {
          row.push({
            id: blocks.empty.id,
            instanceId: null,
          });
        }
        slice.push(row);
      }
      this.data.push(slice);
    }
  }

  /**
   * Generates the resources (coal, stone, etc.) for the world
   */
  generateResources(rng: RNG) {
    const simplex = new SimplexNoise(rng);

    resources.forEach((resource) => {
      for (let x = 0; x < this.size.width; x++) {
        for (let y = 0; y < this.size.height; y++) {
          for (let z = 0; z < this.size.width; z++) {
            const value = simplex.noise3d((this.position.x + x) / resource.scale!.x, (this.position.y + y) / resource.scale!.y, (this.position.z + z) / resource.scale!.z);
            if (value > resource.scarcity!) {
              this.setBlockId(x, y, z, resource.id);
            }
          }
        }
      }
    });
  }

  getBiome(x: number, z: number, simplex: SimplexNoise): string {
    let noise = 0.5 * simplex.noise((this.position.x + x) / this.params.biomes.scale, (this.position.z + z) / this.params.biomes.scale) + 0.5;
    noise += this.params.biomes.variation.amplitude * simplex.noise((this.position.x + x) / this.params.biomes.variation.scale, (this.position.z + z) / this.params.biomes.variation.scale);

    switch (true) {
      case noise < this.params.biomes.tundraToTemperate:
        return 'Tundra';
      case noise < this.params.biomes.temperateToJungle:
        return 'Temperate';
      case noise < this.params.biomes.jungleToDesert:
        return 'Jungle';
      default:
        return 'Desert';
    }
  }

  getBlockIdForBiomeTree(biome: string): number {
    switch (biome) {
      case 'Desert':
        return blocks.cactus.id;
      case 'Temperate':
        return blocks.tree.id;
      case 'Jungle':
        return blocks.jungleTree.id;
      case 'Tundra':
        return blocks.empty.id;
      default:
        return blocks.empty.id;
    }
  }
  getBlockIdForBiomeLeaves(biome: string): number {
    switch (biome) {
      case 'Desert':
        return blocks.empty.id;
      case 'Temperate':
        return blocks.leaves.id;
      case 'Jungle':
        return blocks.jungleLeaves.id;
      case 'Tundra':
        return blocks.empty.id;
      default:
        return blocks.empty.id;
    }
  }

  generateTerrain(rng: RNG) {
    const trees: { x: number; y: number; z: number; biome: string }[] = [];
    // const rng = new RNG(this.params.seed);
    const simplex = new SimplexNoise(rng);
    for (let x = 0; x < this.size.width; x++) {
      for (let z = 0; z < this.size.width; z++) {
        const value = simplex.noise((this.position.x + x) / this.params.terrain.scale, (this.position.z + z) / this.params.terrain.scale);
        let height = Math.floor(this.params.terrain.offset + this.params.terrain.magnitude * value);
        height = Math.max(0, Math.min(height, this.size.height - 1));

        // Include y = 0 so even the lowest underwater columns have a solid floor.
        for (let y = this.size.height - 1; y >= 0; y--) {
          if (y <= this.params.terrain.waterOffset && y <= height) {
            this.setBlockId(x, y, z, blocks.sand.id);
          } else if (y === height) {
            const biome = this.getBiome(x, z, simplex);
            let groundBlockType: number;
            if (biome === 'Desert') {
              groundBlockType = blocks.sand.id;
            } else if (biome === 'Temperate') {
              groundBlockType = blocks.grass.id;
            } else if (biome === 'Jungle') {
              groundBlockType = blocks.grass.id;
            } else if (biome === 'Tundra') {
              groundBlockType = blocks.snow.id;
            }

            this.setBlockId(x, y, z, groundBlockType!);
            const treeFrequency = this.params.trees.frequency * (biome === 'Jungle' ? 4 : 1);
            if (rng.random() < treeFrequency) {
              trees.push({ x, y: y + 1, z, biome });
            }
          } else if (y < height && this.getBlock(x, y, z)!.id === blocks.empty.id) {
            this.setBlockId(x, y, z, blocks.dirt.id);
          } else if (y > height) {
            this.setBlockId(x, y, z, blocks.empty.id);
          }
        }
      }
    }
    // Finish terrain first so later columns cannot erase neighboring canopies.
    for (const tree of trees) {
      this.generateTree(rng, tree.biome, tree.x, tree.y, tree.z);
    }
  }

  generateTreeCanopy(centerX: number, centerY: number, centerZ: number, rng: RNG, biome: string) {
    const minR = this.params.trees.canopy.minRadius;
    const maxR = this.params.trees.canopy.maxRadius;
    const radius = Math.round(minR + (maxR - minR) * rng.random());
    const density = biome === 'Jungle' ? (this.params.trees.canopy.jungleDensity ?? 0.95) : this.params.trees.canopy.density;
    const canopyBlockId = this.getBlockIdForBiomeLeaves(biome);
    if (canopyBlockId === blocks.empty.id) return;
    for (let x = -radius; x <= radius; x++) {
      for (let y = -radius; y <= radius; y++) {
        for (let z = -radius; z <= radius; z++) {
          const n = rng.random();
          if (x * x + y * y + z * z > radius * radius) continue;
          const block = this.getBlock(centerX + x, centerY + y, centerZ + z);
          if (!block || block.id !== blocks.empty.id) continue;
          if (n < density) {
            this.setBlockId(centerX + x, centerY + y, centerZ + z, canopyBlockId);
          }
        }
      }
    }
  }

  generateTree(rng: RNG, biome: string, x: number, y: number, z: number) {
    const minH = this.params.trees.trunk.minHeight;
    const maxH = this.params.trees.trunk.maxHeight;
    const h = Math.round(minH + (maxH - minH) * rng.random());
    const treeBlockId = this.getBlockIdForBiomeTree(biome);
    if (treeBlockId === blocks.empty.id) return;
    for (let treeY = y; treeY <= y + h; treeY++) {
      this.setBlockId(x, treeY, z, treeBlockId);
    }
    if (treeBlockId === blocks.cactus.id) {
      this.generateCactusArms(x, y, z, h, rng);
    } else {
      this.generateTreeCanopy(x, y + h, z, rng, biome);
    }
  }

  generateCactusArms(x: number, y: number, z: number, height: number, rng: RNG) {
    if (height < 2) return;
    const eastWest = rng.random() < 0.5;
    const armY = y + height - 2;
    for (const side of [-1, 1]) {
      const armX = x + (eastWest ? side : 0);
      const armZ = z + (eastWest ? 0 : side);
      const uprightId = eastWest
        ? (side > 0 ? blocks.cactusArmEast.id : blocks.cactusArmWest.id)
        : (side > 0 ? blocks.cactusArmSouth.id : blocks.cactusArmNorth.id);
      // Only grow a complete arm where all three blocks have room.
      const offsets = [0, 1, 2];
      if (offsets.every((dy) => this.getBlock(armX, armY + dy, armZ)?.id === blocks.empty.id)) {
        for (const dy of offsets) {
          this.setBlockId(armX, armY + dy, armZ, dy === 0 ? blocks.cactus.id : uprightId);
        }
      }
    }
  }

  generateClouds(rng: RNG) {
    const simplex = new SimplexNoise(rng);
    for (let x = 0; x < this.size.width; x++) {
      for (let z = 0; z < this.size.width; z++) {
        const value = (simplex.noise((this.position.x + x) / this.params.clouds.scale, (this.position.z + z) / this.params.clouds.scale) + 1) * 0.5;
        if (value < this.params.clouds.density) {
          this.setBlockId(x, this.size.height - 1, z, blocks.cloud.id);
        }
      }
    }
  }

  loadPlayerChanges() {
    for (let x = 0; x < this.size.width; x++) {
      for (let y = 0; y < this.size.height; y++) {
        for (let z = 0; z < this.size.width; z++) {
          if (this.dataStore.contains(this.position.x, this.position.z, x, y, z)) {
            const blockId = this.dataStore.get(this.position.x, this.position.z, x, y, z);
            this.setBlockId(x, y, z, blockId);
          }
        }
      }
    }
  }
  generateWater() {
    const material = new THREE.MeshLambertMaterial({
      color: 0x9090e0,
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
    });
    const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(), material);
    waterMesh.rotateX(-Math.PI / 2.0);
    waterMesh.position.set((this.size.width - 1) / 2, this.params.terrain.waterOffset + 0.4, (this.size.width - 1) / 2);
    waterMesh.scale.set(this.size.width, this.size.width, 1);
    waterMesh.layers.set(1);
    this.add(waterMesh);
  }
  generateMeshes() {
    this.clear();
    this.generateWater();

    const maxCount = this.size.width * this.size.width * this.size.height;

    // Creating a lookup table where the key is the block id
    const meshes: Record<number, THREE.InstancedMesh> = {};
    Object.values(blocks)
      .filter((blockType) => 'material' in blockType)
      .forEach((blockType) => {
        const mesh = new THREE.InstancedMesh(getBlockGeometry(blockType.id), blockType.material, maxCount);
        mesh.name = blockType.id.toString();
        mesh.count = 0;
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        meshes[blockType.id] = mesh;
      });
    const matrix = new THREE.Matrix4();
    for (let x: number = 0; x < this.size.width; x++) {
      for (let y: number = 0; y < this.size.height; y++) {
        for (let z: number = 0; z < this.size.width; z++) {
          const blockId = this.getBlock(x, y, z)?.id;
          if (blockId === blocks.empty.id) continue;
          const mesh = meshes[blockId!];
          const instanceId = mesh.count;
          if (!this.isBlockObscured(x, y, z)) {
            matrix.setPosition(x, y, z);
            mesh.setMatrixAt(instanceId, matrix);
            this.setBlockInstanceId(x, y, z, instanceId);
            mesh.count++;
          }
        }
      }
    }
    this.add(...Object.values(meshes));
  }

  getBlock(x: number, y: number, z: number): Block | null {
    if (this.inBounds(x, y, z)) {
      return this.data[x][y][z];
    } else {
      return null;
    }
  }

  setBlockId(x: number, y: number, z: number, id: number): void {
    if (this.inBounds(x, y, z)) {
      this.data[x][y][z].id = id;
    }
  }

  setBlockInstanceId(x: number, y: number, z: number, instanceId: number | null): void {
    if (this.inBounds(x, y, z)) {
      this.data[x][y][z].instanceId = instanceId;
    }
  }

  deleteBlockInstance(x: number, y: number, z: number) {
    const block = this.getBlock(x, y, z);

    if (!block || block.instanceId === null) return;
    const mesh = this.children.find((instanceMesh): instanceMesh is THREE.InstancedMesh => instanceMesh instanceof THREE.InstancedMesh && instanceMesh.name === block.id.toString());
    if (!mesh || mesh.count === 0) return;
    const instanceId = block.instanceId;

    const lastMatrix = new THREE.Matrix4();
    mesh.getMatrixAt(mesh.count - 1, lastMatrix);

    const v = new THREE.Vector3();
    v.applyMatrix4(lastMatrix);
    this.setBlockInstanceId(v.x, v.y, v.z, instanceId);

    mesh.setMatrixAt(instanceId, lastMatrix);
    mesh.count--;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();

    this.setBlockInstanceId(x, y, z, null);
  }

  addBlockInstance(x: number, y: number, z: number) {
    const block = this.getBlock(x, y, z);

    if (block && block.id !== blocks.empty.id && block.instanceId === null) {
      const mesh = this.children.find((instanceMesh): instanceMesh is THREE.InstancedMesh => instanceMesh instanceof THREE.InstancedMesh && instanceMesh.name === block.id.toString());
      if (!mesh) return;
      const instanceId = mesh.count++;
      this.setBlockInstanceId(x, y, z, instanceId);

      const matrix = new THREE.Matrix4();
      matrix.setPosition(x, y, z);
      mesh.setMatrixAt(instanceId, matrix);
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }
  addBlock(x: number, y: number, z: number, blockId: number) {
    if (this.getBlock(x, y, z)?.id === blocks.empty.id) {
      this.setBlockId(x, y, z, blockId);
      this.addBlockInstance(x, y, z);
      this.dataStore.set(this.position.x, this.position.z, x, y, z, blockId);
    }
  }
  removeBlock(x: number, y: number, z: number) {
    const block = this.getBlock(x, y, z);
    if (block && block.id !== blocks.empty.id) {
      this.deleteBlockInstance(x, y, z);
      this.setBlockId(x, y, z, blocks.empty.id);
      this.dataStore.set(this.position.x, this.position.z, x, y, z, blocks.empty.id);
    }
  }

  inBounds(x: number, y: number, z: number): boolean {
    if (x >= 0 && x < this.size.width && y >= 0 && y < this.size.height && z >= 0 && z < this.size.width) {
      return true;
    } else {
      return false;
    }
  }

  isBlockObscured(x: number, y: number, z: number): boolean {
    // Shifted cubes do not fully cover their grid cell or neighboring faces.
    for (const [dx, dy, dz] of [[0, 0, 0], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]]) {
      const block = this.getBlock(x + dx, y + dy, z + dz);
      if (block && getBlockOffset(block.id)) return false;
    }
    const up = this.getBlock(x, y + 1, z)?.id ?? blocks.empty.id;
    const down = this.getBlock(x, y - 1, z)?.id ?? blocks.empty.id;
    const left = this.getBlock(x + 1, y, z)?.id ?? blocks.empty.id;
    const right = this.getBlock(x - 1, y, z)?.id ?? blocks.empty.id;
    const forward = this.getBlock(x, y, z + 1)?.id ?? blocks.empty.id;
    const backward = this.getBlock(x, y, z - 1)?.id ?? blocks.empty.id;

    if (up == blocks.empty.id || down == blocks.empty.id || left === blocks.empty.id || right === blocks.empty.id || forward === blocks.empty.id || backward === blocks.empty.id) {
      return false;
    } else {
      return true;
    }
  }
  disposeInstances(): void {
    this.traverse((obj) => {
      if (obj instanceof THREE.InstancedMesh) {
        obj.dispose();
      }
    });
    this.clear();
  }
}
