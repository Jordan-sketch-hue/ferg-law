import Link from 'next/link'
export default function NotFound(){return <main className="info-page"><span className="eyebrow">404 · ROUTE NOT FOUND</span><h1>That page is not available.</h1><p>Return to the Document Studio home or choose a service route.</p><div className="public-actions"><Link href="/">Back home</Link><Link href="/catalogue">Browse documents</Link></div></main>}
