export class DataStore {
  data: Record<string, unknown> = {};
  constructor() {
    this.data = {};
  }

  clear() {
    this.data = {};
  }

  contains(chunkX: number, chunkZ: number, blockX: number, blockY: number, blockZ: number): boolean {
    const key = this.getKey(chunkX, chunkZ, blockX, blockY, blockZ);
    return this.data[key] !== undefined;
  }

  get(chunkX: number, chunkZ: number, blockX: number, blockY: number, blockZ: number): number {
    const key = this.getKey(chunkX, chunkZ, blockX, blockY, blockZ);
    const blockId = this.data[key];
    console.log(`retriveing value ${blockId} at key ${key}`);
    return blockId as number;
  }

  set(chunkX: number, chunkZ: number, blockX: number, blockY: number, blockZ: number, blockId: number) {
    const key = this.getKey(chunkX, chunkZ, blockX, blockY, blockZ);
    this.data[key] = blockId;
    console.log(`setting key ${key} to ${blockId}`);
  }

  getKey(chunkX: number, chunkZ: number, blockX: number, blockY: number, blockZ: number) {
    return `${chunkX}-${chunkZ}-${blockX}-${blockY}-${blockZ}`;
  }
}
