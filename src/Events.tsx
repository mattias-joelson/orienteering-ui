import React, {useEffect, useState} from 'react';
import {Event} from './model/Event.tsx';
import {getEventClasses, getEvents} from "./services/dataClient.ts";

interface EventsProps {
    onSelectEvent: (event: Event) => void;
}

const Events = ({onSelectEvent}: EventsProps) => {
    const [events, setEvents] = useState<Event[]>([]);
    const [databaseIdInput, setDatabaseIdInput] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        async function loadEvents() {
            const data = await getEvents();
            setEvents(data);
        }

        loadEvents();
    }, []);

    async function handleFetchNewEvent(e: React.FormEvent) {
        e.preventDefault();
        const id = Number(databaseIdInput.trim());
        if (!Number.isInteger(id) || id <= 0) {
            setError('Please enter a valid numeric database ID.');
            return;
        }

        const existing = events.find((ev) => ev.id === id);
        if (existing) {
            onSelectEvent(existing);
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const newEvent: Event = {
                id,
                date: '',
                name: `Event ${id}`,
                organizer: [],
            };
            const response = await getEventClasses(newEvent);
            if (response.eventClasses.length === 0) {
                setError(`No classes found for event ${id}.`);
                return;
            }
            setEvents((prev) => [...prev, response.event]);
            setDatabaseIdInput('');
            onSelectEvent(response.event);
        } catch {
            setError(`Could not fetch event ${id}.`);
        } finally {
            setLoading(false);
        }
    }

    const sortedEvents = [...events].sort((e1, e2) => Number(e1.id) - Number(e2.id));

    return (
        <div className='events-container'>
            <form onSubmit={handleFetchNewEvent} className='filter-container'>
                <input
                    type="text"
                    value={databaseIdInput}
                    onChange={(e) => setDatabaseIdInput(e.target.value)}
                    placeholder="WinSplits database ID (e.g. 116786)..."
                    disabled={loading}
                />
                <button type="submit" disabled={loading || databaseIdInput.trim() === ''}>
                    {loading ? 'Fetching...' : 'Fetch Event'}
                </button>
            </form>
            {error && <p style={{color: 'red'}}>{error}</p>}

            <table>
                <thead>
                <tr>
                    <th>Date</th>
                    <th>Name</th>
                    <th>Organizer</th>
                </tr>
                </thead>
                <tbody>
                {sortedEvents.map((event) => (
                    <tr
                        key={event.id}
                        className="clickable-row"
                        onClick={() => onSelectEvent(event)}
                    >
                        <td>{event.date}</td>
                        <td>{event.name}</td>
                        <td>{event.organizer.join(' / ')}</td>
                    </tr>
                ))}
                </tbody>
            </table>
        </div>
    );
};

export default Events;
