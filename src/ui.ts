import { GUI } from 'three/addons/libs/lil-gui.module.min.js';
import * as THREE from 'three';
import { World } from './world';
import { resources } from './blocks';
import { Player } from './player';
import type { Physics } from './physics';
// import type { ThreeMFLoader } from 'three/examples/jsm/Addons.js';

export function createUI(world: World, player: Player, scene: THREE.Scene, physics: Physics): void {
  const gui = new GUI().close();
  const sceneFolder = gui.addFolder('Scene').close();
  sceneFolder.add(scene.fog as THREE.Fog, 'near', 1, 200, 1).name('Fog Near');
  sceneFolder.add(scene.fog as THREE.Fog, 'far', 1, 200, 1).name('Fog Far');
  const playerFolder = gui.addFolder('Player').close();
  playerFolder.add(player, 'maxSpeed', 1, 20).name('Max Speed');
  playerFolder.add(player.cameraHelper, 'visible').name('Show Camera Helper');
  playerFolder.add(player.boundsHelper, 'visible').name('Show Player Bounds');
  playerFolder.add(physics.helpers, 'visible').name('Show Collision Helpers');

  const terrainFolder = gui.addFolder('Terrain').close();
  terrainFolder.add(world, 'asyncLoading').name('Async Chunk Loading');
  terrainFolder.add(world, 'drawDistance', 0, 5, 1).name('Draw Distance');
  terrainFolder.add(world.params, 'seed', 1, 1000).name('Seed');
  terrainFolder.add(world.params.terrain, 'scale', 10, 100).name('Scale');
  terrainFolder.add(world.params.terrain, 'magnitude', 0, 32, 1).name('Magnitude');
  terrainFolder.add(world.params.terrain, 'offset', 0, 32, 1).name('Offset');
  terrainFolder.add(world.params.terrain, 'waterOffset', 0, 32, 1).name('Water Offset');

  const biomesFolder = gui.addFolder('Biomes').close();
  biomesFolder.add(world.params.biomes, 'scale', 10, 500).name('Temperature Scale');
  biomesFolder.add(world.params.biomes, 'tundraToTemperate', 0, 0.25, 0.01).name('Tundra to Temperate');
  biomesFolder.add(world.params.biomes, 'temperateToJungle', 0.26, 0.51, 0.01).name('Temperate to Jungle');
  biomesFolder.add(world.params.biomes, 'jungleToDesert', 0.51, 0.75, 0.01).name('Jungle to Desert');
  biomesFolder.add(world.params.biomes.variation, 'amplitude', 0, 1).name('Variation Amplitude');
  biomesFolder.add(world.params.biomes.variation, 'scale', 10, 500).name('Variation Scale');

  const resourcesFolder = terrainFolder.addFolder('Resources').close();
  resources.forEach((resource) => {
    const resourceFolder = resourcesFolder.addFolder(resource.name);
    resourceFolder.add(resource, 'scarcity', 0, 1).name('Scarcity');
    const scalefolder = resourceFolder.addFolder('Scale');
    scalefolder.add(resource.scale, 'x', 10, 100).name('X Scale');
    scalefolder.add(resource.scale, 'y', 10, 100).name('Y Scale');
    scalefolder.add(resource.scale, 'z', 10, 100).name('Z Scale');
  });
  const treesFolder = terrainFolder.addFolder('Trees').close();
  treesFolder.add(world.params.trees, 'frequency', 0, 0.1).name('Frequency');
  treesFolder.add(world.params.trees.trunk, 'minHeight', 0, 10, 1).name('Min Trunk Height');
  treesFolder.add(world.params.trees.trunk, 'maxHeight', 0, 10, 1).name('Max Trunk Height');
  treesFolder.add(world.params.trees.canopy, 'minRadius', 0, 10, 1).name('Min Canopy Size');
  treesFolder.add(world.params.trees.canopy, 'maxRadius', 0, 10, 1).name('Max Canopy Size');
  treesFolder.add(world.params.trees.canopy, 'density', 0, 1, 0.01).name('Normal Canopy Richness');
  treesFolder.add(world.params.trees.canopy, 'jungleDensity', 0, 1, 0.01).name('Jungle Canopy Richness');
  const cloudsFolder = terrainFolder.addFolder('Clouds').close();
  cloudsFolder.add(world.params.clouds, 'density', 0, 100).name('Cloud Size');
  cloudsFolder.add(world.params.clouds, 'density', 0, 1).name('Cloud Cover');
  // Debug and player controls must not regenerate terrain or clear block edits.
  terrainFolder.onChange(() => {
    world.generate(false);
  });
  biomesFolder.onChange(() => {
    world.generate(false);
  });
}
