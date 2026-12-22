import {StrictMode} from 'react'
import {createRoot} from 'react-dom/client'
import './index.css'
import Events from "./Events.tsx";
import EventClasses from "./EventClasses.tsx";
import EventClassResults from "./EventClassResults.tsx";

createRoot(document.getElementById('root')!).render(
    <StrictMode>
        {/*<Events/>*/}
        {/*<EventClasses/>*/}
        <EventClassResults/>
    </StrictMode>,
)
