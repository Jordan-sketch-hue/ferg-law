import Link from "next/link";

const plans = [
  ["Guided draft", "Start with a structured route for a common document need.", "Choose a route"],
  ["Lawyer review", "Request Ferguson Law review of an online or AI-generated draft.", "Book a review"],
  ["Consultation", "Speak with Ferguson Law when the situation needs tailored advice.", "Book a consultation"],
] as const;

export default function DocumentBuilderPricingPage() {
  return <main style={{background:"var(--paper,#f7f3ed)",minHeight:"70vh",padding:"clamp(3rem,8vw,6rem) 1.5rem"}}><div style={{maxWidth:980,margin:"0 auto"}}><Link href="/tools/document-builder" style={{color:"#8a6420",fontWeight:700,textDecoration:"none"}}>← Document Builder</Link><span style={{display:"block",marginTop:"2rem",color:"#8a6420",fontSize:".72rem",fontWeight:700,letterSpacing:".16em",textTransform:"uppercase"}}>Clear next steps</span><h1 style={{color:"#10211c",fontFamily:"var(--serif,Georgia,serif)",fontSize:"clamp(2.2rem,5vw,4rem)",lineHeight:1.05,margin:".7rem 0 1rem"}}>Choose the level of help you need.</h1><p style={{color:"#69736d",maxWidth:650,lineHeight:1.7,fontSize:"1.05rem"}}>Start with a guided route, add professional review when confidence matters, or speak directly with Ferguson Law.</p><div style={{display:"grid",gridTemplateColumns:"repeat(auto-fit,minmax(230px,1fr))",gap:"1rem",marginTop:"2rem"}}>{plans.map(([title,body,action],i)=><article key={title} style={{background:i===1?"#10211c":"#fff",color:i===1?"#fff":"#10211c",border:"1px solid #e7e1d6",borderRadius:14,padding:"1.4rem"}}><span style={{color:i===1?"#c9a86a":"#8a6420",fontSize:".68rem",fontWeight:700,letterSpacing:".12em",textTransform:"uppercase"}}>Document Studio</span><h2 style={{fontSize:"1.35rem",margin:".7rem 0 .5rem"}}>{title}</h2><p style={{color:i===1?"rgba(255,255,255,.75)":"#69736d",lineHeight:1.55}}>{body}</p><Link href={i===0?"/tools/document-builder/catalogue":"/booking"} style={{display:"inline-block",marginTop:"1rem",color:i===1?"#c9a86a":"#8a6420",fontWeight:700,textDecoration:"none"}}>{action} →</Link></article>)}</div></div></main>;
}
