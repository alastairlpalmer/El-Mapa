import * as Phaser from 'phaser';

/**
 * Phase 0 placeholder scene. It proves that Phaser 4 starts, resizes and
 * renders under the React interface. Final scenes replace it in Phase 1.
 * Colours are the sepia "faded" values from design/art/art-bible.md.
 */
const SEPIA_SKY = 0xdccbad;
const SEPIA_GROUND = 0x9a8463;
const SEPIA_HOUSE = 0xf1e6d2;
const SEPIA_DARK = 0x4e4233;

export class BootScene extends Phaser.Scene {
  private shapes: Phaser.GameObjects.Shape[] = [];

  constructor() {
    super('boot');
  }

  create(): void {
    this.draw();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.draw, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.draw, this);
    });
  }

  private draw(): void {
    for (const shape of this.shapes) shape.destroy();
    const { width, height } = this.scale;
    const horizon = height * 0.68;
    const houseW = Math.min(width * 0.3, 260);
    const houseH = houseW * 0.8;
    const houseX = width / 2;
    const houseY = horizon - houseH / 2;

    this.shapes = [
      this.add.rectangle(0, 0, width, horizon, SEPIA_SKY).setOrigin(0),
      this.add.rectangle(0, horizon, width, height - horizon, SEPIA_GROUND).setOrigin(0),
      this.add.rectangle(houseX, houseY, houseW, houseH, SEPIA_HOUSE),
      this.add.triangle(
        houseX,
        houseY - houseH / 2,
        -houseW * 0.6,
        0,
        houseW * 0.6,
        0,
        0,
        -houseH * 0.45,
        SEPIA_DARK,
      ),
      this.add.rectangle(houseX, horizon - houseH * 0.25, houseW * 0.18, houseH * 0.5, SEPIA_DARK),
    ];
  }
}
