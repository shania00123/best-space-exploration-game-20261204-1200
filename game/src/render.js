// Drawing: a star map that reads as places in one frame, a ship silhouette you know,
// surfaces with a rover and lander, and an interface that fits the fiction — resources,
// route costs, a chart, and the discovery log always on screen.
import { PALETTE, SURFACE, UPGRADES, VIEW, WORLD } from './config.js';
import { objectiveText, routeCost, siteById, SITES, siteVisible } from './world.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_END = 'end';

const NEBULAE = [
  { x: 620, y: 420, r: 360, color: 'rgba(72, 52, 160, 0.20)' },
  { x: 1650, y: 1250, r: 420, color: 'rgba(18, 110, 140, 0.18)' },
  { x: 2350, y: 420, r: 330, color: 'rgba(150, 40, 110, 0.16)' },
];

export function cameraFor(state) {
  if (state.mode === 'surface' && state.surface) {
    const rover = state.surface.rover;
    return {
      x: clamp(rover.x - VIEW.width / 2, 0, Math.max(0, SURFACE.width - VIEW.width)),
      y: clamp(rover.y - VIEW.height / 2, 0, Math.max(0, SURFACE.height - VIEW.height)),
    };
  }
  return {
    x: clamp(state.ship.x - VIEW.width / 2, 0, WORLD.width - VIEW.width),
    y: clamp(state.ship.y - VIEW.height / 2, 0, WORLD.height - VIEW.height),
  };
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function panel(x, y, w, h) {
    ctx.fillStyle = PALETTE.panel;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 12);
    ctx.fill();
    ctx.stroke();
  }

  function text(value, x, y, size, color = PALETTE.ink, align = 'left', weight = '700') {
    ctx.font = `${weight} ${size}px system-ui, sans-serif`;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(value, x, y);
  }

  function drawShip(x, y, angle, thrusting, boosting) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    if (thrusting) {
      ctx.fillStyle = boosting ? '#8be9fd' : '#ffb703';
      ctx.beginPath();
      ctx.moveTo(-18, -7);
      ctx.lineTo(boosting ? -52 : -38, 0);
      ctx.lineTo(-18, 7);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#dbe7ff';
    ctx.strokeStyle = '#7fb3ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(26, 0);
    ctx.lineTo(4, -9);
    ctx.lineTo(-12, -22);
    ctx.lineTo(-18, -8);
    ctx.lineTo(-18, 8);
    ctx.lineTo(-12, 22);
    ctx.lineTo(4, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(8, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawSite(site, sx, sy, state) {
    ctx.save();
    ctx.translate(sx, sy);
    if (site.kind === 'planet') {
      const grad = ctx.createRadialGradient(-site.r * 0.35, -site.r * 0.35, 6, 0, 0, site.r);
      grad.addColorStop(0, '#ffffff');
      grad.addColorStop(0.35, site.color);
      grad.addColorStop(1, '#101a33');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, site.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(0, 0, site.r * 1.35, site.r * 0.34, -0.35, 0, Math.PI * 2);
      ctx.stroke();
    } else if (site.kind === 'station') {
      ctx.fillStyle = site.color;
      ctx.strokeStyle = '#fff3c4';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * site.r;
        const py = Math.sin(a) * site.r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#101a33';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
    } else if (site.kind === 'rift') {
      ctx.strokeStyle = site.color;
      ctx.lineWidth = 5;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(0, 0, 16 + i * 15, state.time * 0.7 + i, state.time * 0.7 + i + 4.2);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffd6f2';
      ctx.beginPath();
      ctx.arc(0, 0, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (site.kind === 'ruin') {
      ctx.fillStyle = site.color;
      ctx.beginPath();
      ctx.moveTo(0, -site.r);
      ctx.lineTo(site.r * 0.8, 0);
      ctx.lineTo(0, site.r);
      ctx.lineTo(-site.r * 0.8, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#241033';
      ctx.fillRect(-7, -18, 14, 36);
    } else {
      ctx.fillStyle = site.color;
      ctx.beginPath();
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        const rr = i % 2 === 0 ? site.r : site.r * 0.42;
        const px = Math.cos(a) * rr;
        const py = Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    text(site.name, sx, sy + site.r + 22, 21, PALETTE.ink, 'center');
    if (state.discovered[site.id]) text('CHARTED', sx, sy + site.r + 46, 15, PALETTE.good, 'center');
    else if (site.kind !== 'station') text(state.scanned[site.id] ? 'SCANNED' : 'UNSCANNED', sx, sy + site.r + 46, 15, PALETTE.dim, 'center');
  }

  function drawSpace(state) {
    const cam = cameraFor(state);
    const bg = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    bg.addColorStop(0, '#070b1d');
    bg.addColorStop(1, '#0b1026');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    for (const nebula of NEBULAE) {
      ctx.fillStyle = nebula.color;
      ctx.beginPath();
      ctx.arc(nebula.x - cam.x, nebula.y - cam.y, nebula.r, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const star of state.stars) {
      const sx = star.x - cam.x;
      const sy = star.y - cam.y;
      if (sx < -4 || sy < -4 || sx > VIEW.width + 4 || sy > VIEW.height + 4) continue;
      ctx.fillStyle = `rgba(230, 238, 255, ${0.55 + 0.35 * Math.sin(state.time * 2 + star.tw)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#5b6b8c';
    for (const rock of state.rocks) {
      const sx = rock.x - cam.x;
      const sy = rock.y - cam.y;
      if (sx < -40 || sy < -40 || sx > VIEW.width + 40 || sy > VIEW.height + 40) continue;
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = rock.spin + (i / 6) * Math.PI * 2;
        const px = sx + Math.cos(a) * rock.r;
        const py = sy + Math.sin(a) * rock.r * 0.78;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    const ship = state.ship;
    const selected = siteById(state.selectedId);
    if (siteVisible(state, selected)) {
      const cost = routeCost(state, selected);
      ctx.strokeStyle = PALETTE.route;
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(ship.x - cam.x, ship.y - cam.y);
      ctx.lineTo(selected.x - cam.x, selected.y - cam.y);
      ctx.stroke();
      ctx.setLineDash([]);
      const mx = (ship.x + selected.x) / 2 - cam.x;
      const my = (ship.y + selected.y) / 2 - cam.y;
      panel(mx - 118, my - 20, 236, 40);
      text(`ROUTE ${cost.fuel} FUEL · ${cost.sols} SOLS`, mx, my, 17, PALETTE.route, 'center');
    }
    const hearth = siteById('hearth');
    if (selected.id !== 'hearth' && Math.hypot(hearth.x - ship.x, hearth.y - ship.y) < 1600) {
      const home = routeCost(state, hearth);
      ctx.strokeStyle = 'rgba(255, 209, 102, 0.55)';
      ctx.lineWidth = 2;
      ctx.setLineDash([4, 8]);
      ctx.beginPath();
      ctx.moveTo(ship.x - cam.x, ship.y - cam.y);
      ctx.lineTo(hearth.x - cam.x, hearth.y - cam.y);
      ctx.stroke();
      ctx.setLineDash([]);
      const hx = clamp((ship.x + hearth.x) / 2 - cam.x, 130, VIEW.width - 130);
      const hy = clamp((ship.y + hearth.y) / 2 - cam.y, 110, VIEW.height - 150);
      panel(hx - 104, hy - 17, 208, 34);
      text(`HOME ${home.fuel} FUEL · ${home.sols} SOLS`, hx, hy, 15, PALETTE.accent, 'center');
    }
    if (state.scanPulse > 0) {
      ctx.strokeStyle = 'rgba(139, 233, 253, 0.8)';
      ctx.lineWidth = 4;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(ship.x - cam.x, ship.y - cam.y, 30 + state.scanPulse * 360 - i * 46, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    for (const site of SITES) {
      if (!siteVisible(state, site)) continue;
      drawSite(site, site.x - cam.x, site.y - cam.y, state);
    }
    ctx.strokeStyle = 'rgba(219, 231, 255, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ship.x - cam.x, ship.y - cam.y);
    ctx.lineTo(ship.x - ship.vx * 0.55 - cam.x, ship.y - ship.vy * 0.55 - cam.y);
    ctx.stroke();
    drawShip(ship.x - cam.x, ship.y - cam.y, ship.angle, ship.thrusting, ship.boosting);
    text('LANTERN', ship.x - cam.x, ship.y - cam.y - 34, 16, PALETTE.accent, 'center');
  }

  function drawSurface(state) {
    const surface = state.surface;
    const site = siteById(surface.siteId);
    const cam = cameraFor(state);
    const bg = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    bg.addColorStop(0, '#1a1430');
    bg.addColorStop(0.45, site.color);
    bg.addColorStop(1, '#141021');
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgba(10, 8, 20, 0.35)';
    for (const crater of surface.craters) {
      ctx.beginPath();
      ctx.ellipse(crater.x - cam.x, crater.y - cam.y, crater.r, crater.r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const hazard of surface.hazards) {
      const hx = hazard.x - cam.x;
      const hy = hazard.y - cam.y;
      ctx.fillStyle = '#ff8c42';
      ctx.beginPath();
      ctx.moveTo(hx - hazard.r, hy + hazard.r * 0.7);
      ctx.lineTo(hx, hy - hazard.r);
      ctx.lineTo(hx + hazard.r, hy + hazard.r * 0.7);
      ctx.closePath();
      ctx.fill();
      text('HAZARD', hx, hy + hazard.r + 16, 15, PALETTE.warn, 'center');
    }
    for (const node of surface.nodes) {
      if (node.taken) continue;
      const nx = node.x - cam.x;
      const ny = node.y - cam.y;
      ctx.strokeStyle = 'rgba(123, 241, 168, 0.65)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(nx, ny, 30, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = PALETTE.good;
      ctx.beginPath();
      ctx.moveTo(nx, ny - 22);
      ctx.lineTo(nx + 16, ny);
      ctx.lineTo(nx, ny + 22);
      ctx.lineTo(nx - 16, ny);
      ctx.closePath();
      ctx.fill();
      text('SAMPLE', nx, ny + 46, 17, PALETTE.good, 'center');
    }
    const lx = surface.lander.x - cam.x;
    const ly = surface.lander.y - cam.y;
    ctx.fillStyle = '#dbe7ff';
    ctx.fillRect(lx - 36, ly - 24, 72, 40);
    ctx.fillStyle = PALETTE.accent;
    ctx.beginPath();
    ctx.arc(lx, ly - 32, 15, 0, Math.PI * 2);
    ctx.fill();
    text('LANDER', lx, ly + 42, 18, PALETTE.ink, 'center');
    const rover = surface.rover;
    ctx.save();
    ctx.translate(rover.x - cam.x, rover.y - cam.y);
    ctx.rotate(rover.angle);
    ctx.scale(1.45, 1.45);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(-18, -11, 36, 22);
    ctx.fillStyle = '#101a33';
    ctx.beginPath();
    ctx.arc(-11, 13, 6, 0, Math.PI * 2);
    ctx.arc(11, 13, 6, 0, Math.PI * 2);
    ctx.arc(-11, -13, 6, 0, Math.PI * 2);
    ctx.arc(11, -13, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#dbe7ff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(6, -8);
    ctx.lineTo(16, -24);
    ctx.stroke();
    ctx.restore();
    text('ROVER', rover.x - cam.x, rover.y - cam.y - 48, 17, PALETTE.accent, 'center');
    panel(330, 86, 620, 52);
    text(`${site.name} surface · Samples ${surface.gathered}/3 · return to lander (E)`, 640, 112, 21, PALETTE.ink, 'center');
  }

  function meter(label, value, max, x, color) {
    text(label, x, 24, 15, PALETTE.dim);
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(x, 36, 118, 14);
    ctx.fillStyle = color;
    ctx.fillRect(x, 36, 118 * clamp(value / max, 0, 1), 14);
    text(`${Math.round(value)}`, x + 128, 43, 24, PALETTE.ink);
  }

  function drawHud(state) {
    panel(14, 12, 1252, 64);
    meter('FUEL', state.ship.fuel, state.ship.maxFuel, 26, PALETTE.route);
    meter('HULL', state.ship.hull, state.ship.maxHull, 246, state.ship.hull < 30 ? PALETTE.danger : PALETTE.good);
    text('SAMPLES', 462, 24, 15, PALETTE.dim);
    text(`${state.samples}`, 462, 48, 28, PALETTE.ink);
    text('DATA', 552, 24, 15, PALETTE.dim);
    text(`${state.data}`, 552, 48, 28, PALETTE.ink);
    text('SOL', 632, 24, 15, PALETTE.dim);
    text(`${state.sol}/${state.solLimit}`, 632, 48, 28, PALETTE.warn);
    text('CHART', 732, 24, 15, PALETTE.dim);
    text(`${state.charted}/${state.goal}`, 732, 48, 28, PALETTE.accent);
    text(objectiveText(state), 1250, 44, 17, PALETTE.ink, 'right');
  }

  function drawLog(state) {
    panel(928, 88, 338, 252);
    text('DISCOVERY LOG', 946, 110, 20, PALETTE.accent);
    let y = 140;
    ctx.font = '600 16px system-ui, sans-serif';
    for (const entry of state.log.slice(-5)) {
      const color = entry.kind === 'find' ? PALETTE.good : entry.kind === 'warn' ? PALETTE.warn : entry.kind === 'scan' ? PALETTE.route : PALETTE.log;
      const lines = wrapText(ctx, `Sol ${entry.sol} · ${entry.text}`, 302);
      for (const line of lines.slice(0, 2)) {
        text(line, 946, y, 16, color, 'left', '600');
        y += 21;
      }
      y += 5;
      if (y > 322) break;
    }
  }

  function drawChart(state) {
    panel(14, 520, 268, 186);
    text('STAR CHART', 30, 544, 18, PALETTE.accent);
    const x0 = 30;
    const y0 = 562;
    const w = 236;
    const h = 112;
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(x0, y0, w, h);
    for (const site of SITES) {
      if (!siteVisible(state, site)) continue;
      const px = x0 + (site.x / WORLD.width) * w;
      const py = y0 + (site.y / WORLD.height) * h;
      ctx.fillStyle = state.discovered[site.id] ? PALETTE.good : site.color;
      ctx.beginPath();
      ctx.arc(px, py, site.id === state.selectedId ? 6 : 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x0 + (state.ship.x / WORLD.width) * w, y0 + (state.ship.y / WORLD.height) * h, 5, 0, Math.PI * 2);
    ctx.fill();
    text('white dot = Lantern', 30, 692, 15, PALETTE.dim);
  }

  function drawSiteCard(state) {
    if (state.mode !== 'space') return;
    const site = siteById(state.selectedId);
    const cost = routeCost(state, site);
    panel(330, 596, 620, 110);
    text(site.name, 352, 622, 24, PALETTE.ink);
    const trait = state.scanned[site.id] || site.kind === 'station' ? site.trait : 'Unscanned — press Space to scan';
    text(trait, 352, 650, 18, PALETTE.dim);
    text(`Route ${cost.fuel} fuel · ${cost.sols} sols · ${cost.dist} km`, 352, 678, 19, PALETTE.route);
    const hint = site.kind === 'station' ? 'E dock' : site.kind === 'planet' || site.kind === 'ruin' ? 'E land rover' : 'E recover';
    text(hint, 928, 678, 19, PALETTE.accent, 'right');
  }

  function drawDock(state) {
    if (!state.docked) return;
    panel(330, 190, 620, 300);
    text('HEARTH STATION', 640, 226, 28, PALETTE.accent, 'center');
    text(`Tank filled · Data ${state.data} · R repair hull +25 (5 Data)`, 640, 258, 19, PALETTE.ink, 'center');
    UPGRADES.forEach((upgrade, index) => {
      const y = 302 + index * 52;
      panel(370, y - 22, 540, 44);
      text(`${index + 1} · ${upgrade.name} — ${upgrade.text}`, 392, y, 20, PALETTE.ink);
      text(`${upgrade.cost} DATA`, 888, y, 20, PALETTE.accent, 'right');
    });
    text('E undock', 640, 466, 19, PALETTE.dim, 'center');
  }

  function drawBanner(state) {
    if (!state.banner || state.bannerTimer <= 0) return;
    panel(250, 150, 650, 96);
    text(state.banner.title, 575, 180, 28, PALETTE.good, 'center');
    ctx.font = '700 19px system-ui, sans-serif';
    const lines = wrapText(ctx, state.banner.text, 600);
    lines.slice(0, 2).forEach((line, index) => text(line, 575, 212 + index * 24, 19, PALETTE.ink, 'center'));
  }

  function draw(state, screen, best) {
    if (state.mode === 'surface' && state.surface) drawSurface(state);
    else drawSpace(state);
    drawHud(state);
    drawLog(state);
    drawChart(state);
    drawSiteCard(state);
    drawDock(state);
    drawBanner(state);
    text('W thrust · Shift boost · Space scan · E land/dock · Click plot route', 1252, 700, 16, PALETTE.dim, 'right', '600');
    if (screen === SCREEN_TITLE) {
      ctx.fillStyle = 'rgba(4, 6, 16, 0.55)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      panel(290, 170, 700, 330);
      text('LANTERN DRIFT', 640, 232, 54, PALETTE.accent, 'center');
      text('Chart the Ninth Wake', 640, 282, 28, PALETTE.ink, 'center');
      text('Plot fuel-and-time routes, scan planets and sites,', 640, 334, 21, PALETTE.log, 'center');
      text('land a rover for samples, and bring 6 discoveries home.', 640, 364, 21, PALETTE.log, 'center');
      text('Press Enter or click to launch', 640, 426, 24, PALETTE.good, 'center');
      if (best > 0) text(`Best chart: ${best}/6`, 640, 462, 18, PALETTE.dim, 'center');
    }
    if (screen === SCREEN_PAUSED) {
      panel(440, 300, 400, 110);
      text('PAUSED', 640, 342, 34, PALETTE.ink, 'center');
      text('P or Enter to resume', 640, 382, 19, PALETTE.dim, 'center');
    }
    if (screen === SCREEN_END) {
      ctx.fillStyle = 'rgba(4, 6, 16, 0.62)';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      panel(290, 180, 700, 320);
      text(state.won ? 'THE CHART IS HOME' : 'THE WAKE CLOSES', 640, 240, 42, state.won ? PALETTE.good : PALETTE.danger, 'center');
      text(state.endText, 640, 292, 22, PALETTE.ink, 'center');
      text(`Discoveries ${state.charted}/${state.goal} · Samples ${state.samples} · Data ${state.data} · Sol ${state.sol}`, 640, 344, 21, PALETTE.log, 'center');
      text('Press Enter or click to fly again', 640, 410, 23, PALETTE.accent, 'center');
    }
  }

  return { draw };
}
