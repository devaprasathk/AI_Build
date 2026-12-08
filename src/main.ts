import type { FloatingText, Particle, PulseWave } from './types.ts';
import { WORLD_CENTER, World } from './world/World.ts';
import { Camera } from './world/Camera.ts';
import { Player } from './entities/Player.ts';
import { OrganismManager } from './entities/OrganismManager.ts';
import { EcosystemSystem } from './systems/Ecosystem.ts';
import { applyEvolution, createEvolutionTree } from './systems/Evolution.ts';
import { Renderer } from './render/Renderer.ts';
import { SoundEngine } from './audio/SoundEngine.ts';
import { HUD } from './ui/HUD.ts';
import { IntroSequence } from './cinematic/IntroSequence.ts';
import { MenuBackground } from './menu/MenuBackground.ts';
import { MainMenu } from './menu/MainMenu.ts';
import { EvolutionArchive } from './archive/EvolutionArchive.ts';
import {
  clearSavedRun,
  loadSavedRun,
  loadSettings,
  saveRunState,
  saveSettings,
} from './state/Persistence.ts';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const radarCanvas = document.getElementById('radar-canvas') as HTMLCanvasElement;
const radarCtx = radarCanvas.getContext('2d')!;

const hudEl = document.getElementById('hud')!;
const evoModal = document.getElementById('evolution-modal')!;
const pauseModal = document.getElementById('pause-modal')!;
const gameOverModal = document.getElementById('gameover-modal')!;

const sound = new SoundEngine();
const hud = new HUD();
const renderer = new Renderer(ctx, radarCtx);
const menuBg = new MenuBackground();
const archive = new EvolutionArchive();

let settings = loadSettings();
sound.setMuted(settings.muted);
sound.setVolume(settings.volume);

let world = new World();
let camera = new Camera(WORLD_CENTER, WORLD_CENTER);
let player = new Player(WORLD_CENTER, WORLD_CENTER);
let orgManager = new OrganismManager();
let ecosystem = new EcosystemSystem();
let evolutionTree = createEvolutionTree();

let particles: Particle[] = [];
let pulses: PulseWave[] = [];
let floatingTexts: FloatingText[] = [];

let running = false;
let paused = false;
let evoOpen = false;
let gameOver = false;
let simTime = 0;
let autoSaveTimer = 5;
let lastFrame = performance.now();
let lastBiomeId = 'capillary_shallows';
let hitCooldown = 0;

const intro = new IntroSequence(sound, () => {
  settings.introCompleted = true;
  saveSettings(settings);
  mainMenu.show();
});
intro.setReducedMotion(settings.reducedMotion);

const mainMenu = new MainMenu(settings, {
  onBeginEvolution: () => startNewGame(),
  onContinueSurvival: () => continueSavedGame(),
  onOpenArchive: () => archive.open(),
  onReplayIntro: () => {
    hudEl.classList.add('hidden');
    intro.start();
  },
  onSettingsChanged: (updated) => {
    settings = updated;
    saveSettings(settings);
    sound.setMuted(settings.muted);
    sound.setVolume(settings.volume);
    intro.setReducedMotion(settings.reducedMotion);
    document.getElementById('btn-mute')!.textContent = settings.muted ? 'AUDIO: OFF' : 'AUDIO: ON';
  },
});

document.getElementById('btn-skip-intro')!.onclick = () => intro.skip();
document.getElementById('btn-close-archive')!.onclick = () => archive.close();

// Input State
const keys = new Set<string>();
let mouseX = 0;
let mouseY = 0;
let mouseMovedRecently = false;
let mouseIdleTimer = 0;

function resizeCanvas(): void {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

function emitParticle(
  x: number,
  y: number,
  color: string,
  radius: number,
  vx = (Math.random() - 0.5) * 60,
  vy = (Math.random() - 0.5) * 60,
  life = 0.7
): void {
  if (particles.length > 350) return;
  particles.push({ x, y, vx, vy, radius, color, alpha: 0.9, life, maxLife: life, glow: true });
}

function addFloatingText(x: number, y: number, text: string, color: string): void {
  floatingTexts.push({ x, y, vy: -32, text, color, life: 1.15, maxLife: 1.15 });
}

function persistCurrentRun(): void {
  if (!running || gameOver) return;
  saveRunState({
    savedAt: Date.now(),
    simTime,
    playerX: player.x,
    playerY: player.y,
    playerRadius: player.radius,
    attrs: { ...player.attrs },
    unlockedEvolutions: evolutionTree.filter((n) => n.unlocked).map((n) => n.id),
    hostImmuneAlert: ecosystem.state.hostImmuneAlert,
    ecosystemHarmony: ecosystem.state.ecosystemHarmony,
    totalConsumed: ecosystem.state.totalConsumed,
    symbiontsHelped: ecosystem.state.symbiontsHelped,
    symbiontsHarmed: ecosystem.state.symbiontsHarmed,
    biomesVisited: Array.from(ecosystem.state.biomesVisited),
    organismsDiscovered: Array.from(ecosystem.state.organismsDiscovered),
  });
}

function startNewGame(): void {
  sound.init();
  sound.setSceneMood('game');
  world = new World();
  camera = new Camera(WORLD_CENTER, WORLD_CENTER);
  player = new Player(WORLD_CENTER, WORLD_CENTER);
  orgManager = new OrganismManager();
  orgManager.populateInitial(world);
  ecosystem = new EcosystemSystem();
  evolutionTree = createEvolutionTree();
  particles = [];
  pulses = [];
  floatingTexts = [];
  simTime = 0;
  autoSaveTimer = 5;
  hitCooldown = 0;
  lastBiomeId = 'capillary_shallows';
  gameOver = false;
  paused = false;
  evoOpen = false;
  running = true;

  mainMenu.hide();
  gameOverModal.classList.add('hidden');
  pauseModal.classList.add('hidden');
  evoModal.classList.add('hidden');
  hudEl.classList.remove('hidden');
  hud.pushToast('Entered Capillary Shallows. Absorb green flora & bio-motes to grow.');
}

function continueSavedGame(): void {
  const saved = loadSavedRun();
  if (!saved) {
    startNewGame();
    return;
  }
  startNewGame();
  simTime = saved.simTime;
  player.x = saved.playerX;
  player.y = saved.playerY;
  player.radius = saved.playerRadius;
  player.attrs = { ...saved.attrs };
  camera = new Camera(player.x, player.y);

  for (const id of saved.unlockedEvolutions) {
    const node = evolutionTree.find((n) => n.id === id);
    if (node && !node.unlocked) {
      // Re-apply stat mutations without double-charging saved points/nutrients
      const pts = player.attrs.evolutionPoints;
      const nut = player.attrs.nutrients;
      applyEvolution(node, player);
      player.attrs.evolutionPoints = pts;
      player.attrs.nutrients = nut;
    }
  }

  ecosystem.state.hostImmuneAlert = saved.hostImmuneAlert;
  ecosystem.state.ecosystemHarmony = saved.ecosystemHarmony;
  ecosystem.state.totalConsumed = saved.totalConsumed;
  ecosystem.state.symbiontsHelped = saved.symbiontsHelped;
  ecosystem.state.symbiontsHarmed = saved.symbiontsHarmed;
  ecosystem.state.biomesVisited = new Set(saved.biomesVisited);
  ecosystem.state.organismsDiscovered = new Set(saved.organismsDiscovered);
  hud.pushToast(`Resumed survival at Level ${player.attrs.level}.`);
}

function toggleEvolutionModal(): void {
  if (!running || gameOver) return;
  evoOpen = !evoOpen;
  if (evoOpen) {
    hud.renderEvolutionModal(evolutionTree, player, (node) => {
      sound.playLevelUp();
      hud.pushToast(`Evolved: ${node.name}!`);
    });
    evoModal.classList.remove('hidden');
  } else {
    evoModal.classList.add('hidden');
  }
}

function togglePause(): void {
  if (!running || gameOver) return;
  if (evoOpen) {
    toggleEvolutionModal();
    return;
  }
  paused = !paused;
  pauseModal.classList.toggle('hidden', !paused);
}

// Abilities
function triggerDash(): void {
  if (!running || paused || evoOpen || gameOver) return;
  if (player.dashCooldown > 0 || player.attrs.energy < 14) return;
  player.attrs.energy -= 14;
  player.dashCooldown = 1.6;
  const boost = 480 * player.speedMult;
  player.vx += Math.cos(player.angle) * boost;
  player.vy += Math.sin(player.angle) * boost;
  sound.playDash();
  for (let i = 0; i < 12; i++) {
    emitParticle(
      player.x - Math.cos(player.angle) * player.radius,
      player.y - Math.sin(player.angle) * player.radius,
      '#38e8ff',
      3.5,
      -Math.cos(player.angle) * (80 + Math.random() * 90) + (Math.random() - 0.5) * 60,
      -Math.sin(player.angle) * (80 + Math.random() * 90) + (Math.random() - 0.5) * 60,
      0.55
    );
  }
}

function triggerBioPulse(): void {
  if (!running || paused || evoOpen || gameOver) return;
  if (player.pulseCooldown > 0 || player.attrs.energy < 18) return;
  player.attrs.energy -= 18;
  player.pulseCooldown = 5.5;
  sound.playPulse();

  const maxR = player.hasPulseStun ? 360 : 280;
  pulses.push({ x: player.x, y: player.y, radius: player.radius, maxRadius: maxR, color: '#38e8ff', alpha: 0.9 });

  let discovered = 0;
  for (const org of orgManager.organisms) {
    const dist = Math.hypot(org.x - player.x, org.y - player.y);
    if (dist <= maxR) {
      if (ecosystem.onOrganismDiscovered(org.kind, player)) discovered++;
      if (org.kind === 'toxin_bacterium' || org.kind === 'macrophage' || org.kind === 'stalker_leviathan') {
        const pushAngle = Math.atan2(org.y - player.y, org.x - player.x);
        const force = player.hasPulseStun ? 320 : 180;
        org.vx += Math.cos(pushAngle) * force;
        org.vy += Math.sin(pushAngle) * force;
        if (player.hasPulseStun) {
          org.stunTimer = 2.6;
        }
      }
    }
  }
  if (discovered > 0) {
    addFloatingText(player.x, player.y - 32, `+${discovered * 15} XP (Scan)`, '#38e8ff');
  }
}

function triggerPurge(): void {
  if (!running || paused || evoOpen || gameOver) return;
  if (player.purgeCooldown > 0 || player.attrs.energy < 20) return;
  player.attrs.energy -= 20;
  player.purgeCooldown = 7.0;
  const cleared = Math.min(player.attrs.toxicity, 38);
  player.attrs.toxicity -= cleared;
  sound.playPurge();
  pulses.push({ x: player.x, y: player.y, radius: player.radius, maxRadius: 140, color: '#b66dff', alpha: 0.85 });
  addFloatingText(player.x, player.y - 26, `-${Math.round(cleared)}% TOX`, '#d29eff');
}

function triggerMitosisRepair(): void {
  if (!running || paused || evoOpen || gameOver) return;
  if (player.healCooldown > 0 || player.attrs.nutrients < 18 || player.attrs.health >= player.attrs.maxHealth) return;
  player.attrs.nutrients -= 18;
  const healed = Math.min(player.attrs.maxHealth - player.attrs.health, 28);
  player.attrs.health += healed;
  player.healCooldown = 5.0;
  sound.playConsume();
  addFloatingText(player.x, player.y - 26, `+${Math.round(healed)} HP`, '#39ff9c');
  for (let i = 0; i < 10; i++) {
    emitParticle(player.x, player.y, '#39ff9c', 3.5);
  }
}

// Event Listeners
window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  keys.add(k);
  if (k === ' ') {
    e.preventDefault();
    triggerDash();
  } else if (k === 'e') {
    triggerBioPulse();
  } else if (k === 'q') {
    triggerPurge();
  } else if (k === 'r') {
    triggerMitosisRepair();
  } else if (k === 'tab') {
    e.preventDefault();
    toggleEvolutionModal();
  } else if (k === 'escape' || k === 'p') {
    if (intro.isActive()) {
      intro.skip();
    } else {
      togglePause();
    }
  }
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.key.toLowerCase());
});

window.addEventListener('mousemove', (e) => {
  mouseX = e.clientX;
  mouseY = e.clientY;
  mouseMovedRecently = true;
  mouseIdleTimer = 1.8;
});

window.addEventListener('contextmenu', (e) => {
  if (running && !paused && !evoOpen && !gameOver) {
    e.preventDefault();
    triggerDash();
  }
});

window.addEventListener(
  'wheel',
  (e) => {
    if (running && !paused && !evoOpen) {
      camera.setZoomDelta(e.deltaY);
    }
  },
  { passive: true }
);

document.getElementById('btn-restart')!.onclick = startNewGame;
document.getElementById('btn-restart-pause')!.onclick = startNewGame;
document.getElementById('btn-exit-menu')!.onclick = () => {
  persistCurrentRun();
  running = false;
  paused = false;
  pauseModal.classList.add('hidden');
  hudEl.classList.add('hidden');
  sound.setSceneMood('menu');
  mainMenu.show();
};
document.getElementById('btn-resume')!.onclick = togglePause;
document.getElementById('btn-pause')!.onclick = () => {
  persistCurrentRun();
  togglePause();
};
document.getElementById('btn-evolve')!.onclick = toggleEvolutionModal;
document.getElementById('btn-close-evo')!.onclick = toggleEvolutionModal;
document.getElementById('btn-mute')!.onclick = () => {
  const muted = sound.toggleMute();
  settings.muted = muted;
  saveSettings(settings);
  document.getElementById('btn-mute')!.textContent = muted ? 'AUDIO: OFF' : 'AUDIO: ON';
};

function resolveWallCollisions(entity: { x: number; y: number; vx: number; vy: number; radius: number }): void {
  for (const w of world.walls) {
    const dx = entity.x - w.x;
    const dy = entity.y - w.y;
    const dist = Math.hypot(dx, dy);
    const minDist = entity.radius + w.radius * 0.92;
    if (dist > 0 && dist < minDist) {
      const nx = dx / dist;
      const ny = dy / dist;
      entity.x = w.x + nx * minDist;
      entity.y = w.y + ny * minDist;
      const dot = entity.vx * nx + entity.vy * ny;
      if (dot < 0) {
        entity.vx -= 1.5 * dot * nx;
        entity.vy -= 1.5 * dot * ny;
      }
    }
  }
}

function handleOrganismInteractions(dt: number): string | null {
  if (hitCooldown > 0) hitCooldown -= dt;

  for (const org of orgManager.organisms) {
    if (org.dead) continue;
    const dist = Math.hypot(org.x - player.x, org.y - player.y);

    if (dist < 220) {
      ecosystem.onOrganismDiscovered(org.kind, player);
    }

    if (dist > org.radius + player.radius) continue;

    // Consumable / Beneficial interactions
    if (
      org.kind === 'bio_mote' ||
      org.kind === 'chloroplast_bloom' ||
      org.kind === 'catalyst_enzyme' ||
      (org.kind === 'symbiont_ciliate' && player.dashCooldown > 1.0)
    ) {
      org.dead = true;
      sound.playConsume();
      player.attrs.energy = Math.min(player.attrs.maxEnergy, player.attrs.energy + org.energyValue);
      player.attrs.nutrients = Math.min(player.attrs.maxNutrients, player.attrs.nutrients + org.nutrientValue);
      player.attrs.oxygen = Math.min(100, player.attrs.oxygen + org.oxygenValue);

      if (org.toxicityValue < 0) {
        player.attrs.toxicity = Math.max(0, player.attrs.toxicity + org.toxicityValue);
        player.attrs.adaptation = Math.min(100, player.attrs.adaptation + 3);
        addFloatingText(org.x, org.y, 'CATALYST DETOX!', '#ff66e5');
      } else {
        addFloatingText(org.x, org.y, `+${org.nutrientValue} NUT`, '#39ff9c');
      }

      if (player.addExperience(org.xpValue)) {
        sound.playLevelUp();
        hud.pushToast(`Level ${player.attrs.level}! Press [Tab] to Evolve.`);
      }

      const consequence = ecosystem.onOrganismConsumed(org.kind, player);
      if (consequence) hud.pushToast(consequence);

      for (let i = 0; i < 8; i++) {
        emitParticle(org.x, org.y, org.kind === 'catalyst_enzyme' ? '#ff66e5' : '#39ff9c', 3);
      }
      continue;
    }

    // Waste cloud exposure
    if (org.kind === 'waste_cloud') {
      const resist = Math.min(0.85, player.toxinResistance + (player.attrs.adaptation / 100) * 0.35);
      player.attrs.toxicity = Math.min(100, player.attrs.toxicity + 14 * (1 - resist) * dt);
      continue;
    }

    // Hostile collisions (Pathogens, Macrophages, Stalkers)
    if (
      (org.kind === 'toxin_bacterium' || org.kind === 'macrophage' || org.kind === 'stalker_leviathan') &&
      org.stunTimer <= 0
    ) {
      // If player dashes into a small pathogen, they can neutralize it!
      if (org.kind === 'toxin_bacterium' && player.dashCooldown > 1.1) {
        org.dead = true;
        sound.playConsume();
        player.addExperience(org.xpValue);
        const msg = ecosystem.onOrganismConsumed(org.kind, player);
        if (msg) hud.pushToast(msg);
        orgManager.spawn('waste_cloud', org.x, org.y, org.biome);
        addFloatingText(org.x, org.y, 'NEUTRALIZED', '#38e8ff');
        continue;
      }

      if (hitCooldown <= 0) {
        hitCooldown = 0.65;
        const rawDmg = org.kind === 'stalker_leviathan' ? 24 : org.kind === 'macrophage' ? 19 : 11;
        const dmg = player.takeDamage(rawDmg);
        camera.triggerShake(7, 0.22);
        sound.playHurt();

        if (org.kind === 'toxin_bacterium') {
          const resist = Math.min(0.85, player.toxinResistance + (player.attrs.adaptation / 100) * 0.35);
          player.attrs.toxicity = Math.min(100, player.attrs.toxicity + 10 * (1 - resist));
        }

        // Knockback
        const ka = Math.atan2(player.y - org.y, player.x - org.x);
        player.vx += Math.cos(ka) * 240;
        player.vy += Math.sin(ka) * 240;
        addFloatingText(player.x, player.y - 24, `-${Math.round(dmg)} HP`, '#ff4769');

        if (player.attrs.health <= 0) {
          if (org.kind === 'macrophage') return 'Eliminated by a Host Macrophage immune cell.';
          if (org.kind === 'stalker_leviathan') return 'Devoured by an Abyssal Stalker Leviathan.';
          return 'Overwhelmed by Toxin-Bacteria pathogens.';
        }
      }
    }
  }
  return null;
}

function triggerGameOver(reason: string): void {
  gameOver = true;
  running = false;
  clearSavedRun();
  document.getElementById('death-reason')!.textContent = reason;

  const mins = String(Math.floor(simTime / 60)).padStart(2, '0');
  const secs = String(Math.floor(simTime % 60)).padStart(2, '0');
  const unlockedCount = evolutionTree.filter((e) => e.unlocked).length;

  document.getElementById('summary-stats')!.innerHTML = `
    <div>Time Survived: <strong>${mins}:${secs}</strong></div>
    <div>Organism Level: <strong>${player.attrs.level}</strong></div>
    <div>Biomes Explored: <strong>${ecosystem.state.biomesVisited.size}/5</strong></div>
    <div>Species Discovered: <strong>${ecosystem.state.organismsDiscovered.size}/9</strong></div>
    <div>Resources Absorbed: <strong>${ecosystem.state.totalConsumed}</strong></div>
    <div>Evolutions Unlocked: <strong>${unlockedCount}/9</strong></div>
  `;
  gameOverModal.classList.remove('hidden');
}

function tick(now: number): void {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;

  if (intro.isActive()) {
    intro.update(dt);
    intro.render(ctx, canvas.width, canvas.height);
    requestAnimationFrame(tick);
    return;
  }

  if (!running && !gameOver) {
    menuBg.update(dt, settings.reducedMotion);
    menuBg.render(ctx, canvas.width, canvas.height);
    requestAnimationFrame(tick);
    return;
  }

  if (running && !paused && !evoOpen && !gameOver) {
    simTime += dt;
    autoSaveTimer -= dt;
    if (autoSaveTimer <= 0) {
      autoSaveTimer = 5;
      persistCurrentRun();
    }
    if (mouseIdleTimer > 0) {
      mouseIdleTimer -= dt;
      if (mouseIdleTimer <= 0) mouseMovedRecently = false;
    }

    let moveX = 0;
    let moveY = 0;
    if (keys.has('w') || keys.has('arrowup')) moveY -= 1;
    if (keys.has('s') || keys.has('arrowdown')) moveY += 1;
    if (keys.has('a') || keys.has('arrowleft')) moveX -= 1;
    if (keys.has('d') || keys.has('arrowright')) moveX += 1;

    const { ox, oy } = camera.getOffset(canvas.width, canvas.height);
    const worldAimX = (mouseX - ox) / camera.zoom;
    const worldAimY = (mouseY - oy) / camera.zoom;

    const biome = world.getBiomeAt(player.x, player.y);
    if (biome.id !== lastBiomeId) {
      lastBiomeId = biome.id;
      const firstVisit = ecosystem.onBiomeEntered(biome.id, player);
      hud.pushToast(
        firstVisit
          ? `Discovered ${biome.name}! (+35 XP, +4% Adaptation)`
          : `Entering ${biome.name}`
      );
    }

    const current = world.getFluidCurrent(player.x, player.y, simTime);
    const { deathReason: envDeath } = player.update(
      dt,
      { moveX, moveY, aimX: worldAimX, aimY: worldAimY, useAim: mouseMovedRecently },
      biome,
      current.x,
      current.y,
      world.width
    );

    resolveWallCollisions(player);

    const newEvent = ecosystem.update(dt, player, biome.id);
    if (newEvent && ecosystem.state.eventLabel) {
      hud.pushToast(ecosystem.state.eventLabel);
    }

    orgManager.update(
      dt,
      world,
      player,
      ecosystem.state.hostImmuneAlert,
      ecosystem.state.activeEvent,
      (x, y, color, r, vx, vy) => emitParticle(x, y, color, r, vx, vy)
    );

    for (const org of orgManager.organisms) {
      if (org.kind !== 'oxygen_vent' && org.kind !== 'waste_cloud') {
        resolveWallCollisions(org);
      }
    }

    const combatDeath = handleOrganismInteractions(dt);
    const finalDeath = envDeath || combatDeath;
    if (finalDeath) {
      triggerGameOver(finalDeath);
    }

    // Update particles, pulses, floating texts
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      p.alpha = p.life / p.maxLife;
    }
    particles = particles.filter((p) => p.life > 0);

    for (const pw of pulses) {
      pw.radius += (pw.maxRadius - pw.radius) * Math.min(1, dt * 6.5) + 90 * dt;
      pw.alpha = Math.max(0, 1 - pw.radius / pw.maxRadius);
    }
    pulses = pulses.filter((pw) => pw.alpha > 0.04);

    for (const ft of floatingTexts) {
      ft.y += ft.vy * dt;
      ft.life -= dt;
    }
    floatingTexts = floatingTexts.filter((ft) => ft.life > 0);

    camera.update(player.x, player.y, dt);
    hud.update(player, biome, ecosystem.state, simTime);
  }

  renderer.render(
    canvas.width,
    canvas.height,
    simTime,
    world,
    camera,
    player,
    orgManager.organisms,
    particles,
    pulses,
    floatingTexts,
    ecosystem.state.hostImmuneAlert
  );

  requestAnimationFrame(tick);
}

// Launch Experience: Cinematic Intro on first visit, otherwise Animated Main Menu
if (!settings.introCompleted) {
  intro.start();
} else {
  mainMenu.show();
}

requestAnimationFrame(tick);
