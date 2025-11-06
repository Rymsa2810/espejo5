let video = document.getElementById("video");
let ad = document.getElementById("ad");
let threeRoot = document.getElementById("three-root");
let neonMessage = document.getElementById("neonMessage");

let facePresent = false;
let lastFaceTime = 0;
let emitterPos = { x: window.innerWidth / 2, y: window.innerHeight / 2 };

// Mensajes motivacionales
const phrases = [
  "¡Eres imparable! 💪",
  "¡Hoy brillas más que nunca! ✨",
  "¡Sigue avanzando, lo estás logrando! 🚀",
  "¡Tu energía inspira a todos! 🌈",
  "¡Nada te detiene! 🔥"
];

// === Inicializa cámara ===
async function startCamera() {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      video: { width: 1920, height: 1080 },
      audio: false,
    });
    video.srcObject = stream;
    await video.play();
    console.log("Cámara iniciada");
    startFaceMesh();
  } catch (err) {
    console.error("Error con la cámara", err);
    showAd();
  }
}

// === Configura Three.js ===
const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
renderer.setSize(window.innerWidth, window.innerHeight);
threeRoot.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera3 = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  1,
  2000
);
camera3.position.z = 1000;

// Partículas
const particles = [];
function makeHeart(color = "#ff2d95") {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = color;
  ctx.beginPath();
  const x = size / 2,
    y = size / 2,
    s = size / 3;
  ctx.moveTo(x, y + s / 6);
  ctx.bezierCurveTo(x + s, y - s / 2, x + s * 1.6, y + s, x, y + s * 1.4);
  ctx.bezierCurveTo(x - s * 1.6, y + s, x - s, y - s / 2, x, y + s / 6);
  ctx.closePath();
  ctx.fill();
  return new THREE.CanvasTexture(canvas);
}

function emitBurst(x, y) {
  const colors = ["#ff2d95", "#00f0ff", "#ffd166", "#8aff6b", "#ffffff"];
  const tex = makeHeart(colors[Math.floor(Math.random() * colors.length)]);
  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    depthTest: false,
  });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(80, 80, 1);
  sprite.position.set(
    (x / window.innerWidth) * 2 - 1,
    -(y / window.innerHeight) * 2 + 1,
    0
  );
  sprite.position.unproject(camera3);
  sprite.userData = {
    life: 2,
    age: 0,
    vel: new THREE.Vector3((Math.random() - 0.5) * 8, 8, 0),
  };
  scene.add(sprite);
  particles.push(sprite);
}

// Animación
function animate() {
  requestAnimationFrame(animate);
  const dt = 0.016;
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.userData.age += dt;
    p.position.addScaledVector(p.userData.vel, dt * 60);
    p.material.opacity = 1 - p.userData.age / p.userData.life;
    if (p.userData.age > p.userData.life) {
      scene.remove(p);
      particles.splice(i, 1);
    }
  }
  renderer.render(scene, camera3);
}
animate();

// === FaceMesh ===
function startFaceMesh() {
  const faceMesh = new FaceMesh({
    locateFile: (file) =>
      `https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/${file}`,
  });
  faceMesh.setOptions({
    maxNumFaces: 1,
    refineLandmarks: true,
    minDetectionConfidence: 0.6,
    minTrackingConfidence: 0.5,
  });
  faceMesh.onResults(onResults);

  const camera = new Camera(video, {
    onFrame: async () => {
      await faceMesh.send({ image: video });
    },
    width: 1280,
    height: 720,
  });
  camera.start();
}

function onResults(results) {
  const now = performance.now();
  if (results.multiFaceLandmarks && results.multiFaceLandmarks.length > 0) {
    const lm = results.multiFaceLandmarks[0][1];
    emitterPos.x = lm.x * window.innerWidth;
    emitterPos.y = lm.y * window.innerHeight;
    if (!facePresent) {
      facePresent = true;
      showMessage();
      hideAd();
      emitBurst(emitterPos.x, emitterPos.y);
    }
    lastFaceTime = now;
  } else {
    if (facePresent && now - lastFaceTime > 1000) {
      facePresent = false;
      hideMessage();
      showAd();
    }
  }
}

function showMessage() {
  const text = phrases[Math.floor(Math.random() * phrases.length)];
  neonMessage.textContent = text;
  neonMessage.classList.remove("hidden");
  setTimeout(() => neonMessage.classList.add("show"), 100);
}

function hideMessage() {
  neonMessage.classList.remove("show");
  setTimeout(() => neonMessage.classList.add("hidden"), 700);
}

function showAd() {
  ad.style.display = "block";
  ad.play().catch(() => {});
  renderer.domElement.style.opacity = 0.1;
}

function hideAd() {
  ad.style.display = "none";
  ad.pause();
  renderer.domElement.style.opacity = 1;
}

// === Iniciar ===
startCamera();
