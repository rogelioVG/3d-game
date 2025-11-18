/**
 * Ingredient - Represents burger ingredients
 */

import * as THREE from 'three';
import type { Ingredient, IngredientType } from './types';

export class IngredientFactory {
  static createIngredient(type: IngredientType, cooked: boolean = false): Ingredient {
    const mesh = this.createIngredientMesh(type, cooked);
    return {
      type,
      mesh,
      cooked: type === 'patty' ? cooked : undefined,
    };
  }

  private static createIngredientMesh(type: IngredientType, cooked: boolean): THREE.Mesh {
    let geometry: THREE.BufferGeometry;
    let material: THREE.Material;
    let scale = 1;

    switch (type) {
      case 'bun-bottom':
        geometry = new THREE.CylinderGeometry(0.4, 0.4, 0.15, 16);
        material = new THREE.MeshStandardMaterial({ color: 0xf4a460 });
        break;
      
      case 'bun-top':
        geometry = new THREE.CylinderGeometry(0.4, 0.35, 0.12, 16);
        material = new THREE.MeshStandardMaterial({ color: 0xf4a460 });
        break;
      
      case 'patty':
        geometry = new THREE.CylinderGeometry(0.38, 0.38, 0.1, 16);
        if (cooked) {
          material = new THREE.MeshStandardMaterial({ color: 0x8b4513 });
        } else {
          material = new THREE.MeshStandardMaterial({ color: 0xff6347 });
        }
        break;
      
      case 'cheese':
        geometry = new THREE.CylinderGeometry(0.35, 0.35, 0.05, 16);
        material = new THREE.MeshStandardMaterial({ color: 0xffd700 });
        break;
      
      case 'lettuce':
        geometry = new THREE.CylinderGeometry(0.4, 0.4, 0.08, 16);
        material = new THREE.MeshStandardMaterial({ color: 0x90ee90 });
        // Make it wavy
        const positions = geometry.attributes.position;
        for (let i = 0; i < positions.count; i++) {
          const y = positions.getY(i);
          if (y > 0) {
            const x = positions.getX(i);
            const z = positions.getZ(i);
            const wave = Math.sin(x * 5) * Math.cos(z * 5) * 0.02;
            positions.setY(i, y + wave);
          }
        }
        geometry.attributes.position.needsUpdate = true;
        break;
      
      case 'tomato':
        geometry = new THREE.SphereGeometry(0.2, 16, 16);
        material = new THREE.MeshStandardMaterial({ color: 0xff4444 });
        scale = 0.8;
        break;
      
      case 'onion':
        geometry = new THREE.RingGeometry(0.2, 0.35, 16);
        material = new THREE.MeshStandardMaterial({ color: 0xfff8dc });
        break;
      
      case 'pickle':
        geometry = new THREE.CylinderGeometry(0.1, 0.1, 0.3, 16);
        material = new THREE.MeshStandardMaterial({ color: 0x32cd32 });
        break;
      
      default:
        geometry = new THREE.BoxGeometry(0.3, 0.1, 0.3);
        material = new THREE.MeshStandardMaterial({ color: 0xffffff });
    }

    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.scale.set(scale, scale, scale);
    
    return mesh;
  }
}
