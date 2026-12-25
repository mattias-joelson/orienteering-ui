import React, {Fragment, useEffect, useMemo, useState} from 'react'
import {Event} from "./model/Event.tsx";
import {EventClass} from "./model/EventClassResponse.tsx";
import {
    EventClassLeg,
    EventClassParticipantLegResult,
    EventClassParticipantResult,
    EventClassResultResponse
} from "./model/EventClassResultResponse.tsx";
import {getEventClassResult} from "./services/dataClient.ts";

type SortKey =
    | { type: 'pos' }
    | { type: 'name' }
    | { type: 'club' }
    | { type: 'startTime' }
    | { type: 'totalTime' }
    | { type: 'leg'; legOrder: number }
    | { type: 'tot'; legOrder: number };

const STATUS_ORDER: Record<string, number> = {
    MP: 1,
    DNF: 2,
    DSQ: 3,
    DNS: 4,
};

interface EventClassResultsProps {
    event: Event;
    eventClass: EventClass;
    onBackToEvents: () => void;
    onBackToClasses: () => void;
}

const EventClassResults = ({
                               event,
                               eventClass,
                               onBackToEvents,
                               onBackToClasses,
                           }: EventClassResultsProps) => {
    const [eventClassResultResponse, setEventClassResultResponse] = useState<EventClassResultResponse | null>(null);
    const [sortConfig, setSortConfig] = useState<SortKey>({type: 'pos'});
    const [filterText, setFilterText] = useState<string>('');

    useEffect(() => {
        async function fetchEventClassResult() {
            const data = await getEventClassResult(event, eventClass);
            setEventClassResultResponse(data);
        }

        fetchEventClassResult();
    }, [event, eventClass]);

    const hasStartTimes = useMemo(() => {
        return eventClassResultResponse?.participantResults.some(
            (p) => p.startTime != null && p.startTime.trim() !== ''
        ) ?? false;
    }, [eventClassResultResponse]);

    function compareByPos(
        a: EventClassResultResponse['participantResults'][number],
        b: EventClassResultResponse['participantResults'][number]
    ): number {
        if (a.position != null && b.position != null) {
            return a.position - b.position;
        }
        if (a.position != null) return -1;
        if (b.position != null) return 1;

        const statusA = STATUS_ORDER[a.status ?? ''] ?? 99;
        const statusB = STATUS_ORDER[b.status ?? ''] ?? 99;
        return statusA - statusB;
    }

    const sortedParticipantResults = useMemo(() => {
        const results = eventClassResultResponse?.participantResults ?? [];

        const terms = filterText
            .split(',')
            .map((term) => term.trim().toLowerCase())
            .filter((term) => term !== '');

        const filteredResults = terms.length === 0
            ? results
            : results.filter((participant) => {
                const name = participant.name?.toLowerCase() ?? '';
                const club = participant.club?.toLowerCase() ?? '';
                return terms.some((term) => name.includes(term) || club.includes(term));
            });

        return [...filteredResults].sort((a, b) => {
            switch (sortConfig.type) {
                case 'pos':
                    return compareByPos(a, b);

                case 'name': {
                    const nameCmp = a.name.localeCompare(b.name, 'sv');
                    return nameCmp !== 0 ? nameCmp : a.club.localeCompare(b.club, 'sv');
                }

                case 'club': {
                    const hasClubA = a.club != null && a.club.trim() !== '';
                    const hasClubB = b.club != null && b.club.trim() !== '';

                    if (!hasClubA && !hasClubB) return compareByPos(a, b);
                    if (!hasClubA) return 1;
                    if (!hasClubB) return -1;

                    const clubCmp = a.club.localeCompare(b.club, 'sv');
                    return clubCmp !== 0 ? clubCmp : compareByPos(a, b);
                }

                case 'startTime': {
                    if (a.startTime == null && b.startTime == null) return compareByPos(a, b);
                    if (a.startTime == null) return 1;
                    if (b.startTime == null) return -1;
                    const timeCmp = a.startTime.localeCompare(b.startTime);
                    return timeCmp !== 0 ? timeCmp : compareByPos(a, b);
                }

                case 'totalTime': {
                    if (a.totalDuration == null && b.totalDuration == null) return compareByPos(a, b);
                    if (a.totalDuration == null) return 1;
                    if (b.totalDuration == null) return -1;
                    const durCmp = a.totalDuration - b.totalDuration;
                    return durCmp !== 0 ? durCmp : compareByPos(a, b);
                }

                case 'leg': {
                    const legA = a.legResults.find((l) => l.legOrder === sortConfig.legOrder)?.legPosition;
                    const legB = b.legResults.find((l) => l.legOrder === sortConfig.legOrder)?.legPosition;
                    if (legA != null && legB != null) {
                        return legA !== legB ? legA - legB : compareByPos(a, b);
                    }
                    if (legA != null) return -1;
                    if (legB != null) return 1;
                    return compareByPos(a, b);
                }

                case 'tot': {
                    const totA = a.legResults.find((l) => l.legOrder === sortConfig.legOrder)?.totalPosition;
                    const totB = b.legResults.find((l) => l.legOrder === sortConfig.legOrder)?.totalPosition;
                    if (totA != null && totB != null) {
                        return totA !== totB ? totA - totB : compareByPos(a, b);
                    }
                    if (totA != null) return -1;
                    if (totB != null) return 1;
                    return compareByPos(a, b);
                }
            }
        });
    }, [eventClassResultResponse, sortConfig, filterText]);

    function isSortedBy(target: SortKey): boolean {
        if (sortConfig.type !== target.type) return false;
        if ('legOrder' in sortConfig && 'legOrder' in target) {
            return sortConfig.legOrder === target.legOrder;
        }
        return true;
    }

    function toDurationString(durationSeconds: number): string {
        const duration = Temporal.Duration.from({seconds: Math.round(durationSeconds)}).round({largestUnit: "hours"});

        const sign = duration.sign < 0 ? '-' : '';
        const hours = Math.abs(duration.hours);
        const minutes = String(Math.abs(duration.minutes)).padStart(hours > 0 ? 2 : 1, '0');
        const seconds = String(Math.abs(duration.seconds)).padStart(2, '0');
        if (hours > 0) {
            return `${sign}${hours}:${minutes}.${seconds}`;
        } else {
            return `${sign}${minutes}.${seconds}`;
        }
    }

    function getLegText(leg: EventClassLeg) {
        if (leg.endControl == 0) {
            return `${leg.legOrder}-G`;
        }
        const start = leg.startControl == 0 ? 'S' : leg.legOrder;
        return `${start}-${leg.legOrder + 1} (${leg.endControl})`;
    }

    function getClassName(leg: EventClassParticipantLegResult, isLeg: boolean, cellType: 'duration' | 'position') {
        const classNames: string[] = [`${cellType}-cell`];
        if (isLeg) {
            if (leg.mistakeDuration != null) {
                classNames.push('mistakeLeg');
            } else {
                classNames.push('leg');
            }
            if (leg.estimatedLeg) {
                classNames.push('estimatedLeg');
            }
        } else {
            classNames.push('total');
            if (leg.estimatedTotal) {
                classNames.push('estimatedTotal');
            }
        }
        return classNames.join(' ');
    }

    function getPositionTableCell(leg: EventClassParticipantLegResult, type: string, participantId: number, legOrder: number, position: number) {
        const key = `participant-${type}-position-${participantId}-${legOrder}`;
        const className = getClassName(leg, type == 'leg', 'position');
        if (position != null) {
            return <td key={key} className={className}>{`(${position})`}</td>;
        }
        return <td key={key} className={className}/>;
    }

    function getDifferenceString(difference: number) {
        if (difference == null) {
            return '';
        }
        const differenceString = toDurationString(difference);
        if (difference > 0) {
            return `+${differenceString}`;
        }
        return differenceString;
    }

    function getLegTableCell(participantId: number, leg: EventClassParticipantLegResult) {
        const key = `participant-leg-${participantId}-${leg.legOrder}`;
        const duration = leg.legDuration != null ? toDurationString(leg.legDuration) : null;

        const titleParts: string[] = [];

        if (leg.estimatedLeg) {
            titleParts.push("Estimated time");
        } else if (leg.totalDifference != null) {
            titleParts.push(getDifferenceString(leg.totalDifference));
        }

        if (leg.mistakeDuration != null) {
            titleParts.push(`Time loss: ${toDurationString(leg.mistakeDuration)}`);
        }

        const className = getClassName(leg, true, 'duration');
        return <td key={key} className={className}
                   title={titleParts.length > 0 ? titleParts.join('\n') : undefined}>{duration}</td>;
    }

    function getLegTableCells(participantId: number, leg: EventClassParticipantLegResult) {
        return <Fragment
            key={`participant-leg-${participantId}-${leg.legOrder}`}>{getLegTableCell(participantId, leg)}{getPositionTableCell(leg, 'leg', participantId, leg.legOrder, leg.legPosition)}</Fragment>;
    }

    function getTotalDurationTableCell(participantId: number, leg: EventClassParticipantLegResult) {
        const key = `participant-total-duration-${participantId}-${leg.legOrder}`;
        const duration = leg.totalDuration != null ? toDurationString(leg.totalDuration) : null;
        const title = leg.estimatedTotal ? "Estimated time" : leg.totalDifference != null ? getDifferenceString(leg.totalDifference) : undefined;

        const className = getClassName(leg, false, 'duration');
        return <td key={key} className={className} title={title}>{duration}</td>;
    }

    function getTotalTableCells(participantId: number, leg: EventClassParticipantLegResult) {
        return <Fragment
            key={`participant-total-${participantId}-${leg.legOrder}`}>{getTotalDurationTableCell(participantId, leg)}{getPositionTableCell(leg, 'total', participantId, leg.legOrder, leg.totalPosition)}</Fragment>;
    }

    function getTotalTimeCellTitle(participantResult: EventClassParticipantResult) {
        const titleParts: string[] = [];
        if (participantResult.totalDifference != null) {
            titleParts.push(toDurationString(participantResult.totalDifference));
        }
        if (participantResult.totalMistakeDuration != null) {
            titleParts.push(`Time loss: ${toDurationString(participantResult.totalMistakeDuration)}`);
        }
        return titleParts.length > 0 ? titleParts.join('\n') : undefined;
    }

    function getClassResultTable() {
        return (
            <table className={`result_table ${hasStartTimes ? '' : 'no-start-time'}`}>
                <thead>
                <tr>
                    <th
                        rowSpan={2}
                        className={`pos-cell sortable ${isSortedBy({type: 'pos'}) ? 'sorted' : ''}`}
                        onClick={() => setSortConfig({type: 'pos'})}
                    >
                        Pos
                    </th>
                    <th
                        className={`name-club-col sortable ${isSortedBy({type: 'name'}) ? 'sorted' : ''}`}
                        onClick={() => setSortConfig({type: 'name'})}
                    >
                        Name
                    </th>
                    {hasStartTimes && (
                        <th
                            rowSpan={2}
                            className={`start-time-cell sortable ${isSortedBy({type: 'startTime'}) ? 'sorted' : ''}`}
                            onClick={() => setSortConfig({type: 'startTime'})}
                        >
                            Start Time
                        </th>
                    )}
                    <th
                        rowSpan={2}
                        className={`total-time-cell sortable ${isSortedBy({type: 'totalTime'}) ? 'sorted' : ''}`}
                        onClick={() => setSortConfig({type: 'totalTime'})}
                    >
                        Total Time
                    </th>
                    {eventClassResultResponse?.legs.map((leg) => (
                        <th key={`leg-sort-${leg.legOrder}`} colSpan={2}>
                            <span
                                className={`sortable ${isSortedBy({
                                    type: 'leg',
                                    legOrder: leg.legOrder
                                }) ? 'sorted' : ''}`}
                                onClick={() => setSortConfig({type: 'leg', legOrder: leg.legOrder})}
                            >
                                leg
                            </span>
                            {' '}
                            <span
                                className={`sortable ${isSortedBy({
                                    type: 'tot',
                                    legOrder: leg.legOrder
                                }) ? 'sorted' : ''}`}
                                onClick={() => setSortConfig({type: 'tot', legOrder: leg.legOrder})}
                            >
                                tot
                            </span>
                        </th>
                    ))}
                </tr>
                <tr>
                    <th
                        className={`name-club-col sortable ${isSortedBy({type: 'club'}) ? 'sorted' : ''}`}
                        onClick={() => setSortConfig({type: 'club'})}
                    >
                        Club
                    </th>
                    {eventClassResultResponse?.legs.map((leg) => (
                        <th key={`leg-controls-${leg.legOrder}`} colSpan={2}>
                            {getLegText(leg)}
                        </th>
                    ))}
                </tr>
                </thead>
                <tbody>
                {sortedParticipantResults.map((participantResult) => (
                    <Fragment key={`participant-${participantResult.participantId}`}>
                        <tr className="leg-row">
                            <td rowSpan={2} className="pos-cell">
                                <span>
                                    {participantResult.position != null
                                        ? participantResult.position
                                        : participantResult.status}
                                </span>
                            </td>
                            <td className="name-club-col">{participantResult.name}</td>
                            {hasStartTimes && (
                                <td rowSpan={2} className="start-time-cell">
                                    {participantResult.startTime}
                                </td>
                            )}
                            <td rowSpan={2} className="total-time-cell"
                                title={getTotalTimeCellTitle(participantResult)}>
                                <span>
                                    {participantResult.totalDuration != null
                                        ? toDurationString(participantResult.totalDuration)
                                        : ''}
                                </span>
                            </td>
                            {participantResult.legResults.map((leg) =>
                                getLegTableCells(participantResult.participantId, leg)
                            )}
                        </tr>
                        <tr className="total-row">
                            <td className="name-club-col">{participantResult.club}</td>
                            {participantResult.legResults.map((leg) =>
                                getTotalTableCells(participantResult.participantId, leg)
                            )}
                        </tr>
                    </Fragment>
                ))}
                </tbody>
            </table>
        );
    }

    function getEventTable() {
        return (
            <table>
                <thead>
                <tr>
                    <th>Date</th>
                    <th>Name</th>
                    <th>Organizer</th>
                    <th>Class</th>
                </tr>
                </thead>
                <tbody>
                <tr>
                    <td>{eventClassResultResponse?.event.date}</td>
                    <td>{eventClassResultResponse?.event.name}</td>
                    <td>{eventClassResultResponse?.event.organizer.join(' / ')}</td>
                    <td>{eventClassResultResponse?.eventClass.name}</td>
                </tr>
                </tbody>
            </table>
        );
    }

    return (
        <>
            <div className='nav-bar'>
                <button type="button" onClick={onBackToEvents}>
                    &larr; Events
                </button>
                <button type="button" onClick={onBackToClasses}>
                    &larr; Classes
                </button>
            </div>
            <p/>
            <div className='events-container'>
                {getEventTable()}
            </div>
            <p/>
            <div className='filter-container'>
                <input
                    type="text"
                    value={filterText}
                    onChange={(e) => setFilterText(e.target.value)}
                    placeholder="Filter by name or club (comma-separated)..."
                />
                {filterText && (
                    <button type="button" onClick={() => setFilterText('')}>
                        Clear
                    </button>
                )}
            </div>
            <p/>
            <div className='table-container'>
                {getClassResultTable()}
            </div>
        </>
    );
};

export default EventClassResults;
