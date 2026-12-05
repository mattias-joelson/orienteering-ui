import React, {useEffect, useState} from 'react'
import {Event} from "./model/Event.tsx";

const Events = () => {
    const [events, setEvents] = useState<Event[]>([])

    useEffect(() => {
        async function fetchEvents() {
            const res = await fetch('/v1/events')
            // console.log(res)
            const data: Event[] = await res.json()
            // console.log(data)
            setEvents(data)
        }

        fetchEvents()
    }, [])

    const sortedEvents = [...events].sort((e1, e2) => Number(e1.id) - Number(e2.id))

    return (
        <>
            <div className='events-container'>
                <table>
                    <thead>
                    <tr>
                        <th>Date</th>
                        <th>Name</th>
                        <th>Organizer</th>
                    </tr>
                    </thead>
                    <tbody>
                    {
                        sortedEvents.map((event) => {
                            return (
                                <tr key={event.id}>
                                    <td>{event.date}</td>
                                    <td>{event.name}</td>
                                    <td>{event.organizer.join(' / ')}</td>
                                </tr>
                            )
                        })
                    }
                    </tbody>
                </table>
            </div>
        </>
    )
}

export default Events
