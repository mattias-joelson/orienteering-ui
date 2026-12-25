import {Event} from '../model/Event.tsx';
import {EventClass, EventClassResponse} from '../model/EventClassResponse.tsx';
import {EventClassResultResponse} from '../model/EventClassResultResponse.tsx';
import * as winsplits from './winsplitsClient.ts';

const useWinsplitsProxy = import.meta.env.VITE_DATA_SOURCE === 'winsplits';

export async function getEvents(): Promise<Event[]> {
    if (useWinsplitsProxy) {
        return winsplits.fetchEventsFromWinsplits();
    }
    const res = await fetch('/v1/events');
    return res.json();
}

export async function getEventClasses(event: Event): Promise<EventClassResponse> {
    if (useWinsplitsProxy) {
        return winsplits.fetchEventClassesFromWinsplits(event);
    }
    const res = await fetch(`/v1/event-classes/${event.id}`);
    return res.json();
}

export async function getEventClassResult(
    event: Event,
    eventClass: EventClass
): Promise<EventClassResultResponse> {
    if (useWinsplitsProxy) {
        return winsplits.fetchEventClassResultFromWinsplits(event, eventClass);
    }
    const res = await fetch(`/v1/event-class-results/${event.id}/${eventClass.classId}`);
    return res.json();
}
