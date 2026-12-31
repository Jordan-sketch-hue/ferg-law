/* eslint-disable @next/next/no-img-element */
import { waLink, SITE } from "@/lib/site";
import { BookingProvider, BookButton } from "@/components/site/BookingProvider";
import Nav from "@/components/site/Nav";
import GetStartedLink from "@/components/site/GetStartedLink";
import Reveal from "@/components/site/Reveal";
import HomeFlagship from "@/components/site/HomeFlagship";
import Footer from "@/components/site/Footer";
import HeroCarousel from "@/components/site/HeroCarousel";
import ChatLink from "@/components/site/ChatLink";
import PromoVideo from "@/components/site/PromoVideo";
import { CmsText, CmsImage } from "@/components/cms/CmsBlock";

const ArrowIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
    <path d="M5 12h14M13 6l6 6-6 6" />
  </svg>
);

const CalendarIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}>
    <rect x="3" y="4" width="18" height="18" rx="2"/>
    <path d="M16 2v4M8 2v4M3 10h18"/>
  </svg>
);

export default function Home() {
  return (
    <BookingProvider>
      <Reveal />
      <Nav />

      <span id="top"></span>

      {/* HERO */}
      <section className="hero-full" style={{ position: "relative" }}>
        <HeroCarousel />
        <div className="hero-scrim" aria-hidden="true"></div>
        <div className="hero-full-inner reveal in">
          <p className="hero-firm" data-edit="hero.firm"><CmsText page="home" block="hero_firm" fallback="Ferguson Law" /></p>
          <span className="hero-jam-badge" style={{
            display: "inline-flex", alignItems: "center", gap: 8,
            alignSelf: "flex-start",
            background: "rgba(16,33,28,.78)", backdropFilter: "blur(6px)",
            borderRadius: 999,
            padding: "6px 16px", fontSize: 13, fontWeight: 600, color: "#fff",
            letterSpacing: 0.3, lineHeight: 1.4,
          }}>
            <img src="https://flagcdn.com/w20/jm.png" width="20" height="14" alt="Jamaica" style={{display:"inline-block",verticalAlign:"middle",borderRadius:2,flexShrink:0}} />
            Jamaica-based · Serving clients at home and abroad
          </span>
          <h1>
            <CmsText page="home" block="hero_h1_line1" fallback="Buying or Selling Property in Jamaica?" />{" "}
            <em><CmsText page="home" block="hero_h1_em" fallback="We Handle It All." /></em>
          </h1>
          <p className="lead">
            <CmsText page="home" block="hero_lede" fallback="From first question to registered title – Ferguson Law guides Jamaican families and the diaspora through every property purchase, sale, and transfer." />
          </p>
          <div className="hero-cta">
            <GetStartedLink className="btn btn-gold hero-cta-primary" style={{display:"inline-flex",alignItems:"center",gap:6}}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0}}><path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
              <span data-edit="hero.ctaPrimary"><CmsText page="home" block="hero_btn_primary" fallback="Get started" /></span>
            </GetStartedLink>
            <BookButton className="btn btn-light hero-cta-book">
              <CalendarIcon />
              <CmsText page="home" block="hero_btn_book" fallback="Book here" />
            </BookButton>
            <a className="btn btn-light" href="/buyers-guide">
              <CmsText page="home" block="hero_btn_guide" fallback="H.O.M.E.® Buyers Guide" />
            </a>
          </div>
          <div className="hero-proof">
            <div className="avatars">
              <CmsImage page="home" block="img_hero_avatar1" fallback="/img/couple-keys.webp" alt="Client" loading="lazy" />
              <CmsImage page="home" block="img_hero_avatar2" fallback="/img/people-new-home.webp" alt="Client" loading="lazy" />
              <CmsImage page="home" block="img_hero_avatar3" fallback="/img/finance-consult.webp" alt="Client" loading="lazy" />
              <CmsImage page="home" block="img_hero_avatar4" fallback="/img/realtor-banner.jpg" alt="Client" />
            </div>
            <div>
              <span className="stars">★★★★★</span>{" "}
              <b>Trusted</b>{" "}by Jamaican families &amp; the diaspora
            </div>
          </div>
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="trust">
        <div className="wrap trust-grid">
          <div className="div">
            <div className="n" data-edit="trust.0.n"><CmsText page="home" block="trust_0_n" fallback="10+" /></div>
            <div className="l" data-edit="trust.0.l"><CmsText page="home" block="trust_0_l" fallback="Years practising as Attorney-at-Law" /></div>
          </div>
          <div className="div">
            <div className="n" data-edit="trust.1.n"><CmsText page="home" block="trust_1_n" fallback="20+" /></div>
            <div className="l" data-edit="trust.1.l"><CmsText page="home" block="trust_1_l" fallback="Years in banking &amp; finance" /></div>
          </div>
          <div className="div">
            <div className="n" data-edit="trust.2.n"><CmsText page="home" block="trust_2_n" fallback="24/7" /></div>
            <div className="l" data-edit="trust.2.l"><CmsText page="home" block="trust_2_l" fallback="Book a consultation, day or night" /></div>
          </div>
          <div>
            <div className="n" data-edit="trust.3.n"><CmsText page="home" block="trust_3_n" fallback="Diaspora-friendly" /></div>
            <div className="l" data-edit="trust.3.l"><CmsText page="home" block="trust_3_l" fallback="Sign &amp; settle from anywhere in the world" /></div>
          </div>
        </div>
      </section>

      {/* MOBILE-ONLY: promo video slot */}
      <section className="brand-film brand-film--mobile-slot" aria-hidden="true">
        <div className="bf-video-slot">
          <PromoVideo src="/img/ferguson-promo.mp4" poster="/img/ferguson-promo-poster.jpg" />
        </div>
      </section>

      {/* SERVICES / PRACTICE AREAS */}
      <section className="section" id="services" style={{ background: "linear-gradient(180deg,var(--paper),var(--paper-2))" }}>
        <div className="wrap">
          <div className="sec-head reveal">
            <span className="eyebrow" data-edit="services.eyebrow">
              <CmsText page="home" block="services_eyebrow" fallback="Ferguson Law – practice areas" />
            </span>
            <h2><CmsText page="home" block="services_h2" fallback="Your new home and other major goals accomplished." /></h2>
            <p className="lead">
              <CmsText page="home" block="services_lead" fallback="Real estate is our focus, and we also support businesses, families, creators and athletes with straightforward legal guidance and trusted execution." />
            </p>
            <div className="hero-also" style={{justifyContent:"flex-start",marginTop:"1rem"}}>
              <span className="hero-also-label">Also</span>
              {["Corporate", "Family & Estate", "Intellectual Property", "Sports Law"].map((s) => (
                <span className="hero-also-pill" key={s}>{s}</span>
              ))}
            </div>
          </div>
          <div className="serv-grid">
            {/* 1 — Real Estate */}
            <div className="serv reveal">
              <CmsImage page="home" block="img_serv_1" fallback="/img/re-consult.jpg" className="serv-media" alt="A couple outside their new Kingston property" loading="lazy" />
              <div className="num">01</div>
              <h3 data-edit="services.items.1.title"><CmsText page="home" block="serv_1_title" fallback="Real Estate &amp; Conveyancing" /></h3>
              <p data-edit="services.items.1.body"><CmsText page="home" block="serv_1_body" fallback="Sales, purchases, titles and transfers – plus the H.O.M.E.® home-ownership pathway for first-time and diaspora buyers." /></p>
            </div>
            {/* 2 — Divorce */}
            <div className="serv reveal">
              <CmsImage page="home" block="img_serv_2" fallback="/img/couple-signing.jpg" className="serv-media" alt="A couple navigating separation" loading="lazy" />
              <div className="num">02</div>
              <h3 data-edit="services.items.3.title"><CmsText page="home" block="serv_2_title" fallback="Divorce &amp; Matrimonial" /></h3>
              <p data-edit="services.items.3.body"><CmsText page="home" block="serv_2_body" fallback="Separation, custody, maintenance and settlements handled with discretion and care." /></p>
            </div>
            {/* 3 — Family & Estate */}
            <div className="serv reveal">
              <CmsImage page="home" block="img_serv_3" fallback="/img/family-estate.jpg" className="serv-media" alt="A family meeting their attorney about wills and estate planning" loading="lazy" />
              <div className="num">03</div>
              <h3 data-edit="services.items.2.title"><CmsText page="home" block="serv_3_title" fallback="Family &amp; Estate" /></h3>
              <p data-edit="services.items.2.body"><CmsText page="home" block="serv_3_body" fallback="Wills, probate, estate planning and family matters handled with discretion and care." /></p>
            </div>
            {/* 4 — Sports Law */}
            <div className="serv reveal">
              <CmsImage page="home" block="img_serv_4" fallback="/img/sports-law.jpg" className="serv-media" alt="Sports law – contracts and representation for athletes" loading="lazy" />
              <div className="num">04</div>
              <h3 data-edit="services.items.5.title"><CmsText page="home" block="serv_4_title" fallback="Sports Law" /></h3>
              <p data-edit="services.items.5.body"><CmsText page="home" block="serv_4_body" fallback="Contracts, image rights and representation for athletes, clubs and sporting bodies." /></p>
            </div>
            {/* 5 — Intellectual Property */}
            <div className="serv reveal">
              <CmsImage page="home" block="img_serv_5" fallback="/img/serv-5.jpg" className="serv-media" alt="Intellectual property protection" loading="lazy" />
              <div className="num">05</div>
              <h3 data-edit="services.items.4.title"><CmsText page="home" block="serv_5_title" fallback="Intellectual Property" /></h3>
              <p data-edit="services.items.4.body"><CmsText page="home" block="serv_5_body" fallback="Trademarks, copyright and IP protection for creators, brands and businesses." /></p>
            </div>
            {/* 6 — Corporate & Commercial */}
            <div className="serv reveal">
              <CmsImage page="home" block="img_serv_6" fallback="/img/owen-corporate-2026.jpg" className="serv-media" alt="Owen K. Ferguson in a modern corporate office" loading="lazy" />
              <div className="num">06</div>
              <h3 data-edit="services.items.0.title"><CmsText page="home" block="serv_6_title" fallback="Corporate &amp; Commercial" /></h3>
              <p data-edit="services.items.0.body"><CmsText page="home" block="serv_6_body" fallback="Company formation, contracts, compliance and advisory for businesses at home and abroad." /></p>
            </div>
          </div>
        </div>
      </section>

      {/* ABOUT / MEET THE FOUNDER */}
      <section className="section about" id="about">
        <div className="wrap about-grid">
          <div className="about-photo reveal">
            <CmsImage page="home" block="img_founder_about" fallback="/img/owen-portrait-vertical.jpg" alt="Owen K. Ferguson, JP – Founder &amp; Principal Attorney-at-Law" />
            <div className="about-badge">
              <span className="ab-k" data-edit="about.badgeRole">
                <CmsText page="home" block="about_badge_role" fallback="Founder &amp; Principal" />
              </span>
              <span className="ab-n" data-edit="about.badgeName">
                <CmsText page="home" block="about_badge_name" fallback="Owen K. Ferguson, JP" />
              </span>
            </div>
          </div>
          <div className="about-text reveal">
            <span className="eyebrow" data-edit="about.eyebrow">
              <CmsText page="home" block="about_eyebrow" fallback="About the firm" />
            </span>
            <h2 data-edit="about.h2">
              <CmsText page="home" block="about_h2" fallback="A lawyer who understands the money, too." />
            </h2>
            <p className="lead" data-edit="about.lead">
              <CmsText page="home" block="about_lead" fallback="Ferguson Law is built on a rare combination. Deep legal expertise paired with two decades in banking and finance. The firm's founder, Owen K. Ferguson, JP, has practised as an Attorney-at-Law for over 10 years, on top of 20+ years in Jamaica's banking and financial services sector." />
            </p>
            <p className="about-p" data-edit="about.body2">
              <CmsText page="home" block="about_body2" fallback="A 2013 graduate of the Norman Manley Law School with post-graduate studies in both Law and Business Administration from the University of London, Owen pairs these disciplines to make complex transactions genuinely clear, for first-time buyers, businesses, investors and overseas Jamaicans alike." />
            </p>
            <p className="about-p" data-edit="about.body3">
              <CmsText page="home" block="about_body3" fallback="As a Justice of the Peace and member of both the Jamaican Bar Association and the International Bar Association, Owen brings institutional standing alongside personal, attentive service. Whether the matter is a first property purchase, a complex commercial deal, a will, or a family estate, clients leave with clarity, not confusion." />
            </p>
            <ul className="creds">
              <li><CmsText page="home" block="cred_0" fallback="Attorney-at-Law · 10+ years" /></li>
              <li><CmsText page="home" block="cred_1" fallback="20+ years banking &amp; finance" /></li>
              <li><CmsText page="home" block="cred_2" fallback="Norman Manley Law School, 2013" /></li>
              <li><CmsText page="home" block="cred_3" fallback="Post-graduate law &amp; business, University of London" /></li>
              <li><CmsText page="home" block="cred_4" fallback="Jamaican Bar Association" /></li>
              <li><CmsText page="home" block="cred_5" fallback="International Bar Association" /></li>
              <li><CmsText page="home" block="cred_6" fallback="Justice of the Peace" /></li>
              <li><CmsText page="home" block="cred_7" fallback="NLA Conveyancing Course" /></li>
            </ul>
            <BookButton className="btn btn-gold">
              <CmsText page="home" block="about_btn_book" fallback="Book a consultation" /> <ArrowIcon />
            </BookButton>
          </div>
        </div>
      </section>

      {/* PROCESS */}
      <section className="section proc" id="process">
        <div className="wrap">
          <div className="sec-head reveal">
            <span className="eyebrow" data-edit="process.eyebrow">
              <CmsText page="home" block="process_eyebrow" fallback="Client onboarding journey" />
            </span>
            <h2 data-edit="process.h2">
              <CmsText page="home" block="process_h2" fallback="Four simple steps from first contact to trusted client." />
            </h2>
            <p className="lead" data-edit="process.lead">
              <CmsText page="home" block="process_lead" fallback="We've made it as easy as possible to get started – no paperwork maze, no mystery." />
            </p>
          </div>
          <div className="proc-steps">
            <div className="pstep reveal">
              <CmsImage page="home" block="img_proc_1" fallback="/img/p-discover.jpg" className="pstep-thumb" alt="Client booking a consultation" />
              <div className="s-n" data-edit="process.steps.0.n">Step 01</div>
              <h3 data-edit="process.steps.0.title"><CmsText page="home" block="proc_1_title" fallback="Check Your Readiness" /></h3>
              <p data-edit="process.steps.0.body"><CmsText page="home" block="proc_1_body" fallback="Take the free H.O.M.E.® readiness assessment – know exactly where you stand before spending a dollar." /></p>
              <a className="tag pstep-link" href={`${SITE.homeApp}readiness`}>Take the assessment –</a>
            </div>
            <div className="pstep reveal">
              <CmsImage page="home" block="img_proc_2" fallback="/img/p-verify.jpg" className="pstep-thumb" alt="Find a trusted professional" />
              <div className="s-n" data-edit="process.steps.1.n">Step 02</div>
              <h3 data-edit="process.steps.1.title"><CmsText page="home" block="proc_2_title" fallback="Find Your Team" /></h3>
              <p data-edit="process.steps.1.body"><CmsText page="home" block="proc_2_body" fallback="Browse real estate agents, surveyors, valuators and lenders in the H.O.M.E.® directory." /></p>
              <a className="tag pstep-link" href="/directory">Find a professional –</a>
            </div>
            <div className="pstep reveal">
              <CmsImage page="home" block="img_proc_3" fallback="/img/p-engage.jpg" className="pstep-thumb" alt="Read the explainers" />
              <div className="s-n" data-edit="process.steps.2.n">Step 03</div>
              <h3 data-edit="process.steps.2.title"><CmsText page="home" block="proc_3_title" fallback="Understand the Process" /></h3>
              <p data-edit="process.steps.2.body"><CmsText page="home" block="proc_3_body" fallback="Read the free property explainers or download the full H.O.M.E.® Buyers Guide – plain English, no jargon." /></p>
              <div style={{display:"flex",gap:"8px",flexWrap:"wrap"}}>
                <a className="tag pstep-link" href="/explainers">Explainers –</a>
                <a className="tag pstep-link" href={`${SITE.homeApp}ebook`}>H.O.M.E.® Buyers Guide –</a>
              </div>
            </div>
            <div className="pstep reveal">
              <CmsImage page="home" block="img_proc_4" fallback="/img/p-track.jpg" className="pstep-thumb" alt="Book a consultation with Ferguson Law" />
              <div className="s-n" data-edit="process.steps.3.n">Step 04</div>
              <h3 data-edit="process.steps.3.title"><CmsText page="home" block="proc_4_title" fallback="Book Your Consultation" /></h3>
              <p data-edit="process.steps.3.body"><CmsText page="home" block="proc_4_body" fallback="When you're ready, book a consultation with Ferguson Law – online, anytime." /></p>
              <BookButton className="tag pstep-link">Book now –</BookButton>
            </div>
          </div>
        </div>
      </section>

      {/* BRAND FILM */}
      <section className="section brand-film">
        <div className="wrap bf-grid">
          <div className="bf-video reveal">
            <video
              src="/img/ferguson-promo.mp4"
              data-edit-img="images.promoVideo"
              poster="/img/ferguson-promo-poster.jpg"
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
            ></video>
          </div>
          <div className="bf-copy reveal">
            <CmsImage page="home" block="img_bf_logo" fallback="/img/logo-ferguson.png" className="bf-logo" alt="Ferguson Law" />
            <span className="eyebrow"><CmsText page="home" block="bf_eyebrow" fallback="One firm, the full practice" /></span>
            <h2>
              <CmsText page="home" block="bf_h2" fallback="Deep legal expertise – and the banking mind behind it." />
            </h2>
          <p><CmsText page="home" block="bf_body" fallback="From commercial, family and estate matters to conveyancing and titles, Ferguson Law pairs legal and banking expertise under one trusted name – for Jamaica and the diaspora." /></p>
            <div className="bf-founder">
              <CmsImage page="home" block="img_bf_founder" fallback="/img/owen-portrait-vertical.jpg" alt="Owen K. Ferguson, JP" style={{width:"132px",height:"132px",objectFit:"cover",borderRadius:"15px",objectPosition:"center top"}} />
              <div>
                <span className="k"><CmsText page="home" block="bf_founder_role" fallback="Principal Attorney-at-Law" /></span>
                <b><CmsText page="home" block="bf_founder_name" fallback="Owen K. Ferguson, JP" /></b>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* H.O.M.E. FLAGSHIP */}
      <HomeFlagship />

      {/* TESTIMONIALS */}
      <section className="section" id="stories" style={{ background: "linear-gradient(180deg,var(--paper-2),var(--paper))" }}>
        <div className="wrap">
          <div className="sec-head center reveal">
            <span className="eyebrow" data-edit="stories.eyebrow"><CmsText page="home" block="stories_eyebrow" fallback="In their words" /></span>
            <h2 data-edit="stories.h2"><CmsText page="home" block="stories_h2" fallback="Real Jamaicans. Real ownership." /></h2>
            <p className="lead" style={{ margin: "0 auto" }} data-edit="stories.lead">
              <CmsText page="home" block="stories_lead" fallback="The whole point of the work – people who finally feel at home." />
            </p>
          </div>
          <div className="test-grid">
            <div className="tcard reveal">
              <div className="stars">★★★★★</div>
              <p className="q" data-edit="stories.items.0.quote"><CmsText page="home" block="tcard_0_quote" fallback="I&apos;m in Toronto and thought buying back home would be a nightmare. Ferguson Law handled everything - I signed online and got my title without one stressful day off work." /></p>
              <div className="tperson">
                <CmsImage page="home" block="img_avatar1" fallback="/img/couple-signing.jpg" alt="Marcus R." />
                <div>
                  <div className="nm" data-edit="stories.items.0.name"><CmsText page="home" block="tcard_0_name" fallback="Marcus R." /></div>
                  <div className="rl" data-edit="stories.items.0.role"><CmsText page="home" block="tcard_0_role" fallback="Diaspora buyer · Toronto – St. James" /></div>
                </div>
              </div>
            </div>
            <div className="tcard reveal">
              <div className="stars">★★★★★</div>
              <p className="q" data-edit="stories.items.1.quote"><CmsText page="home" block="tcard_1_quote" fallback="The readiness score told me the truth - I wasn&apos;t ready yet. Six months later I was. No other lawyer ever made it that clear or that human." /></p>
              <div className="tperson">
                <CmsImage page="home" block="img_avatar2" fallback="/img/step-assess.webp" alt="Keisha L." />
                <div>
                  <div className="nm" data-edit="stories.items.1.name"><CmsText page="home" block="tcard_1_name" fallback="Keisha L." /></div>
                  <div className="rl" data-edit="stories.items.1.role"><CmsText page="home" block="tcard_1_role" fallback="First-time buyer · St. Andrew" /></div>
                </div>
              </div>
            </div>
            <div className="tcard reveal">
              <div className="stars">★★★★★</div>
              <p className="q" data-edit="stories.items.2.quote"><CmsText page="home" block="tcard_2_quote" fallback="They understood the money and the law. Closing costs, NHT, the contract - explained like a friend would, not a textbook. Keys in hand in weeks." /></p>
              <div className="tperson">
                <CmsImage page="home" block="img_avatar3" fallback="/img/family-moving-in.jpg" alt="Andre &amp; Shanice" />
                <div>
                  <div className="nm" data-edit="stories.items.2.name"><CmsText page="home" block="tcard_2_name" fallback="Andre & Shanice" /></div>
                  <div className="rl" data-edit="stories.items.2.role"><CmsText page="home" block="tcard_2_role" fallback="New homeowners · St. Catherine" /></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* COAST BAND */}
      <section className="coast-band">
        <CmsImage page="home" block="img_coast_bg" fallback="/img/jamaica-coast.webp" className="bg" alt="Jamaica north coast" />
        <div className="scrim" aria-hidden="true"></div>
        <div className="wrap">
          <span className="eyebrow reveal in" data-edit="coast.eyebrow"><CmsText page="home" block="coast_eyebrow" fallback="Jamaica & the world" /></span>
          <h2 className="reveal in" data-edit="coast.h2">
            <CmsText page="home" block="coast_h2" fallback="Rooted in Jamaica. Working for clients everywhere." />
          </h2>
          <p className="reveal in" data-edit="coast.body"><CmsText page="home" block="coast_body" fallback="Whether you&apos;re in Kingston or in Brooklyn, Toronto or London, Ferguson Law makes it simple to handle your property, business and family matters back home – done right, from anywhere." /></p>
        </div>
      </section>

      {/* COST ESTIMATOR CALLOUT */}
      <section style={{ background: "#f4f1ec", padding: "3rem 1.5rem", borderTop: "1px solid #e7e1d6" }}>
        <div style={{ maxWidth: 980, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "2rem", flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: ".72rem", letterSpacing: ".16em", textTransform: "uppercase", color: "#8a6420", fontWeight: 700, marginBottom: ".5rem" }}>
              <CmsText page="home" block="cost_eyebrow" fallback="H.O.M.E.® by Ferguson Law" />
            </div>
            <h2 style={{ fontFamily: "var(--serif, Georgia, serif)", fontSize: "clamp(1.4rem,2.5vw,2rem)", margin: "0 0 .6rem", color: "#10211c", lineHeight: 1.15 }}>
              <CmsText page="home" block="cost_h2" fallback="What Will My Transaction Cost?" />
            </h2>
            <p style={{ margin: 0, fontSize: ".95rem", color: "#69736d", maxWidth: 440, lineHeight: 1.65 }}>
              <CmsText page="home" block="cost_body" fallback="Enter the selling price and get a full breakdown — transfer tax, stamp duty, attorney fees, and more — before you sign anything." />
            </p>
          </div>
          <a href="/cost-estimator" style={{ display: "inline-block", background: "#10211c", color: "#c9a86a", textDecoration: "none", padding: "14px 28px", borderRadius: 12, fontWeight: 700, fontSize: ".95rem", whiteSpace: "nowrap", flexShrink: 0 }}>
            <CmsText page="home" block="cost_btn" fallback="Open Cost Estimator →" />
          </a>
        </div>
      </section>

      {/* DOCUMENT BUILDER FEATURE */}
      <section style={{ background: "#10211c", padding: "3rem 1.5rem", borderTop: "1px solid rgba(201,168,106,.25)", borderBottom: "1px solid rgba(201,168,106,.25)" }}>
        <div style={{ maxWidth: 980, margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", gap: "2rem", flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: ".72rem", letterSpacing: ".16em", textTransform: "uppercase", color: "#c9a86a", fontWeight: 700, marginBottom: ".5rem" }}>Ferguson Law tools</div>
            <h2 style={{ fontFamily: "var(--serif, Georgia, serif)", fontSize: "clamp(1.4rem,2.5vw,2rem)", margin: "0 0 .6rem", color: "#fff", lineHeight: 1.15 }}>Build your first draft with confidence.</h2>
            <p style={{ margin: 0, fontSize: ".95rem", color: "rgba(255,255,255,.75)", maxWidth: 520, lineHeight: 1.65 }}>Create a guided draft for common legal documents, then choose the right next step with Ferguson Law.</p>
          </div>
          <a href="/tools/document-builder" style={{ display: "inline-block", background: "#c9a86a", color: "#10211c", textDecoration: "none", padding: "14px 28px", borderRadius: 12, fontWeight: 700, fontSize: ".95rem", whiteSpace: "nowrap", flexShrink: 0 }}>Open Document Builder →</a>
        </div>
      </section>

      {/* HOW TO REACH US */}
      <section className="section reach-us" id="contact">
        <div className="wrap">
          <div className="sec-head reveal">
            <span className="eyebrow" data-edit="contact.eyebrow"><CmsText page="home" block="contact_eyebrow" fallback="How to reach us" /></span>
            <h2><CmsText page="home" block="contact_h2" fallback="We're here – choose how you connect." /></h2>
            <p className="lead"><CmsText page="home" block="contact_lead" fallback="Every path leads to a real person. Pick whatever feels right." /></p>
          </div>
          <div className="reach-grid">
            <div className="reach-card reveal" style={{cursor:"pointer"}}>
              <div className="reach-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/></svg>
              </div>
              <CmsImage page="home" block="img_reach_1" fallback="/img/reach-consultation.webp" className="reach-photo" alt="Book a consultation with Ferguson Law" />
              <h4><CmsText page="home" block="reach_0_h4" fallback="Book a consultation" /></h4>
              <p><CmsText page="home" block="reach_0_body" fallback="Book a consultation with our attorney – real answers for your specific situation." /></p>
              <p style={{fontSize:"0.78rem",color:"var(--muted)",marginTop:"0.3rem"}}><CmsText page="home" block="reach_0_note" fallback="In-person meetings by appointment only." /></p>
              <BookButton className="btn btn-primary reach-btn">
                <span data-edit="contact.ctaPrimary"><CmsText page="home" block="contact_btn_book" fallback="Book now" /></span>
              </BookButton>
            </div>
            <ChatLink>
              <div className="reach-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
              </div>
              <CmsImage page="home" block="img_reach_2" fallback="/img/reach-chat.webp" className="reach-photo" alt="Chat live with us" />
              <h4><CmsText page="home" block="reach_1_h4" fallback="Chat live" /></h4>
              <p><CmsText page="home" block="reach_1_body" fallback="Talk to our AI assistant right now – available 24/7 for general property and legal queries." /></p>
              <span className="btn btn-gold reach-btn"><CmsText page="home" block="reach_chat_btn" fallback="Start a chat" /></span>
            </ChatLink>
            <a className="reach-card reveal" href={waLink()}>
              <div className="reach-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.69 12 19.79 19.79 0 0 1 1.61 3.35 2 2 0 0 1 3.6 1h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L7.91 8.96a16 16 0 0 0 6.13 6.13l.96-.96a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
              </div>
              <CmsImage page="home" block="img_reach_3" fallback="/img/reach-whatsapp.webp" className="reach-photo" alt="WhatsApp Ferguson Law" />
              <h4><CmsText page="home" block="reach_2_h4" fallback="WhatsApp" /></h4>
              <p><CmsText page="home" block="reach_2_body" fallback="Send us a message directly – we respond personally during business hours." /></p>
              <span className="btn btn-wa reach-btn">
                <svg viewBox="0 0 24 24" fill="currentColor" style={{width:"18px",height:"18px",flexShrink:0}}><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347"/></svg>
                {SITE.whatsappDisplay}
              </span>
            </a>
            <a className="reach-card reveal" href={`mailto:${SITE.email}`}>
              <div className="reach-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><rect x="2" y="4" width="20" height="16" rx="2"/><path d="M2 7l10 7 10-7"/></svg>
              </div>
              <CmsImage page="home" block="img_reach_4" fallback="/img/reach-email.jpg" className="reach-photo" alt="Email Ferguson Law" />
              <h4><CmsText page="home" block="reach_3_h4" fallback="Email us" /></h4>
              <p><CmsText page="home" block="reach_3_body" fallback="Send a detailed message and we'll get back to you – ideal for complex matters and document sharing." /></p>
              <span className="btn btn-light reach-btn">{SITE.email}</span>
            </a>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <Footer />
    </BookingProvider>
  );
}
