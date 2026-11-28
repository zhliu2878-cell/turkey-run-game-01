// Everything the player sees, drawn on one canvas: the scrolling autumn
// farm, the turkey, the farmer on its tail, the obstacles, knives and
// pickups, the HUD, and the title, pause and end screens. The playfield
// is a fixed 1280x720 logical area scaled to the window.
import { ESCAPE_DISTANCE, FARMER, FIELD, LIVES, STAGES } from './config.js';
import {
  KIND_CORN,
  KIND_FEATHER,
  KIND_FENCE,
  KIND_HAY,
  KIND_KNIFE_FALL,
  KIND_MUD,
  KIND_OVEN,
  KIND_PIE,
} from './world.js';
import { FONT, PALETTE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_ESCAPED = 'escaped';

function stageColors(stage) {
  if (stage === 1) return { sky: PALETTE.skyKitchen, ground: PALETTE.groundKitchen };
  if (stage === 2) return { sky: PALETTE.skyForest, ground: PALETTE.groundForest };
  return { sky: PALETTE.skyFarm, ground: PALETTE.groundFarm };
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fit() {
    const scale = Math.min(window.innerWidth / FIELD.width, window.innerHeight / FIELD.height);
    canvas.width = Math.round(FIELD.width * scale * window.devicePixelRatio);
    canvas.height = Math.round(FIELD.height * scale * window.devicePixelRatio);
    ctx.setTransform(canvas.width / FIELD.width, 0, 0, canvas.height / FIELD.height, 0, 0);
  }

  function sky(state) {
    const colors = stageColors(state.stage);
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, colors.sky[0]);
    gradient.addColorStop(0.62, colors.sky[1]);
    gradient.addColorStop(0.62, '#e8c98a');
    gradient.addColorStop(1, '#c98d5a');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Low autumn sun.
    ctx.fillStyle = PALETTE.sun;
    ctx.beginPath();
    ctx.arc(1080, 110, 46, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 243, 196, 0.35)';
    ctx.beginPath();
    ctx.arc(1080, 110, 66, 0, Math.PI * 2);
    ctx.fill();
  }

  function clouds(state) {
    ctx.fillStyle = PALETTE.cloud;
    for (let i = 0; i < 5; i += 1) {
      const x = ((i * 340 - state.scrollX * 0.12) % 1500 + 1500) % 1500 - 110;
      const y = 60 + i * 34;
      ctx.beginPath();
      ctx.ellipse(x, y, 64, 20, 0, 0, Math.PI * 2);
      ctx.ellipse(x + 40, y + 8, 46, 16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function hills(state) {
    // Two parallax ridges.
    ctx.fillStyle = PALETTE.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, 560);
    for (let x = 0; x <= FIELD.width; x += 40) {
      const wx = x + state.scrollX * 0.2;
      ctx.lineTo(x, 500 + Math.sin(wx * 0.004) * 34);
    }
    ctx.lineTo(FIELD.width, FIELD.height);
    ctx.lineTo(0, FIELD.height);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, 600);
    for (let x = 0; x <= FIELD.width; x += 40) {
      const wx = x + state.scrollX * 0.45;
      ctx.lineTo(x, 560 + Math.sin(wx * 0.006 + 2) * 26);
    }
    ctx.lineTo(FIELD.width, FIELD.height);
    ctx.lineTo(0, FIELD.height);
    ctx.closePath();
    ctx.fill();
  }

  function midground(state) {
    // The set dressing changes with the stage: barn, farmhouse, pines.
    if (state.stage === 0) {
      const bx = 900 - ((state.scrollX * 0.6) % 1600);
      drawBarn(bx, 470);
      drawBarn(bx + 820, 470);
      for (let i = 0; i < 4; i += 1) {
        const tx = ((i * 420 - state.scrollX * 0.6) % 1500 + 1500) % 1500 - 60;
        drawTree(tx, 540, 0.9);
      }
    } else if (state.stage === 1) {
      const hx = 760 - ((state.scrollX * 0.6) % 1600);
      drawFarmhouse(hx, 440);
      drawFarmhouse(hx + 900, 440);
      for (let i = 0; i < 3; i += 1) {
        const fx = ((i * 500 - state.scrollX * 0.6) % 1500 + 1500) % 1500 - 60;
        drawFenceLine(fx, 560);
      }
    } else {
      for (let i = 0; i < 7; i += 1) {
        const tx = ((i * 260 - state.scrollX * 0.7) % 1500 + 1500) % 1500 - 80;
        drawPine(tx, 500 + (i % 2) * 30, 1 + (i % 3) * 0.25);
      }
    }
  }

  function drawBarn(x, baseY) {
    ctx.fillStyle = PALETTE.barn;
    ctx.fillRect(x, baseY, 170, 130);
    ctx.fillStyle = PALETTE.barnRoof;
    ctx.beginPath();
    ctx.moveTo(x - 12, baseY);
    ctx.lineTo(x + 85, baseY - 62);
    ctx.lineTo(x + 182, baseY);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f2e8c9';
    ctx.fillRect(x + 62, baseY + 52, 46, 78);
    ctx.strokeStyle = '#7e2a1a';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 62, baseY + 52, 46, 78);
    ctx.beginPath();
    ctx.moveTo(x + 62, baseY + 52);
    ctx.lineTo(x + 108, baseY + 130);
    ctx.moveTo(x + 108, baseY + 52);
    ctx.lineTo(x + 62, baseY + 130);
    ctx.stroke();
  }

  function drawFarmhouse(x, baseY) {
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(x, baseY, 200, 140);
    ctx.fillStyle = '#6b4423';
    ctx.beginPath();
    ctx.moveTo(x - 14, baseY);
    ctx.lineTo(x + 100, baseY - 58);
    ctx.lineTo(x + 214, baseY);
    ctx.closePath();
    ctx.fill();
    // Warm kitchen windows.
    ctx.fillStyle = '#ffcf5e';
    ctx.fillRect(x + 26, baseY + 44, 40, 44);
    ctx.fillRect(x + 134, baseY + 44, 40, 44);
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 26, baseY + 44, 40, 44);
    ctx.strokeRect(x + 134, baseY + 44, 40, 44);
    // Chimney with smoke.
    ctx.fillStyle = '#8a6a4a';
    ctx.fillRect(x + 150, baseY - 78, 26, 60);
    ctx.fillStyle = 'rgba(240, 235, 225, 0.75)';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(x + 163 + i * 8, baseY - 96 - i * 18, 10 + i * 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawTree(x, baseY, scale) {
    ctx.fillStyle = PALETTE.treeTrunk;
    ctx.fillRect(x - 6 * scale, baseY - 40 * scale, 12 * scale, 40 * scale);
    ctx.fillStyle = PALETTE.tree;
    ctx.beginPath();
    ctx.arc(x, baseY - 62 * scale, 34 * scale, 0, Math.PI * 2);
    ctx.arc(x - 26 * scale, baseY - 40 * scale, 22 * scale, 0, Math.PI * 2);
    ctx.arc(x + 26 * scale, baseY - 40 * scale, 22 * scale, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawPine(x, baseY, scale) {
    ctx.fillStyle = PALETTE.treeTrunk;
    ctx.fillRect(x - 7 * scale, baseY - 30 * scale, 14 * scale, 30 * scale);
    ctx.fillStyle = '#2f5a26';
    for (let i = 0; i < 3; i += 1) {
      const w = (86 - i * 22) * scale;
      const y = baseY - (26 + i * 44) * scale;
      ctx.beginPath();
      ctx.moveTo(x - w / 2, y);
      ctx.lineTo(x, y - 52 * scale);
      ctx.lineTo(x + w / 2, y);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawFenceLine(x, baseY) {
    ctx.fillStyle = PALETTE.fence;
    for (let i = 0; i < 5; i += 1) ctx.fillRect(x + i * 34, baseY - 34, 8, 34);
    ctx.fillRect(x, baseY - 30, 150, 6);
    ctx.fillRect(x, baseY - 16, 150, 6);
  }

  function ground(state) {
    const colors = stageColors(state.stage);
    ctx.fillStyle = colors.ground;
    ctx.fillRect(0, FIELD.groundY, FIELD.width, FIELD.height - FIELD.groundY);
    ctx.fillStyle = PALETTE.dirt;
    ctx.fillRect(0, FIELD.groundY + 26, FIELD.width, FIELD.height - FIELD.groundY - 26);
    // Grass tufts scrolling past.
    ctx.strokeStyle = 'rgba(0,0,0,0.25)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i += 1) {
      const x = ((i * 97 - state.scrollX) % 1400 + 1400) % 1400 - 60;
      ctx.beginPath();
      ctx.moveTo(x, FIELD.groundY + 8);
      ctx.lineTo(x - 4, FIELD.groundY - 4);
      ctx.moveTo(x + 6, FIELD.groundY + 8);
      ctx.lineTo(x + 10, FIELD.groundY - 5);
      ctx.stroke();
    }
    // Distance markers: a little sign every 100 m.
    const nextMark = Math.ceil(state.distance / 100) * 100;
    const markX = FIELD.width - ((nextMark - state.distance) * 40) + 700;
    if (markX > -40 && markX < FIELD.width + 40 && nextMark > 0 && nextMark < ESCAPE_DISTANCE) {
      ctx.fillStyle = '#6b4423';
      ctx.fillRect(markX, FIELD.groundY - 56, 6, 56);
      ctx.fillStyle = '#f2e8c9';
      ctx.fillRect(markX - 4, FIELD.groundY - 84, 64, 30);
      ctx.fillStyle = '#3a2a12';
      ctx.font = `bold 17px ${FONT}`;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${nextMark}m`, markX + 2, FIELD.groundY - 69);
    }
  }

  function drawTurkey(turkey, blink) {
    if (blink && Math.floor(performance.now() / 120) % 2 === 0) return;
    const x = turkey.x;
    const y = turkey.y;
    const sliding = turkey.sliding;
    ctx.save();
    ctx.translate(x + turkey.width / 2, y + turkey.height);
    if (sliding) ctx.scale(1.25, 0.55);
    const legSwing = turkey.onGround ? Math.sin(turkey.runPhase) * 10 : 6;
    // Legs.
    ctx.strokeStyle = PALETTE.leg;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-8, -12);
    ctx.lineTo(-8 + legSwing, 0);
    ctx.moveTo(8, -12);
    ctx.lineTo(8 - legSwing, 0);
    ctx.stroke();
    // Fanned tail.
    for (let i = 0; i < 5; i += 1) {
      const angle = -0.9 + i * 0.45;
      ctx.save();
      ctx.rotate(angle);
      ctx.fillStyle = PALETTE.tail[i % PALETTE.tail.length];
      ctx.beginPath();
      ctx.ellipse(-30, -34, 10, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.beginPath();
    ctx.ellipse(0, -26, 30, 24, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing.
    ctx.fillStyle = PALETTE.turkeyWing;
    ctx.beginPath();
    ctx.ellipse(-4, -24, 16, 11, -0.4, 0, Math.PI * 2);
    ctx.fill();
    // Head and neck.
    ctx.fillStyle = PALETTE.turkeyBody;
    ctx.fillRect(20, -58, 10, 26);
    ctx.fillStyle = PALETTE.head;
    ctx.beginPath();
    ctx.arc(26, -60, 13, 0, Math.PI * 2);
    ctx.fill();
    // Beak.
    ctx.fillStyle = PALETTE.beak;
    ctx.beginPath();
    ctx.moveTo(36, -62);
    ctx.lineTo(50, -57);
    ctx.lineTo(36, -54);
    ctx.closePath();
    ctx.fill();
    // Wattle and eye.
    ctx.fillStyle = PALETTE.wattle;
    ctx.beginPath();
    ctx.arc(34, -50, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(29, -63, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmer(state) {
    const turkey = state.turkey;
    const gap = state.gap;
    const x = turkey.x - gap;
    if (x < -140) return;
    const y = FIELD.groundY;
    const phase = turkey.runPhase * 1.15;
    const legSwing = Math.sin(phase) * 12;
    const armSwing = Math.sin(phase) * 8;
    ctx.save();
    ctx.translate(x + 34, y);
    // Legs (running).
    ctx.strokeStyle = '#2f3a4a';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -34);
    ctx.lineTo(-6 + legSwing, 0);
    ctx.moveTo(6, -34);
    ctx.lineTo(6 - legSwing, 0);
    ctx.stroke();
    // Overalls and shirt.
    ctx.fillStyle = PALETTE.farmerOveralls;
    ctx.fillRect(-14, -72, 30, 40);
    ctx.fillStyle = PALETTE.farmerShirt;
    ctx.fillRect(-16, -92, 34, 24);
    // Arms reaching forward with the pitchfork.
    ctx.strokeStyle = PALETTE.farmerSkin;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(12, -86);
    ctx.lineTo(34, -72 + armSwing);
    ctx.stroke();
    ctx.strokeStyle = '#8a6a42';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(30, -96);
    ctx.lineTo(52, -52);
    ctx.stroke();
    ctx.strokeStyle = '#c9ced6';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(52 + i * 6, -52);
      ctx.lineTo(56 + i * 6, -38);
      ctx.stroke();
    }
    // Head, hat and beard.
    ctx.fillStyle = PALETTE.farmerSkin;
    ctx.beginPath();
    ctx.arc(2, -104, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8e8e8';
    ctx.beginPath();
    ctx.arc(4, -94, 9, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = PALETTE.farmerHat;
    ctx.beginPath();
    ctx.ellipse(2, -114, 20, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-8, -130, 20, 16);
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(7, -106, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // A shout when he is close.
    if (gap < 110) {
      ctx.fillStyle = '#fff6e0';
      ctx.font = `bold 20px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('“COME BACK HERE!”', x + 34, FIELD.groundY - 168);
    }
  }

  function drawObstacle(item) {
    if (item.kind === KIND_FENCE) {
      ctx.fillStyle = PALETTE.fence;
      ctx.fillRect(item.x, item.y, 8, item.height);
      ctx.fillRect(item.x + item.width - 8, item.y, 8, item.height);
      ctx.fillRect(item.x - 6, item.y + 12, item.width + 12, 8);
      ctx.fillRect(item.x - 6, item.y + 34, item.width + 12, 8);
    } else if (item.kind === KIND_HAY) {
      // A stacked bale: a golden block with straw lines, not a coin.
      ctx.fillStyle = PALETTE.hay;
      ctx.beginPath();
      ctx.roundRect(item.x, item.y + 6, item.width, item.height - 6, 8);
      ctx.fill();
      ctx.fillStyle = '#c8932a';
      ctx.beginPath();
      ctx.roundRect(item.x, item.y + 6, item.width, 12, 6);
      ctx.fill();
      ctx.strokeStyle = '#a87e22';
      ctx.lineWidth = 2;
      for (let i = 0; i < 3; i += 1) {
        const y = item.y + 26 + i * 11;
        ctx.beginPath();
        ctx.moveTo(item.x + 5, y);
        ctx.lineTo(item.x + item.width - 5, y);
        ctx.stroke();
      }
    } else if (item.kind === KIND_OVEN) {
      ctx.fillStyle = PALETTE.oven;
      ctx.fillRect(item.x, item.y, item.width, item.height);
      ctx.fillStyle = '#2f333c';
      ctx.fillRect(item.x + 14, item.y + 34, item.width - 28, item.height - 48);
      ctx.fillStyle = PALETTE.ovenGlow;
      ctx.fillRect(item.x + 20, item.y + 42, item.width - 40, item.height - 62);
      ctx.fillStyle = '#ffd94a';
      ctx.beginPath();
      ctx.arc(item.x + item.width / 2, item.y + item.height - 20, 7, 0, Math.PI * 2);
      ctx.fill();
      // Chimney smoke.
      ctx.fillStyle = 'rgba(220, 215, 205, 0.8)';
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(item.x + 18 + i * 7, item.y - 12 - i * 16, 7 + i * 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ff5a3c';
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('HOT!', item.x + item.width / 2, item.y - 8);
    } else if (item.kind === KIND_MUD) {
      ctx.fillStyle = PALETTE.mud;
      ctx.beginPath();
      ctx.ellipse(item.x + item.width / 2, FIELD.groundY + 4, item.width / 2, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath();
      ctx.ellipse(item.x + item.width / 2 - 18, FIELD.groundY + 2, 22, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawKnife(item) {
    ctx.save();
    ctx.translate(item.x + item.width / 2, item.y + item.height / 2);
    ctx.rotate(item.spin);
    ctx.fillStyle = PALETTE.knife;
    ctx.beginPath();
    ctx.moveTo(-item.width / 2, -5);
    ctx.lineTo(item.width / 2 - 12, -5);
    ctx.lineTo(item.width / 2, 0);
    ctx.lineTo(item.width / 2 - 12, 5);
    ctx.lineTo(-item.width / 2, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = PALETTE.knifeHandle;
    ctx.fillRect(-item.width / 2 - 12, -5, 12, 10);
    ctx.restore();
    if (item.kind === KIND_KNIFE_FALL) {
      ctx.fillStyle = 'rgba(255, 90, 60, 0.9)';
      ctx.font = `bold 16px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', item.x + item.width / 2, item.y - 16);
    }
  }

  function drawPickup(item) {
    const bob = Math.sin(item.bob) * 4;
    if (item.kind === KIND_CORN) {
      ctx.save();
      ctx.translate(item.x + item.width / 2, item.y + item.height / 2 + bob);
      ctx.fillStyle = PALETTE.corn;
      ctx.beginPath();
      ctx.ellipse(0, 0, 11, 15, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#3e7a2f';
      ctx.beginPath();
      ctx.moveTo(-10, 8);
      ctx.lineTo(-16, 20);
      ctx.lineTo(-4, 14);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(10, 8);
      ctx.lineTo(16, 20);
      ctx.lineTo(4, 14);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (item.kind === KIND_FEATHER) {
      ctx.save();
      ctx.translate(item.x + item.width / 2, item.y + item.height / 2 + bob);
      ctx.rotate(0.5);
      ctx.fillStyle = PALETTE.feather;
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 16, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff3c4';
      ctx.beginPath();
      ctx.ellipse(0, -4, 4, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (item.kind === KIND_PIE) {
      ctx.save();
      ctx.translate(item.x + item.width / 2, item.y + item.height / 2 + bob);
      ctx.fillStyle = PALETTE.pie;
      ctx.beginPath();
      ctx.moveTo(-14, 10);
      ctx.lineTo(14, 10);
      ctx.lineTo(6, -12);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#f2d8a0';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-8, 10);
      ctx.lineTo(2, -8);
      ctx.moveTo(0, 10);
      ctx.lineTo(6, -6);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawHud(state, best, muted) {
    // Top-left: score, distance, stage.
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(16, 14, 330, 86, 12);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillText(`SCORE ${Math.floor(state.score)}`, 30, 38);
    ctx.font = `20px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    const stageName = STAGES[state.stage].name;
    ctx.fillText(`${Math.floor(state.distance)} m  ·  ${stageName}  ·  Best ${best}`, 30, 70);
    // Top-right: hearts and the farmer gap.
    ctx.fillStyle = PALETTE.panel;
    ctx.beginPath();
    ctx.roundRect(FIELD.width - 316, 14, 300, 86, 12);
    ctx.fill();
    ctx.font = '24px sans-serif';
    ctx.textAlign = 'left';
    let hearts = '';
    for (let i = 0; i < LIVES; i += 1) hearts += i < state.lives ? '❤' : '♡';
    ctx.fillStyle = state.lives === 1 ? PALETTE.danger : PALETTE.text;
    ctx.fillText(hearts, FIELD.width - 300, 38);
    // Farmer gap bar: full is safe, empty means caught.
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(FIELD.width - 300, 62, 268, 12);
    const gapRatio = Math.max(0, (state.gap - FARMER.catchGap) / (FARMER.startGap - FARMER.catchGap));
    ctx.fillStyle = gapRatio > 0.5 ? PALETTE.good : gapRatio > 0.25 ? '#ffcf5e' : PALETTE.danger;
    ctx.fillRect(FIELD.width - 300, 62, 268 * gapRatio, 12);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `15px ${FONT}`;
    ctx.fillText('FARMER', FIELD.width - 300, 88);
    // Bottom hint + mute + dash state.
    ctx.fillStyle = 'rgba(30, 20, 10, 0.55)';
    ctx.beginPath();
    ctx.roundRect(16, FIELD.height - 40, 560, 28, 8);
    ctx.fill();
    ctx.fillStyle = PALETTE.text;
    ctx.font = `15px ${FONT}`;
    const dashReady = state.turkey.dashCooldown <= 0;
    ctx.fillText(
      `SPACE jump ×2 · ↓ slide · SHIFT dash${dashReady ? '' : ' (…)' } · P pause · M ${muted ? 'unmute' : 'mute'}`,
      28,
      FIELD.height - 26,
    );
  }

  function panel(x, y, width, height) {
    ctx.fillStyle = 'rgba(24, 16, 8, 0.78)';
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 16);
    ctx.fill();
    ctx.strokeStyle = '#f2c94c';
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(20, 12, 6, 0.35)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(290, 96, 700, 360);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd94a';
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText('GOBBLE DASH', 640, 160);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText('Turkey’s Great Escape', 640, 208);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `19px ${FONT}`;
    ctx.fillText('Thanksgiving is coming. The farmer is coming faster.', 640, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `18px ${FONT}`;
    ctx.fillText('Jump the fences, hay and ovens · dodge the carving knives', 640, 292);
    ctx.fillText('Grab corn, feathers and pie · outrun the farmer 1000 m to the forest', 640, 320);
    ctx.fillStyle = '#ffd94a';
    ctx.font = `bold 21px ${FONT}`;
    ctx.fillText('SPACE / CLICK to run', 640, 366);
    ctx.fillText('SPACE jumps twice · ↓ slides · SHIFT dashes', 640, 394);
    if (best > 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `18px ${FONT}`;
      ctx.fillText(`Best score: ${best}`, 640, 428);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20, 12, 6, 0.55)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(440, 250, 400, 150);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `bold 40px ${FONT}`;
    ctx.fillText('PAUSED', 640, 300);
    ctx.font = `19px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('P or click to keep running', 640, 350);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(20, 12, 6, 0.5)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    panel(330, 150, 620, 330);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.danger;
    ctx.font = `bold 56px ${FONT}`;
    ctx.fillText('CAUGHT!', 640, 210);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `24px ${FONT}`;
    ctx.fillText('The farmer got you — dinner is served.', 640, 268);
    ctx.font = `22px ${FONT}`;
    ctx.fillText(`You ran ${Math.floor(state.distance)} m  ·  Score ${Math.floor(state.score)}  ·  Best ${best}`, 640, 312);
    ctx.fillStyle = '#ffd94a';
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('R or CLICK to run again', 640, 372);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT}`;
    ctx.fillText('Tip: a golden feather buys room from the farmer; SHIFT dashes away.', 640, 420);
  }

  function drawEscaped(state, best) {
    ctx.fillStyle = 'rgba(10, 30, 12, 0.45)';
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    // Falling leaves of freedom.
    for (let i = 0; i < 24; i += 1) {
      const x = (i * 173 + 60) % FIELD.width;
      const y = (i * 97 + 40) % 420;
      ctx.fillStyle = ['#ffd94a', '#e88a4a', '#7ee081', '#d2691e'][i % 4];
      ctx.beginPath();
      ctx.ellipse(x, y, 7, 4, (i % 5) * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    panel(330, 150, 620, 330);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = PALETTE.good;
    ctx.font = `bold 56px ${FONT}`;
    ctx.fillText('ESCAPED!', 640, 210);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `24px ${FONT}`;
    ctx.fillText('1000 m to the forest — the turkey is free!', 640, 268);
    ctx.font = `22px ${FONT}`;
    ctx.fillText(`Score ${Math.floor(state.score)}  ·  Best ${best}`, 640, 312);
    ctx.fillStyle = '#ffd94a';
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('R or CLICK to run again', 640, 372);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `18px ${FONT}`;
    ctx.fillText('Thanksgiving is cancelled (for this turkey).', 640, 420);
  }

  function draw(state, screen, best, muted) {
    fit();
    sky(state);
    clouds(state);
    hills(state);
    midground(state);
    ground(state);
    for (const item of state.obstacles) if (item.active) drawObstacle(item);
    for (const item of state.pickups) if (item.active) drawPickup(item);
    for (const item of state.knives) if (item.active) drawKnife(item);
    drawFarmer(state);
    drawTurkey(state.turkey, state.turkey.invulnerable > 0);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawHud(state, best, muted);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) drawOver(state, best);
    if (screen === SCREEN_ESCAPED) drawEscaped(state, best);
  }

  return { draw, fit };
}
