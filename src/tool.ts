import * as THREE from 'three';

export class Tool extends THREE.Group {
  // Whether or not the tool is currently animating
  animate = false;
  // Amplitude of the tool animation
  animationAmplitude = 0.5;
  // Duration of the animation
  animationDuration = 750;
  // Start time for the animation
  animationStart = 0;
  // Speed of the tool animation in rad/s
  animationSpeed = 0.025;
  // Currently active animation
  animation: number | undefined;
  // The 3D object of the actual tool, including any child meshes
  toolMesh: THREE.Object3D | undefined = undefined;

  get animationTime() {
    return performance.now() - this.animationStart;
  }

  setMesh(mesh: THREE.Object3D) {
    this.clear();
    this.add(mesh);
    this.toolMesh = mesh;
    mesh.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        child.receiveShadow = true;
        child.castShadow = true;
      }
    });
    this.position.set(0.6, -0.3, -0.5);
    this.scale.set(0.5, 0.5, 0.5);
    this.rotation.z = Math.PI / 2;
    this.rotation.y = Math.PI + 0.2;
  }

  startAnimation() {
    if (this.animate) return;
    this.animate = true;
    this.animationStart = performance.now();
    clearTimeout(this.animation);
    this.animation = setTimeout(() => {
      this.animate = false;
      this.toolMesh!.rotation.y = 0;
    }, this.animationDuration);
  }

  update() {
    if (this.animate && this.toolMesh) {
      this.toolMesh.rotation.y = this.animationAmplitude * Math.sin(this.animationTime * this.animationSpeed);
    }
  }
}
