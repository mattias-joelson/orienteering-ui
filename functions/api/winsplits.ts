function extractCookies(response: Response): string[] {
    // getSetCookie() is supported in Cloudflare Workers runtime
    if (typeof response.headers.getSetCookie === 'function') {
        return response.headers.getSetCookie().map((c) => c.split(';')[0]);
    }
    const raw = response.headers.get('set-cookie');
    return raw ? [raw.split(';')[0]] : [];
}

export const onRequestGet: PagesFunction = async ({request}) => {
    const url = new URL(request.url);
    const page = url.searchParams.get('page');
    const databaseId = url.searchParams.get('databaseId');
    const categoryId = url.searchParams.get('categoryId');

    const baseUrl = 'https://obasen.orientering.se/winsplits/online/sv';

    // 1. Initiate session through default.asp
    const sessionRes = await fetch(`${baseUrl}/default.asp`);
    const cookies = new Map<string, string>();
    for (const cookie of extractCookies(sessionRes)) {
        const [key, ...val] = cookie.split('=');
        if (key) cookies.set(key.trim(), val.join('='));
    }

    const getCookieHeader = () =>
        Array.from(cookies.entries())
            .map(([k, v]) => `${k}=${v}`)
            .join('; ');

    let targetUrl = '';

    if (page === 'events') {
        targetUrl = `${baseUrl}/events.asp`;
    } else if (page === 'classes' && databaseId) {
        targetUrl = `${baseUrl}/classes.asp?databaseId=${databaseId}`;
    } else if (page === 'table' && databaseId && categoryId) {
        // 2. POST table settings in the same session (matches WinsplitsSessionService)
        const settingsParams = new URLSearchParams({
            settingsFontSize: '8',
            settingsStartTimes: 'on',
            settingsShowPlaces: 'on',
            settingsFinishTimes: 'on',
            settingsToolTips: 'on',
            settingsTimeLossConditionTime: '0.20',
            settingsTimeLossConditionPercent: '20',
            updateSettings: 'OK',
        });

        const settingsUrl = `${baseUrl}/default.asp?page=table&databaseId=${databaseId}&categoryId=${categoryId}`;
        const settingsRes = await fetch(settingsUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
                ...(cookies.size > 0 ? {Cookie: getCookieHeader()} : {}),
            },
            body: settingsParams.toString(),
        });

        for (const cookie of extractCookies(settingsRes)) {
            const [key, ...val] = cookie.split('=');
            if (key) cookies.set(key.trim(), val.join('='));
        }

        targetUrl = `${baseUrl}/table.asp?databaseId=${databaseId}&categoryId=${categoryId}`;
    } else {
        return new Response('Invalid query parameters', {status: 400});
    }

    // 3. Fetch target page with initialized session cookies
    const targetRes = await fetch(targetUrl, {
        headers: cookies.size > 0 ? {Cookie: getCookieHeader()} : {},
    });

    if (!targetRes.ok) {
        return new Response(`WinSplits error: ${targetRes.status}`, {status: 502});
    }

    // 4. Decode ISO-8859-1 to UTF-8
    const buffer = await targetRes.arrayBuffer();
    const html = new TextDecoder('iso-8859-1').decode(buffer);

    return new Response(html, {
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'public, max-age=60',
        },
    });
};
