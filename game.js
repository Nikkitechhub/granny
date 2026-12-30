import * as THREE from "three";

// -----------------------------
// GAME SETTINGS
// -----------------------------

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x080808);
scene.fog = new THREE.Fog(0x080808, 3, 25);

const camera = new THREE.PerspectiveCamera(
    75,
    window.innerWidth / window.innerHeight,
    0.1,
    100
);

camera.position.set(0, 1.7, 8);

const renderer = new THREE.WebGLRenderer({
    antialias: true
});

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

document.body.appendChild(renderer.domElement);

// -----------------------------
// LIGHTING
// -----------------------------

const ambient = new THREE.AmbientLight(0x555566, 0.5);
scene.add(ambient);

const moonLight = new THREE.DirectionalLight(0x8899bb, 1);
moonLight.position.set(5, 10, 5);
moonLight.castShadow = true;
scene.add(moonLight);

const flashlight = new THREE.SpotLight(
    0xffffff,
    35,
    18,
    Math.PI / 7,
    0.5,
    1
);

flashlight.castShadow = true;
scene.add(flashlight);
scene.add(flashlight.target);

// -----------------------------
// MATERIALS
// -----------------------------

const wallMaterial = new THREE.MeshStandardMaterial({
    color: 0x444044,
    roughness: 0.95
});

const floorMaterial = new THREE.MeshStandardMaterial({
    color: 0x292525,
    roughness: 1
});

const woodMaterial = new THREE.MeshStandardMaterial({
    color: 0x493020
});

const redMaterial = new THREE.MeshStandardMaterial({
    color: 0x990000,
    roughness: 0.8
});

// -----------------------------
// HOUSE
// -----------------------------

function createBox(x, y, z, w, h, d, material) {

    const geometry = new THREE.BoxGeometry(w, h, d);

    const mesh = new THREE.Mesh(geometry, material);

    mesh.position.set(x, y, z);

    mesh.castShadow = true;
    mesh.receiveShadow = true;

    scene.add(mesh);

    return mesh;
}

// Floor
createBox(0, -0.25, 0, 24, 0.5, 24, floorMaterial);

// Exterior walls
const wallHeight = 5;

const walls = [];

function addWall(x, z, w, d) {

    const wall = createBox(
        x,
        wallHeight / 2,
        z,
        w,
        wallHeight,
        d,
        wallMaterial
    );

    walls.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - d / 2,
        maxZ: z + d / 2
    });

    return wall;
}

addWall(0, -12, 24, 0.5);
addWall(0, 12, 24, 0.5);
addWall(-12, 0, 0.5, 24);
addWall(12, 0, 0.5, 24);

// Interior partitions
addWall(-5, 2, 0.3, 10);
addWall(5, -2, 0.3, 10);
addWall(0, -4, 10, 0.3);

// -----------------------------
// FURNITURE
// -----------------------------

function createFurniture() {

    // Table
    createBox(-8, 1, 7, 3, 0.3, 2, woodMaterial);
    createBox(-9, 0.45, 6.3, 0.2, 0.9, 0.2, woodMaterial);
    createBox(-7, 0.45, 6.3, 0.2, 0.9, 0.2, woodMaterial);

    // Bed
    createBox(8, 0.5, 6, 4, 0.5, 3, woodMaterial);
    createBox(8, 0.85, 6, 3.8, 0.2, 2.8,
        new THREE.MeshStandardMaterial({
            color: 0x554455
        })
    );

    // Cupboard
    createBox(-8, 2, -7, 3, 4, 1.5, woodMaterial);

    // Interior ceiling lamps
    for (const [x, z] of [[0, 0], [-8, -8], [8, 8]]) {

        const light = new THREE.PointLight(0xffaa66, 8, 10);
        light.position.set(x, 4, z);
        scene.add(light);

        createBox(x, 4.8, z, 0.7, 0.2, 0.7, redMaterial);
    }
}

createFurniture();

// -----------------------------
// PLAYER
// -----------------------------

let yaw = 0;
let pitch = 0;

const player = {
    speed: 4,
    radius: 0.4,
    hasKey: false,
    alive: true,
    escaped: false
};

const keys = {};

window.addEventListener("keydown", (e) => {
    keys[e.code] = true;

    if (e.code === "KeyE") {
        interact();
    }
});

window.addEventListener("keyup", (e) => {
    keys[e.code] = false;
});

// Mouse look
document.addEventListener("mousemove", (e) => {

    if (document.pointerLockElement !== document.body) return;

    yaw -= e.movementX * 0.002;
    pitch -= e.movementY * 0.002;

    pitch = Math.max(
        -Math.PI / 2 + 0.1,
        Math.min(Math.PI / 2 - 0.1, pitch)
    );

    camera.rotation.order = "YXZ";
    camera.rotation.y = yaw;
    camera.rotation.x = pitch;
});

// -----------------------------
// COLLISION
// -----------------------------

function collides(x, z) {

    if (
        x < -11.3 ||
        x > 11.3 ||
        z < -11.3 ||
        z > 11.3
    ) {
        return true;
    }

    for (const wall of walls) {

        const closestX = Math.max(
            wall.minX,
            Math.min(x, wall.maxX)
        );

        const closestZ = Math.max(
            wall.minZ,
            Math.min(z, wall.maxZ)
        );

        const dx = x - closestX;
        const dz = z - closestZ;

        if (
            dx * dx + dz * dz <
            player.radius * player.radius
        ) {
            return true;
        }
    }

    return false;
}

// -----------------------------
// KEY OBJECT
// -----------------------------

const keyGroup = new THREE.Group();

const keyRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.25, 0.07, 8, 20),
    new THREE.MeshStandardMaterial({
        color: 0xffcc00,
        metalness: 0.8,
        roughness: 0.2,
        emissive: 0x553300
    })
);

keyRing.rotation.x = Math.PI / 2;
keyGroup.add(keyRing);

const keyStem = new THREE.Mesh(
    new THREE.BoxGeometry(0.55, 0.08, 0.08),
    new THREE.MeshStandardMaterial({
        color: 0xffcc00,
        metalness: 0.8
    })
);

keyStem.position.x = 0.35;
keyGroup.add(keyStem);

keyGroup.position.set(8, 1, 8);
scene.add(keyGroup);

// -----------------------------
// EXIT DOOR
// -----------------------------

const door = createBox(
    0,
    2,
    -11.65,
    2.5,
    4,
    0.3,
    woodMaterial
);

let doorOpen = false;

// -----------------------------
// ENEMY
// -----------------------------

const enemy = new THREE.Group();

// Body
const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.55, 1.7, 10),
    redMaterial
);

body.position.y = 1.3;
body.castShadow = true;
enemy.add(body);

// Head
const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.48, 16, 16),
    new THREE.MeshStandardMaterial({
        color: 0xb6a4a0
    })
);

head.position.y = 2.4;
enemy.add(head);

// Eyes
for (const x of [-0.18, 0.18]) {

    const eye = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 8, 8),
        new THREE.MeshBasicMaterial({
            color: 0xff0000
        })
    );

    eye.position.set(x, 2.45, 0.4);
    enemy.add(eye);
}

enemy.position.set(-8, 0, -8);
scene.add(enemy);

// -----------------------------
// GAME VARIABLES
// -----------------------------

let gameRunning = false;
let messageTimer = 0;

const clock = new THREE.Clock();

const objective = document.getElementById("objective");
const keyStatus = document.getElementById("keyStatus");
const message = document.getElementById("message");

function showMessage(text) {

    message.textContent = text;
    messageTimer = 2;
}

// -----------------------------
// INTERACTION
// -----------------------------

function interact() {

    if (!gameRunning || !player.alive) return;

    const playerPosition = camera.position;

    const keyDistance = playerPosition.distanceTo(
        keyGroup.position
    );

    if (!player.hasKey && keyDistance < 2.5) {

        player.hasKey = true;

        scene.remove(keyGroup);

        keyStatus.textContent = "Key: Found!";
        objective.textContent = "Go to the exit door!";

        showMessage("You found the key!");
        return;
    }

    const doorDistance = playerPosition.distanceTo(
        new THREE.Vector3(0, 1.7, -11.5)
    );

    if (doorDistance < 3) {

        if (!player.hasKey) {

            showMessage("The door is locked. Find the key!");
            return;
        }

        player.escaped = true;
        finishGame(true);
    }
}

// -----------------------------
// PLAYER MOVEMENT
// -----------------------------

function updatePlayer(delta) {

    const forward = new THREE.Vector3(
        -Math.sin(yaw),
        0,
        -Math.cos(yaw)
    );

    const right = new THREE.Vector3(
        Math.cos(yaw),
        0,
        -Math.sin(yaw)
    );

    const movement = new THREE.Vector3();

    if (keys["KeyW"]) movement.add(forward);
    if (keys["KeyS"]) movement.sub(forward);
    if (keys["KeyD"]) movement.add(right);
    if (keys["KeyA"]) movement.sub(right);

    if (movement.lengthSq() > 0) {

        movement.normalize();
        movement.multiplyScalar(player.speed * delta);

        const nextX = camera.position.x + movement.x;
        const nextZ = camera.position.z + movement.z;

        if (!collides(nextX, camera.position.z)) {
            camera.position.x = nextX;
        }

        if (!collides(camera.position.x, nextZ)) {
            camera.position.z = nextZ;
        }
    }

    camera.position.y = 1.7;
}

// -----------------------------
// ENEMY AI
// -----------------------------

function updateEnemy(delta) {

    const enemyPosition = enemy.position;
    const playerPosition = camera.position;

    const direction = new THREE.Vector3(
        playerPosition.x - enemyPosition.x,
        0,
        playerPosition.z - enemyPosition.z
    );

    const distance = direction.length();

    if (distance > 1.3) {

        direction.normalize();

        const enemySpeed = 1.7;

        enemyPosition.x += direction.x * enemySpeed * delta;
        enemyPosition.z += direction.z * enemySpeed * delta;

        enemy.lookAt(
            playerPosition.x,
            0,
            playerPosition.z
        );
    }

    // Enemy caught the player
    if (distance < 1.3) {
        player.alive = false;
        finishGame(false);
    }
}

// -----------------------------
// FLASHLIGHT
// -----------------------------

function updateFlashlight() {

    flashlight.position.copy(camera.position);

    const direction = new THREE.Vector3(0, 0, -1);

    direction.applyQuaternion(camera.quaternion);

    flashlight.target.position.copy(
        camera.position.clone().add(direction.multiplyScalar(5))
    );
}

// -----------------------------
// END GAME
// -----------------------------

function finishGame(won) {

    gameRunning = false;

    document.exitPointerLock();

    const screen = document.getElementById("endScreen");

    screen.classList.remove("hidden");

    document.getElementById("endTitle").textContent =
        won ? "YOU ESCAPED!" : "GAME OVER";

    document.getElementById("endText").textContent =
        won
        ? "Congratulations! You escaped the haunted house."
        : "The enemy caught you. Try again!";
}

// -----------------------------
// START GAME
// -----------------------------

document.getElementById("startButton").addEventListener(
    "click",
    () => {

        gameRunning = true;

        document.getElementById("startScreen").classList.add("hidden");

        document.body.requestPointerLock();
    }
);

document.addEventListener("pointerlockchange", () => {

    if (
        document.pointerLockElement !== document.body &&
        gameRunning
    ) {
        gameRunning = false;
        document.getElementById("startScreen").classList.remove("hidden");
    }
});

// -----------------------------
// GAME LOOP
// -----------------------------

function animate() {

    requestAnimationFrame(animate);

    const delta = Math.min(clock.getDelta(), 0.05);

    if (gameRunning && player.alive) {

        updatePlayer(delta);
        updateEnemy(delta);
        updateFlashlight();

        // Floating key animation
        if (!player.hasKey) {
            keyGroup.rotation.y += delta;
            keyGroup.position.y = 1 + Math.sin(performance.now() * 0.003) * 0.15;
        }

        // Message timer
        if (messageTimer > 0) {

            messageTimer -= delta;

            if (messageTimer <= 0) {
                message.textContent = "";
            }
        }
    }

    renderer.render(scene, camera);
}

animate();

// -----------------------------
// RESIZE
// -----------------------------

window.addEventListener("resize", () => {

    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(
        window.innerWidth,
        window.innerHeight
    );
});
