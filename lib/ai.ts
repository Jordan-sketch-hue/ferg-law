import type {AiReviewRequest} from './contracts'

export async function runAiReview(input:AiReviewRequest){
  const apiKey=process.env.ANTHROPIC_API_KEY
  const cuadeUrl=process.env.CUADE_API_URL
  const cuadeKey=process.env.CUADE_API_KEY
  if(!apiKey&&!cuadeKey) return {status:'configuration_required' as const,provider:'cuade-or-claude',message:'Configure the server-side AI secret in the deployment environment.'}
  if(cuadeUrl&&cuadeKey) return {status:'queued' as const,provider:'cuade',matterId:input.matterId}
  const model=process.env.CLAUDE_MODEL||'claude-sonnet-4-6'
  const response=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':apiKey!,'anthropic-version':'2023-06-01'},body:JSON.stringify({model,max_tokens:1200,system:'You are a document review assistant. Do not give final legal advice. Return JSON only with findings, missing_information, contradictions, and suggested_questions. Every finding must cite a short exact text excerpt or say evidence_missing.',messages:[{role:'user',content:`Review this document against rubric ${input.rubricVersion}. Matter: ${input.matterId}. Document text:\n${input.text}`}]} )})
  if(!response.ok) throw new Error(`Claude request failed: ${response.status}`)
  const result=await response.json()
  return {status:'completed' as const,provider:'claude',matterId:input.matterId,model:result.model,content:result.content}
}
