export type ReviewState='not_reviewed'|'ai_suggested'|'confirmed'|'rejected'|'needs_clarification'|'missing_evidence'|'escalated'|'resolved'
export type PaymentState='created'|'pending'|'paid'|'failed'|'refunded'|'disputed'
export type RubricItem={id:string;title:string;severity:'info'|'warning'|'blocking';state:ReviewState;detail:string;anchors:string[]}
export type Matter={id:string;documentType:string;jurisdiction:string;version:number;payment:PaymentState;deliveryLocked:boolean;rubric:RubricItem[]}
export type AiReviewRequest={matterId:string;documentVersionHash:string;rubricVersion:string;text:string}
export type PaymentOrder={orderId:string;amount:number;currency:string;description:string}
export interface PaymentProvider{createCheckout(order:PaymentOrder):Promise<{checkoutUrl:string;providerReference:string}>;verifyWebhook(payload:string,signature:string):Promise<{orderId:string;state:PaymentState}>;refund(providerReference:string):Promise<{state:'refunded'}>}
export function deliveryLocked(matter:Matter){return matter.payment!=='paid'||matter.rubric.some(x=>x.severity==='blocking'&&!['confirmed','resolved','escalated'].includes(x.state))}
