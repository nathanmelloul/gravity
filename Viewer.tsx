import { useState, useRef } from "react";
import { Gravity, type GravityHandle } from "./Gravity";
// import { Page1 } from "./Page1";
// import { Page2 } from "./Page2";
// import { Link } from 'react-router';


// const modules = import.meta.glob('/src/assets/documents/**/*');

const modules = import.meta.glob("/public/gravity/models/*.glb", { eager: true, query: '?url' });

// Old url - /public/gravity/models/*.glb
// New url - /gravity/models/*.glb
const filePaths = Object.keys(modules).map((p) => p.slice(7));

export const Viewer = () => {

    const gravityRef = useRef<GravityHandle>(null);

    // const g_standard = 6.6743 * Math.pow(10, -11);

    const [filepath, setFilepath] = useState<string | null>(null);

    // These control actual starting values
    const [trailSegment, setTrailSegment] = useState<number>(0.05);
    const [trailSegmentPos, setTrailSegmentPos] = useState<number>(0.1);

    const [timestep, setTimestep] = useState<number>(6000);
    const [sceneScale, setSceneScale] = useState<number>(10);

    const [G_CONST, SET_G_CONST] = useState<number>(1000);
    const [softening, setSoftening] = useState<number>(0);
    const [timescale, setTimescale] = useState<number>(1);

    const [trailLengthPos, setTrailLengthPos] = useState<number>(2);
    const [trailLength, setTrailLength] = useState<number>(30);

    const [enablePhysics, setEnabled] = useState<boolean>(false);

    const [fullscreen, setFullscreen] = useState<boolean>(false);
    // const [eraseTrails, setEraseTrails] = useState<boolean>(false);

    // Extract keys which represent the actual relative file paths
    // const filePaths = Object.keys(modules);

    function logBound(current: number, minVal: number, maxVal: number) {

        const minLog = Math.log(minVal);
        const maxLog = Math.log(maxVal);
        const scale = (maxLog - minLog) / 100;
        return Math.exp(minLog + scale * current);
    };

    function log(val: number) {
        if (val == 0) return 0;

        let res = Math.pow(10, val);

        const floor = 1000;
        return Math.floor(res * floor) / floor;
    };

    function logMinus1(val: number) {
        if (val == 0) return 0;

        let res = Math.pow(10, val);

        const floor = 100000;
        return (Math.floor(res * floor) / floor) - 1;
    };

    function semiLinear(val: number) {
        let result = 0;

        if (val > 5) return Math.round((val - 4.9) * 100000.0);
        if (val > 4) return Math.round((val - 3.9) * 10000.0);
        if (val > 3) return Math.round((val - 2.9) * 1000.0);
        if (val > 2) return Math.round((val - 1.9) * 100.0);
        if (val > 1) return Math.round((val - 0.9) * 10.0);
        if (val > 0) return val;

        return 0.0;
        // return val * Math.pow(10, Math.floor(val))
    };

    function trailLengthSlider(value: number) {
        setTrailLengthPos(value);
        setTrailLength(semiLinear(value));
    };

    function trailSegmentSlider(value: number) {

        setTrailSegmentPos(value);
        setTrailSegment(log(value));
    };

    const exporter = () => {
        gravityRef.current?.exporter();
    };

    const loadModel = () => {
        gravityRef.current?.loadScene(filepath, timestep, trailLength, sceneScale);
        setEnabled(true);
    };

    const reset = () => {
        gravityRef.current?.loadScene(filepath, timestep, trailLength, sceneScale);
    };

    const handleReturnToSetup = () => {
        gravityRef.current?.clearScene()
        setEnabled(false);
    };

    const toggleFullScreen = () => {
        setFullscreen(!fullscreen);
    };

    return (
        <section id="viewer" className="lg:px-16 px-8">

            <div className={`relative ${fullscreen ? 'w-full aspect-video max-h-svh' : 'w-full max-w-180 aspect-video'}`}>

                <div className="absolute inset-0 z-0">
                    <Gravity
                        ref={gravityRef}
                        G_CONST={G_CONST}
                        softening={softening}
                        timescale={timescale}
                        trailSegment={trailSegment}
                    // eraseTrails={eraseTrails}
                    />
                </div>

                <button 
                    className="absolute cursor-pointer p-2 text-black text-lg -bottom-12 right-0 bg-hotpink"
                    onClick={toggleFullScreen}>
                    Expand
                </button>

                {enablePhysics ? (
                    <div>
                        <div className="absolute sm:top-4 z-10 sm:left-4 flex w-[40%] max-w-40 flex-col gap-2 lg:gap-4">

                            <button className="lg:px-2 px-1 lg:py-2 bg-hotpink hover:bg-pink-600 transition-colors rounded-lg text-black"
                                onClick={handleReturnToSetup}>
                                Return to menu
                            </button>
                            <button className="lg:px-2 px-1 lg:py-2 bg-hotpink hover:bg-pink-600 transition-colors rounded-lg text-black"
                                onClick={reset}>
                                Reset
                            </button>
                            <button className='lg:px-2 px-1 lg:py-2 bg-hotpink hover:bg-pink-600 transition-colors text-black rounded-lg'
                                onClick={exporter}>
                                Export scene
                            </button>

                        </div>
                        <div className="absolute sm:top-4 top-0 z-10 w-[40%] h-full max-w-40 sm:right-4 right-0 flex flex-col overflow-y-auto overflow-x-hidden lg:gap-2">

                            <span className="font-semibold text-hotpink">Render Settings</span>

                            <label className="flex flex-col">
                                <div className="flex justify-between">
                                    <span className=" text-gray-300">Timestep</span>
                                    <strong className="text-hotpink">{timestep}</strong>
                                </div>
                                <input className="w-full accent-hotpink"
                                    type="range"
                                    min="0"
                                    max="10000"
                                    step="20"
                                    value={timestep}
                                    onChange={(e) => setTimestep(Number(e.target.value))}
                                />
                            </label>

                            <label className="flex flex-col">
                                <div className="flex justify-between">
                                    <span className=" text-gray-300">Scene scale</span>
                                    <strong className="text-hotpink">{sceneScale}</strong>
                                </div>
                                <input className="w-full accent-hotpink"
                                    type="range"
                                    min="0.1"
                                    max="10"
                                    step="0.1"
                                    value={sceneScale}
                                    onChange={(e) => setSceneScale(Number(e.target.value))}
                                />
                            </label>

                            <label className="flex flex-col">
                                <div className="flex justify-between">
                                    <span className=" text-gray-300">Timescale</span>
                                    <strong className="text-hotpink">{timescale}</strong>
                                </div>
                                <input className="w-full accent-hotpink"
                                    type="range"
                                    min="0"
                                    max="5"
                                    step="0.01"
                                    value={timescale}
                                    onChange={(e) => setTimescale(Number(e.target.value))}
                                />
                            </label>

                            <label className="flex flex-col">
                                <div className="flex justify-between">
                                    <span className=" text-gray-300">Trail length</span>
                                    <strong className="text-hotpink">{trailLength}</strong>
                                </div>
                                <input className="w-full  accent-hotpink"
                                    type="range"
                                    min="0"
                                    max="5"
                                    step="0.1"
                                    value={trailLengthPos}
                                    onChange={(e) => trailLengthSlider(Number(e.target.value))}
                                />
                            </label>

                            <label className="flex flex-col">
                                <div className="flex justify-between">
                                    <span className=" text-gray-300">Trail segment length</span>
                                    <strong className="text-hotpink">{trailSegment}</strong>
                                </div>
                                <input className="w-full accent-hotpink"
                                    type="range"
                                    min="-3"
                                    max="4"
                                    step="0.01"
                                    value={trailSegmentPos}
                                    onChange={(e) => trailSegmentSlider(Number(e.target.value))}
                                />
                            </label>

                            <label className="flex pt-2 gap-2 items-center">
                                <span>G</span>
                                <input
                                    type="number"
                                    value={G_CONST || ''}
                                    onChange={(e) => SET_G_CONST(Number(e.target.value))}
                                    className="h-8 w-full border border-hotpink bg-black/50 rounded px-1 text-white" />

                            </label>


                            <div className="hidden flex-col gap-1">
                                <label className="flex items-center gap-3 cursor-pointer select-none mt-1 p-1 rounded hover:bg-gray-700/50 transition-colors">
                                    <input
                                        type="checkbox"
                                        // checked={eraseTrails}
                                        // onChange={(e) => setEraseTrails(e.target.checked)}
                                        className="w-4 h-4 rounded border-gray-600 bg-slate-950 text-blue-600 focus:ring-blue-500 focus:ring-offset-gray-800 accent-blue-500"
                                    />
                                    <span className="text-sm text-gray-300">
                                        Erase trails
                                    </span>
                                </label>
                            </div>
                        </div>
                    </div>

                ) : (

                    <div className="absolute sm:top-4 top-0 sm:left-4 left-0 z-10 w-[80%] truncate max-w-80 h-fit flex flex-col gap-2 lg:gap-4">

                        <p className="lg:px-2 px-1 lg:py-2 text-black rounded-lg bg-hotpink">
                            Current link: {filepath?.slice(16)}
                        </p>

                        <ul className="w-full h-fit bg-hotpink rounded-lg">
                            {filePaths.map((path) => (
                                <li className="lg:px-2 px-1 hover:bg-pink-600 transition-colors rounded-lg text-black lg:py-2"
                                    // value={path.slice(23)}
                                    onClick={() => setFilepath(path)}
                                    key={path}>{path.slice(16)}
                                </li>
                            ))}
                        </ul>

                        <button className="lg:px-2 px-1 lg:py-2 bg-hotpink hover:bg-pink-600 transition-colors rounded-lg text-black"
                            disabled={!filepath}
                            onClick={loadModel}>
                            Render
                        </button>

                    </div>
                )}
            </div>
        </section>
    );
}