import './globals.css'
import './brand.css'
export const metadata={title:'Document Studio Preview',description:'AI-assisted document preparation with human verification.'}
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en"><body><header className="site-nav"><a className="logo" href="/">Ferguson<span>Law</span><em> Document Studio</em></a><nav><a href="/catalogue">Documents</a><a href="/how-it-works">How it works</a><a href="/pricing">Pricing</a><a href="/booking">Consultation</a><a href="/contact">Contact</a><a className="nav-cta" href="/account">Save / sign in</a></nav><button className="menu" aria-label="Open menu">☰</button></header>{children}</body></html>}
