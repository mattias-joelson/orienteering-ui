import {useState} from 'react';
import {Event} from './model/Event.tsx';
import {EventClass} from './model/EventClassResponse.tsx';
import Events from './Events.tsx';
import EventClasses from './EventClasses.tsx';
import EventClassResults from './EventClassResults.tsx';

const App = () => {
    const [selectedEvent, setSelectedEvent] = useState<Event | null>(null);
    const [selectedClass, setSelectedClass] = useState<EventClass | null>(null);

    if (selectedEvent != null && selectedClass != null) {
        return (
            <EventClassResults
                event={selectedEvent}
                eventClass={selectedClass}
                onBackToEvents={() => {
                    setSelectedEvent(null);
                    setSelectedClass(null);
                }}
                onBackToClasses={() => setSelectedClass(null)}
            />
        );
    }

    if (selectedEvent != null) {
        return (
            <EventClasses
                event={selectedEvent}
                onSelectClass={(eventClass) => setSelectedClass(eventClass)}
                onBackToEvents={() => setSelectedEvent(null)}
            />
        );
    }

    return (
        <Events
            onSelectEvent={(event) => setSelectedEvent(event)}
        />
    );
};

export default App;
