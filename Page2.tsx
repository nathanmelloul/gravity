// import { useRef } from 'react';

import Katex from './Katex';

import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/cjs/styles/prism'; //oneLight

// import { gravForce } from './Gravity';

export const Page2 = () => {

    // const tsxCode = 
    // const equation = useRef<HTMLDivElement | null>(null);

    const gravForce = 
    `export function gravForce(M1: number, M2: number, dist: number, G_CONST: number, softening: number) {
        
    return (G_CONST * M1 * M2) / ((dist * dist) + (softening * softening)); 
}`

    const accelCode = 
    `export function findAcceleration(positions: Vector3[], masses: number[], index: number, G_CONST: number, softening: number) {
        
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
}`

    return (

        <section id='page' className=' text-black'>
            <div className='w-full items-center flex flex-col'>

                <p className='text-2xl font-excal pb-8'>Quick physics lesson 2</p>

                <div className='flex flex-col w-full gap-8 max-w-2xl items-center'>

                    <p className='font-excal'>
                        Before we make a Symplectic Integrator, we are going to need to calculate forces. Thankfully this is pretty easy. Given a constant G, two masses in kilograms, and distance in meters:
                    </p>

                    <Katex texExpression='F_{g} = G\displaystyle\frac{m_1*m_2}{r^2}' className='text-center text-xl' />

                    <p className='font-excal'>
                        Every mass affects every other mass though. We can use the superposition principle.
                    </p>

                    <div className='flex w-full justify-center'>
                        <img src='/gravity/drawings/greenStar.svg' className='w-8 h-8'></img>
                        <p className=' text-emerald-600 max-w-100 font-excal'>
                            The superposition principle states that the net force on a particle equals the vector sum of all individual forces acting on it.
                        </p>
                    </div>

                    <Katex className='text-center text-xl w-full ' texExpression="
                    \begin{aligned}
                    &\vec{F}_{net} = \vec{F}_1+\vec{F}_2+{...}+\vec{F}_n\\[10px]
                    &\vec{F}_{net} = \sum_{i = 1}^{n} \vec{F_i}
                    \end{aligned}" />

                    <p className='font-excal pt-8'>
                        Now our calculations become much easier for multiple bodies. This function gives us the net force.
                    </p>

                    <Katex texExpression='\displaystyle\vec{F}_{total}=\sum_{i=1}^{n}G\frac{m_1*m_2}{r^2}' className='text-center w-full text-xl' />

                    <img src='/gravity/drawings/1.svg' typeof='svg' className='hidden w-full h-full order-2'></img>

                    <img src='/gravity/drawings/2.svg' typeof='svg' className='hidden w-full h-full order-3'></img>

                    <p className='font-excal w-full pt-8'>
                        As the distance approaches 0, the force becomes infinite.<br /> To fix this, just add a small constant to r, preventing it from reaching 0.
                    </p>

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
                            {gravForce}
                        </SyntaxHighlighter >
                    </div>

                    <p className='font-excal w-full'>
                        Now we need to find acceleration. Given a force in Newtons and a mass in Kilograms, we can find the acceleration using the classic:
                    </p>

                    <Katex className='text-center text-xl' texExpression="\vec{F} = m*\vec{a}\quad\rightarrow\quad\vec{a} = \dfrac{\vec{F}}{m}" />

                    <p className='font-excal w-full'>
                        Sum forces and find single acceleration (good):
                    </p>

                    <Katex className='text-center w-full text-xl' texExpression="
                    \begin{aligned}
                    &\vec{a} = \frac{\vec{F_{net}}}{m}\\[10px]
                    &\vec{a} = \frac{\vec{F_1}+\vec{F_2}+{...}+\vec{F_n}}{m}\\[10px]
                    &\vec{a} = \sum_{i=1}^{n} \frac{\vec{F_i}}{m}
                    \end{aligned}" />

                    <p className='font-excal w-full'>
                        Sum all accelerations (bad):
                    </p>

                    <div className='sm:hidden w-full'>
                        <Katex className='text-center w-full text-xl' texExpression="
                            \begin{aligned}
                            &\vec{a_{net}} = \vec{a_1}+\vec{a_2}+{...}+\vec{a_n}\\[10px]
                            &plug\:in: \vec{a} = \frac{\vec{F}}{m}\\[10px]
                            &\vec{a_{net}} = \frac{\vec{F_1}}{m}+\frac{\vec{F_2}}{m}+{...}+\frac{\vec{F_n}}{m}\\[10px]
                            &\vec{a_{net}} = \sum_{i=1}^{n} \vec{a_i}
                            \end{aligned}" />
                    </div>

                    <div className='hidden sm:block w-full'>
                        <Katex className='text-left w-full text-xl' texExpression="
                            \begin{aligned}
                            &\vec{a_{net}} = \vec{a_1}+\vec{a_2}+{...}+\vec{a_n}\\[10px]
                            plug\:in: \vec{a} = \frac{\vec{F}}{m}\quad\rightarrow\quad&\vec{a_{net}} = \frac{\vec{F_1}}{m}+\frac{\vec{F_2}}{m}+{...}+\frac{\vec{F_n}}{m}\\[10px]
                            &\vec{a_{net}} = \sum_{i=1}^{n} \vec{a_i}
                            \end{aligned}" />
                    </div>

                    <p className='font-excal w-full pt-8'>
                        The reason we dont do this is because it introduces an extra division step for no reason. It's cleaner to sum the forces and calculate acceleration at the end.
                    </p>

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
                            {accelCode}
                        </SyntaxHighlighter >
                    </div>

                </div>
            </div>
        </section>
    )

};