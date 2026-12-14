import { Viewer } from "./Viewer";
import { Page1 } from "./Page1";
import { Page2 } from "./Page2";
export const Page = () => {


    return (
        <div className="relative bg-gray-100 z-0 py-32">

            <div className="absolute inset-0 mask-top z-5 bg-black/3 mask-size-[40px] mask-[url(/patterns/connections.svg)]" />

            <div className="relative z-10 flex flex-col gap-32">

                <h1 className="relative heading2 lg:px-16 px-8 -mb-8 text-black font-playfair">
                    Yoshida 4th order integrator
                </h1>

                <Viewer />

                <div className="bg-gray-50 lg:px-16 px-8 space-y-24 pt-8 pb-32">
                    <Page1 />
                    <Page2 />
                </div>
            </div>
        </div>
    )

};