/**
 * Types for the Burger Game
 */

import * as THREE from 'three';

export type IngredientType = 
  | 'bun-bottom'
  | 'patty'
  | 'cheese'
  | 'lettuce'
  | 'tomato'
  | 'onion'
  | 'pickle'
  | 'bun-top';

export interface Ingredient {
  type: IngredientType;
  mesh: THREE.Mesh;
  cooked?: boolean; // For patty
}

export interface Order {
  id: string;
  ingredients: IngredientType[];
  timeLimit: number; // seconds
  timeRemaining: number;
  completed: boolean;
  createdAt: number;
}

export interface Station {
  type: 'grill' | 'prep' | 'assembly' | 'ingredient';
  position: THREE.Vector3;
  mesh: THREE.Mesh;
  ingredientType?: IngredientType;
  occupied: boolean;
}

export interface Burger {
  ingredients: Ingredient[];
  mesh: THREE.Group;
}
