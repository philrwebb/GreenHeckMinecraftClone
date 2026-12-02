import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import Stats from 'three/examples/jsm/libs/stats.module.js';
import { World } from './world';
import { Player } from './player';
import { Physics } from './physics';
import { blocks } from './blocks';
import { ModelLoader } from './modelLoader';
import type { Models } from './modelLoader';
// @ts-ignore ui.js currently has no TypeScript declaration file.
import { createUI } from './ui';
import './style.css';

const stats: Stats = new Stats();
document.body.appendChild(stats.dom);

// renderer setup
const renderer: THREE.WebGLRenderer = new THREE.WebGLRenderer();
// renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setClearColor(0x80a0e0);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('Missing #app element');
app.appendChild(renderer.domElement);

// Camera setup
const orbitCamera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight);
orbitCamera.position.set(-20, 20, -20);
orbitCamera.layers.enable(1);

// Controls setup
const controls: OrbitControls = new OrbitControls(orbitCamera, renderer.domElement);
controls.target.set(16, 0, 16);
controls.update();

// Scene setup
const scene: THREE.Scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x80a0e0, 50, 100);
const world: World = new World();
world.generate();
scene.add(world);

const player = new Player(scene);

player.controls.addEventListener('lock', () => {
  controls.enabled = false;
});

player.controls.addEventListener('unlock', () => {
  if (player.selectionHelper) {
    player.selectionHelper.visible = false;
  }
  player.selectedCoords = undefined;
  // Keep the orbit view's angle and distance, but center it on the player.
  const offset = orbitCamera.position.clone().sub(controls.target);
  controls.target.copy(player.position);
  controls.target.y -= player.height / 2;
  orbitCamera.position.copy(controls.target).add(offset);
  controls.enabled = true;
  controls.update();
});

const physics = new Physics(scene);

const modelLoader = new ModelLoader();
modelLoader.loadModels((models: Models) => {
  player.tool.setMesh(models.pickaxe);
});

const sun: THREE.DirectionalLight = new THREE.DirectionalLight();

function setupLights(): void {
  sun.intensity = 1.5;
  sun.position.set(50, 50, 50);
  sun.castShadow = true;
  sun.shadow.camera.left = -100;
  sun.shadow.camera.right = 100;
  sun.shadow.camera.bottom = -50;
  sun.shadow.camera.top = 50;
  sun.shadow.camera.near = 0.1;
  sun.shadow.camera.far = 200;
  sun.shadow.bias = -0.0001;
  sun.shadow.mapSize = new THREE.Vector2(2048, 2048);
  scene.add(sun);
  scene.add(sun.target);

  const ambient = new THREE.AmbientLight(); // soft white light
  ambient.intensity = 0.1;
  scene.add(ambient);
}

function onMouseDown() {
  if (player.controls.isLocked && player.selectedCoords) {
    if (player.activeBlockId === blocks.empty.id) {
      console.log(`removing block at ${JSON.stringify(player.selectedCoords)}`);
      world.removeBlock(player.selectedCoords.x, player.selectedCoords.y, player.selectedCoords.z);
      player.tool.startAnimation();
    } else {
      console.log(`adding block at ${JSON.stringify(player.selectedCoords)}`);
      world.addBlock(player.selectedCoords.x, player.selectedCoords.y, player.selectedCoords.z, player.activeBlockId);
    }
  }
}

document.addEventListener('mousedown', onMouseDown);

// Animation loop
let previousTime = performance.now();
function animate(): void {
  let currentTime = performance.now();
  let dt = (currentTime - previousTime) / 1000;
  requestAnimationFrame(animate);
  if (player.controls.isLocked) {
    physics.update(dt, player, world);
    world.update(player);
    player.update(world);
    sun.position.copy(player.position);
    sun.position.sub(new THREE.Vector3(-50, -50, -50));
    sun.target.position.copy(player.position);
  }
  renderer.render(scene, player.controls.isLocked ? player.camera : orbitCamera);
  stats.update();
  previousTime = currentTime;
}

window.addEventListener('resize', () => {
  orbitCamera.aspect = window.innerWidth / window.innerHeight;
  orbitCamera.updateProjectionMatrix();
  player.camera.aspect = window.innerWidth / window.innerHeight;
  player.camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

setupLights();
createUI(world, player, scene, physics);
animate();
