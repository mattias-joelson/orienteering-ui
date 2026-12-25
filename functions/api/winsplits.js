export const onRequestGet = async ({ request }) => {
    const url = new URL(request.url);
    const page = url.searchParams.get('page'); // 'events', 'classes' eller 'table'
    const databaseId = url.searchParams.get('databaseId');
    const categoryId = url.searchParams.get('categoryId');
    const baseUrl = 'https://obasen.orientering.se/winsplits/online/sv';
    let targetUrl = '';
    if (page === 'events') {
        targetUrl = `${baseUrl}/default.asp`;
    }
    else if (page === 'classes' && databaseId) {
        targetUrl = `${baseUrl}/default.asp?page=classes&databaseId=${databaseId}`;
    }
    else if (page === 'table' && databaseId && categoryId) {
        targetUrl = `${baseUrl}/table.asp?databaseId=${databaseId}&categoryId=${categoryId}`;
    }
    else {
        return new Response('Invalid query parameters', { status: 400 });
    }
    // 1. Hämta sessionskaka från WinSplits startsida
    const sessionRes = await fetch(`${baseUrl}/default.asp`);
    const cookie = sessionRes.headers.get('set-cookie') ?? '';
    // 2. Hämta målsidan med sessionskakan
    const targetRes = await fetch(targetUrl, {
        headers: cookie ? { Cookie: cookie } : {},
    });
    if (!targetRes.ok) {
        return new Response(`WinSplits error: ${targetRes.status}`, { status: 502 });
    }
    // 3. Avkoda ISO-8859-1 till vanlig UTF-8-text så att Å, Ä, Ö blir rätt
    const buffer = await targetRes.arrayBuffer();
    const html = new TextDecoder('iso-8859-1').decode(buffer);
    return new Response(html, {
        headers: {
            'Content-Type': 'text/html; charset=utf-8',
            // Cacha svaret i 60 sekunder hos Cloudflare för snabbare laddning
            'Cache-Control': 'public, max-age=60',
        },
    });
};
