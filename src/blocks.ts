import * as THREE from 'three';

const textureLoader: THREE.TextureLoader = new THREE.TextureLoader();

function loadTexture(path: string) {
  const texture = textureLoader.load(path);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.minFilter = THREE.NearestFilter;
  texture.magFilter = THREE.NearestFilter;
  return texture;
}

const textures = {
  dirt: loadTexture('textures/dirt.png'),
  grass: loadTexture('textures/grass.png'),
  grassSide: loadTexture('textures/grass_side.png'),
  stone: loadTexture('textures/stone.png'),
  coalOre: loadTexture('textures/coal_ore.png'),
  ironOre: loadTexture('textures/iron_ore.png'),
  leaves: loadTexture('textures/leaves.png'),
  treeSide: loadTexture('textures/tree_side.png'),
  treeTop: loadTexture('textures/tree_top.png'),
  sand: loadTexture('textures/sand.png'),
  jungleLeaves: loadTexture('textures/jungle_leaves.png'),
  jungleTreeSide: loadTexture('textures/jungle_tree.png'),
  jungleTreeTop: loadTexture('textures/jungle_tree_top.png'),
  cactusSide: loadTexture('textures/cactus_side.png'),
  cactusTop: loadTexture('textures/cactus_top.png'),
};

export type BlockType = {
  id: number;
  name: string;
  color?: number;
  scale?: { x: number; y: number; z: number };
  scarcity?: number;
  material?: THREE.MeshLambertMaterial[] | THREE.MeshLambertMaterial | THREE.MeshBasicMaterial;
};

const baseBlocks = {
  empty: {
    id: 0,
    name: 'empty',
  },
  grass: {
    id: 1,
    name: 'grass',
    color: 0x559020,
    material: [
      new THREE.MeshLambertMaterial({ map: textures.grassSide }), // right
      new THREE.MeshLambertMaterial({ map: textures.grassSide }), // left
      new THREE.MeshLambertMaterial({ map: textures.grass }), // top
      new THREE.MeshLambertMaterial({ map: textures.dirt }), // bottom
      new THREE.MeshLambertMaterial({ map: textures.grassSide }), // front
      new THREE.MeshLambertMaterial({ map: textures.grassSide }), // back
    ],
  },
  dirt: {
    id: 2,
    name: 'dirt',
    color: 0x807020,
    material: new THREE.MeshLambertMaterial({ map: textures.dirt }),
  },
  stone: {
    id: 3,
    name: 'stone',
    color: 0x808080,
    scale: { x: 30, y: 30, z: 30 },
    scarcity: 0.5,
    material: new THREE.MeshLambertMaterial({ map: textures.stone }),
  },
  coalOre: {
    id: 4,
    name: 'coalOre',
    color: 0x202020,
    scale: { x: 20, y: 20, z: 20 },
    scarcity: 0.8,
    material: new THREE.MeshLambertMaterial({ map: textures.coalOre }),
  },
  ironOre: {
    id: 5,
    name: 'ironOre',
    color: 0x806060,
    scale: { x: 60, y: 60, z: 60 },
    scarcity: 0.9,
    material: new THREE.MeshLambertMaterial({ map: textures.ironOre }),
  },
  tree: {
    id: 6,
    name: 'tree',
    material: [
      new THREE.MeshLambertMaterial({ map: textures.treeSide }), // right
      new THREE.MeshLambertMaterial({ map: textures.treeSide }), // left
      new THREE.MeshLambertMaterial({ map: textures.treeTop }), // top
      new THREE.MeshLambertMaterial({ map: textures.treeTop }), // bottom
      new THREE.MeshLambertMaterial({ map: textures.treeSide }), // front
      new THREE.MeshLambertMaterial({ map: textures.treeSide }), // back
    ],
  },
  leaves: {
    id: 7,
    name: 'leaves',
    material: new THREE.MeshLambertMaterial({ map: textures.leaves }),
  },
  sand: {
    id: 8,
    name: 'sand',
    material: new THREE.MeshLambertMaterial({ map: textures.sand }),
  },
  cloud: {
    id: 9,
    name: 'cloud',
    material: new THREE.MeshBasicMaterial({ color: 0xf0f0f0 }),
  },
  snow: {
    id: 10,
    name: 'snow',
    material: new THREE.MeshLambertMaterial({ color: 0xffffff }),
  },
  jungleTree: {
    id: 11,
    name: 'jungleTree',
    material: [
      new THREE.MeshLambertMaterial({ map: textures.jungleTreeSide }), // right
      new THREE.MeshLambertMaterial({ map: textures.jungleTreeSide }), // left
      new THREE.MeshLambertMaterial({ map: textures.jungleTreeTop }), // top
      new THREE.MeshLambertMaterial({ map: textures.jungleTreeTop }), // bottom
      new THREE.MeshLambertMaterial({ map: textures.jungleTreeSide }), // front
      new THREE.MeshLambertMaterial({ map: textures.jungleTreeSide }), // back
    ],
  },
  jungleLeaves: {
    id: 12,
    name: 'jungleLeaves',
    material: new THREE.MeshLambertMaterial({ map: textures.jungleLeaves }),
  },
  cactus: {
    id: 13,
    name: 'cactus',
    material: [
      new THREE.MeshLambertMaterial({ map: textures.cactusSide }), // right
      new THREE.MeshLambertMaterial({ map: textures.cactusSide }), // left
      new THREE.MeshLambertMaterial({ map: textures.cactusTop }), // top
      new THREE.MeshLambertMaterial({ map: textures.cactusTop }), // bottom
      new THREE.MeshLambertMaterial({ map: textures.cactusSide }), // front
      new THREE.MeshLambertMaterial({ map: textures.cactusSide }), // back
    ],
  },
} satisfies Record<'empty' | 'grass' | 'dirt' | 'stone' | 'coalOre' | 'ironOre' | 'tree' | 'leaves' | 'sand' | 'cloud' | 'snow' | 'jungleTree' | 'jungleLeaves' | 'cactus', BlockType>;
// Arm blocks keep integer grid addresses while their geometry extends outward.
export const blocks = {
  ...baseBlocks,
  cactusArmEast: { ...baseBlocks.cactus, id: 14, name: 'cactusArmEast' },
  cactusArmWest: { ...baseBlocks.cactus, id: 15, name: 'cactusArmWest' },
  cactusArmSouth: { ...baseBlocks.cactus, id: 16, name: 'cactusArmSouth' },
  cactusArmNorth: { ...baseBlocks.cactus, id: 17, name: 'cactusArmNorth' },
};

const blockOffsets: Record<number, THREE.Vector3> = {
  [blocks.cactusArmEast.id]: new THREE.Vector3(0.5, 0, 0),
  [blocks.cactusArmWest.id]: new THREE.Vector3(-0.5, 0, 0),
  [blocks.cactusArmSouth.id]: new THREE.Vector3(0, 0, 0.5),
  [blocks.cactusArmNorth.id]: new THREE.Vector3(0, 0, -0.5),
};

export function getBlockOffset(id: number): THREE.Vector3 | undefined {
  return blockOffsets[id];
}

export const resources = [blocks.stone, blocks.coalOre, blocks.ironOre];
