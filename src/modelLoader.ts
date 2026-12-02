import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export type Models = {
  pickaxe: THREE.Group;
};

export class ModelLoader {
  loader = new GLTFLoader();

  models: { pickaxe: THREE.Group | undefined } = {
    pickaxe: undefined,
  };

  loadModels(onLoad: (models: Models) => void): void {
    this.loader.load('/models/pickaxe.glb', (model) => {
      const mesh = model.scene;
      this.models.pickaxe = mesh;
      onLoad({ pickaxe: mesh });
    });
  }
}
