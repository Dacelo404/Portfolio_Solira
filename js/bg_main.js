import * as THREE from 'three';

const canvas = document.getElementById('bgCanvas');
const container = canvas.parentElement;

// 1. Setup Renderer & Scene
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setSize(container.offsetWidth, container.offsetHeight);
renderer.setClearColor(0x04080f, 1);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, container.offsetWidth / container.offsetHeight, 0.01, 50);
camera.position.z = 2; // Adjusted for a better view of both systems

// 2. Mouse Tracking
const mouse = new THREE.Vector2(-1000, -1000);
window.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
});

// --- SYSTEM A: THE STREAKS (Your Original Logic) ---
const STREAK_COUNT = 400; 
const streaks = [];

function makeStreak() {
    const x = (Math.random() - 0.5) * 12; // Spread across the width
    const yStart = (Math.random() - 0.5) * 10;
    const length = 0.5 + Math.random() * 2.0;

    const geo = new THREE.BufferGeometry();
    // Vertical line: x is the same for both points, y differs by length
    geo.setAttribute('position', new THREE.Float32BufferAttribute([x, yStart, -2, x, yStart + length, -2], 3));

    const isBlue = Math.random() < 0.35;
    const brightness = 0.1 + Math.random() * 0.7; // Dialed down for subtlety
    let color = isBlue 
        ? new THREE.Color(0.1, 0.2, 0.5) 
        : new THREE.Color(brightness, brightness, brightness + 0.1);

    const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0 });
    const line = new THREE.Line(geo, mat);
    scene.add(line);

    return {
        line,
        x,
        yStart,
        length,
        maxOpacity: 0.1 + Math.random() * 0.4, // Very subtle
        speed: 0.001 + Math.random() * 0.004, // Slower movement
        life: Math.random(),
    };
}

for (let i = 0; i < STREAK_COUNT; i++) streaks.push(makeStreak());

// --- SYSTEM B: AMBIENT PARTICLES (Interactive Glow) ---
const PARTICLE_COUNT = 1200;
const pPos = new Float32Array(PARTICLE_COUNT * 3);
const pHome = new Float32Array(PARTICLE_COUNT * 3);

for (let i = 0; i < PARTICLE_COUNT; i++) {
    const i3 = i * 3;
    // Spread particles across the viewable area
    pPos[i3] = pHome[i3] = (Math.random() - 0.5) * 10;
    pPos[i3 + 1] = pHome[i3 + 1] = (Math.random() - 0.5) * 10;
    pPos[i3 + 2] = pHome[i3 + 2] = (Math.random() - 0.5) * 2;
}

const pGeo = new THREE.BufferGeometry();
pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));

// Create glow texture
const createGlow = () => {
    const canvas = document.createElement('canvas');
    canvas.width = 32; canvas.height = 32;
    const ctx = canvas.getContext('2d');
    const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(canvas);
};

const pMat = new THREE.PointsMaterial({
    size: 0.04,
    map: createGlow(),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    opacity: 0.4
});

const ambientParticles = new THREE.Points(pGeo, pMat);
scene.add(ambientParticles);

// --- ANIMATION ---
function animate() {
    requestAnimationFrame(animate);
    const time = Date.now() * 0.001;

    streaks.forEach(s => {
        s.life += s.speed;
        if (s.life > 1.0) s.life = 0;

        // Move the lines slowly downwards
        const currentY = s.yStart - (s.life * 2);
        const pos = s.line.geometry.attributes.position.array;
        pos[1] = currentY;           // Point 1 Y
        pos[4] = currentY + s.length; // Point 2 Y
        s.line.geometry.attributes.position.needsUpdate = true;

        // Simple Fade In/Out
        let op = Math.sin(s.life * Math.PI) * s.maxOpacity;
        s.line.material.opacity = op;
    });

    // Update Particles
    const positions = pGeo.attributes.position.array;
    const vector = new THREE.Vector3(mouse.x, mouse.y, 0.5).unproject(camera);
    const dir = vector.sub(camera.position).normalize();
    const distZ = -camera.position.z / dir.z;
    const mWorld = camera.position.clone().add(dir.multiplyScalar(distZ));

    for (let i = 0; i < PARTICLE_COUNT; i++) {
        const i3 = i * 3;
        
        // Idle drift
        positions[i3 + 1] += Math.sin(time + positions[i3]) * 0.001;

        // Mouse Repulsion
        const dx = positions[i3] - mWorld.x;
        const dy = positions[i3 + 1] - mWorld.y;
        const d = Math.sqrt(dx * dx + dy * dy);

        if (d < 1.2) {
            const f = (1.2 - d) * 0.03;
            positions[i3] += dx * f;
            positions[i3 + 1] += dy * f;
        } else {
            // Lerp back home
            positions[i3] += (pHome[i3] - positions[i3]) * 0.02;
            positions[i3 + 1] += (pHome[i3 + 1] - positions[i3 + 1]) * 0.02;
        }
    }

    pGeo.attributes.position.needsUpdate = true;
    renderer.render(scene, camera);
}

// Resize Handling
window.addEventListener('resize', () => {
    camera.aspect = container.offsetWidth / container.offsetHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.offsetWidth, container.offsetHeight);
});

animate();

