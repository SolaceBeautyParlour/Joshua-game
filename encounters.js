/* Fights and side objectives for the quieter chapters.
   These skirmishes are invented for the game. They are not part of the biblical account.
   Each one runs after a mission's story scene and before the mission itself. */
import * as THREE from 'three';

/* ---------- who attacks ---------- */
const FOES = {
  amalek: { tunic: 0x8a4a2a, helmet: null, hood: 0xb99b70, armor: null },
  raider: { tunic: 0x4a3b52, helmet: null, hood: 0x6e5a48, armor: null },
  canaan: { tunic: 0x6e2735, helmet: 0x9d8250, armor: 0x8a7048 },
  anakim: { tunic: 0x4f5a3a, helmet: null, hood: 0x3a3228, scale: 1.14 },
};
const CHAMPION = {
  anak: { title: 'Warrior of Anak', hp: 520, look: { scale: 1.75, tunic: 0x4a3a24, armor: 0x6a5434, greaves: 0x6a5434, sash: 0x5a2a18, cape: 0x3a2414, helmet: null, crest: null } },
  hebron: { title: 'Giant of Hebron', hp: 640, look: { scale: 1.85, tunic: 0x2e2a36, armor: 0x55505e, greaves: 0x55505e, sash: 0x70181c, cape: 0x2a1020 } },
  patrol: { title: 'Jericho patrol captain', hp: 380, look: { scale: 1.3, tunic: 0x6e2735, armor: 0x9d927e, greaves: 0x9d927e, sash: 0x6e2735, cape: 0x6e2735 } },
  chief: { title: 'Raider chief', hp: 420, look: { scale: 1.38, tunic: 0x4a3b52, armor: 0x7a6248, greaves: 0x7a6248, sash: 0x8a4a2a, cape: 0x3a2c40, helmet: null } },
};

/* ---------- where and what ----------
   key = "chapter:stage" */
export const ENCOUNTERS = {
  '2:1': { type: 'ambush', title: 'Raiders of the Negev', foe: 'amalek', waves: [3, 4],
    intro: ['Caleb', 'Riders in the rocks. Stand together!'], outro: ['Caleb', 'That was a welcome. The road to Hebron is open.'] },
  '2:3': { type: 'duel', title: 'The sons of Anak', foe: 'anakim', champion: 'anak', guards: 2,
    intro: ['Scout', 'Look at the size of him! We are like grasshoppers beside them.'], outro: ['Joshua', 'Large, yes. But he falls like any man.'] },
  '2:8': { type: 'defend', title: 'Raid on the camp', foe: 'amalek', prize: 'Camp stores', waves: [3, 4, 4],
    intro: ['Elder', 'Raiders! They are after the grain. Hold them off the stores!'], outro: ['Elder', 'The camp eats tonight because of you.'] },
  '3:1': { type: 'defend', title: 'Night raiders', foe: 'raider', prize: 'Water jars', waves: [3, 4],
    intro: ['Elder', 'Thieves at the water jars! Stop them.'], outro: ['Elder', 'Moses will hear how you guarded the people.'] },
  '3:7': { type: 'chase', title: 'The stolen provisions', foe: 'raider', runners: 3, guards: 2,
    intro: ['Officer', 'They have our provisions. Do not let a single one get away!'], outro: ['Officer', 'Every sack recovered. We can march.'] },
  '4:2': { type: 'duel', title: 'Caught in the street', foe: 'canaan', champion: 'patrol', guards: 2,
    intro: ['Captain', 'Strangers! You are not from this city. Take them!'], outro: ['Scout', 'Quickly, before the next patrol. Rahab’s house is close.'] },
  '4:6': { type: 'chase', title: 'A pursuer spots you', foe: 'canaan', runners: 2, guards: 3,
    intro: ['Scout', 'They have seen us. If they reach the city, we are finished!'], outro: ['Scout', 'No one left to report. We stay hidden.'] },
  '5:0': { z: 21, type: 'defend', title: 'The provisions at Shittim', foe: 'raider', prize: 'Provisions', waves: [3, 4, 5],
    intro: ['Officer', 'Raiders want the food for the crossing. Protect it!'], outro: ['Joshua', 'Prepare yourselves. In three days we cross.'] },
  '5:6': { z: -21, type: 'ambush', title: 'Jericho’s outriders', foe: 'canaan', waves: [3, 4], champion: 'patrol',
    intro: ['Caleb', 'Jericho sent riders to see who crossed. Send them no answer.'], outro: ['Caleb', 'Set the stones. This ground is ours tonight.'] },
  '5:8': { z: -20, type: 'rescue', title: 'Taken from the fields', foe: 'canaan', captives: 3,
    intro: ['Elder', 'Our gatherers have been seized in the fields. Bring them back!'], outro: ['Elder', 'All are safe. Now we keep the feast.'] },
  '8:1': { type: 'escort', title: 'The stone bearers', foe: 'canaan', who: 'Stone bearer',
    intro: ['Stone bearer', 'The stones are heavy and the hills have eyes. Walk with me.'], outro: ['Stone bearer', 'Uncut stones, just as Moses said.'] },
  '8:5': { type: 'hold', title: 'Hold the valley', foe: 'canaan', seconds: 45,
    intro: ['Caleb', 'Give the scribes time to finish. Hold this ground!'], outro: ['Caleb', 'Every word is written. Well held.'] },
  '9:6': { type: 'escort', title: 'The road to Gibeon', foe: 'raider', who: 'Envoy',
    intro: ['Envoy', 'Bandits work this road. Please, stay near me.'], outro: ['Envoy', 'Your oath kept me alive.'] },
  '9:8': { type: 'rescue', title: 'The water carriers', foe: 'raider', captives: 3, champion: 'chief',
    intro: ['Envoy', 'Raiders took our water carriers. You swore to protect us!'], outro: ['Joshua', 'An oath is an oath. They are under our protection.'] },
  '13:3': { type: 'chase', title: 'Spies on the boundary', foe: 'canaan', runners: 3, guards: 3,
    intro: ['Surveyor', 'Watchers on the ridge. Much land remains, and they know our plans.'], outro: ['Surveyor', 'The survey can continue.'] },
  '13:4': { type: 'duel', title: 'Caleb’s mountain', foe: 'anakim', champion: 'hebron', guards: 3,
    intro: ['Caleb', 'Forty-five years I have waited for this hill. Stand with me.'], outro: ['Caleb', 'Hebron. The Lord kept his word to an old man.'] },
  '14:0': { type: 'escort', title: 'The road to Shechem', foe: 'raider', who: 'Elder',
    intro: ['Elder', 'These old legs are slow, and raiders know it.'], outro: ['Elder', 'Shechem at last. The tribes are waiting.'] },
};

export function createEncounters(G) {
  const done = new Set();
  let E = null; // the running encounter
  const bar = document.createElement('div');
  bar.id = 'guardBar';
  bar.innerHTML = '<span></span><i><b></b></i>';
  bar.style.display = 'none';
  const css = document.createElement('style');
  css.textContent = `#guardBar{font-weight:700;position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 58px);transform:translateX(-50%);width:min(46vw,300px);text-align:center;font-size:12px;letter-spacing:.08em;color:#ffe9b0;text-shadow:0 0 3px #000,0 1px 4px #000,0 0 8px #000;pointer-events:none;z-index:4}
#guardBar i{display:block;height:7px;margin-top:3px;background:#0009;border:1px solid #c9a75a;border-radius:4px;overflow:hidden}#guardBar b{display:block;height:100%;width:100%;background:linear-gradient(#8fe38a,#3f9a4c)}`;
  document.head.append(css); document.body.append(bar);
  function meter(label, k) {
    bar.style.display = 'block';
    bar.firstChild.textContent = label;
    bar.querySelector('b').style.width = Math.max(0, Math.min(1, k)) * 100 + '%';
  }

  const alive = () => G.enemies.filter(e => !e.dead);
  const at = (p, x, z) => Math.hypot(p.x - x, p.z - z);

  function foe(x, z) {
    return G.spawn(x, z, false, FOES[E.def.foe]);
  }
  function ringOf(n, cx, cz, r, phase = 0) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = phase + i * Math.PI * 2 / n;
      out.push(foe(cx + Math.sin(a) * r, cz + Math.cos(a) * r));
    }
    return out;
  }
  /* a wave arrives from the far side, spread across it */
  function wave(n, cx, cz) {
    const out = [];
    for (let i = 0; i < n; i++) {
      const a = Math.PI + (i - (n - 1) / 2) * .5 + (Math.random() - .5) * .2;
      out.push(foe(cx + Math.sin(a) * 11, cz + Math.cos(a) * 11));
    }
    G.horn(1);
    return out;
  }
  function champion(key, x, z) {
    const c = CHAMPION[key];
    const e = G.spawn(x, z, true, { ...c.look, title: c.title });
    e.hp = e.max = c.hp; e.title = c.title; e.style = 0;
    G.P.lock = e;
    return e;
  }
  function person(who, x, z, tunic) {
    const h = G.human({ who, variant: 'elder', lod: true, skin: 0x9d6b49, tunic, long: true, sash: 0x80583c, hair: 0x544333, beard: who === 'Gatherer' ? null : 0x675447, hood: 0xd9c9a4 });
    const q = G.nav.open(x, z, .5);
    h.g.position.set(q.x, 0, q.z);
    G.scene.add(h.g);
    E.people.push(h);
    return h;
  }
  function zone(x, z, r, color) {
    const m = new THREE.Mesh(new THREE.RingGeometry(r - .18, r, 48), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .75, side: THREE.DoubleSide, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.position.set(x, .12, z);
    G.scene.add(m); E.meshes.push(m);
    return m;
  }
  /* a stack of sacks and jars that raiders try to break into */
  function stores(x, z) {
    const g = new THREE.Group();
    const sack = new THREE.MeshToonMaterial({ color: 0xc2a46c }), jar = new THREE.MeshToonMaterial({ color: 0xa4552f }), wood = new THREE.MeshToonMaterial({ color: 0x6b4422 });
    const add = (geo, mat, px, py, pz) => { const m = new THREE.Mesh(geo, mat); m.position.set(px, py, pz); m.castShadow = true; g.add(m); return m; };
    add(new THREE.BoxGeometry(2.1, .14, 1.5), wood, 0, .08, 0);
    for (const [px, py, pz] of [[-.6, .45, -.2], [.15, .45, -.3], [-.2, .92, -.25]]) add(new THREE.SphereGeometry(.42, 10, 8), sack, px, py, pz).scale.set(1, .82, .9);
    for (const [px, pz] of [[.7, .25], [.25, .4], [-.7, .42]]) {
      add(new THREE.CylinderGeometry(.16, .24, .62, 10), jar, px, .45, pz);
      add(new THREE.CylinderGeometry(.12, .1, .14, 10), jar, px, .82, pz);
    }
    g.position.set(x, 0, z);
    G.scene.add(g); E.meshes.push(g);
    return g;
  }

  /* ---------- set up one encounter ---------- */
  function start(def, resume) {
    G.clearEnemies(); abort();
    E = { def, resume, t: 0, n: 0, wait: 0, people: [], meshes: [], won: 0 };
    const P = G.P, o = def.z || 0, n0 = G.nav.open(0, 9 + o, .6); // z shifts the fight onto dry ground
    G.resetPlayer(n0.x, n0.z, Math.PI);
    G.caleb.g.position.set(n0.x + 2.5, 0, n0.z + 1.5);
    G.beacon.visible = false; G.hudMode('battle');
    const cx = 0, cz = o;
    let focus = { x: 0, z: o - 4 };

    if (def.type === 'ambush') { wave(def.waves[0], cx, cz + 2); E.n = 1; }
    else if (def.type === 'duel') {
      E.boss = champion(def.champion, 0, o - 5);
      ringOf(def.guards, 0, o - 4, 5, Math.PI / 2);
      focus = E.boss.h.g.position;
    } else if (def.type === 'defend') {
      const q = G.nav.open(0, 4 + o, 1.2);
      E.prize = { x: q.x, z: q.z, hp: 100 };
      stores(q.x, q.z); zone(q.x, q.z, 2.1, 0xffd060);
      const s = G.nav.open(q.x + 3, q.z + 3, .6); G.resetPlayer(s.x, s.z, Math.PI);
      raid(wave(def.waves[0], cx, cz), 2); E.n = 1;
    } else if (def.type === 'chase') {
      E.exit = G.nav.nearestReach({ x: 0, z: 9 }, { x: 0, z: -30 });
      zone(E.exit.x, E.exit.z, 2.4, 0xff4030);
      for (let i = 0; i < def.runners; i++) {
        const e = foe((i - (def.runners - 1) / 2) * 3.5, 2 - i * 1.2);
        e.runner = true; e.hp = e.max = 55; e.head = 2.2 + i * .8; // a short head start, staggered
      }
      ringOf(def.guards, 0, 1, 4.5);
      focus = E.exit;
    } else if (def.type === 'rescue') {
      E.captives = [];
      const spots = [[-9, o - 4], [8, o - 8], [1, o - 15]];
      for (let i = 0; i < def.captives; i++) {
        const h = person('Gatherer', spots[i][0], spots[i][1], [0x99704d, 0x786a50, 0x9a794f][i % 3]), p = h.g.position;
        const c = { h, free: false, hold: 0, guards: [], ring: zone(p.x, p.z, 1.4, 0xffd060) };
        c.guards = ringOf(2, p.x, p.z, 2.6, i);
        for (const g of c.guards) g.post = { x: p.x, z: p.z };
        E.captives.push(c);
      }
      if (def.champion) { const p = E.captives[def.captives - 1].h.g.position, e = champion(def.champion, p.x, p.z - 2); e.post = { x: p.x, z: p.z }; G.P.lock = null; }
      focus = E.captives[1].h.g.position;
    } else if (def.type === 'escort') {
      const s = G.nav.open(1.5, 12, .5);
      const h = person(def.who, s.x, s.z, 0x827055);
      const goal = G.nav.nearestReach({ x: s.x, z: s.z }, { x: -4, z: -18 });
      E.ward = { h, hp: 100, goal, start: { x: s.x, z: s.z }, len: Math.max(1, at(h.g.position, goal.x, goal.z)), route: null, rt: 0, waves: 0 };
      zone(goal.x, goal.z, 2.2, 0x70ff90);
      G.resetPlayer(s.x - 2.5, s.z, Math.PI);
      focus = goal;
    } else if (def.type === 'hold') {
      const q = G.nav.open(0, 1, 1);
      E.spot = { x: q.x, z: q.z, left: def.seconds };
      zone(q.x, q.z, 6, 0x6ad0ff);
      G.resetPlayer(q.x, q.z, Math.PI);
      wave(3, q.x, q.z);
    }
    intro(focus);
  }

  /* a short look at the threat before control is handed over */
  function intro(f) {
    const [who, line] = E.def.intro, mine = E;
    G.hudMode('none'); G.cap(who + ': ' + line, 4.2); G.obj('');
    G.combat.title(E.def.title, 'Skirmish', 3);
    G.setSeq({ t: 0, run(dt) {
      this.t += dt; mine.t += 0;
      const P = G.P.pos, k = Math.min(1, this.t / 3);
      for (const e of G.enemies) G.animate(e.h, dt, 0, { name: e.boss ? 'raise' : 'guard', t: 0 }, false, G.now() + e.max);
      for (const h of mine.people) G.animate(h, dt, 0, null, false, G.now());
      G.animate(G.hero, dt, 0, null, false, G.now());
      if (this.t < 2) G.view(f.x + 4.5 - k * 2, 3.2, f.z + 7.5 - k * 2, f.x, 1.5, f.z);
      else G.view(P.x + 3.2, 3.1, P.z + 6.2, P.x, 1.4, P.z - 4);
      if (this.t >= 3.1) { G.setSeq(null); G.hudMode('battle'); }
    } });
  }

  function raid(list, count) { for (let i = 0; i < Math.min(count, list.length); i++) list[i].raid = true; }

  /* extra behaviour for some enemies; returns true when it has handled this frame */
  function drive(e, dt) {
    if (!E || e.dead || e.state !== 'chase') return false;
    const g = e.h.g, p = g.position, P = G.P.pos;
    const walk = (tx, tz, speed) => {
      const way = G.nav.steer(e, p, { x: tx, y: 0, z: tz }, dt);
      const dx = way.x - p.x, dz = way.z - p.z, d = Math.hypot(dx, dz) || 1;
      p.x += dx / d * speed * dt; p.z += dz / d * speed * dt;
      g.rotation.y += G.angDiff(Math.atan2(dx, dz), g.rotation.y) * Math.min(1, dt * 9);
      G.collide(p, e.r);
    };
    e.cool -= dt;
    if (e.runner) {
      if (e.head > 0) { e.head -= dt; g.rotation.y = Math.atan2(E.exit.x - p.x, E.exit.z - p.z); G.animate(e.h, dt, 0, null, false, G.now() + e.max); return true; }
      walk(E.exit.x, E.exit.z, 3.3);
      G.animate(e.h, dt, 1, null, false, G.now() + e.max);
      if (at(p, E.exit.x, E.exit.z) < 2.2) fail('A runner escaped and raised the alarm.');
      return true;
    }
    const near = at(p, P.x, P.z);
    /* guards stay by their post until you come close */
    if (e.post) {
      if (near < 9 || e.lastHit) { e.post = null; return false; }
      G.animate(e.h, dt, 0, null, false, G.now() + e.max);
      return true;
    }
    if (e.raid) {
      if (near < 2.8 || (e.lastHit && G.now() - e.lastHit < 3)) return false;
      const goal = E.prize || (E.ward && { x: E.ward.h.g.position.x, z: E.ward.h.g.position.z });
      if (!goal) { e.raid = false; return false; }
      const d = at(p, goal.x, goal.z), reach = E.prize ? 2.2 : 1.6;
      let act = null, sp = 0;
      if (d > reach) { walk(goal.x, goal.z, 2.5); sp = .6; }
      else {
        g.rotation.y = Math.atan2(goal.x - p.x, goal.z - p.z);
        e.swing = (e.swing || 0) + dt;
        const u = e.swing % 1.9;
        act = u < 1.2 ? { name: 'wind', t: u / 1.2 } : { name: 'strike', t: (u - 1.2) / .7 };
        if (u < 1.2) e.struck = false;
        else if (!e.struck && u > 1.35) {
          e.struck = true;
          if (E.prize) E.prize.hp -= 5; else E.ward.hp -= 7;
          G.burst(goal.x, 1, goal.z, 0xd8a060, 6, 4);
        }
      }
      G.animate(e.h, dt, sp, act, false, G.now() + e.max);
      return true;
    }
    return false;
  }

  /* ---------- objectives ---------- */
  function update(dt) {
    if (!E) return;
    const def = E.def, P = G.P.pos;
    for (let i = G.enemies.length - 1; i >= 0; i--) {
      const e = G.enemies[i];
      if (e.dead > 3) { G.scene.remove(e.h.g, e.tell); G.enemies.splice(i, 1); }
    }
    if (E.won) {
      E.won -= dt;
      for (const h of E.people) G.animate(h, dt, 0, { name: 'raise', t: 1 }, false, G.now());
      if (E.won <= 0) finish();
      return;
    }
    E.t += dt;
    const left = alive().length;
    const head = def.title + ' · ';

    if (def.type === 'ambush') {
      if (!left) {
        if (E.n < def.waves.length) {
          E.wait += dt;
          if (E.wait > 1.2) { wave(def.waves[E.n++], P.x * .4, P.z * .4); E.wait = 0; G.cap('More of them!', 1.6); }
        } else if (def.champion && !E.boss) { E.boss = champion(def.champion, 0, (def.z || 0) - 8); G.horn(1.4); }
        else return win();
      }
      G.obj(head + (E.boss ? 'Defeat ' + E.boss.title : `Wave ${E.n}/${def.waves.length} · ${left} left`));
    } else if (def.type === 'duel') {
      if (!left) return win();
      G.obj(head + 'Defeat ' + E.boss.title);
    } else if (def.type === 'defend') {
      meter(def.prize, E.prize.hp / 100);
      if (E.prize.hp <= 0) return fail('The ' + def.prize.toLowerCase() + ' were lost.');
      if (!left) {
        if (E.n >= def.waves.length) return win();
        E.wait += dt;
        if (E.wait > 1.2) { raid(wave(def.waves[E.n], 0, def.z || 0), 2 + (E.n > 1)); E.n++; E.wait = 0; G.cap('Another band is coming!', 1.8); }
      }
      G.obj(head + `Protect the ${def.prize.toLowerCase()} · wave ${Math.min(E.n, def.waves.length)}/${def.waves.length}`);
    } else if (def.type === 'chase') {
      const runners = alive().filter(e => e.runner).length;
      if (!runners && !left) return win();
      G.obj(head + (runners ? `Stop the runners before the red ring · ${runners} left` : `Finish the guards · ${left} left`));
    } else if (def.type === 'rescue') {
      let freed = 0, next = null, best = 1e9;
      for (const c of E.captives) {
        const p = c.h.g.position;
        if (c.free) { freed++; G.animate(c.h, dt, 0, { name: 'raise', t: 1 }, false, G.now()); continue; }
        G.animate(c.h, dt, 0, { name: 'hurt', t: 0 }, false, G.now());
        const watched = alive().some(e => at(e.h.g.position, p.x, p.z) < 5);
        const d = at(P, p.x, p.z);
        if (d < best) { best = d; next = c; }
        if (!watched && d < 2) {
          c.hold += dt;
          c.ring.scale.setScalar(Math.max(.2, 1 - c.hold / 1.4));
          if (c.hold > 1.2) { c.free = true; c.ring.visible = false; G.burst(p.x, 1.2, p.z, 0xffe27a, 18, 5); G.tone(660, .3, 'sine', .15, 330); G.cap('Freed!', 1.2); }
        } else { c.hold = 0; c.ring.scale.setScalar(1); }
      }
      if (next) { G.beacon.position.set(next.h.g.position.x, 7, next.h.g.position.z); G.beacon.visible = true; }
      if (freed === def.captives && !left) { G.beacon.visible = false; return win(); }
      G.obj(head + (freed < def.captives ? `Beat the guards, then stand by each captive · ${freed}/${def.captives} freed` : `Finish the fight · ${left} left`));
    } else if (def.type === 'escort') {
      const w = E.ward, p = w.h.g.position;
      meter(def.who, w.hp / 100);
      if (w.hp <= 0) return fail('The ' + def.who.toLowerCase() + ' was struck down.');
      const togo = at(p, w.goal.x, w.goal.z), progress = 1 - togo / w.len;
      const threatened = alive().some(e => at(e.h.g.position, p.x, p.z) < 4.5);
      const far = at(P, p.x, p.z) > 9;
      let moving = 0;
      if (!threatened && !far && togo > 1.2) {
        w.rt -= dt;
        if (!w.route || w.rt <= 0 || !w.route.length) { w.route = G.nav.path(p, w.goal); w.rt = 1; }
        let t = w.route[0] || w.goal;
        if (at(p, t.x, t.z) < .5 && w.route.length > 1) { w.route.shift(); t = w.route[0]; }
        const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz) || 1, s = 2.1 * dt;
        p.x += dx / d * s; p.z += dz / d * s; G.nav.move(p, .4);
        w.h.g.rotation.y += G.angDiff(Math.atan2(dx, dz), w.h.g.rotation.y) * Math.min(1, dt * 8);
        moving = .45;
      }
      G.animate(w.h, dt, moving, threatened ? { name: 'guard', t: 0 } : null, false, G.now());
      const marks = [.18, .55];
      if (w.waves < marks.length && progress > marks[w.waves]) {
        const list = [], n = 3 + w.waves;
        for (let i = 0; i < n; i++) {
          const a = Math.PI * (.5 + i / Math.max(1, n - 1));
          list.push(foe(p.x + Math.sin(a) * 9, p.z + Math.cos(a) * 9));
        }
        raid(list, 1 + w.waves); w.waves++; G.horn(1); G.cap(def.who + ': Ambush!', 1.6);
      }
      G.beacon.position.set(w.goal.x, 7, w.goal.z); G.beacon.visible = true;
      if (togo <= 1.4 && !left) { G.beacon.visible = false; return win(); }
      G.obj(head + (far ? 'Go back. They will not walk on alone.' : left ? `Clear the attackers · ${left} left` : 'Walk with them to the green marker'));
    } else if (def.type === 'hold') {
      const s = E.spot, inside = at(P, s.x, s.z) < 6.2;
      if (inside && s.left > 0) s.left -= dt;
      meter('Time held', 1 - s.left / def.seconds);
      E.wait += dt;
      if (s.left > 4 && (left === 0 && E.wait > 1 || E.wait > 9 && left < 4)) { wave(left ? 2 : 3, s.x, s.z); E.wait = 0; }
      if (s.left <= 0 && !left) return win();
      G.obj(head + (s.left <= 0 ? `Finish them · ${left} left` : inside ? `Hold the circle · ${Math.ceil(s.left)}s` : 'Return to the blue circle'));
    }
  }

  function win() {
    E.won = 3.2;
    const [who, line] = E.def.outro;
    G.cap(who + ': ' + line, 3.2); G.obj('Victory'); G.horn(1.2);
    G.combat.title('Victory', E.def.title, 2.4);
    bar.style.display = 'none'; G.beacon.visible = false;
    G.P.hp = Math.min(100, G.P.hp + 40); G.P.cg = Math.min(100, G.P.cg + 25);
  }
  function finish() {
    const { def, resume } = E;
    done.add(def.key);
    abort(); G.clearEnemies(); G.P.lock = null;
    resume();
  }
  function fail(why) {
    if (!E) return;
    const { def, resume } = E;
    abort();
    G.fail(why, () => start(def, resume));
  }
  function abort() {
    if (!E) return;
    for (const h of E.people) G.scene.remove(h.g);
    for (const m of E.meshes) G.scene.remove(m);
    E = null; bar.style.display = 'none'; G.beacon.visible = false;
  }

  return {
    drive, update, abort,
    get active() { return !!E; },
    get state() { return E; },
    /* true when an encounter has taken over this mission */
    begin(chapter, stage, resume) {
      const key = chapter + ':' + stage, def = ENCOUNTERS[key];
      if (!def || done.has(key)) return false;
      start({ ...def, key }, resume);
      return true;
    },
    reset(chapter) { for (const k of [...done]) if (k.startsWith(chapter + ':')) done.delete(k); },
  };
}
