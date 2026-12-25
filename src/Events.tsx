import React, {useEffect, useState} from 'react';
import {Event} from './model/Event.tsx';

interface EventsProps {
    onSelectEvent: (eventId: number) => void;
}

const Events = ({onSelectEvent}: EventsProps) => {
    const [events, setEvents] = useState<Event[]>([]);
    const [databaseIdInput, setDatabaseIdInput] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        async function fetchEvents() {
            const res = await fetch('/v1/events');
            const data: Event[] = await res.json();
            setEvents(data);
        }

        fetchEvents();
    }, []);

    async function handleFetchNewEvent(e: React.FormEvent) {
        e.preventDefault();
        const id = Number(databaseIdInput.trim());
        if (!Number.isInteger(id) || id <= 0) {
            setError('Please enter a valid numeric database ID.');
            return;
        }

        setLoading(true);
        setError(null);
        try {
            const res = await fetch(`/v1/events/${id}`);
            if (!res.ok) {
                setError(`Could not fetch event ${id} (status ${res.status}).`);
                return;
            }
            const fetchedEvent: Event = await res.json();
            setEvents((prev) =>
                prev.some((ev) => ev.id === fetchedEvent.id) ? prev : [...prev, fetchedEvent]
            );
            setDatabaseIdInput('');
        } catch {
            setError('Network error while fetching event.');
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
                        onClick={() => onSelectEvent(event.id)}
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
