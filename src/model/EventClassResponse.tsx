import {Event} from './Event.tsx'

export interface EventClass {
    classId: number
    name: string
}

export interface EventClassResponse {
    event: Event
    eventClasses: EventClass[]
}
