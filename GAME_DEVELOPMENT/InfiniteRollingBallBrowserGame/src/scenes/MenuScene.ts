/**
 * MenuScene – attract-mode backdrop for the main menu.
 * Re-uses the GameScene world (in its `idle` phase) and slowly sweeps the camera around the
 * ball at the top of the ramp, so the menu shows the real game graphics instead of a still.
 */
import * as THREE from 'three';
import type { GameScene } from './GameScene';

export class MenuScene {
  private t = 0;
  private readonly pos = new THREE.Vector3();
  private readonly target = new THREE.Vector3();

  constructor(private game: GameScene) {}

  enter(): void {
    this.game.reset();
    this.t = 0;
  }

  update(dt: number): void {
    this.t += dt;
    const a = Math.sin(this.t * 0.13) * 1.15; // swing from left to right in front of / behind the ball
    const r = 8.5 + Math.sin(this.t * 0.21) * 1.5;
    this.pos.set(Math.sin(a) * r, 2.2 + Math.sin(this.t * 0.31) * 0.8, Math.cos(a) * r);
    this.target.set(0, 0.9, -8);
    this.game.placeCamera(this.pos, this.target);
    this.game.update(dt, 1, false);
    // idle "breathing" spin of the ball
    this.game.ball.mesh.rotateX(-this.t * 2.2);
    this.game.ball.mesh.position.y = 0.5 + Math.abs(Math.sin(this.t * 2)) * 0.12;
  }
}
