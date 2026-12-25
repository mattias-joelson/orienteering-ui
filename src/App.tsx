import {useState} from 'react';
import Events from './Events.tsx';
import EventClasses from './EventClasses.tsx';
import EventClassResults from './EventClassResults.tsx';

const App = () => {
    const [selectedEventId, setSelectedEventId] = useState<number | null>(null);
    const [selectedClassId, setSelectedClassId] = useState<number | null>(null);

    if (selectedEventId != null && selectedClassId != null) {
        return (
            <EventClassResults
                eventId={selectedEventId}
                classId={selectedClassId}
                onBackToEvents={() => {
                    setSelectedEventId(null);
                    setSelectedClassId(null);
                }}
                onBackToClasses={() => setSelectedClassId(null)}
            />
        );
    }

    if (selectedEventId != null) {
        return (
            <EventClasses
                eventId={selectedEventId}
                onSelectClass={(classId) => setSelectedClassId(classId)}
                onBackToEvents={() => setSelectedEventId(null)}
            />
        );
    }

    return (
        <Events
            onSelectEvent={(eventId) => setSelectedEventId(eventId)}
        />
    );
};

export default App;
