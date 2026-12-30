// ===== 1. SETUP =====
const PRICE = 250, ROWS = 'ABCDEFGH', SCREEN_Z = -14;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x030306);
const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.1, 200);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
renderer.setSize(innerWidth, innerHeight);
renderer.outputEncoding = THREE.sRGBEncoding;          // correct colours
renderer.toneMapping = THREE.ACESFilmicToneMapping;    // film-like highlights
document.body.prepend(renderer.domElement);

// ===== 2. TEXTURES AND MATERIALS (all drawn in code) =====
function canvasTexture(w, h, draw, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeatX, repeatY);
  return t;
}
const noise = (g, w, h) => {   // random speckles: leather grain and carpet
  for (let x = 0; x < w; x += 2) for (let y = 0; y < h; y += 2) {
    const v = 110 + Math.random() * 90;
    g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, y, 2, 2);
  }
};
const mat = (color, roughness = 0.6, metalness = 0, extra = {}) =>
  new THREE.MeshStandardMaterial({ color: new THREE.Color(color).convertSRGBToLinear(), roughness, metalness, ...extra });

const grain = canvasTexture(128, 128, noise, 3, 3);
const black = mat(0x17151b, 0.4, 0.3);
const gold = mat(0xc9a15a, 0.3, 0.85, { emissive: 0x2a1c06 });
const carpet = mat(0xffffff, 1, 0, { map: canvasTexture(128, 128, g => {
  g.fillStyle = '#17121f'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 500; i++) {
    g.fillStyle = ['#2a1b33', '#3a1c2a', '#1c2236'][i % 3];
    g.fillRect(Math.random() * 128, Math.random() * 128, 3, 3);
  }
}, 10, 6) });
const wallMat = mat(0xffffff, 0.95, 0, { map: canvasTexture(128, 256, g => {
  g.fillStyle = '#0a090d'; g.fillRect(0, 0, 128, 256);
  g.fillStyle = '#221d27'; g.fillRect(4, 4, 120, 122); g.fillRect(4, 132, 120, 120);
  for (let i = 0; i < 1500; i++) { g.fillStyle = 'rgba(255,255,255,.04)'; g.fillRect(Math.random() * 128, Math.random() * 256, 2, 2); }
}, 14, 2) });

carpet.map.encoding = wallMat.map.encoding = THREE.sRGBEncoding;   // keep dark colours dark
function add(geometry, material, x = 0, y = 0, z = 0, parent = scene) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z); parent.add(m); return m;
}

// ===== 3. THEATRE ROOM =====
// Planes are one-sided, so walls and ceiling vanish when the camera is outside them
const plane = (w, h) => new THREE.PlaneGeometry(w, h);
add(plane(21, 35), carpet, 0, -0.5, 3).rotation.x = -Math.PI / 2;
add(plane(21, 35), mat(0x141527, 0.9), 0, 11, 3).rotation.x = Math.PI / 2;
add(plane(35, 11.5), wallMat, -10.5, 5.25, 3).rotation.y = Math.PI / 2;
add(plane(35, 11.5), wallMat, 10.5, 5.25, 3).rotation.y = -Math.PI / 2;
add(plane(21, 11.5), wallMat, 0, 5.25, 20.5).rotation.y = Math.PI;
add(plane(21, 11.5), mat(0x0b0a12, 0.95), 0, 5.25, -14.4);

// Light beam picture used by the wall lamps
const beam = canvasTexture(128, 256, g => {
  [[0, -1], [256, 1]].forEach(([end]) => {
    const fade = g.createLinearGradient(0, 128, 0, end);
    fade.addColorStop(0, 'rgba(255,200,120,.95)'); fade.addColorStop(1, 'rgba(255,170,80,0)');
    g.fillStyle = fade; g.beginPath(); g.moveTo(56, 128); g.lineTo(72, 128); g.lineTo(128, end); g.lineTo(0, end); g.fill();
  });
});
const beamMat = new THREE.MeshBasicMaterial({ map: beam, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.45 });
const glow = new THREE.MeshBasicMaterial({ color: 0xffd9a0 });
[-1, 1].forEach(side => {
  [-9, -1, 7, 15].forEach(z => {                      // wall sconces
    add(plane(2.6, 5), beamMat, side * 10.4, 6, z).rotation.y = -side * Math.PI / 2;
    add(new THREE.BoxGeometry(0.2, 0.55, 0.3), glow, side * 10.4, 6, z);
  });
  add(new THREE.BoxGeometry(0.06, 0.06, 35), gold, side * 10.45, 8.8, 3);  // gold trim
  add(new THREE.BoxGeometry(0.12, 0.05, 32), glow, side * 8, 10.95, 3);    // ceiling strip
  add(new THREE.BoxGeometry(1.1, 9, 0.5), mat(0x4a0d18, 0.85), side * 9.9, 4.5, -14); // curtain
});
for (let x = -5; x <= 5; x += 5) for (let z = -8; z <= 16; z += 4)           // downlights
  add(new THREE.CircleGeometry(0.16, 16), glow, x, 10.97, z).rotation.x = Math.PI / 2;

const house = new THREE.HemisphereLight(0x9a96c8, 0x1a1016, 0.55); scene.add(house);
const key = new THREE.DirectionalLight(0xffe4cc, 0.55); key.position.set(3, 12, -4); scene.add(key);
const screenLight = new THREE.PointLight(0x88aaff, 1.3, 30); screenLight.position.set(0, 5, -11); scene.add(screenLight);

// Reflections: a tiny painted "surroundings" picture gives leather and gold their shine
const envPic = canvasTexture(256, 128, g => {
  g.fillStyle = '#100d18'; g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#7d90b8'; g.fillRect(100, 45, 56, 24);      // the screen
  g.fillStyle = '#e8a860'; [20, 70, 190, 236].forEach(x => g.fillRect(x, 50, 8, 20));
  g.fillStyle = '#6a6076'; g.fillRect(0, 0, 256, 10);        // ceiling
});
envPic.encoding = THREE.sRGBEncoding;
scene.environment = new THREE.PMREMGenerator(renderer).fromEquirectangular(envPic).texture;

// ===== 4. SCREEN: the trailer =====
const video = document.createElement('video');
video.muted = video.loop = video.playsInline = true;
video.setAttribute('playsinline', '');
video.preload = 'auto';
const screenTex = new THREE.VideoTexture(video);
screenTex.encoding = THREE.sRGBEncoding;
add(plane(18.6, 8.2), mat(0x030305, 1), 0, 5.2, -14.25);
// Announcement slide shown before the trailer
const slideTex = canvasTexture(1500, 640, g => {
  const back = g.createRadialGradient(750, 260, 50, 750, 320, 850);
  back.addColorStop(0, '#5a1020'); back.addColorStop(1, '#0c0308');
  g.fillStyle = back; g.fillRect(0, 0, 1500, 640);
  [620, 880].forEach(x => {                       // a pair of eyes
    const oval = (rx, ry, color, dy = 0) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, 195 + dy, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
    oval(100, 125, '#fff8ea'); oval(52, 62, '#c98a2b', 25); oval(28, 34, '#120804', 25);
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x + 18, 195, 13, 0, Math.PI * 2); g.fill();
  });
  g.textAlign = 'center';
  g.fillStyle = '#ffd27a'; g.font = '900 108px system-ui, sans-serif'; g.fillText('ALL EYES THIS SIDE', 750, 460);
  g.fillStyle = '#fff'; g.font = '600 62px system-ui, sans-serif'; g.fillText('please', 750, 550);
});
slideTex.encoding = THREE.sRGBEncoding;
const screenMat = new THREE.MeshBasicMaterial({ map: slideTex, toneMapped: false });
add(plane(18, 7.7), screenMat, 0, 5.2, -14.2);

// Room light: warm for the slide, cool blue for the film
const filmColor = new THREE.Color(0x8899cc);

// Projector window and beam on the back wall, EXIT signs near the front
add(new THREE.BoxGeometry(1.6, 0.8, 0.1), black, 0, 9.3, 20.4);
add(new THREE.CircleGeometry(0.22, 20), new THREE.MeshBasicMaterial({ color: 0xdfe8ff }), 0, 9.3, 20.3).rotation.y = Math.PI;
const exitMat = new THREE.MeshBasicMaterial({ map: canvasTexture(128, 64, g => {
  g.fillStyle = '#0b5c2c'; g.fillRect(0, 0, 128, 64);
  g.fillStyle = '#d8ffe4'; g.font = 'bold 36px sans-serif'; g.textAlign = 'center'; g.fillText('EXIT', 64, 45);
}) });
[-1, 1].forEach(side => {
  add(plane(1.4, 0.7), exitMat, side * 10.4, 4.2, -11).rotation.y = -side * Math.PI / 2;
  add(new THREE.BoxGeometry(0.1, 3.8, 2), black, side * 10.45, 1.6, -11);
});

[-1, 1].forEach(side => [-5, 3, 11, 17].forEach(z => {   // surround speakers
  const speaker = add(new THREE.BoxGeometry(0.45, 0.9, 0.7), black, side * 10.2, 8, z);
  speaker.rotation.z = side * 0.2;
}));
const beamGeo = new THREE.ConeGeometry(Math.SQRT2, 34.5, 4, 1, true);   // light from the projector
beamGeo.rotateY(Math.PI / 4); beamGeo.scale(9, 1, 3.8); beamGeo.rotateX(Math.PI / 2);
beamGeo.applyMatrix4(new THREE.Matrix4().set(1,0,0,0, 0,1,4.1/34.5,0, 0,0,1,0, 0,0,0,1));
add(beamGeo, new THREE.MeshBasicMaterial({ color: 0xaebfff, transparent: true, opacity: 0.018,
  side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }), 0, 7.25, 3.05);

// ===== 5. REALISTIC RECLINER SEAT =====
// A box with rounded, padded edges
function soft(w, h, d, r = 0.07) {
  const b = Math.min(r, d / 2.2), x = w / 2 - b, y = h / 2 - b, c = Math.min(r, x, y);
  const s = new THREE.Shape();
  s.moveTo(-x + c, -y); s.lineTo(x - c, -y); s.quadraticCurveTo(x, -y, x, -y + c);
  s.lineTo(x, y - c); s.quadraticCurveTo(x, y, x - c, y);
  s.lineTo(-x + c, y); s.quadraticCurveTo(-x, y, -x, y - c);
  s.lineTo(-x, -y + c); s.quadraticCurveTo(-x, -y, -x + c, -y);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 2, curveSegments: 3 });
  g.center(); return g;
}
// Move/tilt a part into place
function part(g, x, y, z, rx = 0) {
  g = g.index ? g.toNonIndexed() : g;
  g.rotateX(rx); g.translate(x, y, z); return g;
}
// Join many parts into one shape, so each seat is only 3 draw calls (fast on phones)
function merge(list) {
  const out = new THREE.BufferGeometry();
  ['position', 'normal', 'uv'].forEach(name => {
    const data = [];
    list.forEach(g => { for (const v of g.attributes[name].array) data.push(v); });
    out.setAttribute(name, new THREE.Float32BufferAttribute(data, name === 'uv' ? 2 : 3));
  });
  return out;
}
const leatherParts = [
  part(soft(0.64, 0.22, 0.68), 0, 0.33, -0.02),             // seat cushion
  part(soft(0.62, 0.14, 0.3), 0, 0.22, -0.46, -0.45),       // leg rest
  part(soft(0.58, 0.3, 0.2, 0.09), 0, 1.36, 0.53, 0.18)     // headrest
];
for (let i = 0; i < 4; i++)                                 // ribbed backrest
  leatherParts.push(part(soft(0.66, 0.2, 0.2, 0.085), 0, 0.53 + i * 0.19, 0.34 + i * 0.034, 0.18));
const trimParts = [part(soft(0.6, 0.45, 0.6), 0, 0.02, 0), part(soft(0.68, 0.9, 0.1), 0, 0.75, 0.52, 0.18)];
const goldParts = [];
[-0.41, 0.41].forEach(x => {
  trimParts.push(part(soft(0.17, 0.56, 0.86), x, 0.3, 0));  // armrest
  goldParts.push(part(new THREE.TorusGeometry(0.055, 0.014, 6, 16), x, 0.595, -0.25, Math.PI / 2));
});
const woodParts = [], pipeParts = [];
[-1, 1].forEach(side => {
  leatherParts.push(part(soft(0.1, 0.72, 0.26, 0.045), side * 0.31, 0.83, 0.37, 0.18));   // side bolsters
  leatherParts.push(part(soft(0.11, 0.3, 0.27, 0.05), side * 0.28, 1.35, 0.5, 0.18));     // headrest wings
  leatherParts.push(part(soft(0.15, 0.08, 0.5, 0.035), side * 0.41, 0.61, 0.12));         // arm pads
  woodParts.push(part(soft(0.17, 0.035, 0.34, 0.012), side * 0.41, 0.59, -0.27));         // wooden tray
  pipeParts.push(part(new THREE.CylinderGeometry(0.009, 0.009, 0.72, 5), side * 0.255, 0.84, 0.25, 0.18)); // stitching
  pipeParts.push(part(new THREE.BoxGeometry(0.012, 0.018, 0.72), side * 0.497, 0.2, 0));  // LED strip
});
[-1, 1].forEach(side => {
  goldParts.push(part(new THREE.BoxGeometry(0.008, 0.022, 0.66), side * 0.498, 0.43, 0));     // side inlay
  goldParts.push(part(new THREE.CylinderGeometry(0.035, 0.05, 0.12, 10), side * 0.3, -0.2, 0.2)); // feet
});
goldParts.push(part(new THREE.BoxGeometry(0.5, 0.025, 0.025), 0, 0.14, -0.62));               // foot bar
pipeParts.push(part(new THREE.BoxGeometry(0.36, 0.012, 0.012), 0, 1.36, 0.425, 0.18));        // headrest stitch
const woodGeo = merge(woodParts), pipeGeo = merge(pipeParts);
const leatherGeo = merge(leatherParts), trimGeo = merge(trimParts), goldGeo = merge(goldParts);
const COLORS = { available: 0x8e0f22, selected: 0xff8a12, booked: 0x45454e };

// ===== 6. SEATING PLAN (copied from the PVR screenshot) =====
// Listed from the screen (row A) to the back (row N)
// section, seats in row, bestseller numbers, sold numbers, extra gap before the row
const ALL12 = [1,2,3,4,5,6,7,8,9,10,11,12];
const PLAN = [
  ['Classic', 12, [], []],
  ['Classic', 12, [4,5,6,7,8,9], []],
  ['Prime', 12, [], [], 1],
  ['Prime', 12, [], []],
  ['Prime', 12, [], []],
  ['Prime', 12, [], []],
  ['Prime', 12, [5,6], []],
  ['Prime', 12, [], ALL12],
  ['Prime', 15, [6,9,10,11,12], [7,8]],
  ['Extra legroom', 15, [7,8,9], [], 1.6],
  ['Prime plus', 15, [7,8,9], [], 1],
  ['Prime plus', 15, [7,8], []],
  ['Prime plus', 15, [7,8,9], []],
  ['Prime plus', 15, [2,6,7,8,9,10,11], []]
];
const FLIP = false;   // set true to mirror the hall left to right
const seats = [], moving = new Set();
const gemGeo = new THREE.OctahedronGeometry(0.1);
gemGeo.scale(1, 1.7, 1);
const gemMat = new THREE.MeshBasicMaterial({ color: 0xff9d1c });
const TOTAL = PLAN.reduce((sum, row) => sum + row[1], 0);
function instances(geometry, material) {
  const m = new THREE.InstancedMesh(geometry, material, TOTAL);
  m.frustumCulled = false; scene.add(m); return m;
}
const quilt = canvasTexture(64, 64, g => {       // diamond stitching pressed into the leather
  g.fillStyle = '#ddd'; g.fillRect(0, 0, 64, 64);
  g.strokeStyle = '#333'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(64, 64); g.moveTo(64, 0); g.lineTo(0, 64); g.stroke();
}, 7, 7);
const shadowMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTexture(64, 64, g => {
  const s = g.createRadialGradient(32, 32, 4, 32, 32, 32);
  s.addColorStop(0, 'rgba(0,0,0,.75)'); s.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = s; g.fillRect(0, 0, 64, 64);
}) });
const shadowGeo = new THREE.PlaneGeometry(1.25, 1.5); shadowGeo.rotateX(-Math.PI / 2); shadowGeo.translate(0, -0.23, 0);
const leatherMesh = instances(leatherGeo, new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.48,
  bumpMap: quilt, bumpScale: 0.0025, envMapIntensity: 0.8 }));
const others = [instances(trimGeo, black), instances(goldGeo, gold),
  instances(woodGeo, mat(0x4a2614, 0.25, 0.1)), instances(pipeGeo, mat(0xe0b870, 0.35, 0.6, { emissive: 0x4a3208 })),
  instances(shadowGeo, shadowMat)];
const matrix = new THREE.Matrix4(), colour = new THREE.Color();
const ledMat = new THREE.MeshBasicMaterial({ color: 0x3d8bff });
const bestMat = new THREE.MeshBasicMaterial({ color: 0xffd23f });

// Floating text for row letters and section names
function label(text, x, y, z, size) {
  const map = canvasTexture(512, 64, g => {
    g.fillStyle = '#e8e2ff'; g.font = 'bold 42px sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 32);
  });
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map }));
  sprite.position.set(x, y, z); sprite.scale.set(size * 8, size, 1); scene.add(sprite);
}

let z = -6;
PLAN.forEach(([section, count, best, sold, gap = 0], r) => {
  const letter = String.fromCharCode(65 + r), y = r * 0.35;
  z += (r ? 1.5 : 0) + gap;
  const depth = 1.52 + gap;                      // step also fills the walkway
  add(new THREE.BoxGeometry(21, y + 0.25, depth), carpet, 0, (y + 0.25) / 2 - 0.5, z - gap / 2);
  add(new THREE.BoxGeometry(21, 0.02, 0.04), black, 0, y - 0.24, z - gap - 0.76);
  [-8.8, 8.8].forEach(x => add(new THREE.BoxGeometry(1.1, 0.04, 0.06), ledMat, x, y - 0.22, z - gap - 0.74));
  label(letter, FLIP ? 8.1 : -8.1, y + 0.6, z, 0.65);
  if (!PLAN[r - 1] || PLAN[r - 1][0] !== section) label(section, FLIP ? -9 : 9, y + 1, z, 0.5);

  for (let n = 1; n <= count; n++) {
    const column = n + (15 - count);             // 12-seat rows start at column 4
    const position = new THREE.Vector3((column - 8) * (FLIP ? -1 : 1), y, z);
    const index = seats.length, bestseller = best.includes(n);
    matrix.makeTranslation(position.x, y, z);
    [leatherMesh, ...others].forEach(m => m.setMatrixAt(index, matrix));
    if (bestseller) add(new THREE.BoxGeometry(0.34, 0.06, 0.02), bestMat, position.x, y + 1.2, z + 0.65);
    const seat = { position, userData: { id: letter + n, index, state: sold.includes(n) ? 'booked' : 'available',
                   info: section + (bestseller ? ', bestseller' : '') } };
    seats.push(seat); paint(seat);
  }
});
function paint(seat) {
  const { index, state } = seat.userData;
  colour.setHex(COLORS[state]).convertSRGBToLinear();
  leatherMesh.setColorAt(index, colour);
  leatherMesh.instanceColor.needsUpdate = true;
  moving.add(seat);                              // let the spring animate it
  if (state === 'selected' && !seat.gem) {
    seat.gem = add(gemGeo, gemMat, seat.position.x, seat.position.y + 1.9, seat.position.z);
  } else if (state !== 'selected' && seat.gem) { scene.remove(seat.gem); seat.gem = null; }
}

function animateSeats(dt, time) {
  moving.forEach(seat => {
    const goal = seat.userData.state === 'selected' ? 0.14 : 0;
    seat.lift = seat.lift || 0; seat.speed = seat.speed || 0;
    seat.speed = (seat.speed + (goal - seat.lift) * 200 * dt) * Math.exp(-9 * dt);   // bouncy spring
    seat.lift += seat.speed * dt;
    matrix.makeTranslation(seat.position.x, seat.position.y + seat.lift, seat.position.z);
    [leatherMesh, ...others.slice(0, 4)].forEach(m => {   // the shadow stays on the floor
      m.setMatrixAt(seat.userData.index, matrix); m.instanceMatrix.needsUpdate = true;
    });
    if (Math.abs(goal - seat.lift) < 0.001 && Math.abs(seat.speed) < 0.01) moving.delete(seat);
  });
  seats.forEach(seat => {
    if (!seat.gem) return;
    seat.gem.rotation.y = time / 500;
    seat.gem.position.y = seat.position.y + 1.9 + Math.sin(time / 300 + seat.userData.index) * 0.08;
  });
}

// Pleated velvet curtains that open when you enter
const curtains = [-1, 1].map(side => {
  const g = new THREE.PlaneGeometry(9.5, 8.8, 90, 1), pos = g.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.sin(pos.getX(i) * 8) * 0.14);
  g.computeVertexNormals();
  const curtain = add(g, mat(0x6e0b1c, 0.8, 0), side * 4.75, 5.1, -13.9);
  curtain.userData.side = side; return curtain;
});
let openTarget = 0, opened = 0;
function animateCurtains(dt) {
  opened = clamp(opened + (openTarget ? dt / 3.5 : 0), 0, 1);
  const k = opened * opened * (3 - 2 * opened), width = 1 - 0.9 * k;
  curtains.forEach(c => { c.scale.x = width; c.position.x = c.userData.side * (9.5 - 4.75 * width); });
}

// ===== 7. CAMERA: map orbit and seat view =====
let inSeat = false, viewing = null, tween = null;
let yaw = 0, pitch = 0.8, zoom = 1;   // map orbit
let lookX = 0, lookY = 0;                 // head turning in seat view
function view() {
  if (!inSeat) {
    const target = new THREE.Vector3(0, 1.5, 3);
    const d = 30 * zoom * Math.max(1, 0.75 / camera.aspect);
    const position = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(d).add(target);
    return { position, target, fov: 48 };
  }
  const position = viewing.position.clone(); position.y += 1.5;
  const dir = new THREE.Vector3(0, 4.6, SCREEN_Z).sub(position);
  const a = Math.atan2(dir.x, -dir.z) + lookX, b = Math.atan2(dir.y, Math.hypot(dir.x, dir.z)) + lookY;
  const target = new THREE.Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)).add(position);
  return { position, target, fov: Math.min(100, THREE.MathUtils.radToDeg(2 * Math.atan(0.84 / camera.aspect))) };
}
const now = view();
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let spinX = 0, spinY = 0;                     // leftover speed after you let go
function fly(ms = 2600) {
  spinX = spinY = 0;
  tween = { from: { position: now.position.clone(), target: now.target.clone(), fov: now.fov }, start: performance.now(), ms: calm ? 1 : ms };
}

// ===== 8. TOUCH AND MOUSE =====
const el = renderer.domElement, fingers = new Map(), ray = new THREE.Raycaster();
let travelled = 0, pinch = 0, touring = false; spinX = spinY = 0;
const clamp = THREE.MathUtils.clamp;
el.onpointerdown = e => {
  if (!fingers.size) travelled = 0;
  touring = false;
  fingers.set(e.pointerId, e); el.setPointerCapture(e.pointerId);
};
el.onpointermove = e => {
  const old = fingers.get(e.pointerId); if (!old) return;
  const dx = e.clientX - old.clientX, dy = e.clientY - old.clientY;
  fingers.set(e.pointerId, e); travelled += Math.abs(dx) + Math.abs(dy);
  if (fingers.size > 1) {                     // two fingers = zoom
    const [p, q] = [...fingers.values()], d = Math.hypot(p.clientX - q.clientX, p.clientY - q.clientY);
    if (pinch && !inSeat) zoom = clamp(zoom * pinch / d, 0.45, 1.3);
    pinch = d; travelled = 99;
  } else if (inSeat) {
    lookX -= dx * 0.004; spinX = -dx * 0.004; lookY = clamp(lookY + dy * 0.003, -1.2, 1.2);
  } else {
    yaw -= dx * 0.005; spinX = -dx * 0.005; pitch = clamp(pitch + dy * 0.004, 0.12, 1.45);
  }
};
el.onpointerup = el.onpointercancel = e => {
  fingers.delete(e.pointerId); pinch = 0;
  if (e.type === 'pointercancel' || inSeat || fingers.size || travelled > 10) return;
  ray.setFromCamera({ x: e.clientX / innerWidth * 2 - 1, y: 1 - e.clientY / innerHeight * 2 }, camera);
  const hit = ray.intersectObject(leatherMesh)[0];
  if (hit) toggle(seats[hit.instanceId]);
};
el.onwheel = e => { if (!inSeat) zoom = clamp(zoom + e.deltaY * 0.001, 0.45, 1.3); };

// ===== 9. BOOKING UI =====
const $ = id => document.getElementById(id);
let selected = [];
function toggle(seat) {
  const d = seat.userData;
  if (d.state === 'booked') { $('hint').textContent = d.id + ' is already booked'; return; }
  d.state = d.state === 'selected' ? 'available' : 'selected';
  selected = d.state === 'selected' ? [...selected, seat] : selected.filter(s => s !== seat);
  $('hint').textContent = (d.state === 'selected' ? 'Selected ' : 'Removed ') + d.id + ' (' + d.info + ')';
  paint(seat); ui();
}
function ui() {
  $('picked').textContent = selected.length ? selected.map(s => s.userData.id).join(', ') : 'No seats selected';
  $('total').textContent = '₹' + (selected.length * PRICE).toLocaleString('en-IN');
  $('book').disabled = !selected.length;
  $('preview').disabled = !inSeat && !selected.length;
  $('preview').textContent = inSeat ? 'Back to Map' : 'Preview from seat';
  $('nav').hidden = !inSeat;
  if (inSeat) {
    const d = viewing.userData;
    $('pick').textContent = d.state === 'booked' ? d.id + ' booked' : (d.state === 'selected' ? 'Remove ' : 'Select ') + d.id;
    $('pick').disabled = d.state === 'booked';
  }
}
function sit(seat) { viewing = seat; inSeat = true; lookX = lookY = 0; fly(); $('hint').textContent = `Seat ${seat.userData.id}, ${seat.userData.info}. Drag to look around`; ui(); }
function leave() { inSeat = false; fly(); $('hint').textContent = 'Drag to rotate, pinch or scroll to zoom'; ui(); }
const step = n => sit(seats[(seats.indexOf(viewing) + n + seats.length) % seats.length]);
$('preview').onclick = () => inSeat ? leave() : sit(selected[selected.length - 1]);
$('prev').onclick = () => step(-1);
$('next').onclick = () => step(1);
$('pick').onclick = () => toggle(viewing);
$('book').onclick = () => {
  $('summary').textContent = `Seats ${$('picked').textContent}. Total ${$('total').textContent}. Demo only, no payment taken.`;
  selected.forEach(s => { s.userData.state = 'booked'; paint(s); });
  selected = []; if (inSeat) leave(); else ui();
  $('done').showModal();
};
let lightsOn = false;
$('lights').onclick = () => {
  lightsOn = !lightsOn;
  $('lights').textContent = 'Lights: ' + (lightsOn ? 'on' : 'off');
};
let slideTimer;
function showSlide() { clearTimeout(slideTimer); video.pause(); screenMat.map = slideTex; }
function startFilm() { video.play().catch(() => { video.muted = true; video.play(); }); }
$('enter').onclick = () => {
  $('intro').remove();
  openTarget = 1;                                   // curtains open
  now.position.set(-9, 10, 18); now.target.set(0, 4, -12); fly(4200);   // opening shot
  video.muted = false;
  // Phones only allow sound if the video is first started by a tap
  video.play().catch(() => { video.muted = true; return video.play(); }).then(() => {
    video.currentTime = 0; showSlide();
    slideTimer = setTimeout(startFilm, 6000);
  });
};
$('slide').onclick = showSlide;
video.onvolumechange = () => $('sound').textContent = 'Sound: ' + (video.muted ? 'off' : 'on');
video.onplaying = () => { clearTimeout(slideTimer); screenMat.map = screenTex; $('play').textContent = 'Pause'; };
video.onpause = () => $('play').textContent = 'Play';
$('play').onclick = () => video.paused ? startFilm() : video.pause();
$('sound').onclick = () => video.muted = !video.muted;
$('choose').onclick = () => $('file').click();
$('file').onchange = e => {
  const file = e.target.files[0]; if (!file) return;
  video.src = URL.createObjectURL(file);
  screenTex.repeat.set(1, 1); screenTex.offset.set(0, 0);   // show the whole picture
  video.play();
};
video.onerror = () => $('hint').textContent = 'Trailer did not load. Tap Choose video.';
$('tour').onclick = () => touring = !touring;
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; renderer.setSize(innerWidth, innerHeight); });

// ===== 10. ANIMATION LOOP =====
let last = 0, frames = 0, since = 0;
function loop(time) {
  const dt = Math.min((time - last) / 1000, 0.05); last = time;
  if (touring) { if (inSeat) lookX += dt * 0.25; else yaw += dt * 0.25; }
  frames++;
  filmColor.set(screenMat.map === slideTex ? 0xe8734d : 0x8899cc);
  screenLight.color.lerp(filmColor, 0.06);
  if (time - since > 3000) {          // check speed every 3 seconds
    const ratio = renderer.getPixelRatio();
    if (frames / ((time - since) / 1000) < 45 && ratio > 0.75) renderer.setPixelRatio(Math.max(0.75, ratio - 0.25));
    frames = 0; since = time;
  }
  requestAnimationFrame(loop);
  const goal = view();
  if (tween) {
    const p = clamp((performance.now() - tween.start) / tween.ms, 0, 1);
    const k = p * p * p * (p * (p * 6 - 15) + 10);   // very smooth start and stop
   // ease in and out
    now.position.lerpVectors(tween.from.position, goal.position, k);
    now.target.lerpVectors(tween.from.target, goal.target, k);
    now.fov = THREE.MathUtils.lerp(tween.from.fov, goal.fov, k);
    now.position.y += Math.sin(Math.PI * k) * Math.min(2.5, tween.from.position.distanceTo(goal.position) * 0.1);   // swoop
    if (p === 1) tween = null;
  } else Object.assign(now, goal);
  if (!fingers.size && Math.abs(spinX) > 0.0001) {   // keep gliding, then slow down
    if (inSeat) lookX += spinX; else yaw += spinX;
    spinX *= Math.exp(-5 * dt);
  }
  animateSeats(dt, time);
  animateCurtains(dt);
  const glowTo = lightsOn ? 1.3 : screenMat.map === slideTex ? 0.8 : 0.4;   // lights dim for the film
  house.intensity += (glowTo - house.intensity) * Math.min(1, dt * 2);
  camera.position.copy(now.position); camera.lookAt(now.target);
  camera.fov = now.fov; camera.updateProjectionMatrix();
  renderer.render(scene, camera);
}
ui();
requestAnimationFrame(loop);
