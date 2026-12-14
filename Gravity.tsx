import React, { useRef, useEffect, useState, useImperativeHandle } from 'react';

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Vector3 } from 'three';

import { EXRLoader } from 'three/addons/loaders/EXRLoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
// import { setupCanvasRecorder } from '../recorderUtils';

import { PMREMGenerator } from 'three';


export function gravForce(mass1: number, mass2: number, distance: number, G_CONST: number, softening: number) {

    return (G_CONST * mass1 * mass2) / ((distance * distance) + (softening * softening));


}

// let distanceFlag = false
// for (i) if (distance < 0.10) distanceFlag = true;
// return {acceleration, distanceFlag};

export function findAcceleration(positions: Vector3[], masses: number[], index: number, G_CONST: number, softening: number) {

    let forceSum: Vector3 = new Vector3(0.0, 0.0, 0.0)

    // Sum gravitational forces
    for (let i = 0; i < positions.length; i++) {
        if (i == index) continue;

        const startPos = positions[index].clone();
        const endPos = positions[i].clone();
        const diff = endPos.sub(startPos);

        const distance = diff.length();


        const direction = diff.normalize();
        const force = gravForce(masses[index], masses[i], distance, G_CONST, softening);

        forceSum.add(direction.multiplyScalar(force));
    }

    // Large masses accelerate far more slowly from gravity
    const acceleration = forceSum.multiplyScalar(1 / masses[index]);

    return acceleration;
}

// Returns initial velocity (half timestep)
export function halfKick(acceleration: Vector3, delta: number) {
    const velocityStep = acceleration.clone().multiplyScalar(delta / 2.0);

    return velocityStep;
}

export function fullKick(acceleration: Vector3, delta: number) {
    const velocityStep = acceleration.clone().multiplyScalar(delta);

    return velocityStep;
}

// Update position with half velocity
export function drift(velocity: Vector3, delta: number) {
    const positionStep = velocity.clone().multiplyScalar(delta);

    return positionStep;
}

export function find_gconst(radius: number, centerMass: number, period: number) {
    // (4pi^2 * r^3) / (m * t^2)
    return (4 * Math.PI * Math.PI * radius * radius * radius) / (centerMass * period * period)
}

export function orbitVelocityFromPeriod(radius: number, period: number) {
    return (2 * Math.PI * radius) / period;
}

export function orbitVelocity(radius: number, mass: number, G_CONST: number) {
    return Math.sqrt((G_CONST * mass) / radius);
}

export interface Body {
    mesh: THREE.Object3D,
    startPosition: Vector3,
    startVelocity: Vector3,
    mass: number,
    trailPositions: Float32Array | null,
    trailMesh: THREE.LineSegments,
    trailIndex: number,
}

// Option A: Load a .glb, parse it into scene, run
// Option B: User constructs a BodyData[] array, which is converted into a scene, and can then be exported as .glb
// Currently, scenes must be made in Blender. Preset files available below:

export interface BodyData {
    name: string,
    startPosition: Vector3,
    startVelocity: Vector3,
    material: string,
    radius: number,
    mass: number,
}

export const bodyExample: BodyData[] = [

    { name: "earth", startPosition: new Vector3(0, 0, 0), startVelocity: new Vector3(0, 0, 0), material: "orange", radius: 1, mass: 50 },
    { name: "moon", startPosition: new Vector3(2, 0, 0), startVelocity: new Vector3(0, 0, -2), material: "gray", radius: 0.5, mass: 1 }
]

// Things that need to be adjusted real-time (between function calls)
export interface GravityProps {

    ref: React.Ref<GravityHandle>,
    G_CONST: number, // This should be loaded directly from files, or set to 1 otherwise.
    softening: number, // Maybe from files
    timescale: number,
    trailSegment: number,
}

export interface GravityHandle {
    loadScene: (filename: string | null, timestep: number, trailLength: number, sceneScale: number) => void;
    clearScene: () => void;
    exporter: () => void;
}

export const Gravity = React.memo((props: GravityProps) => {

    const { ref, G_CONST, softening, timescale, trailSegment } = props;

    // Input
    const g_constRef = useRef<number>(1000);
    const timescaleRef = useRef<number>(1);
    const timestepRef = useRef<number>(1 / 600);
    const sceneScaleRef = useRef<number>(1);
    const trailLengthRef = useRef<number>(30);
    const trailSegmentRef = useRef<number>(0.05);

    const [bodyData, setBodyData] = useState<BodyData[] | null>([]);

    // THREE
    const loadCounter = useRef(0);
    const containerRef = useRef<HTMLDivElement>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const modelRef = useRef<THREE.Object3D | null>(null);
    const loaderRef = useRef(new GLTFLoader());
    const exporterRef = useRef(new GLTFExporter());

    // Math
    const massRef = useRef<number[] | null>(null);
    const positionRef = useRef<Vector3[] | null>(null);
    const oldPositionRef = useRef<Vector3[] | null>(null)
    const velocitiyRef = useRef<Vector3[] | null>(null);
    const accelerationRef = useRef<Vector3[] | null>(null);
    const bodyRef = useRef<Body[] | null>(null);

    // Stats
    const displayRef = useRef<HTMLDivElement>(null);
    const [showBodies, setShowBodies] = useState<boolean>(false);

    // let distanceFlag: boolean = false;

    // { mesh: earthMesh, startPosition: new Vector3(0,0,0), startVelocity: new Vector3(0,0,0), mass: 90000000000},
    // { mesh: perthMesh, startPosition: new Vector3(0,0,2), startVelocity: new Vector3(-2.5,0,0), mass: 10000000},

    // const maxCycleTime = 600;
    function inputVector(index: number, direction: number, value: number) {
        if (!bodyData) return;

        switch (direction) {
            case 0:
                bodyData[index].startPosition.x = value; break;
            case 1:
                bodyData[index].startPosition.y = value; break;
            case 2:
                bodyData[index].startPosition.z = value; break;

            case 3:
                bodyData[index].startVelocity.x = value; break;
            case 4:
                bodyData[index].startVelocity.y = value; break;
            case 5:
                bodyData[index].startVelocity.z = value; break;
            default: break;
        }
    }

    function load(id: number, filename: string | null, scale: number) {       // isCancelled: () => boolean) {

        const loader = loaderRef.current;
        const scene = sceneRef.current;
        const bodies = bodyRef.current;

        if (!loader || !scene || !bodies || !filename) {
            console.log("One or more load() refs missing. Filename:", filename); return;
        }

        // Prevent loading model twice
        if (modelRef.current) {
            console.log("error: modelRef already exists, removing."); removeModel();
        }

        let overrideVelocity = false;

        loader.load(
            filename,
            function (gltf) {

                // if (isCancelled()) return;
                if (id !== loadCounter.current) return;

                const model = gltf.scene;

                if (!model.userData) {
                    console.error("Mesh parent has no userData");
                    return;
                }

                // console.log(model.userData.findG, model.userData.radius, model.userData.mass, model.userData.period);

                if (model.userData.findG && model.userData.period && model.userData.radius && model.userData.mass) {

                    const newG = find_gconst(model.userData.radius * scale, model.userData.mass, model.userData.period);
                    const correctedG = newG * Math.pow(scale, 3);

                    g_constRef.current = correctedG;
                    overrideVelocity = true;

                    console.log("New G:", newG, "Corrected for scene scale:", correctedG);
                }

                let trails: THREE.LineSegments[] = [];

                model.traverse((child) => {

                    if ((child as THREE.Mesh).isMesh) {

                        if (!child.userData) {
                            console.error("Child mesh has no userData");
                            return;
                        }

                        // if (child.userData.mass === undefined || child.userData.velocity === undefined) {
                        // console.error("Child mesh contains incorrect userData"); return; }

                        // Position
                        const childPos = child.position.clone().multiplyScalar(scale);
                        child.position.set(childPos.x, childPos.y, childPos.z);

                        // Mass
                        let mass = 1;
                        if (child.userData.mass) mass = child.userData.mass;

                        // Velocity (3 options)
                        let startVector = new Vector3(0, 0, 0);

                        if (child.userData.velocity) {

                            if (overrideVelocity) {

                                startVector = new Vector3(child.userData.velocity[0], child.userData.velocity[1], child.userData.velocity[2]);
                            }
                            else {

                                startVector = new Vector3(child.userData.velocity[0], child.userData.velocity[1], child.userData.velocity[2]).multiplyScalar(scale);
                            }
                        }

                        // Trail
                        const trailPositions = new Float32Array(trailLengthRef.current * 6);

                        const trailMesh = createTrailMesh(trailPositions);
                        trailMesh.frustumCulled = false;
                        trails.push(trailMesh);


                        const body: Body = {
                            mesh: child,
                            startPosition: childPos,
                            startVelocity: startVector,
                            mass: mass,
                            trailPositions: trailPositions,
                            trailMesh: trailMesh,
                            trailIndex: 0,
                        }

                        console.log("Body added:", child.name, 'Pos:', body.startPosition.toArray());// ,'Vel:', body.startVelocity.toArray());

                        bodies.push(body);
                    }
                });

                // if (isCancelled()) return;
                if (!model || !trails) {
                    console.error("Planet mesh not found in loaded glb");
                    return;
                }

                // Do not reset load counter when going back to main menu.
                if (id !== loadCounter.current) return;

                // Re-calculate velocities
                if (overrideVelocity && bodies) {

                    console.log("Overwriting velocity for", bodies.length, "bodies.");

                    const center = bodies[0].startPosition.clone();

                    // Velocity of center bodies is 0,0,0.
                    // In the future, velocities will be calculated around centers.
                    // Centers themselves will have no orbit, therefore no initial velocity (ignored).

                    for (let i = 1; i < bodies.length; i++) {

                        const startPos = bodies[i].startPosition.clone();
                        const diff = startPos.sub(center);
                        const distance = Math.abs(diff.length());

                        // bodies[i].startVelocity.multiplyScalar(orbitVelocity(distance, bodies[i].mass, g_constRef.current));

                        // v_planet = sqrt(G * M_sun / r_planet)
                        const speed = orbitVelocity(distance, bodies[0].mass, g_constRef.current)
                        bodies[i].startVelocity = new Vector3(0, 0, 1).multiplyScalar(speed);

                        console.log("Velocity override body:", i, "vel:", bodies[i].startVelocity);
                    }
                }

                modelRef.current = model;
                scene.add(model);

                trails.forEach(element => { scene.add(element); });

                setup(timestepRef.current);

                console.log("Scale:", scale, "ScaleRef:", sceneScaleRef.current);

                // enabledRef.current = true;
            },
            function (xhr) {
                console.log((xhr.loaded / xhr.total * 100) + "% loaded");
            },
            function (error) {
                console.error(error);
            }
        )
    }

    function clearScene() {
        ++loadCounter.current; // Any models currently loading gets invalidated

        removeModel();
        clearArrays();
        newArrays();
        setShowBodies(false);
    }

    function loadScene(filename: string | null, timestep: number, trailLength: number, sceneScale: number) {

        const id = ++loadCounter.current; // Any models currently loading gets invalidated

        removeModel();
        clearArrays();

        timestepRef.current = 1 / timestep;
        trailLengthRef.current = trailLength;
        sceneScaleRef.current = sceneScale;

        newArrays();
        load(id, filename, sceneScale);
        setShowBodies(true);
    }

    function exporter() {

        const exporter = exporterRef.current;
        const model = sceneRef.current; // Should be modelRef.current;

        if (!exporter || !model) return;

        exporter.parse(

            model,
            function (gltf) {
                if (gltf instanceof ArrayBuffer) {
                    // gltf is an ArrayBuffer when binary: true
                    const blob = new Blob([gltf], { type: 'application/octet-stream' });

                    // Trigger browser download
                    const link = document.createElement('a');
                    link.href = URL.createObjectURL(blob);
                    link.download = 'my-3d-model.glb';
                    link.click();

                    // Clean up memory
                    URL.revokeObjectURL(link.href);
                }
                else {
                    console.error('Export returned JSON instead of binary ArrayBuffer.');
                }
            },
            function (error) {
                console.error('An error happened during GLTF export:', error);
            },
            {
                binary: true,
                animations: [], // Pass animations array here if you have any
                includeCustomExtensions: true
            }
        );
    }

    function disposeTrails() {
        const bodies = bodyRef.current;
        const scene = sceneRef.current;

        if (!bodies || !scene) return;

        for (let i = 0; i < bodies.length; i++) {
            const trailMesh = bodies[i].trailMesh;

            trailMesh.geometry.dispose();

            if (Array.isArray(trailMesh.material)) {
                trailMesh.material.forEach((material) => disposeMaterial(material));
            }
            else {
                disposeMaterial(trailMesh.material);
            }

            bodies[i].trailPositions = null;

            scene.remove(trailMesh);
        }

        console.log("Removed", bodies.length, "trails from the scene.");
    }

    function clearArrays() {
        const masses = massRef.current;
        const positions = positionRef.current;
        const velocities = velocitiyRef.current;
        const accelerations = accelerationRef.current;
        const bodies = bodyRef.current;
        const oldPositions = oldPositionRef.current;

        if (!masses || !positions || !velocities || !accelerations || !bodies || !oldPositions) return;

        disposeTrails();

        masses.length = 0;
        positions.length = 0;
        velocities.length = 0;
        accelerations.length = 0;
        bodies.length = 0;
        oldPositions.length = 0;
    }

    function newArrays() {
        massRef.current = [];
        positionRef.current = [];
        velocitiyRef.current = [];
        accelerationRef.current = [];
        bodyRef.current = [];
        oldPositionRef.current = [];
    }

    function createTrailMesh(trailPositions: Float32Array) {
        const geo = new THREE.BufferGeometry();
        geo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));

        const lineMaterial = new THREE.LineBasicMaterial({
            color: 0xff0000,
            opacity: 0.5,
            transparent: false
        });

        const lineMesh = new THREE.LineSegments(geo, lineMaterial);

        return lineMesh;
    }

    function removeModel() {

        const model = modelRef.current;
        const scene = sceneRef.current;

        if (!model || !scene) return;

        model.traverse((child: THREE.Object3D) => {

            if (child instanceof THREE.Mesh) {
                child.geometry.dispose();

                if (Array.isArray(child.material)) {
                    child.material.forEach((material) => disposeMaterial(material));
                }
                else {
                    disposeMaterial(child.material);
                }
            }
        });

        scene.remove(model);
        modelRef.current = null;
    }

    function disposeMaterial(material: THREE.Material) {
        const materialRecord = material as unknown as Record<string, any>;

        for (const key of Object.keys(materialRecord)) {
            const value = materialRecord[key];

            if (value && typeof value === 'object' && 'isTexture' in value) {
                value.dispose();
            }
        }
        material.dispose();
    }

    function setup(delta: number) {

        const bodies = bodyRef.current;
        const masses = massRef.current;
        const positions = positionRef.current;
        const velocities = velocitiyRef.current;
        const accelerations = accelerationRef.current;
        const oldPositions = oldPositionRef.current;

        if (!masses || !positions || !velocities || !accelerations || !bodies || !oldPositions) return;

        const bodyCount = bodies.length;

        for (let i = 0; i < bodyCount; i++) {

            positions.push(bodies[i].startPosition.clone());
            velocities.push(bodies[i].startVelocity.clone());
            accelerations.push(new Vector3(0, 0, 0));
            masses.push(bodies[i].mass);

            oldPositions.push(bodies[i].startPosition.clone());
        }

        /*
        for (let i = 0; i < bodyCount; i++) {
            accelerations[i] = findAcceleration(positions, masses, i, G_CONST, softening);
        }

        for (let i = 0; i < bodyCount; i++) {
            velocities[i].add(halfKick(accelerations[i], delta));
        } */
    }

    function maxAccel(): number {
        const acceleration = accelerationRef.current;

        if (!acceleration) return 0;

        let max = 0;

        for (let i = 0; i < acceleration.length; i++) {
            max = Math.max(max, acceleration[i].lengthSq());
        }

        return max;
    }

    /*
    function euler(delta: number) {
        const bodies = bodyRef.current;
        const masses = massRef.current;
        const positions = positionRef.current;
        const velocities = velocitiyRef.current;
        const accelerations = accelerationRef.current;

        if (!masses || !positions || !velocities || !accelerations || !bodies) return;

        const bodyCount = bodies.length;

        // Find acceleration
        for (let i = 0; i < bodyCount; i++) {
            accelerations[i] = findAcceleration(positions, masses, i, g_constRef.current, softening);
        }

        // Find next position
        for (let i = 0; i < bodyCount; i++) {
            positions[i].add(drift(velocities[i], delta));
        }

        // Sync position
        for (let i = 0; i < bodyCount; i++) {
            bodies[i].mesh.position.copy(positions[i]);
        }

        // Velocity — advances using acceleration from the OLD position
        for (let i = 0; i < bodyCount; i++) {
            velocities[i].add(fullKick(accelerations[i], delta));
        }
    }

    function leapfrog(delta: number) {
        const bodies = bodyRef.current;
        const masses = massRef.current;
        const positions = positionRef.current;
        const velocities = velocitiyRef.current;
        const accelerations = accelerationRef.current;

        if (!masses || !positions || !velocities || !accelerations || !bodies) return;

        const bodyCount = bodies.length;

        // Drift
        for (let i = 0; i < bodyCount; i++) {
            positions[i].add(drift(velocities[i], delta));
        }

        // Sync position
        for (let i = 0; i < bodyCount; i++) {
            bodies[i].mesh.position.copy(positions[i]);
        }

        // Force            
        for (let i = 0; i < bodyCount; i++) {
            accelerations[i] = findAcceleration(positions, masses, i, g_constRef.current, softening);
        }

        // Kick
        for (let i = 0; i < bodyCount; i++) {
            velocities[i].add(fullKick(accelerations[i], delta));
        }
    }

    function yoshida(delta: number) {
        verletStep(YOSHIDA_W1 * delta);
        verletStep(YOSHIDA_W0 * delta);
        verletStep(YOSHIDA_W1 * delta);
    }

    function verletStep(delta: number) {
        const bodies = bodyRef.current;
        const masses = massRef.current;
        const positions = positionRef.current;
        const velocities = velocitiyRef.current;
        const accelerations = accelerationRef.current;

        if (!masses || !positions || !velocities || !accelerations || !bodies) return;

        const n = bodies.length;
        const G = g_constRef.current;

        for (let i = 0; i < n; i++) accelerations[i] = findAcceleration(positions, masses, i, G, softening);
        for (let i = 0; i < n; i++) velocities[i].add(halfKick(accelerations[i], delta));

        for (let i = 0; i < n; i++) positions[i].add(drift(velocities[i], delta));
        for (let i = 0; i < n; i++) bodies[i].mesh.position.copy(positions[i]);

        for (let i = 0; i < n; i++) accelerations[i] = findAcceleration(positions, masses, i, G, softening);
        for (let i = 0; i < n; i++) velocities[i].add(halfKick(accelerations[i], delta));
    }*/

    const CBRT2 = Math.cbrt(2);
    const YOSHIDA_W1 = 1 / (2 - CBRT2);        // ≈ 1.351207
    const YOSHIDA_W0 = -CBRT2 / (2 - CBRT2);   // ≈ -1.702414  (2*w1 + w0 = 1, confirms it sums to one full step)

    // Avoids calculating acceleration twice per step
    function yoshidaStep(delta: number) {
        const bodies = bodyRef.current;
        const masses = massRef.current;
        const positions = positionRef.current;
        const velocities = velocitiyRef.current;
        const accelerations = accelerationRef.current;

        if (!masses || !positions || !velocities || !accelerations || !bodies) return;

        const n = bodies.length;

        const delta1 = YOSHIDA_W1 * delta;
        const delta2 = YOSHIDA_W0 * delta;
        const combinedDelta = delta1 + delta2; // The secret to merging the kicks

        const G = g_constRef.current;

        // --- STEP 1 START ---
        for (let i = 0; i < n; i++) accelerations[i] = findAcceleration(positions, masses, i, G, softening);
        for (let i = 0; i < n; i++) velocities[i].add(halfKick(accelerations[i], delta1));
        for (let i = 0; i < n; i++) positions[i].add(drift(velocities[i], delta1));

        // --- MERGED KICK (End of Step 1 + Start of Step 2) ---
        for (let i = 0; i < n; i++) accelerations[i] = findAcceleration(positions, masses, i, G, softening);
        for (let i = 0; i < n; i++) velocities[i].add(halfKick(accelerations[i], combinedDelta));

        // --- STEP 2 DRIFT ---
        for (let i = 0; i < n; i++) positions[i].add(drift(velocities[i], delta2));

        // --- MERGED KICK (End of Step 2 + Start of Step 3) ---
        for (let i = 0; i < n; i++) accelerations[i] = findAcceleration(positions, masses, i, G, softening);
        for (let i = 0; i < n; i++) velocities[i].add(halfKick(accelerations[i], combinedDelta));

        // --- STEP 3 DRIFT ---
        for (let i = 0; i < n; i++) positions[i].add(drift(velocities[i], delta1));

        // --- FINAL HALF KICK (Closes the loop to sync V and P) ---
        for (let i = 0; i < n; i++) accelerations[i] = findAcceleration(positions, masses, i, G, softening);
        for (let i = 0; i < n; i++) velocities[i].add(halfKick(accelerations[i], delta1));

        // Position sync
        for (let i = 0; i < n; i++) bodies[i].mesh.position.copy(positions[i]);
    }

    function updateTrailPos() {

        const bodies = bodyRef.current;
        const positions = positionRef.current;
        let oldPositions = oldPositionRef.current;

        if (!bodies || !positions || !oldPositions) return;

        for (let i = 0; i < bodies.length; i++) {

            const index = bodies[i].trailIndex % trailLengthRef.current;
            const dist = positions[i].distanceToSquared(oldPositions[i]);

            if (Math.abs(dist) < trailSegmentRef.current) continue;

            const trailPos = bodies[i].trailPositions;

            if (!trailPos) continue;

            // Start
            trailPos[index * 6] = oldPositions[i].x;
            trailPos[index * 6 + 1] = oldPositions[i].y;
            trailPos[index * 6 + 2] = oldPositions[i].z;

            // End
            trailPos[index * 6 + 3] = positions[i].x;
            trailPos[index * 6 + 4] = positions[i].y;
            trailPos[index * 6 + 5] = positions[i].z;

            // console.log('New trail segment', 'Index:', index, 'Start:', oldPositions[i], 'End:', positions[i]);

            bodies[i].trailMesh.geometry.attributes.position.needsUpdate = true;

            // Copy position
            oldPositions[i].x = positions[i].x;
            oldPositions[i].y = positions[i].y;
            oldPositions[i].z = positions[i].z;

            ++bodies[i].trailIndex;
        }
    }

    function handleResize(): void {

        if (!cameraRef.current || !rendererRef.current || !containerRef.current) return;

        const _width = containerRef.current.clientWidth;
        const _height = containerRef.current.clientHeight;

        cameraRef.current.aspect = _width / _height;
        cameraRef.current.updateProjectionMatrix(); // <-- was missing () — did nothing before
        rendererRef.current.setSize(_width, _height);
    }

    useImperativeHandle(ref, () => ({
        loadScene,
        clearScene,
        exporter,
    }), []);

    useEffect(() => {

        timescaleRef.current = timescale;

    }, [timescale]);

    useEffect(() => {

        g_constRef.current = G_CONST;

    }, [G_CONST]);

    useEffect(() => {

        trailSegmentRef.current = trailSegment;

    }, [trailSegment]);


    // One time load
    useEffect(() => {

        // Container w/ type narrowing check
        const cont = containerRef.current;
        if (!cont) return;
        const container: HTMLDivElement = cont;

        // Scene, camera
        const scene = new THREE.Scene();
        sceneRef.current = scene;

        // scene.add(new THREE.AxesHelper(5))
        const gridHelper = new THREE.GridHelper(40, 40, 0x000090, 0x505050);
        scene.add(gridHelper);

        const camera = new THREE.PerspectiveCamera(40, container.clientWidth / container.clientHeight, 1, 100);
        cameraRef.current = camera;
        // const aspect = container.clientHeight / container.clientWidth;
        // const camera = new THREE.OrthographicCamera(-width, width, width * aspect, -width * aspect, 1, 1000);

        camera.position.set(5, 5, 5);
        camera.lookAt(0, 0, 0)

        // Renderer
        const renderer = new THREE.WebGLRenderer({ antialias: true }); // antialias: true, logarithmicDepthBuffer: true 
        rendererRef.current = renderer;
        renderer.setSize(container.clientWidth, container.clientHeight);
        renderer.setPixelRatio(1);
        container.appendChild(renderer.domElement);


        // Environment (Stars)
        const pmrem = new PMREMGenerator(renderer);
        pmrem.compileEquirectangularShader();

        const exrLoader = new EXRLoader();
        exrLoader.load
            (
                '/gravity/starmap_half.exr',

                function (texture) {
                    texture.mapping = THREE.EquirectangularReflectionMapping; // CRITICAL STEP

                    const envMap = pmrem.fromEquirectangular(texture).texture;

                    scene.environment = envMap;
                    scene.environmentIntensity = 5;

                    scene.background = envMap;
                    scene.backgroundIntensity = 0.1;
                    // scene.backgroundBlurriness = 0.08;

                    texture.dispose(); // Free up memory
                }
            )

        // Orbit controls
        const controls = new OrbitControls(camera, renderer.domElement);
        controls.target.set(0, 0, 0);
        // controls.enabled = controlsEnabled;

        // Lights
        const topLight = new THREE.DirectionalLight(0xffd99c, 1);
        topLight.position.set(10, 10, 10);
        scene.add(topLight);

        //const ambientLight = new THREE.AmbientLight(0x333333, 2);
        //scene.add(ambientLight);

        // const cleanupRecorder = setupCanvasRecorder(renderer.domElement, 8000, 30, "gravity_preview");

        const timer = new THREE.Timer();
        const maxVelocityChange = 1.5; // Tune this to your scene's scale

        // Accumulator ensures a fixed timestep, even when frames lag
        let accumulator: number = 0.0;
        let lastSubsteps: number = 1;
        let lastDt: number = 0;
        let lastAcclSqr: number = 0;
        const substepsEnabled = false;

        function renderLoop(elapsed: number) {

            // Always tick the timer so delta never spans the idle period
            timer.update(elapsed);
            const delta = timer.getDelta();

            if (!modelRef.current) {
                accumulator = 0;

                if (displayRef.current) {
                    displayRef.current.innerHTML = '';
                }

                controls.update();
                renderer.render(scene, camera);
                return;
            }

            accumulator += delta * timescaleRef.current;

            if (accumulator > 0.25) accumulator = 0.25; // Try 0.5

            while (accumulator > timestepRef.current) {

                let substeps = 1;

                const max = Math.sqrt(maxAccel());

                if (substepsEnabled && max > 0) {
                    // const maxAcc = Math.sqrt(max);
                    substeps = Math.ceil((max * timestepRef.current) / maxVelocityChange);
                    substeps = Math.min(substeps, 100); // Guardrail against freezing
                }

                const dt = timestepRef.current / substeps;

                for (let s = 0; s < substeps; s++) {
                    yoshidaStep(dt);
                    // leapfrog(dt);
                }

                lastAcclSqr = max;
                lastDt = dt;
                lastSubsteps = substeps;
                accumulator -= timestepRef.current;
            }

            updateTrailPos();

            // This cant render faster than 60fps, no reason to put inside substeps
            if (displayRef.current) {
                displayRef.current.innerHTML = `
                MaxAccel: ${Math.floor(lastAcclSqr).toLocaleString()} m/s^2<br/>
                Substeps: ${lastSubsteps}<br/>
                Dt: ${Math.floor(lastDt * 1000000) / 1000000}<br/>
                Timescale: ${timescaleRef.current}<br/>
                `;
            }

            controls.update();
            renderer.render(scene, camera);
        }
        renderer.setAnimationLoop(renderLoop);

        // replaces window.addEventListener("resize", handleResize)
        const ro = new ResizeObserver(() => handleResize());
        ro.observe(container);

        return () => {
            // cleanupRecorder();
            ro.disconnect();
            window.removeEventListener("resize", handleResize);
            container.removeChild(renderer.domElement);
            renderer.dispose();

            rendererRef.current = null;
            cameraRef.current = null;
            sceneRef.current = null;
        };

    }, []);

    return (
        <div ref={containerRef} className="relative w-full h-full">
            <div className='absolute sm:bottom-4 bottom-0 sm:left-4 left-0 w-50 flex'>
                <p ref={displayRef} className='text-white text-sm sm:text-base text-wrap'>

                </p>
            </div>
        </div>
    );
});

// BOX TEST
// const boxGeo = new THREE.BoxGeometry(4, 4, 4, 64, 64, 64);
// const boxMesh = new THREE.Mesh(boxGeo, waterMaterial);
// scene.add(boxMesh);
