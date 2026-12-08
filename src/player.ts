import * as THREE from 'three';

import { PointerLockControls } from 'three/examples/jsm/Addons.js';
import { World } from './world';
import { blocks, getBlockOffset } from './blocks';
import { Tool } from './tool';

const CENTER_SCREEN = new THREE.Vector2();

export class Player {
  radius = 0.5;
  height = 1.75;
  jumpSpeed = 10;
  onGround = false;
  maxSpeed: number = 10;
  input: THREE.Vector3 = new THREE.Vector3();
  velocity: THREE.Vector3 = new THREE.Vector3();
  #worldVelocity: THREE.Vector3 = new THREE.Vector3();

  camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 200);
  controls = new PointerLockControls(this.camera, document.body);
  cameraHelper = new THREE.CameraHelper(this.camera);
  raycaster = new THREE.Raycaster(new THREE.Vector3(), new THREE.Vector3(), 0, 3);
  debugRaycaster = false;
  // private lastRaycastTarget: string | undefined;
  boundsHelper: THREE.Mesh = new THREE.Mesh(new THREE.CylinderGeometry(this.radius, this.radius, this.height, 16), new THREE.MeshBasicMaterial({ wireframe: true }));
  selectionHelper: THREE.Mesh | undefined;
  selectedCoords: THREE.Vector3 | undefined;
  activeBlockId = blocks.grass.id;
  tool = new Tool();
  constructor(scene: THREE.Scene) {
    this.position.set(32, 16, 32);
    scene.add(this.camera);
    this.camera.layers.enable(1);
    scene.add(this.cameraHelper);

    this.camera.add(this.tool);

    document.addEventListener('keydown', this.onKeyDown.bind(this));
    document.addEventListener('keyup', this.onKeyUp.bind(this));

    this.boundsHelper.visible = false;
    scene.add(this.boundsHelper);

    const selectionMaterial = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.3, color: 0xffffaa });
    const selectionGeometry = new THREE.BoxGeometry(1.01, 1.01, 1.01);

    this.selectionHelper = new THREE.Mesh(selectionGeometry, selectionMaterial);
    this.selectionHelper.visible = false;
    scene.add(this.selectionHelper);
    this.raycaster.layers.set(0);
  }

  get worldVelocity(): THREE.Vector3 {
    this.#worldVelocity.copy(this.velocity);
    this.#worldVelocity.applyEuler(new THREE.Euler(0, this.camera.rotation.y, 0));
    return this.#worldVelocity;
  }
  update(world: World) {
    this.updateRaycaster(world);
    this.tool.update();
  }

  updateRaycaster(world: World) {
    this.camera.updateWorldMatrix(true, false);
    world.updateWorldMatrix(true, true);
    this.raycaster.setFromCamera(CENTER_SCREEN, this.camera);
    const intersections = this.raycaster.intersectObject(world, true);
    const intersection = intersections[0];
    if (intersection?.object instanceof THREE.InstancedMesh && intersection.instanceId !== undefined) {
      // Get the position of the chunk that the block is contained in
      const chunk = intersection.object.parent;
      // get transformation matrix of the intersected block
      const blockMatrix = new THREE.Matrix4();
      intersection.object.getMatrixAt(intersection.instanceId, blockMatrix);
      this.selectedCoords = chunk?.position.clone();
      this.selectedCoords?.applyMatrix4(blockMatrix);
      if (this.activeBlockId > blocks.empty.id && intersection.normal) {
        this.selectedCoords?.add(intersection.normal);
      }
      this.selectionHelper?.position.copy(this.selectedCoords!);
      if (this.activeBlockId === blocks.empty.id && this.selectedCoords) {
        const block = world.getBlock(this.selectedCoords.x, this.selectedCoords.y, this.selectedCoords.z);
        const offset = block && getBlockOffset(block.id);
        if (offset) this.selectionHelper?.position.add(offset);
      }
      this.selectionHelper!.visible = true;
    } else {
      this.selectedCoords = undefined;
      this.selectionHelper!.visible = false;
    }
  }
  applyWorldDeltaVelocity(dv: THREE.Vector3) {
    dv.applyEuler(new THREE.Euler(0, -this.camera.rotation.y, 0));
    this.velocity.add(dv);
  }
  applyInputs(dt: number) {
    if (this.controls.isLocked) {
      this.velocity.x = this.input.x;
      this.velocity.z = this.input.z;
      this.controls.moveRight(this.velocity.x * dt);
      this.controls.moveForward(this.velocity.z * dt);
      this.position.y += this.velocity.y * dt;
      document.getElementById('player-position')!.innerHTML = this.toString();
    }
  }

  updateBoundsHelper() {
    this.boundsHelper.position.copy(this.position);
    this.boundsHelper.position.y -= this.height / 2;
  }

  get position(): THREE.Vector3 {
    return this.camera.position;
  }

  onKeyDown(event: KeyboardEvent): void {
    if (!this.controls.isLocked) {
      this.controls.lock();
    }
    switch (event.code) {
      case 'Digit0':
      case 'Digit1':
      case 'Digit2':
      case 'Digit3':
      case 'Digit4':
      case 'Digit5':
      case 'Digit6':
      case 'Digit7':
      case 'Digit8':
        document.getElementById(`toolbar-${this.activeBlockId}`)?.classList.remove('selected');
        this.activeBlockId = Number(event.key);
        document.getElementById(`toolbar-${this.activeBlockId}`)?.classList.add('selected');
        this.tool.visible = this.activeBlockId === 0;
        console.log(`activeBlockId = ${event.key}`);
        break;
      case 'KeyW':
        this.input.z = this.maxSpeed;
        break;
      case 'KeyA':
        this.input.x = -this.maxSpeed;
        break;
      case 'KeyS':
        this.input.z = -this.maxSpeed;
        break;
      case 'KeyD':
        this.input.x = this.maxSpeed;
        break;
      case 'KeyR':
        this.position.set(32, 16, 32);
        this.velocity.set(0, 0, 0);
        break;
      case 'Space':
        if (this.onGround) {
          this.velocity.y += this.jumpSpeed;
        }
    }
  }

  onKeyUp(event: KeyboardEvent): void {
    switch (event.code) {
      case 'KeyW':
        this.input.z = 0;
        break;
      case 'KeyA':
        this.input.x = 0;
        break;
      case 'KeyS':
        this.input.z = 0;
        break;
      case 'KeyD':
        this.input.x = 0;
        break;
    }
  }
  toString(): string {
    let str: string = '';
    str += `X: ${this.position.x.toFixed(3)} `;
    str += `Y: ${this.position.y.toFixed(3)} `;
    str += `Z: ${this.position.z.toFixed(3)} `;
    return str;
  }
}
