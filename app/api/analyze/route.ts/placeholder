import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

export const maxDuration = 120

const SYSTEM_PROMPT = `أنت خبير LinkedIn واستشاري Branding بخبرة 20+ سنة.
حلّل البروفايل من المستندات المرفقة وأنتج JSON نظيف فقط بلا backticks.
{ "name": "اسم المستخدم", "role": "الدور المستهدف", "three_lens": { "recruiter": {"score":"قوي أو متوسط أو ضعيف","analysis":"جملتان","fixes":["إصلاح 1","إصلاح 2"]}, "ats": {"score":"قوي أو متوسط أو ضعيف","analysis":"جملتان","fixes":["إصلاح 1","إصلاح 2"]}, "hiring_manager": {"score":"قوي أو متوسط أو ضعيف","analysis":"جملتان","fixes":["إصلاح 1","إصلاح 2"]} }, "headlines": [ {"rank":1,"strength":"الأقوى في البحث","text":"Headline in English"}, {"rank":2,"strength":"متوازن","text":"Headline 2"}, {"rank":3,"strength":"إبداعي","text":"Headline 3"} ], "about": {"analysis":"تحليل عربي","rewrite":"Full About in English 4 paragraphs"}, "experience": [{"role":"المسمى","company":"الشركة","rewrite":"Context line.\n\n• Led action → result\n• Scaled what by X%\n• Reduced metric\n• Launched initiative"}], "ssi": {"total":0,"estimated":false,"brand":{"score":0,"level":"متوسط","analysis":"تحليل"},"find":{"score":0,"level":"متوسط","analysis":"تحليل"},"engage":{"score":0,"level":"متوسط","analysis":"تحليل"},"build":{"score":0,"level":"متوسط","analysis":"تحليل"}}, "swot": {"strengths":["قوة 1","قوة 2","قوة 3"],"weaknesses":["ضعف 1","ضعف 2","ضعف 3"],"opportunities":["فرصة 1","فرصة 2","فرصة 3"],"threats":["تهديد 1","تهديد 2","تهديد 3"]}, "network": {"quality":"متوسط","analysis":"تحليل الشبكة","tips":["نصيحة 1","نصيحة 2","نصيحة 3"]}, "action_plan": {"week1":{"title":"تحسين البروفايل","tasks":["مهمة 1","مهمة 2","مهمة 3"],"kpis":["مؤشر 1","مؤشر 2"]},"week2":{"title":"بناء المحتوى","tasks":["مهمة 1","مهمة 2","مهمة 3"],"kpis":["مؤشر 1","مؤشر 2"]},"week3":{"title":"توسيع الشبكة","tasks":["مهمة 1","مهمة 2","مهمة 3"],"kpis":["مؤشر 1","مؤشر 2"]},"week4":{"title":"تعزيز التفاعل","tasks":["مهمة 1","مهمة 2","مهمة 3"],"kpis":["مؤشر 1","مؤشر 2"]}} }`

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.ANTHROPIC_API_KEY
    if (!apiKey) {
      return NextResponse.json({ error: 'API key not configured' }, { status: 500 })
    }
    const body = await req.json()
    const { content } = body
    if (!content || !Array.isArray(content) || content.length === 0) {
      return NextResponse.json({ error: 'No content provided' }, { status: 400 })
    }
    const client = new Anthropic({ apiKey })
    const message = await client.messages.create({
      model: 'claude-sonnet-4-6',
      max_tokens: 6000,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content }],
    })
    const raw = message.content
      .filter((b) => b.type === 'text')
      .map((b) => (b as { type: 'text'; text: string }).text)
      .join('')
    const clean = raw.replace(/```(?:json)?/g, '').trim()
    const parsed = JSON.parse(clean)
    return NextResponse.json({ result: parsed })
  } catch (err: unknown) {
    console.error('Analysis error:', err)
    const message = err instanceof Error ? err.message : 'Unknown error'
    if (message.includes('JSON')) {
      return NextResponse.json({ error: 'فشل تحليل الرد — حاول مرة أخرى' }, { status: 422 })
    }
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
