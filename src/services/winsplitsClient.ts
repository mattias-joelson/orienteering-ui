import {Event} from '../model/Event.tsx';
import {EventClass, EventClassResponse} from '../model/EventClassResponse.tsx';
import {
    EventClassLeg,
    EventClassParticipantLegResult,
    EventClassParticipantResult,
    EventClassResultResponse,
} from '../model/EventClassResultResponse.tsx';

function parseDurationSeconds(text: string): number | null {
    const clean = text.trim();
    if (!clean || clean === '-' || !clean.includes('.')) return null;

    const sign = clean.startsWith('-') ? -1 : 1;
    const unsigned = clean.replace(/^[+-]/, '');
    const [minPart, secPart] = unsigned.split('.');
    const seconds = Number(secPart);
    if (Number.isNaN(seconds)) return null;

    if (minPart.includes(':')) {
        const [hours, minutes] = minPart.split(':').map(Number);
        return sign * (hours * 3600 + minutes * 60 + seconds);
    }
    return sign * (Number(minPart) * 60 + seconds);
}

function parsePosition(text: string): number | null {
    const clean = text.trim();
    if (clean.startsWith('(') && clean.endsWith(')')) {
        const num = Number(clean.slice(1, -1));
        return Number.isNaN(num) ? null : num;
    }
    return null;
}

function parseAnalysis(cell: Element | undefined) {
    const link = cell?.querySelector('a');
    const title = link?.getAttribute('title');
    if (!title) {
        return {difference: null, estimated: false, mistakeDuration: null};
    }

    let difference: number | null = null;
    if (title.startsWith('+') || title.startsWith('-')) {
        const dotIdx = title.indexOf('.');
        if (dotIdx !== -1) {
            difference = parseDurationSeconds(title.slice(0, dotIdx + 3));
        }
    }

    const estimated = title.includes('Uppskattad tid');
    let mistakeDuration: number | null = null;
    const mistakeMarker = 'Bommad tid: ';
    const mistakeIdx = title.indexOf(mistakeMarker);
    if (mistakeIdx !== -1) {
        mistakeDuration = parseDurationSeconds(title.slice(mistakeIdx + mistakeMarker.length));
    }

    return {difference, estimated, mistakeDuration};
}

export async function fetchEventsFromWinsplits(): Promise<Event[]> {
    const res = await fetch('/api/winsplits?page=events');
    if (!res.ok) throw new Error(`Failed to fetch events: ${res.status}`);
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');

    const events: Event[] = [];
    const rows = doc.querySelectorAll('table tr');
    rows.forEach((row) => {
        const cells = row.children;
        const link = cells[1]?.querySelector('a[href*="databaseId="]');
        if (!link) return;

        const href = link.getAttribute('href') ?? '';
        const match = href.match(/databaseId=(\d+)/);
        if (!match) return;

        events.push({
            id: Number(match[1]),
            date: cells[0]?.textContent?.trim() ?? '',
            name: link.textContent?.trim() ?? '',
            organizer: (cells[2]?.textContent ?? '')
                .split('/')
                .map((s) => s.trim())
                .filter(Boolean),
        });
    });

    return events;
}

export async function fetchEventClassesFromWinsplits(
    event: Event
): Promise<EventClassResponse> {
    const res = await fetch(`/api/winsplits?page=classes&databaseId=${event.id}`);
    if (!res.ok) throw new Error(`Failed to fetch classes: ${res.status}`);
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');

    const eventClasses: EventClass[] = [];
    doc.querySelectorAll('a[href*="categoryId="]').forEach((link) => {
        const href = link.getAttribute('href') ?? '';
        const match = href.match(/categoryId=(\d+)/);
        if (match) {
            eventClasses.push({
                classId: Number(match[1]),
                name: link.textContent?.trim() ?? '',
            });
        }
    });

    // Parse event metadata from <td class="header"> using the same logic as WinsplitsClassesService
    let resolvedEvent = event;
    const headerCell = doc.querySelector('.container table td.header');
    const eventDescription = headerCell?.textContent?.trim() ?? '';

    const bracketStart = eventDescription.lastIndexOf('[');
    const bracketEnd = eventDescription.lastIndexOf(']');
    const lastComma = bracketStart !== -1 ? eventDescription.lastIndexOf(',', bracketStart) : -1;

    if (bracketStart !== -1 && bracketEnd > bracketStart && lastComma !== -1) {
        const date = eventDescription.slice(bracketStart + 1, bracketEnd).trim();
        const organizer = eventDescription
            .slice(lastComma + 1, bracketStart)
            .trim()
            .split('/')
            .map((s) => s.trim())
            .filter(Boolean);
        const name = eventDescription.slice(0, lastComma).trim();

        resolvedEvent = {
            ...event,
            date,
            name,
            organizer,
        };
    }

    return {event: resolvedEvent, eventClasses};
}

export async function fetchEventClassResultFromWinsplits(
    event: Event,
    eventClass: EventClass
): Promise<EventClassResultResponse> {
    const res = await fetch(
        `/api/winsplits?page=table&databaseId=${event.id}&categoryId=${eventClass.classId}`
    );
    if (!res.ok) throw new Error(`Failed to fetch table: ${res.status}`);
    const doc = new DOMParser().parseFromString(await res.text(), 'text/html');

    const tbody = doc.querySelector('table tbody');
    if (!tbody || tbody.children.length < 2) {
        throw new Error('Could not find result table in WinSplits response');
    }

    // 1. Parse legs from control row (row index 1)
    const controlRow = tbody.children[1];
    const controlNumbers: number[] = [];
    for (let col = 1; col < controlRow.children.length - 2; col += 1) {
        const text = controlRow.children[col]?.textContent ?? '';
        const start = text.lastIndexOf('(');
        const end = text.lastIndexOf(')');
        if (start !== -1 && end !== -1) {
            controlNumbers.push(Number(text.slice(start + 1, end)));
        }
    }

    const legs: EventClassLeg[] = [];
    if (controlNumbers.length > 0) {
        legs.push({legOrder: 0, startControl: 0, endControl: controlNumbers[0]});
        for (let i = 1; i < controlNumbers.length; i += 1) {
            legs.push({
                legOrder: i,
                startControl: controlNumbers[i - 1],
                endControl: controlNumbers[i],
            });
        }
        legs.push({
            legOrder: controlNumbers.length,
            startControl: controlNumbers[controlNumbers.length - 1],
            endControl: 0,
        });
    }

    // 2. Parse participants (rows 2, 4, 6...)
    const participantResults: EventClassParticipantResult[] = [];
    for (let rowIdx = 2; rowIdx + 1 < tbody.children.length; rowIdx += 2) {
        const row0 = tbody.children[rowIdx];
        const row1 = tbody.children[rowIdx + 1];

        const posText = row0.children[0]?.textContent?.trim() ?? '';
        const position = posText !== '' ? Number(posText) : null;
        const name = row0.children[1]?.textContent?.trim() ?? '';
        const startText = row0.children[2]?.textContent?.trim() ?? '';
        const startTime = startText === '-' ? '' : startText;
        const finishText = row0.children[3]?.textContent?.trim() ?? '';
        const club = row1.children[0]?.textContent?.trim() ?? '';

        let status = 'OK';
        if (position == null) {
            if (finishText === 'felst') status = 'MP';
            else if (finishText === 'utgått') status = 'DNF';
            else if (finishText === 'diskv') status = 'DSQ';
            else if (finishText === 'ej start') status = 'DNS';
            else status = finishText;
        }

        const legResults: EventClassParticipantLegResult[] = [];
        for (let col = 5; col < row0.children.length; col += 2) {
            const legDurText = row0.children[col]?.textContent?.trim() ?? '';
            if (legDurText === name) break;

            const legPosText = row0.children[col + 1]?.textContent?.trim() ?? '';
            const analysis0 = parseAnalysis(row0.children[col]);
            const totDurText = row1.children[col - 4]?.textContent?.trim() ?? '';
            const totPosText = row1.children[col - 3]?.textContent?.trim() ?? '';
            const analysis1 = parseAnalysis(row1.children[col - 4]);

            legResults.push({
                legOrder: legResults.length,
                estimatedLeg: analysis0.estimated,
                legDuration: parseDurationSeconds(legDurText) as number,
                mistakeDuration: analysis0.mistakeDuration as number,
                legPosition: parsePosition(legPosText) as number,
                legDifference: analysis0.difference as number,
                estimatedTotal: analysis1.estimated,
                totalDuration: parseDurationSeconds(totDurText) as number,
                totalPosition: parsePosition(totPosText) as number,
                totalDifference: analysis1.difference as number,
            });
        }

        const totalDuration =
            position != null
                ? parseDurationSeconds(finishText)
                : legResults.length > 0
                    ? legResults[legResults.length - 1].totalDuration
                    : null;

        const totalMistakeDuration = legResults.reduce<number | null>((sum, l) => {
            if (l.mistakeDuration == null) return sum;
            return (sum ?? 0) + l.mistakeDuration;
        }, null);

        participantResults.push({
            participantId: rowIdx / 2,
            name,
            clubId: 0,
            club,
            status,
            position: position as number,
            startTime,
            totalDuration: totalDuration as number,
            totalDifference: null as unknown as number,
            totalMistakeDuration: totalMistakeDuration as number,
            legResults,
        });
    }

    // Calculate totalDifference relative to winner (first OK runner)
    const winnerTime =
        participantResults.length > 0 && participantResults[0].position != null
            ? participantResults[0].totalDuration
            : null;
    if (winnerTime != null) {
        participantResults.forEach((p) => {
            if (p.totalDuration != null) {
                p.totalDifference = p.totalDuration - winnerTime;
            }
        });
    }

    return {event, eventClass, legs, participantResults};
}
