import React, {useEffect, useState} from 'react';
import {Event} from './model/Event.tsx';
import {EventClass, EventClassResponse} from './model/EventClassResponse.tsx';
import {getEventClasses} from "./services/dataClient.ts";

interface EventClassesProps {
    event: Event;
    onSelectClass: (eventClass: EventClass) => void;
    onBackToEvents: () => void;
}

const EventClasses = ({event, onSelectClass, onBackToEvents}: EventClassesProps) => {
    const [eventClassResponse, setEventClassResponse] = useState<EventClassResponse | null>(null);

    useEffect(() => {
        async function fetchClasses() {
            const data = await getEventClasses(event);
            setEventClassResponse(data);
        }

        fetchClasses();
    }, [event]);

    const sortedEventClasses = [...(eventClassResponse?.eventClasses ?? [])].sort((ec1, ec2) =>
        ec1.name.localeCompare(ec2.name, 'sv')
    );

    return (
        <div className='events-container'>
            <div className='nav-bar'>
                <button type="button" onClick={onBackToEvents}>
                    &larr; Events
                </button>
            </div>
            <p/>
            <table>
                <thead>
                <tr>
                    <th>Date</th>
                    <th>Name</th>
                    <th>Organizer</th>
                </tr>
                </thead>
                <tbody>
                <tr>
                    <td>{eventClassResponse?.event.date ?? event.date}</td>
                    <td>{eventClassResponse?.event.name ?? event.name}</td>
                    <td>{(eventClassResponse?.event.organizer ?? event.organizer).join(' / ')}</td>
                </tr>
                </tbody>
            </table>
            <p/>
            <table>
                <thead>
                <tr>
                    <th>Name</th>
                </tr>
                </thead>
                <tbody>
                {sortedEventClasses.map((eventClass) => (
                    <tr
                        key={eventClass.classId}
                        className="clickable-row"
                        onClick={() => onSelectClass(eventClass)}
                    >
                        <td>{eventClass.name}</td>
                    </tr>
                ))}
                </tbody>
            </table>
        </div>
    );
};

export default EventClasses;
