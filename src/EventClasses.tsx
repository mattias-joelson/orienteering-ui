import React, {useEffect, useState} from 'react';
import {EventClassResponse} from './model/EventClassResponse.tsx';

interface EventClassesProps {
    eventId: number;
    onSelectClass: (classId: number) => void;
    onBackToEvents: () => void;
}

const EventClasses = ({eventId, onSelectClass, onBackToEvents}: EventClassesProps) => {
    const [eventClassResponse, setEventClassResponse] = useState<EventClassResponse | null>(null);

    useEffect(() => {
        async function fetchClasses() {
            const res = await fetch(`/v1/event-classes/${eventId}`);
            const data: EventClassResponse = await res.json();
            setEventClassResponse(data);
        }

        fetchClasses();
    }, [eventId]);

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
                    <td>{eventClassResponse?.event.date}</td>
                    <td>{eventClassResponse?.event.name}</td>
                    <td>{eventClassResponse?.event.organizer.join(' / ')}</td>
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
                        onClick={() => onSelectClass(eventClass.classId)}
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
