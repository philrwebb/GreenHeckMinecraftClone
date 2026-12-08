import * as THREE from 'three';
import { WorldChunk } from './worldChunk';
import { Player } from './player';
import { DataStore } from './dataStore';

export type Size = { width: number; height: number };
export type ChunkCoords = { x: number; z: number };
export type Params = {
  seed: number;
  terrain: {
    scale: number;
    magnitude: number;
    offset: number;
    waterOffset: number;
  };
  biomes: {
    scale: number;
    variation: {
      amplitude: number;
      scale: number;
    };
    tundraToTemperate: number;
    temperateToJungle: number;
    jungleToDesert: number;
  };
  trees: {
    trunk: {
      minHeight: number;
      maxHeight: number;
    };
    canopy: {
      minRadius: number;
      maxRadius: number;
      density: number;
      jungleDensity: number;
    };
    frequency: number;
  };
  clouds: {
    scale: number;
    density: number;
  };
};
export class World extends THREE.Group {
  asyncLoading = true;

  drawDistance: number = 5;
  chunkSize: Size = { width: 24, height: 32 };
  chunk: WorldChunk | undefined;

  params: Params = {
    seed: 0,
    terrain: {
      scale: 80,
      magnitude: 10,
      offset: 5,
      waterOffset: 3,
    },
    biomes: {
      scale: 200,
      variation: {
        amplitude: 0.156,
        scale: 50,
      },
      tundraToTemperate: 0.25,
      temperateToJungle: 0.5,
      jungleToDesert: 0.75,
    },
    trees: {
      trunk: {
        minHeight: 5,
        maxHeight: 7,
      },
      canopy: {
        minRadius: 2,
        maxRadius: 4,
        density: 0.8,
        jungleDensity: 0.95,
      },
      frequency: 0.008,
    },
    clouds: {
      scale: 5,
      density: 0.5,
    },
  };
  dataStore = new DataStore();
  seed: number;
  save = () => {
    localStorage.setItem('minecraft_params', JSON.stringify(this.params));
    localStorage.setItem('minecraft_data', JSON.stringify(this.dataStore.data));
    document!.getElementById('status')!.innerHTML = 'Game Saved';
    setTimeout(() => (document.getElementById('status')!.innerHTML = ''), 3000);
  };
  load = () => {
    const saved_params = localStorage.getItem('minecraft_params');
    console.log(saved_params);
    if (saved_params !== null) {
      console.log('setting this.params');
      this.params = JSON.parse(saved_params);
      this.params.trees.canopy.jungleDensity ??= 0.95;
    }
    const saved_data = localStorage.getItem('minecraft_data');
    if (saved_data !== null) {
      console.log('setting this.dataStore.data');
      this.dataStore.data = JSON.parse(saved_data);
    }
    document!.getElementById('status')!.innerHTML = 'Game Restored';
    setTimeout(() => (document.getElementById('status')!.innerHTML = ''), 3000);
    this.generate(false);
  };
  constructor(seed: number = 0) {
    super();
    this.seed = seed;
    document.addEventListener('keydown', (ev) => {
      switch (ev.code) {
        case 'F1':
          this.save();
          break;
        case 'F2':
          this.load();
          break;
      }
    });
  }

  generate(clearCache = true) {
    if (clearCache) this.dataStore.clear();
    this.disposeChunks();
    for (let x = -this.drawDistance; x <= this.drawDistance; x++) {
      for (let z = -this.drawDistance; z <= this.drawDistance; z++) {
        const chunk = new WorldChunk(this.chunkSize, this.params, this.dataStore);
        chunk.position.set(x * this.chunkSize.width, 0, z * this.chunkSize.width);
        chunk.userData = { x, z };
        chunk.generate();
        this.add(chunk);
      }
    }
  }

  update(player: Player) {
    // 1. Find visible chunks based on player's current position
    const visibleChunks = this.getVisibleChunks(player);
    // 2. Compare with the current set of chunks
    const chunksToAdd = this.getChunksToAdd(visibleChunks);
    // 3. Remove chunks that are no longer visible
    this.RemoveUnusedChunks(visibleChunks);
    // 4. Add new chunks that just came into view
    for (const chunk of chunksToAdd) {
      this.generateChunk(chunk.x, chunk.z);
    }
  }

  getVisibleChunks(player: Player): ChunkCoords[] {
    const visibleChunks: ChunkCoords[] = [];
    const coords = this.worldToChunkCoords(player.position.x, player.position.y, player.position.z);
    const chunkX: number = coords.chunk.x;
    const chunkZ: number = coords.chunk.z;

    for (let x = chunkX - this.drawDistance; x <= chunkX + this.drawDistance; x++) {
      for (let z = chunkZ - this.drawDistance; z <= chunkZ + this.drawDistance; z++) {
        visibleChunks.push({ x, z });
      }
    }

    return visibleChunks;
  }

  getChunksToAdd(visibleChunks: ChunkCoords[]): ChunkCoords[] {
    // Filter down the visible chunks to those not alread in the world
    return visibleChunks.filter((chunk) => {
      const chunkExists = this.children.map((obj) => obj.userData).find(({ x, z }) => chunk.x === x && chunk.z === z);
      return !chunkExists;
    });
  }

  RemoveUnusedChunks(visibleChunks: ChunkCoords[]): void {
    const chunksToRemove = this.children
      .filter((obj): obj is WorldChunk => obj instanceof WorldChunk)
      .filter((chunk) => {
        const x = chunk.userData.x;
        const z = chunk.userData.z;
        const chunkExists = visibleChunks.find((visibleChunk) => visibleChunk.x === x && visibleChunk.z === z);
        return !chunkExists;
      });
    for (const chunk of chunksToRemove) {
      chunk.disposeInstances();
      this.remove(chunk);
    }
  }

  generateChunk(x: number, z: number) {
    const chunk = new WorldChunk(this.chunkSize, this.params, this.dataStore);
    chunk.position.set(x * this.chunkSize.width, 0, z * this.chunkSize.width);
    chunk.userData = { x, z };
    if (this.asyncLoading) {
      // Load chunk asynchronously
      requestIdleCallback(chunk.generate.bind(chunk), { timeout: 1000 });
    } else {
      chunk.generate();
    }

    this.add(chunk);
  }

  getBlock(x: number, y: number, z: number) {
    const coords = this.worldToChunkCoords(x, y, z);
    const chunk = this.getChunk(coords.chunk.x, coords.chunk.z);
    if (chunk && chunk.loaded) {
      return chunk.getBlock(coords.block.x, coords.block.y, coords.block.z);
    } else {
      return null;
    }
  }

  worldToChunkCoords(x: number, y: number, z: number) {
    const chunkCoords = {
      x: Math.floor(x / this.chunkSize.width),
      z: Math.floor(z / this.chunkSize.width),
    };
    const blockCoords = {
      x: x - this.chunkSize.width * chunkCoords.x,
      y,
      z: z - this.chunkSize.width * chunkCoords.z,
    };
    return {
      chunk: chunkCoords,
      block: blockCoords,
    };
  }

  getChunk(chunkX: number, chunkZ: number): WorldChunk | undefined {
    return this.children.find((chunk): chunk is WorldChunk => chunk instanceof WorldChunk && chunk.userData.x === chunkX && chunk.userData.z === chunkZ);
  }
  disposeChunks() {
    this.traverse((chunk) => {
      if (chunk instanceof WorldChunk) {
        chunk.disposeInstances();
      }
    });
    this.clear();
  }

  removeBlock(x: number, y: number, z: number) {
    const coords = this.worldToChunkCoords(x, y, z);
    const chunk = this.getChunk(coords.chunk.x, coords.chunk.z);
    console.log(JSON.stringify(coords));
    if (chunk) {
      chunk!.removeBlock(coords.block.x, coords.block.y, coords.block.z);
      this.revealBlock(x - 1, y, z);
      this.revealBlock(x + 1, y, z);
      this.revealBlock(x, y - 1, z);
      this.revealBlock(x, y + 1, z);
      this.revealBlock(x, y, z - 1);
      this.revealBlock(x, y, z + 1);
    }
  }

  addBlock(x: number, y: number, z: number, blockId: number) {
    const coords = this.worldToChunkCoords(x, y, z);
    const chunk = this.getChunk(coords.chunk.x, coords.chunk.z);
    console.log(JSON.stringify(coords));
    if (chunk) {
      chunk!.addBlock(coords.block.x, coords.block.y, coords.block.z, blockId);
      this.hideBlock(x - 1, y, z);
      this.hideBlock(x + 1, y, z);
      this.hideBlock(x, y - 1, z);
      this.hideBlock(x, y + 1, z);
      this.hideBlock(x, y, z - 1);
      this.hideBlock(x, y, z + 1);
    }
  }

  revealBlock(x: number, y: number, z: number) {
    const coords = this.worldToChunkCoords(x, y, z);
    const chunk = this.getChunk(coords.chunk.x, coords.chunk.z);

    if (chunk) {
      chunk.addBlockInstance(coords.block.x, coords.block.y, coords.block.z);
    }
  }

  hideBlock(x: number, y: number, z: number) {
    const coords = this.worldToChunkCoords(x, y, z);
    const chunk = this.getChunk(coords.chunk.x, coords.chunk.z);

    if (chunk && chunk.isBlockObscured(coords.block.x, coords.block.y, coords.block.z)) {
      chunk.deleteBlockInstance(coords.block.x, coords.block.y, coords.block.z);
    }
  }
}
