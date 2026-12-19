import React, {useEffect, useState} from 'react'
import {EventClassResponse} from "./model/EventClassResponse.tsx";

const EventClasses = () => {
    const [eventClassResponse, setEventClassResponse] = useState<EventClassResponse | null>(null);

    useEffect(() => {
        async function fetchClasses() {
            const res = await fetch('/v1/event-classes/116786')
            const data: EventClassResponse = await res.json()
            setEventClassResponse(data)
        }

        fetchClasses()
    }, [])

    const sortedEventClasses = [...(eventClassResponse?.eventClasses ?? [])].sort((ec1, ec2) =>
        ec1.name.localeCompare(ec2.name)
    )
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
                    <tr>
                        <td>{eventClassResponse?.event.date}</td>
                        <td>{eventClassResponse?.event.name}</td>
                        <td>{eventClassResponse?.event.organizer.join(' / ')}</td>
                    </tr>
                    </tbody>
                </table>
                <p></p>
                <table>
                    <thead>
                    <tr>
                        <th>Name</th>
                    </tr>
                    </thead>
                    <tbody>
                    {
                        sortedEventClasses.map((eventClass) => {
                            return (
                                <tr key={eventClass.classId}>
                                    <td>{eventClass.name}</td>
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

export default EventClasses
