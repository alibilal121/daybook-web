import Phaser from 'phaser';

export type LocationData = {
  id: string;
  code: string;
  title_en: string;
  title_ar?: string;
  accent_color?: string;
  subject_code?: string;
  subject_name_en?: string;
  subject_name_ar?: string;
  term_code?: string;
  unlock_order: number;
};

export type AvatarData = { base_code: 'boy' | 'girl' };

const P = {
  wallDark: 0x1a0f08,
  wallMid: 0x2a1810,
  wallLight: 0x3d2418,
  shelf: 0x4a2c1a,
  shelfTop: 0x6b4423,
  shelfEdge: 0xc9a04a,
  floor: 0x3d2418,
  floorLight: 0x5c3a1e,
  rug: 0x7a2a2a,
  rugTrim: 0xc9a04a,
  lantern: 0xffe9a8,
  gold: 0xe4b855,
  skin: 0xf0c89c,
  skinShade: 0xc9a173,
  boyShirt: 0x3b82f6,
  girlShirt: 0xec4899,
  boyHair: 0x2c1810,
  girlHair: 0x3b1f14,
  eye: 0x1a1a1a,
};

export class LibraryScene extends Phaser.Scene {
  private locations: LocationData[] = [];
  private avatar: AvatarData | null = null;
  private onEnterLocation: ((id: string) => void) | null = null;

  private player!: Phaser.GameObjects.Container;
  private playerSprite!: Phaser.GameObjects.Image;
  private playerShadow!: Phaser.GameObjects.Ellipse;

  private books: Map<string, Phaser.GameObjects.Container> = new Map();
  private bookGlows: Map<string, Phaser.GameObjects.Ellipse> = new Map();

  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<string, Phaser.Input.Keyboard.Key>;
  private nearId: string | null = null;
  private elapsed = 0;
  private worldWidth = 0;
  private floorY = 0;
  private shelfY = 0;

  constructor() { super('LibraryScene'); }

  init(data: any) {
    this.locations = data.locations || [];
    this.avatar = data.avatar || null;
    this.onEnterLocation = data.onEnterLocation || null;
    this.books.clear();
    this.bookGlows.clear();
    this.nearId = null;
  }

  create() {
    const { width, height } = this.scale;
    const spacing = 160;
    this.worldWidth = Math.max(width, this.locations.length * spacing + 400);
    this.floorY = height * 0.62;
    this.shelfY = this.floorY - 90;

    // Textures first
    this.buildPlayerTexture('player-boy', P.boyShirt, P.boyHair, false);
    this.buildPlayerTexture('player-girl', P.girlShirt, P.girlHair, true);
    this.buildLanternTexture();
    this.buildPlantTexture();

    // Layers
    this.buildWall();
    this.buildDistantShelf();
    this.buildMainShelf();
    this.buildFloor();
    this.buildLights();
    this.buildBooks(spacing);
    this.buildPlayer();

    // Camera
    this.cameras.main.setBounds(0, 0, this.worldWidth, height);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);
    this.cameras.main.setBackgroundColor(P.wallDark);
    this.cameras.main.fadeIn(500);

    // Input
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = {
      up: this.input.keyboard!.addKey('W'),
      down: this.input.keyboard!.addKey('S'),
      left: this.input.keyboard!.addKey('A'),
      right: this.input.keyboard!.addKey('D'),
    };
    this.input.keyboard!.on('keydown-SPACE', () => {
      if (this.nearId) this.onEnterLocation?.(this.nearId);
    });
  }

  // ───────────── TEXTURES ─────────────
  private buildPlayerTexture(key: string, shirt: number, hair: number, isGirl: boolean) {
    const W = 32, H = 48;
    const g = this.add.graphics().setVisible(false);

    // Legs
    g.fillStyle(0x1f2937, 1);
    g.fillRect(11, 30, 4, 12);
    g.fillRect(17, 30, 4, 12);

    // Boots
    g.fillStyle(0x4a3423, 1);
    g.fillRect(10, 40, 5, 4);
    g.fillRect(17, 40, 5, 4);

    // Torso
    g.fillStyle(shirt, 1);
    g.fillRect(9, 18, 14, 14);
    g.fillStyle(0x000000, 0.12);
    g.fillRect(9, 18, 3, 14);

    // Arms
    g.fillStyle(P.skin, 1);
    g.fillRect(6, 20, 3, 10);
    g.fillRect(23, 20, 3, 10);

    // Neck
    g.fillRect(14, 14, 4, 4);

    // Head
    g.fillStyle(P.skin, 1);
    g.fillCircle(16, 11, 7);
    g.fillStyle(P.skinShade, 0.35);
    g.fillCircle(18, 12, 5);

    // Hair
    g.fillStyle(hair, 1);
    if (isGirl) {
      g.fillEllipse(16, 7, 16, 10);
      g.fillRect(9, 7, 3, 14);
      g.fillRect(20, 7, 3, 14);
    } else {
      g.fillEllipse(16, 6, 14, 8);
    }

    // Eyes
    g.fillStyle(P.eye, 1);
    g.fillCircle(13, 11, 1.2);
    g.fillCircle(19, 11, 1.2);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(12.5, 10.5, 0.5);
    g.fillCircle(18.5, 10.5, 0.5);

    // Mouth
    g.lineStyle(1, P.eye, 0.7);
    g.beginPath();
    g.arc(16, 14, 2, 0, Math.PI);
    g.strokePath();

    // Cheeks
    g.fillStyle(0xff9aa2, 0.3);
    g.fillCircle(11, 13, 1.5);
    g.fillCircle(21, 13, 1.5);

    g.generateTexture(key, W, H);
    g.destroy();
  }

  private buildBookTexture(key: string, base: number) {
    const W = 56, H = 80;
    const g = this.add.graphics().setVisible(false);

    // Cover
    g.fillStyle(base, 1);
    g.fillRect(0, 0, W, H);

    // Spine shading
    g.fillStyle(0x000000, 0.28);
    g.fillRect(0, 0, 7, H);

    // Highlight
    g.fillStyle(0xffffff, 0.18);
    g.fillRect(W - 4, 0, 4, H);

    // Outer gold border
    g.lineStyle(2, P.gold, 1);
    g.strokeRect(10, 6, W - 20, H - 12);

    // Gold caps top & bottom
    g.fillStyle(P.gold, 1);
    g.fillRect(10, 4, W - 20, 2);
    g.fillRect(10, H - 6, W - 20, 2);

    // Inner frame
    g.lineStyle(1, P.gold, 0.65);
    g.strokeRect(15, 11, W - 30, H - 22);

    // Emblem
    g.fillStyle(P.gold, 1);
    g.fillCircle(W/2, H/2 - 8, 15);
    g.fillStyle(base, 1);
    g.fillCircle(W/2, H/2 - 8, 11);
    g.fillStyle(P.gold, 1);
    g.fillTriangle(W/2, H/2 - 18, W/2 - 6, H/2 - 8, W/2 + 6, H/2 - 8);
    g.fillTriangle(W/2, H/2 + 2, W/2 - 6, H/2 - 8, W/2 + 6, H/2 - 8);

    // Title bars
    g.fillStyle(0xffffff, 0.75);
    g.fillRect(18, H - 30, W - 36, 2);
    g.fillRect(22, H - 24, W - 44, 2);
    g.fillRect(24, H - 18, W - 48, 2);

    g.generateTexture(key, W, H);
    g.destroy();
  }

  private buildLanternTexture() {
    const W = 32, H = 48;
    const g = this.add.graphics().setVisible(false);

    // Chain
    g.fillStyle(0x2a1a0a, 1);
    g.fillRect(W/2 - 1, 0, 2, 12);

    // Cone shade
    g.fillStyle(0xc9a04a, 1);
    g.fillTriangle(W/2, 12, 4, 28, W - 4, 28);

    // Glow halo
    g.fillStyle(P.lantern, 0.25);
    g.fillCircle(W/2, 34, 13);

    // Bulb
    g.fillStyle(P.lantern, 1);
    g.fillCircle(W/2, 34, 6);

    g.generateTexture('lantern', W, H);
    g.destroy();
  }

  private buildPlantTexture() {
    const W = 48, H = 40;
    const g = this.add.graphics().setVisible(false);

    // Pot
    g.fillStyle(0xa0522d, 1);
    g.fillRect(12, 20, 24, 18);
    g.fillStyle(0x8b4513, 1);
    g.fillRect(10, 18, 28, 4);

    // Leaves
    g.fillStyle(0x2d5016, 1);
    g.fillCircle(24, 12, 8);
    g.fillCircle(18, 8, 6);
    g.fillCircle(30, 8, 6);
    g.fillCircle(24, 4, 5);

    g.generateTexture('plant', W, H);
    g.destroy();
  }

  // ───────────── ENVIRONMENT ─────────────
  private buildWall() {
    this.add.rectangle(0, 0, this.worldWidth, this.scale.height, P.wallMid)
      .setOrigin(0).setDepth(-100);

    const g = this.add.graphics().setDepth(-99);
    g.lineStyle(1, P.wallDark, 0.35);
    for (let x = 0; x < this.worldWidth; x += 44) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, this.floorY);
      g.strokePath();
    }
  }

  private buildDistantShelf() {
    const g = this.add.graphics().setDepth(-95);
    g.fillStyle(P.wallDark, 0.65);
    g.fillRect(0, 40, this.worldWidth, 190);

    // Fake books
    const colors = [0x7c3a0f, 0x5c2e0f, 0x8b4513, 0x3d2418, 0x6b3a1a, 0x4a2c1a];
    for (let i = 0; i < this.worldWidth / 8; i++) {
      const x = i * 8 + (i % 3) * 1.5;
      const h = 32 + ((i * 13) % 40);
      g.fillStyle(colors[i % colors.length], 0.85);
      g.fillRect(x, 230 - h, 6, h);
    }

    // Ledge
    g.fillStyle(P.shelf, 1);
    g.fillRect(0, 230, this.worldWidth, 8);
    g.fillStyle(P.shelfTop, 1);
    g.fillRect(0, 230, this.worldWidth, 3);
  }

  private buildMainShelf() {
    const g = this.add.graphics().setDepth(20);
    g.fillStyle(P.shelf, 1);
    g.fillRect(0, this.shelfY, this.worldWidth, 18);
    g.fillStyle(P.shelfTop, 1);
    g.fillRect(0, this.shelfY, this.worldWidth, 4);
    g.fillStyle(0x2a1810, 0.55);
    g.fillRect(0, this.shelfY + 18, this.worldWidth, 4);
    g.fillStyle(P.shelfEdge, 1);
    g.fillRect(0, this.shelfY + 16, this.worldWidth, 2);
  }

  private buildFloor() {
    const g = this.add.graphics().setDepth(10);
    g.fillStyle(P.floor, 1);
    g.fillRect(0, this.floorY, this.worldWidth, this.scale.height - this.floorY);
    g.fillStyle(P.floorLight, 1);
    g.fillRect(0, this.floorY, this.worldWidth, 3);

    // Rug
    g.fillStyle(P.rug, 1);
    g.fillRect(0, this.floorY + 20, this.worldWidth, this.scale.height - this.floorY - 40);
    g.fillStyle(P.rugTrim, 1);
    g.fillRect(0, this.floorY + 20, this.worldWidth, 2);
    g.fillRect(0, this.scale.height - 20, this.worldWidth, 2);
  }

  private buildLights() {
    for (let x = 80; x < this.worldWidth; x += 180) {
      const l = this.add.image(x, 30, 'lantern').setDepth(30);
      this.tweens.add({
        targets: l,
        alpha: { from: 0.9, to: 1 },
        duration: 700 + Math.random() * 500,
        yoyo: true,
        repeat: -1,
      });
    }
    for (let x = 240; x < this.worldWidth; x += 400) {
      this.add.image(x, this.floorY + 60, 'plant').setDepth(40);
    }
  }

  private buildBooks(spacing: number) {
    const startX = 160;

    this.locations.forEach((loc, i) => {
      const x = startX + i * spacing;
      const colorHex = loc.accent_color
        ? parseInt(loc.accent_color.replace('#', ''), 16)
        : 0x3b82f6;

      const texKey = `book-${loc.id}`;
      this.buildBookTexture(texKey, colorHex);

      // Glow under shelf
      const glow = this.add.ellipse(x, this.shelfY + 8, 100, 22, colorHex, 0)
        .setDepth(19);
      this.bookGlows.set(loc.id, glow);

      // Book container
      const container = this.add.container(x, this.shelfY).setDepth(50 + i);
      const book = this.add.image(0, -42, texKey);

      const titleEn = this.add.text(0, 6, (loc.subject_name_en || loc.title_en || '').toUpperCase(), {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '12px',
        color: '#ffe9a8',
        fontStyle: 'bold',
      }).setOrigin(0.5);

      const titleAr = this.add.text(0, 22, loc.subject_name_ar || loc.title_ar || '', {
        fontFamily: 'Georgia, "Times New Roman", serif',
        fontSize: '12px',
        color: '#c9a04a',
      }).setOrigin(0.5);

      container.add([book, titleEn, titleAr]);

      // Interaction
      container.setSize(56, 110);
      container.setInteractive(new Phaser.Geom.Rectangle(-28, -95, 56, 130), Phaser.Geom.Rectangle.Contains);

      container.on('pointerover', () => {
        this.tweens.add({ targets: container, y: this.shelfY - 8, duration: 180 });
        document.body.style.cursor = 'pointer';
      });
      container.on('pointerout', () => {
        this.tweens.add({ targets: container, y: this.shelfY, duration: 180 });
        document.body.style.cursor = 'default';
      });
      container.on('pointerdown', () => this.onEnterLocation?.(loc.id));

      // Idle float
      this.tweens.add({
        targets: book,
        y: -46,
        duration: 2200 + i * 90,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.inOut',
      });

      this.books.set(loc.id, container);
    });
  }

  private buildPlayer() {
    const startX = 160;
    this.playerShadow = this.add.ellipse(startX, this.floorY + 62, 30, 10, 0x000000, 0.4).setDepth(60);

    const key = this.avatar?.base_code === 'girl' ? 'player-girl' : 'player-boy';
    this.playerSprite = this.add.image(0, 0, key);
    this.player = this.add.container(startX, this.floorY + 42, [this.playerSprite]).setDepth(70);
  }

  // ───────────── UPDATE ─────────────
  update(_t: number, delta: number) {
    this.elapsed += delta / 1000;

    const speed = 3.4;
    const kx = (this.cursors.left.isDown || this.wasd.left.isDown ? -1 : 0)
             + (this.cursors.right.isDown || this.wasd.right.isDown ? 1 : 0);
    const ky = (this.cursors.up.isDown || this.wasd.up.isDown ? -1 : 0)
             + (this.cursors.down.isDown || this.wasd.down.isDown ? 1 : 0);
    const moving = kx !== 0 || ky !== 0;

    if (moving) {
      this.player.x += kx * speed;
      this.player.y += ky * speed;
      if (kx !== 0) this.playerSprite.setFlipX(kx < 0);
    }

    this.player.x = Phaser.Math.Clamp(this.player.x, 40, this.worldWidth - 40);
    this.player.y = Phaser.Math.Clamp(this.player.y, this.floorY + 20, this.scale.height - 30);

    this.playerShadow.x = this.player.x;
    this.playerShadow.y = this.player.y + 22;

    this.playerSprite.y = moving
      ? Math.sin(this.elapsed * 14) * 2
      : Math.sin(this.elapsed * 3) * 0.5;

    // Proximity
    let closest: string | null = null;
    let closestDist = 130;
    this.books.forEach((c, id) => {
      const d = Math.abs(c.x - this.player.x);
      if (d < closestDist) { closestDist = d; closest = id; }
    });

    if (closest !== this.nearId) {
      if (this.nearId) {
        const old = this.bookGlows.get(this.nearId);
        if (old) { this.tweens.killTweensOf(old); this.tweens.add({ targets: old, alpha: 0, duration: 200 }); }
      }
      this.nearId = closest;
      if (closest) {
        const ng = this.bookGlows.get(closest);
        if (ng) {
          ng.setAlpha(0);
          this.tweens.add({
            targets: ng, alpha: 0.55,
            duration: 300, yoyo: true, repeat: -1, ease: 'Sine.inOut',
          });
        }
      }
    }
  }
}

export default LibraryScene;
