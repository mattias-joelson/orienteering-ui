import {Event} from './Event.tsx'
import {EventClass} from "./EventClassResponse.tsx";

export interface EventClassLeg {
    legOrder: number
    startControl: number
    endControl: number
}

export interface EventClassParticipantLegResult {
    legOrder:number
    estimatedLeg: boolean
    legDuration: number
    mistakeDuration: number
    legPosition: number
    legDifference: number
    estimatedTotal: boolean
    totalDuration: number
    totalPosition: number
    totalDifference: number
}

export interface EventClassParticipantResult {
    participantId: number
    name: string
    clubId: number
    club: string
    status: string
    position: number
    startTime: string
    totalDuration: number
    totalDifference: number
    totalMistakeDuration: number
    legResults: EventClassParticipantLegResult[]
}

export interface EventClassResultResponse {
    event: Event
    eventClass: EventClass
    legs: EventClassLeg[]
    participantResults: EventClassParticipantResult[]
}
