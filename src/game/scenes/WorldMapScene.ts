import Phaser from 'phaser';

export type LocationData = {
  id: string;
  code: string;
  title_en: string;
  title_ar?: string;
  thumbnail_url?: string;
  unlock_order: number;
};

export type AvatarData = {
  base_code: 'boy' | 'girl';
  sprite_url?: string;
  equipped_hair_id?: string | null;
  equipped_top_id?: string | null;
};

// ─────────────────────────────────────────────────────────────
//  Color palette — Mesopotamian / Iraqi theme
// ─────────────────────────────────────────────────────────────
const P = {
  skyTop:     0x7fb8d8,
  skyMid:     0xa8d0e0,
  skyLow:     0xf0d5a8,
  skyBot:     0xf7e0b8,
  sun:        0xffe9a8,
  sunCore:    0xffd166,
  cloud:      0xffffff,
  mtnFar:     0x9d8f7f,
  mtnNear:    0x7a6b5c,
  duneFar:    0xe8cfa8,
  duneMid:    0xd6b088,
  duneNear:   0xc49a6a,
  sand:       0xb8895c,
  sandDark:   0x8f6845,
  path:       0xf0d9a8,
  pathEdge:   0xc4a878,
  gold:       0xe4b855,
  goldDark:   0x9b7522,
  clay:       0xd9a878,
  clayDark:   0x9b6b40,
  dome:       0xc9a04a,
  domeDark:   0x7a5f1c,
  accent:     0x10b981,
  locked:     0x94a3b8,
  lockedDark: 0x4b5563,
  palm:       0x2d5016,
  palmTrunk:  0x6b4423,
  boyShirt:   0x3b82f6,
  girlShirt:  0xec4899,
  boyHair:    0x2c1810,
  girlHair:   0x3b1f14,
  skin:       0xf0c89c,
  skinShade:  0xc9a173,
  eye:        0x1a1a1a,
  shadow:     0x000000,
};

// ─────────────────────────────────────────────────────────────
//  WorldMapScene — atmospheric top-down adventure map
// ─────────────────────────────────────────────────────────────
export class WorldMapScene extends Phaser.Scene {
  // Data
  private locations: LocationData[] = [];
  private avatar: AvatarData | null = null;
  private onEnterLocation: ((id: string) => void) | null = null;

  // World
  private worldWidth = 0;
  private worldHeight = 0;
  private groundY = 0;

  // Entities
  private player!: Phaser.GameObjects.Container;
  private playerBody!: Phaser.GameObjects.Graphics;
  private playerShadow!: Phaser.GameObjects.Ellipse;
  private locationSprites: Map<string, Phaser.GameObjects.Container> = new Map();
  private locationGlows: Map<string, Phaser.GameObjects.Ellipse> = new Map();

  // Controls
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private wasd!: Record<string, Phaser.Input.Keyboard.Key>;
  private isTouch = false;
  private touchDir = { x: 0, y: 0 };
  private dpadButtons: { [k: string]: Phaser.GameObjects.Container } = {};
  private walkTarget: { x: number; y: number } | null = null;
  private enterButton: Phaser.GameObjects.Container | null = null;
  private nearLocationId: string | null = null;

  // Ambient
  private clouds: Phaser.GameObjects.Container[] = [];
  private particles: { obj: Phaser.GameObjects.Arc; vx: number; vy: number; life: number }[] = [];

  // State
  private elapsed = 0;

  constructor() {
    super('WorldMapScene');
  }

  init(data: { locations?: LocationData[]; avatar?: AvatarData; onEnterLocation?: (id: string) => void }) {
    this.locations = data.locations || [];
    this.avatar = data.avatar || null;
    this.onEnterLocation = data.onEnterLocation || null;
    this.locationSprites.clear();
    this.locationGlows.clear();
    this.clouds = [];
    this.particles = [];
    this.nearLocationId = null;
  }

  create() {
    const { width, height } = this.scale;

    // World is wider than the screen — scrolls horizontally
    this.worldWidth = Math.max(width, this.locations.length * 420 + 400);
    this.worldHeight = height;
    this.groundY = height * 0.52;

    // ── Layer 1: Sky gradient ──
    this.createSky();

    // ── Layer 2: Sun ──
    this.createSun(width * 0.82, height * 0.14);

    // ── Layer 3: Distant mountains ──
    this.createMountains();

    // ── Layer 4: Sand dunes (2 layers) ──
    this.createDunes();

    // ── Layer 5: Ground ──
    this.createGround();

    // ── Layer 6: Path connecting locations ──
    this.createPath();

    // ── Layer 7: Palm trees + rocks scattered ──
    this.createScenery();

    // ── Layer 8: Locations ──
    this.createLocations();

    // ── Layer 9: Player ──
    this.createPlayer();

    // ── Layer 10: Clouds (foreground) ──
    this.createClouds();

    // ── Layer 11: UI (compass, tips) ──
    this.createUI();

    // ── Camera ──
    this.cameras.main.setBounds(0, 0, this.worldWidth, this.worldHeight);
    this.cameras.main.startFollow(this.player, true, 0.08, 0.08);

    // ── Input ──
    this.setupInput();

    // ── Intro camera pan ──
    this.cameras.main.fadeIn(600, 0, 0, 0);
  }

  // ═════════════════════════════════════════════════════════════
  //  BACKGROUND LAYERS
  // ═════════════════════════════════════════════════════════════
  private createSky() {
    const g = this.add.graphics();
    const h = this.groundY;
    // Three-band gradient
    g.fillStyle(P.skyTop, 1).fillRect(0, 0, this.worldWidth, h * 0.4);
    g.fillStyle(P.skyMid, 1).fillRect(0, h * 0.4, this.worldWidth, h * 0.35);
    g.fillStyle(P.skyLow, 1).fillRect(0, h * 0.75, this.worldWidth, h * 0.25);
    g.setDepth(-100);
  }

  private createSun(x: number, y: number) {
    const sun = this.add.container(x, y).setDepth(-95);
    const outer = this.add.circle(0, 0, 70, P.sun, 0.35);
    const mid = this.add.circle(0, 0, 48, P.sun, 0.6);
    const core = this.add.circle(0, 0, 32, P.sunCore, 1);
    sun.add([outer, mid, core]);
    // Slow pulse
    this.tweens.add({
      targets: [outer],
      scale: { from: 0.95, to: 1.1 },
      duration: 4000,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    });
  }

  private createMountains() {
    const g = this.add.graphics().setDepth(-90);
    const baseY = this.groundY - 8;
    const w = this.worldWidth;

    // Far ridge
    g.fillStyle(P.mtnFar, 0.7);
    g.beginPath();
    g.moveTo(0, baseY);
    let x = 0;
    while (x < w) {
      const peakH = 40 + Math.sin(x * 0.008) * 30 + Math.random() * 20;
      g.lineTo(x + 60, baseY - peakH);
      g.lineTo(x + 120, baseY);
      x += 120;
    }
    g.lineTo(w, baseY + 40);
    g.lineTo(0, baseY + 40);
    g.closePath();
    g.fillPath();

    // Near ridge
    g.fillStyle(P.mtnNear, 0.85);
    g.beginPath();
    g.moveTo(0, baseY + 15);
    x = 0;
    while (x < w) {
      const peakH = 25 + Math.sin(x * 0.011 + 3) * 25;
      g.lineTo(x + 90, baseY - peakH + 10);
      g.lineTo(x + 180, baseY + 15);
      x += 180;
    }
    g.lineTo(w, baseY + 60);
    g.lineTo(0, baseY + 60);
    g.closePath();
    g.fillPath();
  }

  private createDunes() {
    // Layer 1 (behind)
    const g1 = this.add.graphics().setDepth(-80);
    g1.fillStyle(P.duneFar, 1);
    g1.beginPath();
    g1.moveTo(0, this.groundY);
    for (let x = 0; x <= this.worldWidth; x += 20) {
      const y = this.groundY - 20 - Math.sin(x * 0.005) * 12 - Math.sin(x * 0.013) * 6;
      g1.lineTo(x, y);
    }
    g1.lineTo(this.worldWidth, this.groundY + 20);
    g1.lineTo(0, this.groundY + 20);
    g1.closePath();
    g1.fillPath();

    // Layer 2 (nearer, on top of ground)
    const g2 = this.add.graphics().setDepth(-70);
    g2.fillStyle(P.duneMid, 1);
    g2.beginPath();
    g2.moveTo(0, this.groundY + 40);
    for (let x = 0; x <= this.worldWidth; x += 20) {
      const y = this.groundY + 30 - Math.sin(x * 0.004 + 1) * 15;
      g2.lineTo(x, y);
    }
    g2.lineTo(this.worldWidth, this.groundY + 60);
    g2.lineTo(0, this.groundY + 60);
    g2.closePath();
    g2.fillPath();
  }

  private createGround() {
    const g = this.add.graphics().setDepth(-60);
    // Main sand
    g.fillStyle(P.sand, 1).fillRect(0, this.groundY, this.worldWidth, this.worldHeight - this.groundY);
    // Darker under-shadow band
    g.fillStyle(P.sandDark, 0.25).fillRect(0, this.groundY + 40, this.worldWidth, 30);
    // Scattered pebble dots for texture
    g.fillStyle(P.sandDark, 0.35);
    for (let i = 0; i < this.worldWidth; i += 14) {
      for (let j = this.groundY + 20; j < this.worldHeight; j += 22) {
        const rx = i + ((j * 7) % 11);
        const ry = j + ((i * 13) % 9);
        if ((i + j) % 5 === 0) {
          g.fillCircle(rx, ry, 1.3);
        }
      }
    }
  }

  private createPath() {
    if (this.locations.length < 2) return;
    const g = this.add.graphics().setDepth(-50);
    const pts = this.locations.map((_, i) => this.locationScreenPos(i));

    // Outer edge (slightly larger)
    g.lineStyle(56, P.pathEdge, 0.4);
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y + 60);
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const cur = pts[i];
      const midX = (prev.x + cur.x) / 2;
      const midY = Math.max(prev.y, cur.y) + 70;
      g.lineTo(midX, midY);
      g.lineTo(cur.x, cur.y + 60);
    }
    g.strokePath();

    // Inner fill
    g.lineStyle(44, P.path, 1);
    g.beginPath();
    g.moveTo(pts[0].x, pts[0].y + 60);
    for (let i = 1; i < pts.length; i++) {
      const prev = pts[i - 1];
      const cur = pts[i];
      const midX = (prev.x + cur.x) / 2;
      const midY = Math.max(prev.y, cur.y) + 70;
      g.lineTo(midX, midY);
      g.lineTo(cur.x, cur.y + 60);
    }
    g.strokePath();
  }

  private locationScreenPos(index: number): { x: number; y: number } {
    const spacing = 420;
    const startX = 260;
    const baseY = this.groundY + 120;
    const offsetY = (index % 2 === 0) ? 0 : -55;
    return { x: startX + index * spacing, y: baseY + offsetY };
  }

  private createScenery() {
    // Palm trees + rocks between locations
    const numScenery = Math.floor(this.worldWidth / 180);
    for (let i = 0; i < numScenery; i++) {
      const x = 100 + Math.random() * (this.worldWidth - 200);
      const y = this.groundY + 80 + Math.random() * (this.worldHeight - this.groundY - 160);

      // Skip if too close to a location
      const locs = this.locations.map((_, j) => this.locationScreenPos(j));
      const tooClose = locs.some(p => Math.abs(p.x - x) < 200 && Math.abs(p.y - y) < 150);
      if (tooClose) continue;

      if (Math.random() < 0.5) {
        this.drawPalm(x, y);
      } else {
        this.drawRock(x, y);
      }
    }
  }

  private drawPalm(x: number, y: number) {
    const c = this.add.container(x, y).setDepth(y);
    // Shadow
    c.add(this.add.ellipse(0, 4, 40, 12, P.shadow, 0.2));
    // Trunk
    const g = this.add.graphics();
    g.fillStyle(P.palmTrunk, 1);
    g.beginPath();
    g.moveTo(-4, 0);
    g.lineTo(-2, -60);
    g.lineTo(2, -60);
    g.lineTo(4, 0);
    g.closePath();
    g.fillPath();
    c.add(g);
    // Fronds
    const frond = this.add.graphics();
    frond.fillStyle(P.palm, 1);
    for (let a = -70; a <= 70; a += 28) {
      const rad = (a - 90) * (Math.PI / 180);
      frond.beginPath();
      frond.moveTo(0, -60);
      frond.lineTo(Math.cos(rad) * 34, -60 + Math.sin(rad) * 24);
      frond.lineTo(Math.cos(rad) * 30, -60 + Math.sin(rad) * 28);
      frond.closePath();
      frond.fillPath();
    }
    c.add(frond);
    // Gentle sway
    this.tweens.add({
      targets: c,
      angle: { from: -1.5, to: 1.5 },
      duration: 3500 + Math.random() * 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    });
  }

  private drawRock(x: number, y: number) {
    const c = this.add.container(x, y).setDepth(y);
    c.add(this.add.ellipse(0, 2, 30, 8, P.shadow, 0.25));
    const g = this.add.graphics();
    g.fillStyle(P.sandDark, 1);
    g.beginPath();
    g.moveTo(-14, 0);
    g.lineTo(-8, -12);
    g.lineTo(0, -16);
    g.lineTo(10, -10);
    g.lineTo(14, 0);
    g.closePath();
    g.fillPath();
    g.fillStyle(0x000000, 0.15);
    g.fillRect(-14, -3, 28, 3);
    c.add(g);
  }

  // ═════════════════════════════════════════════════════════════
  //  LOCATIONS — iconic Iraqi landmarks drawn as vectors
  // ═════════════════════════════════════════════════════════════
  private createLocations() {
    this.locations.forEach((loc, i) => {
      const pos = this.locationScreenPos(i);
      const container = this.add.container(pos.x, pos.y).setDepth(pos.y);

      // Drop shadow
      const shadow = this.add.ellipse(0, 8, 90, 26, P.shadow, 0.25);
      container.add(shadow);

      // Glow ring (shows when near)
      const glow = this.add.ellipse(0, 0, 130, 60, P.accent, 0).setDepth(-1);
      container.add(glow);
      this.locationGlows.set(loc.id, glow);

      // Landmark
      switch (loc.code) {
        case 'baghdad': this.drawBaghdad(container); break;
        case 'babylon': this.drawBabylon(container); break;
        case 'ur':      this.drawUr(container); break;
        default:        this.drawGenericLandmark(container, i); break;
      }

      // Unlock badge (star for unlocked)
      if (i === 0) {
        const badge = this.add.container(0, -80);
        const star = this.add.text(0, 0, '⭐', { fontSize: '24px' }).setOrigin(0.5);
        badge.add(star);
        container.add(badge);
        this.tweens.add({
          targets: star,
          y: -6,
          duration: 1200,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.inOut',
        });
      }

      // Nameplate
      const plateBg = this.add.rectangle(0, 44, Math.max(140, loc.title_en.length * 14 + 20), 32, 0x000000, 0.65);
      plateBg.setStrokeStyle(2, P.gold, 0.9);
      const nameEn = this.add.text(0, 40, loc.title_en, {
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: '16px',
        color: '#fdf6e3',
        fontStyle: 'bold',
      }).setOrigin(0.5);
      container.add([plateBg, nameEn]);
      if (loc.title_ar) {
        const nameAr = this.add.text(0, 58, loc.title_ar, {
          fontFamily: 'Inter, system-ui, sans-serif',
          fontSize: '12px',
          color: '#c9a04a',
        }).setOrigin(0.5);
        container.add(nameAr);
      }

      // Click handling
      container.setSize(140, 140);
      container.setInteractive(
        new Phaser.Geom.Circle(0, 0, 70),
        Phaser.Geom.Circle.Contains
      );
      container.on('pointerdown', () => this.onEnterLocation?.(loc.id));
      container.on('pointerover', () => this.cameras.main.setCursor?.('pointer'));
      container.on('pointerout', () => this.cameras.main.setCursor?.('default'));

      this.locationSprites.set(loc.id, container);
    });
  }

  // Baghdad — mosque with dome + minarets
  private drawBaghdad(c: Phaser.GameObjects.Container) {
    const g = this.add.graphics();
    // Base building
    g.fillStyle(P.clay, 1);
    g.fillRect(-40, -20, 80, 40);
    g.fillStyle(P.clayDark, 1);
    g.fillRect(-40, 15, 80, 5);
    // Dome
    g.fillStyle(P.dome, 1);
    g.fillEllipse(0, -30, 60, 50);
    // Dome highlight
    g.fillStyle(0xffffff, 0.15);
    g.fillEllipse(-10, -38, 26, 18);
    // Dome base ring
    g.fillStyle(P.domeDark, 1);
    g.fillRect(-30, -22, 60, 4);
    // Crescent on top
    g.fillStyle(P.gold, 1);
    g.fillCircle(0, -58, 6);
    g.fillStyle(P.skyTop, 1);
    g.fillCircle(3, -60, 5);
    c.add(g);

    // Two minarets
    for (const sx of [-55, 55]) {
      const min = this.add.graphics();
      min.fillStyle(P.clay, 1);
      min.fillRect(sx - 6, -60, 12, 80);
      min.fillStyle(P.clayDark, 1);
      min.fillRect(sx - 6, 15, 12, 5);
      // Balcony
      min.fillStyle(P.dome, 1);
      min.fillRect(sx - 8, -30, 16, 4);
      // Pointed top
      min.fillStyle(P.dome, 1);
      min.beginPath();
      min.moveTo(sx - 6, -60);
      min.lineTo(sx, -78);
      min.lineTo(sx + 6, -60);
      min.closePath();
      min.fillPath();
      c.add(min);
    }
  }

  // Babylon — Ishtar gate (blue) + ziggurat
  private drawBabylon(c: Phaser.GameObjects.Container) {
    const g = this.add.graphics();
    // Ziggurat tiers
    const tiers = [
      { y: 20, w: 90, h: 18, color: P.clayDark },
      { y: 2,  w: 70, h: 18, color: P.clay },
      { y: -16, w: 50, h: 18, color: P.clayDark },
      { y: -34, w: 30, h: 18, color: P.clay },
    ];
    for (const t of tiers) {
      g.fillStyle(t.color, 1);
      g.fillRect(-t.w / 2, t.y - t.h, t.w, t.h);
      g.fillStyle(0x000000, 0.15);
      g.fillRect(-t.w / 2, t.y - 3, t.w, 3);
    }
    // Blue gate in front
    g.fillStyle(0x3a7ac8, 1);
    g.fillRect(-24, -20, 48, 40);
    g.fillStyle(0x2a5a9c, 1);
    g.fillRect(-24, 15, 48, 5);
    // Arch
    g.fillStyle(P.gold, 1);
    g.fillRect(-16, -6, 32, 26);
    g.fillStyle(0x1a2a4a, 1);
    g.fillEllipse(0, 20, 24, 16);
    // Gold trim
    g.fillStyle(P.gold, 1);
    g.fillRect(-24, -22, 48, 3);
    // Top decoration
    g.fillStyle(P.goldDark, 1);
    g.fillCircle(-14, -40, 4);
    g.fillCircle(0, -40, 4);
    g.fillCircle(14, -40, 4);
    c.add(g);
  }

  // Ur — stepped ziggurat
  private drawUr(c: Phaser.GameObjects.Container) {
    const g = this.add.graphics();
    const tiers = [
      { y: 25, w: 100, h: 20, color: P.clayDark },
      { y: 5,  w: 80,  h: 20, color: P.clay },
      { y: -15, w: 60, h: 20, color: P.clayDark },
      { y: -35, w: 40, h: 20, color: P.clay },
    ];
    for (const t of tiers) {
      g.fillStyle(t.color, 1);
      g.fillRect(-t.w / 2, t.y - t.h, t.w, t.h);
      g.fillStyle(0x000000, 0.18);
      g.fillRect(-t.w / 2, t.y - 4, t.w, 4);
      // Brick texture (horizontal lines)
      g.lineStyle(1, 0x000000, 0.1);
      for (let ly = t.y - t.h + 4; ly < t.y - 2; ly += 5) {
        g.beginPath();
        g.moveTo(-t.w / 2 + 2, ly);
        g.lineTo(t.w / 2 - 2, ly);
        g.strokePath();
      }
    }
    // Stairway
    g.fillStyle(P.sandDark, 1);
    g.beginPath();
    g.moveTo(-12, 45);
    g.lineTo(-4, -55);
    g.lineTo(4, -55);
    g.lineTo(12, 45);
    g.closePath();
    g.fillPath();
    // Top shrine
    g.fillStyle(P.dome, 1);
    g.fillRect(-12, -55, 24, 12);
    g.fillStyle(P.gold, 1);
    g.fillCircle(0, -60, 4);
    c.add(g);
  }

  private drawGenericLandmark(c: Phaser.GameObjects.Container, i: number) {
    const hue = (i * 60) % 360;
    const col = Phaser.Display.Color.HSVToRGB(hue / 360, 0.5, 0.9).color;
    const g = this.add.graphics();
    g.fillStyle(col, 1);
    g.fillRect(-40, -40, 80, 60);
    g.fillStyle(0x000000, 0.2);
    g.fillRect(-40, 15, 80, 5);
    c.add(g);
  }

  // ═════════════════════════════════════════════════════════════
  //  PLAYER — detailed character
  // ═════════════════════════════════════════════════════════════
  private createPlayer() {
    const startPos = this.locations.length
      ? this.locationScreenPos(0)
      : { x: 200, y: this.groundY + 120 };

    // Shadow (independent so it can animate separately)
    this.playerShadow = this.add.ellipse(startPos.x - 80, startPos.y + 12, 40, 14, P.shadow, 0.35)
      .setDepth(startPos.y - 5);

    this.player = this.add.container(startPos.x - 80, startPos.y).setDepth(startPos.y);

    this.playerBody = this.add.graphics();
    this.player.add(this.playerBody);
    this.drawPlayerCharacter();

    // Name badge
    const badge = this.add.container(0, -78);
    const bg = this.add.rectangle(0, 0, 76, 22, 0x000000, 0.7);
    bg.setStrokeStyle(1.5, P.gold, 0.8);
    const name = this.add.text(0, 0, 'You', {
      fontFamily: 'Inter, system-ui, sans-serif',
      fontSize: '11px',
      color: '#ffe9a8',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    badge.add([bg, name]);
    this.player.add(badge);

    // Draw base once
    this.drawPlayerCharacter();
  }

  private drawPlayerCharacter() {
    const g = this.playerBody;
    g.clear();

    const isGirl = this.avatar?.base_code === 'girl';
    const shirt = isGirl ? P.girlShirt : P.boyShirt;
    const hair = isGirl ? P.girlHair : P.boyHair;

    // ── Boots ──
    g.fillStyle(0x4a3423, 1);
    g.fillRoundedRect(-9, 22, 8, 10, 2);
    g.fillRoundedRect(1, 22, 8, 10, 2);

    // ── Legs ──
    g.fillStyle(0x2a3a5c, 1);
    g.fillRect(-8, 8, 7, 16);
    g.fillRect(1, 8, 7, 16);

    // ── Torso (with shading) ──
    g.fillStyle(shirt, 1);
    g.fillRoundedRect(-11, -14, 22, 26, 4);
    g.fillStyle(0x000000, 0.15);
    g.fillRoundedRect(-11, -14, 6, 26, 4);

    // ── Arms ──
    g.fillStyle(P.skin, 1);
    g.fillRoundedRect(-16, -10, 6, 18, 3);
    g.fillRoundedRect(10, -10, 6, 18, 3);
    g.fillStyle(P.skinShade, 0.4);
    g.fillRoundedRect(-16, 4, 6, 5, 3);
    g.fillRoundedRect(10, 4, 6, 5, 3);

    // ── Head ──
    g.fillStyle(P.skin, 1);
    g.fillCircle(0, -24, 12);
    g.fillStyle(P.skinShade, 0.35);
    g.fillCircle(3, -22, 10);

    // ── Hair ──
    g.fillStyle(hair, 1);
    if (isGirl) {
      // Girl: shoulder-length hair
      g.fillEllipse(0, -32, 26, 18);
      g.fillRoundedRect(-13, -28, 4, 20, 2);
      g.fillRoundedRect(9, -28, 4, 20, 2);
    } else {
      // Boy: short hair
      g.fillEllipse(0, -30, 24, 12);
    }

    // ── Eyes ──
    g.fillStyle(P.eye, 1);
    g.fillCircle(-4, -23, 1.5);
    g.fillCircle(4, -23, 1.5);
    // Eye highlights
    g.fillStyle(0xffffff, 1);
    g.fillCircle(-4.5, -23.5, 0.6);
    g.fillCircle(3.5, -23.5, 0.6);

    // ── Mouth ──
    g.lineStyle(1.2, P.eye, 0.6);
    g.beginPath();
    g.arc(0, -18, 3, 0, Math.PI);
    g.strokePath();

    // ── Cheeks ──
    g.fillStyle(0xff9aa2, 0.3);
    g.fillCircle(-7, -20, 2);
    g.fillCircle(7, -20, 2);
  }

  // ═════════════════════════════════════════════════════════════
  //  CLOUDS
  // ═════════════════════════════════════════════════════════════
  private createClouds() {
    for (let i = 0; i < 5; i++) {
      const x = Math.random() * this.worldWidth;
      const y = 40 + Math.random() * 120;
      const scale = 0.6 + Math.random() * 0.7;
      const c = this.add.container(x, y).setDepth(500).setScale(scale);
      const g = this.add.graphics();
      g.fillStyle(P.cloud, 0.85);
      g.fillCircle(0, 0, 22);
      g.fillCircle(20, -4, 26);
      g.fillCircle(46, 0, 20);
      g.fillCircle(24, 12, 20);
      c.add(g);
      this.clouds.push(c);
    }
  }

  // ═════════════════════════════════════════════════════════════
  //  UI
  // ═════════════════════════════════════════════════════════════
  private createUI() {
    const { width } = this.scale;
    // Compass rose (fixed to camera, bottom-right)
    const compass = this.add.container(width - 60, this.scale.height - 60).setScrollFactor(0).setDepth(1000);
    const rose = this.add.graphics();
    // Outer circle
    rose.lineStyle(2, P.gold, 0.9);
    rose.strokeCircle(0, 0, 32);
    rose.fillStyle(0x000000, 0.3);
    rose.fillCircle(0, 0, 32);
    // Cardinal points
    rose.fillStyle(P.gold, 1);
    rose.fillTriangle(0, -26, -6, 0, 6, 0);
    rose.fillStyle(0xfdf6e3, 0.9);
    rose.fillTriangle(0, 26, -6, 0, 6, 0);
    compass.add(rose);
    const n = this.add.text(0, -40, 'N', { fontSize: '11px', color: '#ffe9a8', fontStyle: 'bold' }).setOrigin(0.5);
    compass.add(n);

    // Title banner (top-center)
    const banner = this.add.container(width / 2, 32).setScrollFactor(0).setDepth(1000);
    const bg = this.add.rectangle(0, 0, 240, 40, 0x000000, 0.55);
    bg.setStrokeStyle(2, P.gold, 0.8);
    const title = this.add.text(0, 0, '🗺  ADVENTURE  🗺', {
      fontFamily: 'Inter, system-ui, sans-serif',
      fontSize: '16px',
      color: '#ffe9a8',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    banner.add([bg, title]);
  }

  // ═════════════════════════════════════════════════════════════
  //  INPUT
  // ═════════════════════════════════════════════════════════════
  private setupInput() {
    this.cursors = this.input.keyboard!.createCursorKeys();
    this.wasd = {
      up:    this.input.keyboard!.addKey('W'),
      down:  this.input.keyboard!.addKey('S'),
      left:  this.input.keyboard!.addKey('A'),
      right: this.input.keyboard!.addKey('D'),
    };

    this.isTouch = this.sys.game.device.input.touch &&
      window.matchMedia('(pointer: coarse)').matches;

    if (this.isTouch) {
      this.createDPad();
      this.createEnterButton();
      this.enableTapToWalk();
    }

    // If not touch, add keyboard space listener
    this.input.keyboard!.on('keydown-SPACE', () => {
      if (this.nearLocationId) this.onEnterLocation?.(this.nearLocationId);
    });
  }

  private createDPad() {
    const btnSize = 54;
    const alpha = 0.55;
    const bgColor = 0x0f172a;

    const makeBtn = (label: string, dx: number, dy: number, key: string) => {
      const c = this.add.container(0, 0).setScrollFactor(0).setDepth(2000);
      const circle = this.add.circle(0, 0, btnSize / 2, bgColor, alpha);
      circle.setStrokeStyle(2, 0xffffff, 0.5);
      const txt = this.add.text(0, 0, label, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '22px',
        color: '#ffffff',
      }).setOrigin(0.5);
      c.add([circle, txt]);
      c.setSize(btnSize, btnSize);
      c.setInteractive(new Phaser.Geom.Circle(0, 0, btnSize / 2), Phaser.Geom.Circle.Contains);
      c.on('pointerdown', () => { this.touchDir.x = dx; this.touchDir.y = dy; this.walkTarget = null; });
      c.on('pointerup',   () => { this.touchDir.x = 0;  this.touchDir.y = 0;  });
      c.on('pointerout',  () => { this.touchDir.x = 0;  this.touchDir.y = 0;  });
      this.dpadButtons[key] = c;
      return c;
    };

    const cx = 100;
    const cy = this.scale.height - 100;
    const r = btnSize + 6;
    makeBtn('▲', 0, -1, 'up').setPosition(cx, cy - r);
    makeBtn('▼', 0,  1, 'down').setPosition(cx, cy + r);
    makeBtn('◀', -1, 0, 'left').setPosition(cx - r, cy);
    makeBtn('▶',  1, 0, 'right').setPosition(cx + r, cy);
  }

  private createEnterButton() {
    const c = this.add.container(0, 0).setScrollFactor(0).setDepth(2000).setVisible(false);
    const circle = this.add.circle(0, 0, 42, P.accent, 0.95);
    circle.setStrokeStyle(3, 0xffffff, 0.9);
    const txt = this.add.text(0, 0, 'ENTER', {
      fontFamily: 'Inter, system-ui, sans-serif',
      fontSize: '13px',
      color: '#ffffff',
      fontStyle: 'bold',
    }).setOrigin(0.5);
    c.add([circle, txt]);
    c.setSize(84, 84);
    c.setInteractive(new Phaser.Geom.Circle(0, 0, 42), Phaser.Geom.Circle.Contains);
    c.on('pointerdown', () => {
      if (this.nearLocationId) this.onEnterLocation?.(this.nearLocationId);
    });
    this.enterButton = c;
    c.setPosition(this.scale.width - 80, this.scale.height - 100);
  }

  private enableTapToWalk() {
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const px = pointer.x, py = pointer.y;
      if (px < 220 && py > this.scale.height - 220) return;
      if (px > this.scale.width - 180 && py > this.scale.height - 180) return;
      const worldPoint = this.cameras.main.getWorldPoint(px, py);
      this.walkTarget = { x: worldPoint.x, y: worldPoint.y };
    });
  }

  // ═════════════════════════════════════════════════════════════
  //  UPDATE LOOP
  // ═════════════════════════════════════════════════════════════
  update(_time: number, deltaMs: number) {
    this.elapsed += deltaMs / 1000;

    this.updateAmbient(deltaMs);

    // Movement
    const speed = 3.2;
    const kx = (this.cursors.left.isDown || this.wasd.left.isDown ? -1 : 0)
             + (this.cursors.right.isDown || this.wasd.right.isDown ? 1 : 0);
    const ky = (this.cursors.up.isDown || this.wasd.up.isDown ? -1 : 0)
             + (this.cursors.down.isDown || this.wasd.down.isDown ? 1 : 0);

    const dx = kx || this.touchDir.x;
    const dy = ky || this.touchDir.y;

    let moving = false;
    if (dx !== 0 || dy !== 0) {
      this.player.x += dx * speed;
      this.player.y += dy * speed;
      this.walkTarget = null;
      moving = true;
    } else if (this.walkTarget) {
      const dist = Phaser.Math.Distance.Between(this.player.x, this.player.y, this.walkTarget.x, this.walkTarget.y);
      if (dist < 8) {
        this.walkTarget = null;
      } else {
        const angle = Phaser.Math.Angle.Between(this.player.x, this.player.y, this.walkTarget.x, this.walkTarget.y);
        this.player.x += Math.cos(angle) * speed;
        this.player.y += Math.sin(angle) * speed;
        moving = true;
      }
    }

    // Clamp
    this.player.x = Phaser.Math.Clamp(this.player.x, 40, this.worldWidth - 40);
    this.player.y = Phaser.Math.Clamp(this.player.y, this.groundY + 60, this.worldHeight - 40);

    // Depth by Y for correct layering
    this.player.setDepth(this.player.y);

    // Idle bob or walk bounce
    const bob = moving
      ? Math.sin(this.elapsed * 12) * 2
      : Math.sin(this.elapsed * 3) * 1.2;
    this.playerBody.y = bob;
    this.playerShadow.x = this.player.x;
    this.playerShadow.y = this.player.y + 14;
    this.playerShadow.setDepth(this.player.y - 5);
    // Shadow shrinks when bouncing
    this.playerShadow.setScale(1 - Math.abs(bob) * 0.08, 1);

    // Proximity check
    let nearId: string | null = null;
    let nearDist = Infinity;
    for (const [id, sprite] of this.locationSprites) {
      const d = Phaser.Math.Distance.Between(this.player.x, this.player.y, sprite.x, sprite.y);
      if (d < 90 && d < nearDist) { nearId = id; nearDist = d; }
    }

    if (nearId !== this.nearLocationId) {
      // Clear old glow
      if (this.nearLocationId) {
        const oldGlow = this.locationGlows.get(this.nearLocationId);
        if (oldGlow) this.tweens.add({ targets: oldGlow, alpha: 0, duration: 200 });
      }
      this.nearLocationId = nearId;
      // Show new glow
      if (nearId) {
        const newGlow = this.locationGlows.get(nearId);
        if (newGlow) {
          newGlow.setAlpha(0);
          this.tweens.add({
            targets: newGlow,
            alpha: 0.35,
            duration: 300,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.inOut',
          });
        }
        if (this.enterButton) {
          this.enterButton.setVisible(true);
          this.tweens.add({ targets: this.enterButton, scale: { from: 0.6, to: 1 }, duration: 250, ease: 'Back.out' });
        }
      } else if (this.enterButton) {
        this.enterButton.setVisible(false);
      }
    }
  }

  private updateAmbient(deltaMs: number) {
    // Clouds drift
    for (const c of this.clouds) {
      c.x += 0.15 * (deltaMs / 16);
      if (c.x > this.worldWidth + 100) c.x = -100;
    }
  }
}

export default WorldMapScene;
