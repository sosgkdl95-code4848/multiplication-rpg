(function () {
  'use strict';

  window.MulRPG = window.MulRPG || {};

  const SKY_THEMES = {
    'sky-meadow': {
      top: '#0284c7',
      mid: '#38bdf8',
      bot: '#bae6fd',
      sun: 'rgba(254, 240, 138, 0.75)',
      islandTop: '#22c55e',
      islandRock: '#78350f',
      cloud: 'rgba(255, 255, 255, 0.78)'
    },
    'sky-sunset': {
      top: '#4c1d95',
      mid: '#db2777',
      bot: '#fb923c',
      sun: 'rgba(253, 224, 71, 0.72)',
      islandTop: '#eab308',
      islandRock: '#581c87',
      cloud: 'rgba(254, 215, 170, 0.65)'
    },
    'sky-storm': {
      top: '#0f172a',
      mid: '#1e3a8a',
      bot: '#475569',
      sun: 'rgba(125, 211, 252, 0.45)',
      islandTop: '#64748b',
      islandRock: '#1e293b',
      cloud: 'rgba(148, 163, 184, 0.52)'
    },
    'sky-aurora': {
      top: '#042f2e',
      mid: '#0d9488',
      bot: '#67e8f9',
      sun: 'rgba(167, 243, 208, 0.65)',
      islandTop: '#e0f2fe',
      islandRock: '#155e75',
      cloud: 'rgba(224, 242, 254, 0.68)'
    },
    'sky-volcano': {
      top: '#450a0a',
      mid: '#9a3412',
      bot: '#f97316',
      sun: 'rgba(254, 202, 202, 0.55)',
      islandTop: '#dc2626',
      islandRock: '#292524',
      cloud: 'rgba(253, 186, 116, 0.5)'
    },
    'sky-eclipse': {
      top: '#090d16',
      mid: '#3b0764',
      bot: '#7e22ce',
      sun: 'rgba(244, 63, 94, 0.55)',
      islandTop: '#6b21a8',
      islandRock: '#1e1b4b',
      cloud: 'rgba(216, 180, 254, 0.42)'
    },
    'sky-nebula': {
      top: '#0f172a',
      mid: '#0f766e',
      bot: '#6366f1',
      sun: 'rgba(94, 234, 212, 0.55)',
      islandTop: '#14b8a6',
      islandRock: '#1e293b',
      cloud: 'rgba(165, 243, 252, 0.48)'
    },
    'sky-cosmos': {
      top: '#090514',
      mid: '#581c87',
      bot: '#be123c',
      sun: 'rgba(250, 204, 21, 0.65)',
      islandTop: '#f43f5e',
      islandRock: '#31102f',
      cloud: 'rgba(251, 113, 133, 0.45)'
    }
  };

  function createSkyVfxEngine(canvas) {
    if (!canvas) {
      return {
        setTheme: function () {},
        setCombatState: function () {},
        playBasicShot: function () {},
        playSkyBurst: function () {},
        playThunderStrike: function () {},
        playStarMeteor: function () {},
        playMonsterAttack: function () {}
      };
    }

    const ctx = canvas.getContext('2d');
    let width = 420;
    let height = 300;
    let themeKey = 'sky-meadow';
    let animId = null;
    let tick = 0;

    let combatState = {
      monsterCharge: 0,
      monsterStunned: false,
      heroLowHp: false
    };

    const clouds = [
      { x: 40, y: 235, r: 34, speed: 0.25 },
      { x: 160, y: 252, r: 44, speed: 0.18 },
      { x: 290, y: 240, r: 38, speed: 0.22 },
      { x: 390, y: 258, r: 32, speed: 0.3 },
      { x: 95, y: 62, r: 22, speed: 0.14 },
      { x: 320, y: 48, r: 26, speed: 0.12 }
    ];

    const motes = [];
    for (let i = 0; i < 22; i++) {
      motes.push({
        x: Math.random() * 420,
        y: Math.random() * 280,
        size: 1.5 + Math.random() * 2.4,
        vy: -0.25 - Math.random() * 0.4,
        vx: 0.15 + Math.random() * 0.35,
        alpha: 0.3 + Math.random() * 0.6
      });
    }

    const particles = [];
    const effects = []; // beams, lightning, meteors, shockwaves, projectiles
    let screenFlash = 0;
    let screenFlashColor = '#ffffff';

    function resize() {
      const rect = canvas.parentElement ? canvas.parentElement.getBoundingClientRect() : null;
      if (rect && rect.width > 20 && rect.height > 20) {
        width = Math.round(rect.width);
        height = Math.round(rect.height);
        canvas.width = width;
        canvas.height = height;
      }
    }

    window.addEventListener('resize', resize);
    setTimeout(resize, 30);

    function heroPos() {
      return { x: width * 0.23, y: height * 0.52 };
    }

    function monsterPos() {
      return { x: width * 0.77, y: height * 0.5 };
    }

    function spawnParticles(x, y, count, colorList, speedScale, gravity) {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = (1.2 + Math.random() * 4.2) * (speedScale || 1);
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd,
          life: 1,
          decay: 0.02 + Math.random() * 0.025,
          size: 2.5 + Math.random() * 4.5,
          gravity: gravity || 0,
          color: colorList[Math.floor(Math.random() * colorList.length)]
        });
      }
    }

    function drawFloatingIsland(cx, cy, rx, ry, bobOffset, theme) {
      const y = cy + Math.sin(tick * 0.025 + bobOffset) * 4.5;
      ctx.save();
      // Rock spire underneath
      ctx.beginPath();
      ctx.moveTo(cx - rx * 0.85, y);
      ctx.lineTo(cx, y + ry * 2.5);
      ctx.lineTo(cx + rx * 0.85, y);
      ctx.closePath();
      ctx.fillStyle = theme.islandRock;
      ctx.fill();

      // Grassy / crystal top cap
      ctx.beginPath();
      ctx.ellipse(cx, y, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = theme.islandTop;
      ctx.fill();
      ctx.restore();
    }

    function drawMagicPlatform(cx, cy, radius, color, spinDir) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, 0.34);
      ctx.rotate(tick * 0.02 * spinDir);

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(0, 0, radius * 0.72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    function drawCloudPuff(c, fillStyle) {
      ctx.fillStyle = fillStyle;
      ctx.beginPath();
      ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      ctx.arc(c.x + c.r * 0.75, c.y + 4, c.r * 0.78, 0, Math.PI * 2);
      ctx.arc(c.x - c.r * 0.75, c.y + 5, c.r * 0.72, 0, Math.PI * 2);
      ctx.fill();
    }

    function renderFrame() {
      tick += 1;
      const theme = SKY_THEMES[themeKey] || SKY_THEMES['sky-meadow'];

      // 1. Sky Gradient
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, theme.top);
      grad.addColorStop(0.58, theme.mid);
      grad.addColorStop(1, theme.bot);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Celestial Sun / Halo
      const sunGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.24,
        6,
        width * 0.5,
        height * 0.24,
        width * 0.34
      );
      sunGrad.addColorStop(0, theme.sun);
      sunGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sunGrad;
      ctx.fillRect(0, 0, width, height);

      // 2. Distant Floating Sky Islands
      drawFloatingIsland(width * 0.5, height * 0.42, 30, 8, 0, theme);
      drawFloatingIsland(width * 0.14, height * 0.3, 18, 5, 1.8, theme);
      drawFloatingIsland(width * 0.87, height * 0.28, 21, 6, 3.4, theme);

      // 3. Drifting Sky Clouds & Wind Motes
      clouds.forEach(function (c) {
        c.x += c.speed;
        if (c.x - c.r * 1.8 > width) c.x = -c.r * 1.8;
        drawCloudPuff(c, theme.cloud);
      });

      motes.forEach(function (m) {
        m.x += m.vx;
        m.y += m.vy;
        if (m.y < 0) m.y = height;
        if (m.x > width) m.x = 0;
        ctx.fillStyle = `rgba(255,255,255,${m.alpha})`;
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
        ctx.fill();
      });

      // 4. Hovering Sky Platforms under Hero & Monster
      const hPos = heroPos();
      const mPos = monsterPos();
      drawMagicPlatform(
        hPos.x,
        hPos.y + 42,
        44,
        combatState.heroLowHp ? 'rgba(248, 113, 113, 0.85)' : 'rgba(125, 211, 252, 0.82)',
        1
      );

      let mRingColor = 'rgba(251, 113, 133, 0.72)';
      if (combatState.monsterStunned) {
        mRingColor = 'rgba(56, 189, 248, 0.92)';
      } else if (combatState.monsterCharge >= 75) {
        const pulse = 0.6 + 0.4 * Math.sin(tick * 0.35);
        mRingColor = `rgba(239, 68, 68, ${pulse})`;
      }
      drawMagicPlatform(mPos.x, mPos.y + 42, 48, mRingColor, -1);

      // 5. Active Skill & Projectile Effects
      for (let i = effects.length - 1; i >= 0; i--) {
        const ef = effects[i];
        ef.age += 1;
        const t = ef.age / ef.duration;
        if (t >= 1) {
          if (ef.onComplete) ef.onComplete();
          effects.splice(i, 1);
          continue;
        }

        if (ef.kind === 'projectile') {
          const cx = ef.x0 + (ef.x1 - ef.x0) * t;
          const cy = ef.y0 + (ef.y1 - ef.y0) * t - Math.sin(t * Math.PI) * (ef.arc || 0);
          ctx.save();
          ctx.shadowBlur = 16;
          ctx.shadowColor = ef.glow;
          ctx.fillStyle = ef.color;
          ctx.beginPath();
          ctx.arc(cx, cy, ef.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          if (ef.age % 2 === 0) {
            spawnParticles(cx, cy, 2, [ef.color, ef.glow], 0.4, 0);
          }
        } else if (ef.kind === 'skyBeam') {
          const beamAlpha = Math.sin(t * Math.PI);
          ctx.save();
          ctx.globalAlpha = beamAlpha;
          ctx.strokeStyle = ef.glow;
          ctx.lineWidth = 30 * beamAlpha;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(ef.x0, ef.y0);
          ctx.lineTo(ef.x1, ef.y1);
          ctx.stroke();

          ctx.strokeStyle = '#fef08a';
          ctx.lineWidth = 12 * beamAlpha;
          ctx.beginPath();
          ctx.moveTo(ef.x0, ef.y0);
          ctx.lineTo(ef.x1, ef.y1);
          ctx.stroke();
          ctx.restore();
        } else if (ef.kind === 'lightning') {
          ctx.save();
          ctx.globalAlpha = 1 - t * 0.7;
          for (let b = 0; b < 2; b++) {
            ctx.strokeStyle = b === 0 ? '#38bdf8' : '#fef08a';
            ctx.lineWidth = b === 0 ? 7 : 3;
            ctx.beginPath();
            let lx = ef.x + (b - 0.5) * 14;
            let ly = 0;
            ctx.moveTo(lx, ly);
            while (ly < ef.y) {
              ly += 18 + Math.random() * 14;
              lx += (Math.random() - 0.5) * 28;
              ctx.lineTo(lx, Math.min(ef.y, ly));
            }
            ctx.stroke();
          }
          ctx.restore();
        } else if (ef.kind === 'shockwave') {
          ctx.save();
          ctx.strokeStyle = ef.color;
          ctx.globalAlpha = 1 - t;
          ctx.lineWidth = 5 * (1 - t);
          ctx.beginPath();
          ctx.arc(ef.x, ef.y, ef.maxR * t, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      // 6. Particles
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.gravity;
        p.life -= p.decay;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 7. Screen Flash
      if (screenFlash > 0.01) {
        ctx.save();
        ctx.globalAlpha = screenFlash;
        ctx.fillStyle = screenFlashColor;
        ctx.fillRect(0, 0, width, height);
        ctx.restore();
        screenFlash *= 0.84;
      }

      animId = requestAnimationFrame(renderFrame);
    }

    resize();
    animId = requestAnimationFrame(renderFrame);

    return {
      setTheme: function (key) {
        themeKey = SKY_THEMES[key] ? key : 'sky-meadow';
        resize();
      },
      setCombatState: function (partial) {
        Object.assign(combatState, partial || {});
      },
      playBasicShot: function () {
        const h = heroPos();
        const m = monsterPos();
        effects.push({
          kind: 'projectile',
          x0: h.x + 24,
          y0: h.y - 6,
          x1: m.x - 16,
          y1: m.y,
          arc: 22,
          radius: 9,
          color: '#fef08a',
          glow: '#38bdf8',
          age: 0,
          duration: 16,
          onComplete: function () {
            spawnParticles(m.x, m.y, 16, ['#38bdf8', '#fef08a', '#ffffff'], 1.0, 0.04);
            effects.push({ kind: 'shockwave', x: m.x, y: m.y, maxR: 38, color: '#7dd3fc', age: 0, duration: 15 });
          }
        });
      },
      playSkyBurst: function () {
        const h = heroPos();
        const m = monsterPos();
        screenFlash = 0.35;
        screenFlashColor = '#fde047';
        effects.push({
          kind: 'skyBeam',
          x0: h.x + 26,
          y0: h.y - 4,
          x1: m.x,
          y1: m.y,
          glow: '#f97316',
          age: 0,
          duration: 28
        });
        setTimeout(function () {
          spawnParticles(m.x, m.y, 38, ['#f97316', '#facc15', '#ef4444', '#ffffff'], 1.45, 0.05);
          effects.push({ kind: 'shockwave', x: m.x, y: m.y, maxR: 68, color: '#fb923c', age: 0, duration: 22 });
        }, 140);
      },
      playThunderStrike: function () {
        const m = monsterPos();
        screenFlash = 0.5;
        screenFlashColor = '#bae6fd';
        effects.push({
          kind: 'lightning',
          x: m.x,
          y: m.y + 18,
          age: 0,
          duration: 26
        });
        spawnParticles(m.x, m.y, 44, ['#38bdf8', '#fef08a', '#e0f2fe', '#a855f7'], 1.6, 0.03);
        effects.push({ kind: 'shockwave', x: m.x, y: m.y, maxR: 76, color: '#38bdf8', age: 0, duration: 24 });
      },
      playStarMeteor: function () {
        const h = heroPos();
        const m = monsterPos();
        // Healing particles around Hero!
        spawnParticles(h.x, h.y, 26, ['#4ade80', '#fef08a', '#a7f3d0'], 1.0, -0.04);
        effects.push({
          kind: 'projectile',
          x0: width * 0.18,
          y0: -25,
          x1: m.x,
          y1: m.y + 6,
          arc: -10,
          radius: 24,
          color: '#fef08a',
          glow: '#f43f5e',
          age: 0,
          duration: 24,
          onComplete: function () {
            screenFlash = 0.62;
            screenFlashColor = '#fda4af';
            spawnParticles(m.x, m.y, 60, ['#f43f5e', '#facc15', '#fb923c', '#ffffff'], 1.9, 0.06);
            effects.push({ kind: 'shockwave', x: m.x, y: m.y, maxR: 96, color: '#facc15', age: 0, duration: 26 });
            effects.push({ kind: 'shockwave', x: m.x, y: m.y, maxR: 64, color: '#fb7185', age: 0, duration: 20 });
          }
        });
      },
      playMonsterAttack: function () {
        const h = heroPos();
        const m = monsterPos();
        effects.push({
          kind: 'projectile',
          x0: m.x - 24,
          y0: m.y - 4,
          x1: h.x + 10,
          y1: h.y,
          arc: 18,
          radius: 13,
          color: '#f43f5e',
          glow: '#a855f7',
          age: 0,
          duration: 18,
          onComplete: function () {
            screenFlash = 0.36;
            screenFlashColor = '#ef4444';
            spawnParticles(h.x, h.y, 28, ['#ef4444', '#a855f7', '#fda4af'], 1.3, 0.05);
            effects.push({ kind: 'shockwave', x: h.x, y: h.y, maxR: 54, color: '#ef4444', age: 0, duration: 18 });
          }
        });
      },
      destroy: function () {
        if (animId) cancelAnimationFrame(animId);
      }
    };
  }

  window.MulRPG.createSkyVfxEngine = createSkyVfxEngine;
})();
