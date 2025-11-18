/**
 * Burger - Represents a burger being assembled
 */

import * as THREE from 'three';
import type { Burger, Ingredient } from './types';

export class BurgerBuilder {
  private ingredients: Ingredient[] = [];
  private group: THREE.Group;

  constructor() {
    this.group = new THREE.Group();
  }

  addIngredient(ingredient: Ingredient): void {
    this.ingredients.push(ingredient);
    
    // Calculate height offset
    let height = -0.2; // Start below
    for (const ing of this.ingredients) {
      height += this.getIngredientHeight(ing.type);
    }

    // Position ingredient
    ingredient.mesh.position.y = height;
    this.group.add(ingredient.mesh);
  }

  private getIngredientHeight(type: string): number {
    switch (type) {
      case 'bun-bottom': return 0.15;
      case 'bun-top': return 0.12;
      case 'patty': return 0.1;
      case 'cheese': return 0.05;
      case 'lettuce': return 0.08;
      case 'tomato': return 0.16;
      case 'onion': return 0.05;
      case 'pickle': return 0.3;
      default: return 0.1;
    }
  }

  getBurger(): Burger {
    return {
      ingredients: [...this.ingredients],
      mesh: this.group,
    };
  }

  getMesh(): THREE.Group {
    return this.group;
  }

  getIngredients(): Ingredient[] {
    return [...this.ingredients];
  }

  clear(): void {
    // Remove all ingredients from group
    while (this.group.children.length > 0) {
      this.group.remove(this.group.children[0]);
    }
    this.ingredients = [];
  }

  dispose(): void {
    for (const ingredient of this.ingredients) {
      ingredient.mesh.geometry.dispose();
      if (Array.isArray(ingredient.mesh.material)) {
        ingredient.mesh.material.forEach(m => m.dispose());
      } else {
        ingredient.mesh.material.dispose();
      }
    }
    this.clear();
  }
}
