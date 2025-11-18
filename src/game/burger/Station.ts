/**
 * Station - Work stations in the kitchen
 */

import * as THREE from 'three';
import type { Station, IngredientType } from './types';

export class StationManager {
  private stations: Station[] = [];

  createStations(engine: THREE.Scene): void {
    // Grill station (for cooking patties)
    const grill = this.createStation('grill', new THREE.Vector3(-3, 0.5, 0), engine);
    this.stations.push(grill);

    // Prep station (for assembling burgers)
    const prep = this.createStation('assembly', new THREE.Vector3(0, 0.5, 0), engine);
    this.stations.push(prep);

    // Ingredient stations
    const ingredientPositions: { type: IngredientType; pos: THREE.Vector3 }[] = [
      { type: 'patty', pos: new THREE.Vector3(-3, 0.5, -2) }, // Raw patty station (near grill)
      { type: 'bun-bottom', pos: new THREE.Vector3(3, 0.5, -2) },
      { type: 'bun-top', pos: new THREE.Vector3(3, 0.5, -1) },
      { type: 'cheese', pos: new THREE.Vector3(3, 0.5, 0) },
      { type: 'lettuce', pos: new THREE.Vector3(3, 0.5, 1) },
      { type: 'tomato', pos: new THREE.Vector3(3, 0.5, 2) },
      { type: 'onion', pos: new THREE.Vector3(-3, 0.5, 2) },
      { type: 'pickle', pos: new THREE.Vector3(-3, 0.5, 1) },
    ];

    for (const { type, pos } of ingredientPositions) {
      const station = this.createIngredientStation(type, pos, engine);
      this.stations.push(station);
    }
  }

  private createStation(
    type: 'grill' | 'prep' | 'assembly',
    position: THREE.Vector3,
    scene: THREE.Scene
  ): Station {
    let geometry: THREE.BufferGeometry;
    let material: THREE.MeshStandardMaterial;
    let color: number;

    switch (type) {
      case 'grill':
        geometry = new THREE.BoxGeometry(1.5, 0.3, 1.5);
        color = 0x333333;
        break;
      case 'assembly':
        geometry = new THREE.BoxGeometry(1.5, 0.3, 1.5);
        color = 0x8b7355;
        break;
      default:
        geometry = new THREE.BoxGeometry(1, 0.3, 1);
        color = 0x666666;
    }

    material = new THREE.MeshStandardMaterial({ color });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    // Add visual indicator
    const indicator = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, 0.05, 8),
      new THREE.MeshStandardMaterial({ color: type === 'grill' ? 0xff0000 : 0x00ff00 })
    );
    indicator.position.set(position.x, position.y + 0.2, position.z);
    scene.add(indicator);

    return {
      type,
      position: position.clone(),
      mesh,
      occupied: false,
    };
  }

  private createIngredientStation(
    ingredientType: IngredientType,
    position: THREE.Vector3,
    scene: THREE.Scene
  ): Station {
    const geometry = new THREE.BoxGeometry(0.8, 0.3, 0.8);
    const material = new THREE.MeshStandardMaterial({ color: 0xcccccc });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.copy(position);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    // Add ingredient preview
    const previewGeometry = new THREE.CylinderGeometry(0.2, 0.2, 0.1, 8);
    const previewMaterial = new THREE.MeshStandardMaterial({ 
      color: this.getIngredientColor(ingredientType) 
    });
    const preview = new THREE.Mesh(previewGeometry, previewMaterial);
    preview.position.set(position.x, position.y + 0.25, position.z);
    scene.add(preview);

    return {
      type: 'ingredient',
      position: position.clone(),
      mesh,
      ingredientType,
      occupied: false,
    };
  }

  private getIngredientColor(type: IngredientType): number {
    switch (type) {
      case 'bun-bottom':
      case 'bun-top':
        return 0xf4a460;
      case 'patty':
        return 0xff6347;
      case 'cheese':
        return 0xffd700;
      case 'lettuce':
        return 0x90ee90;
      case 'tomato':
        return 0xff4444;
      case 'onion':
        return 0xfff8dc;
      case 'pickle':
        return 0x32cd32;
      default:
        return 0xffffff;
    }
  }

  getStations(): Station[] {
    return this.stations;
  }

  getNearestStation(position: THREE.Vector3, maxDistance: number = 1.5): Station | null {
    let nearest: Station | null = null;
    let minDistance = maxDistance;

    for (const station of this.stations) {
      const distance = position.distanceTo(station.position);
      if (distance < minDistance) {
        minDistance = distance;
        nearest = station;
      }
    }

    return nearest;
  }

  dispose(): void {
    for (const station of this.stations) {
      station.mesh.geometry.dispose();
      if (Array.isArray(station.mesh.material)) {
        station.mesh.material.forEach(m => m.dispose());
      } else {
        station.mesh.material.dispose();
      }
    }
    this.stations = [];
  }
}
