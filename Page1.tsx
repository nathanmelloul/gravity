// import { useRef } from 'react';
// import katex from 'katex';
// import Katex from './Katex';

import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism';


export const Page1 = () => {

    // const equation = useRef<HTMLDivElement | null>(null);

    const euler =
        `// Acceleration, position, velocity all calculated in the same frame.
function euler(delta: number, G_CONST: number) {

    const bodies, masses, positions, velocities, accelerations;

    // Find acceleration
    for (let i = 0; i < bodies.length; i++) {
        accelerations[i] = findAcceleration(positions, masses, i, G_CONST, softening);
    }

    // Find next position
    for (let i = 0; i < bodies.length; i++) {
        positions[i].add(velocities[i] * delta));
    }

    // Sync mesh position
    for (let i = 0; i < bodies.length; i++) {
        bodies[i].mesh.position.copy(positions[i]);
    }

    // Calculate velocity for next position update (same point)
    for (let i = 0; i < bodies.length; i++) {
        velocities[i].add(accelerations[i] * delta);
    }}`

    const leapfrog =
        `function leapfrog(delta: number, G_CONST: number) {
    
    const bodies, masses, positions, velocities, accelerations;

    // Find next position
    for (let i = 0; i < bodies.length; i++) {
        positions[i].add(velocities[i] * delta);
    }

    // Sync mesh position
    for (let i = 0; i < bodies.length; i++) {
        bodies[i].mesh.position.copy(positions[i]);
    }

    // Find acceleration
    for (let i = 0; i < bodies.length; i++) {
        accelerations[i] = findAcceleration(positions, masses, i, G_CONST, softening);
    }

    // Calculate velocity for next position update (half a point ahead)
    for (let i = 0; i < bodies.length; i++) {
        velocities[i].add(accelerations[i] * delta));
    }}`

    return (

        <section id='page' className=' text-black'>

            <div className='w-full items-center flex flex-col'>

                <div className='flex flex-col w-full gap-8 max-w-2xl items-center'>

                    <p className='text-2xl font-excal text-center pb-8'>Quick physics lesson 1</p>

                    <div className='flex flex-col lg:grid lg:grid-cols-2 gap-8 justify-center items-center'>

                        <div className='flex flex-col gap-8 order-1'>
                            <p className='font-excal'>
                                The velocity of a particle in motion changes over time.
                            </p>
                            <p className='lg:text-end font-excal'>
                                Our position at t0 is 0.
                            </p>
                            <p className='font-excal'>
                                We want to calculate our next position (t1).
                                Lets use a velocity graph.
                            </p>
                        </div>

                        <img src='/gravity/drawings/1.svg' typeof='svg' className='w-full h-full order-2'></img>

                        <img src='/gravity/drawings/2.svg' typeof='svg' className='w-full h-full order-3'></img>

                        <div className='flex flex-col gap-8 order-4'>
                            <p className='font-excal'>
                                Can we use the velocity at p1? Unfortunately the velocity changes during this time interval. The particle slows down a lot. Therefore it wouldn't be accurate.
                            </p>
                            <p className='font-excal'>
                                Same issue for the velocity at p2. The speed of the particle is way slower at this point in the graph. It's a bad representation of the particle's overall speed.                        </p>
                        </div>

                        <div className='flex flex-col gap-8 lg:gap-4 order-5'>
                            <p className='font-excal'>
                                How do we find the correct position if the velocity is changing? You
                                take the area under the curve. This is known "integration" - see where
                                this is going?
                            </p>
                            <p className='font-excal text-center text-emerald-600'>
                                ΔV = p2 - p1<br />
                                ΔV = 4.0
                            </p>
                            <p className='font-excal'>
                                I wonder if taking the average gives us the same result...
                                It does!
                            </p>
                            <p className='text-center font-excal text-emerald-600'>
                                average = (p1 + p2)/2 = (4.0 + 0.0)/2<br />
                                average = 2
                            </p>
                            <p className='font-excal'>
                                Look familiar? This is the same formula as a kinematic equation.
                            </p>
                            <p className='text-md text-center font-excal text-emerald-600'>
                                Vavg = (Vi + Vf) / 2
                            </p>
                        </div>
                        <img src='/gravity/drawings/3.svg' typeof='svg' className='w-full h-full order-6'></img>
                    </div>

                    <div className='flex w-full justify-end gap-2 lg:pt-4'>
                        <img src='/gravity/drawings/star.svg' className='w-8 h-8'></img>
                        <p className='font-excal '>
                            only true for linear equations,<br />
                            otherwise you must integrate</p>
                    </div>

                    <div className='flex w-full items-center pt-16 flex-col gap-4'>
                        <p className='text-xl font-excal'>
                            Bad solution: Use velocity at start of each period.
                        </p>
                        <p className='font-excal max-w-180'>
                            Always higher than the average. Adds energy and becomes chaotic.
                        </p>
                        <hr className="w-full border-t-2" />
                    </div>

                    <img src='/gravity/drawings/4.svg' typeof='svg' className='pt-8 pb-16 w-full h-full'></img>

                    <div className='w-full h-fit text-sm md:text-base'>
                        <SyntaxHighlighter
                            language="tsx"
                            style={oneDark}
                            // style={oneDark}
                            lineProps={{ style: { flexWrap: 'wrap', whiteSpace: 'pre-line' } }}
                            wrapLongLines={true}
                            wrapLines={true}
                            customStyle={{ padding: 16, margin: 0 }} // wordBreak: 'break-word' // background: 'gray',whiteSpace: 'pre', 
                        >
                            {euler}
                        </SyntaxHighlighter >
                    </div>

                    <div className='flex w-full items-center pt-16 flex-col gap-4'>
                        <p className='text-xl font-excal'>
                            Correct solution: Use centered velocity.
                        </p>
                        <p className='font-excal max-w-180'>
                            Orbital equations aren't linear, so we can't use averages.<br /><br />

                            Instead, push velocity half a timestep forward. This naturally falls into line, so each calculation gets the velocity 0.5 units in front of it. Rinse and repeat.
                        </p>
                        <hr className="w-full border-t-2" />
                    </div>

                    <img src='/gravity/drawings/5.svg' typeof='svg' className='pt-8 pb-16 w-full h-full'></img>

                    <div className='w-full h-fit text-sm md:text-base'>
                        <SyntaxHighlighter
                            language="tsx"
                            style={oneDark}
                            // style={oneDark}
                            lineProps={{ style: { flexWrap: 'wrap', whiteSpace: 'pre-line' } }}
                            wrapLongLines={true}
                            wrapLines={true}
                            customStyle={{ padding: 16, margin: 0 }} // wordBreak: 'break-word' // background: 'gray',whiteSpace: 'pre', 
                        >
                            {leapfrog}
                        </SyntaxHighlighter >
                    </div>

                    <div className='flex flex-col gap-4 w-full pt-16'>
                        <p className='text-xl font-excal'>
                            Leapfrog and Yoshida 4th Order
                        </p>
                        <p className='font-excal lg:columns-2'>
                            We just built a 2nd order leapfrog integrator. It solves all the kinematic equations correctly. It has a global error of 1/4.<br /><br />
                            Some smart researcher in Japan wanted more precision (yoshida). The Leapfrog and Yoshida integrators are quite similar. However, the Yoshida integrator applies 3 different steps, each with unequal weights.<br /><br />
                            <span className='text-emerald-600'>The special trick here? To exceed 2nd order precision, one of these steps MUST go backward in time. </span>
                            This makes it a 4th order integrator, with a global error of 1/16.<br /><br />
                            I tried reading the Yoshida paper (1990). The method is elegant but the math behind it is quite hard, out of my grasp. The main goal is to reduce error through certain expansions.
                        </p>
                    </div>
                    
                </div>
            </div>
        </section>
    )

};