import { NextRequest, NextResponse } from 'next/server'
import Anthropic from '@anthropic-ai/sdk'

export const maxDuration = 120

const SYSTEM_PROMPT = `أنت خبير LinkedIn واستشاري Branding بخبرة 20+ سنة.
حلّل البروفايل من المستندات المرفقة وأنتج JSON نظيف فقط (بلا markdown backticks أو أي نص خارج الـ JSON).

الهيكل المطلوب حرفياً:
{
  "name": "اسم المستخدم — إن لم يتضح اكتب صاحب البروفايل",
  "role": "الدور المستهدف المستنتج من المستندات",
  "three_lens": {
    "recruiter": {"score":"قوي أو متوسط أو ضعيف","analysis":"جملتان تصفان الوضع الحالي","fixes":["إصلاح محدد 1","إصلاح محدد 2"]},
    "ats": {"score":"قوي أو متوسط أو ضعيف","analysis":"جملتان","fixes":["إصلاح 1","إصلاح 2"]},
    "hiring_manager": {"score":"قوي أو متوسط أو ضعيف","analysis":"جملتان","fixes":["إصلاح 1","إصلاح 2"]}
  },
  "headlines": [
    {"rank":1,"strength":"الأقوى في البحث","text":"Headline variant in English max 220 chars — [Role] | [Specialization] | [Result]"},
    {"rank":2,"strength":"متوازن","text":"Headline variant 2 in English"},
    {"rank":3,"strength":"إبداعي","text":"Headline variant 3 in English"}
  ],
  "about": {
    "analysis": "تحليل عربي للقسم الحالي — ما يعمل وما يحتاج تحسين",
    "rewrite": "Full About rewrite in English — 4 clear paragraphs: (1) powerful hook with biggest achievement, (2) value proposition and who you serve, (3) 2-3 quantified proof points, (4) specializations list + CTA. No generic phrases like passionate or proven track record."
  },
  "experience": [
    {
      "role": "المسمى الوظيفي",
      "company": "اسم الشركة",
      "rewrite": "Context: [scope/scale in 1 sentence].\n\n• Led [specific action] resulting in [quantified outcome]\n• Scaled [what] by [X%] through [method] within [timeframe]\n• Reduced [metric] from [X] to [Y] by [action]\n• Launched [initiative] generating [result with number]"
    }
  ],
  "ssi": {
    "total": 0,
    "estimated": false,
    "brand": {"score":0,"level":"قوي أو متوسط أو ضعيف","analysis":"جملة تحليلية"},
    "find": {"score":0,"level":"قوي أو متوسط أو ضعيف","analysis":"جملة تحليلية"},
    "engage": {"score":0,"level":"قوي أو متوسط أو ضعيف","analysis":"جملة تحليلية"},
    "build": {"score":0,"level":"قوي أو متوسط أو ضعيف","analysis":"جملة تحليلية"}
  },
  "swot": {
    "strengths": ["نقطة قوة محددة 1","نقطة قوة 2","نقطة قوة 3"],
    "weaknesses": ["نقطة ضعف 1","نقطة ضعف 2","نقطة ضعف 3"],
    "opportunities": ["فرصة 1","فرصة 2","فرصة 3"],
    "threats": ["تهديد 1","تهديد 2","تهديد 3"]
  },
  "network": {
    "quality": "قوي أو متوسط أو ضعيف",
    "analysis": "جملتان عن جودة وتركيبة الشبكة",
    "tips": ["نصيحة قابلة للتنفيذ 1","نصيحة 2","نصيحة 3"]
  },
  "action_plan": {
    "week1": {"title":"تحسين البروفايل","tasks":["مهمة يومية 1","مهمة 2","مهمة 3"],"kpis":["مؤشر قياس 1","مؤشر 2"]},
    "week2": {"title":"بناء المحتوى","tasks":["مهمة 1","مهمة 2","مهمة 3"],"kpis":["مؤشر 1","مؤشر 2"]},
    "week3": {"title":"توسيع الشبكة","tasks":["مهمة 1","مهمة 2","مهمة 3"],"kpis":["مؤشر 1","مؤشر 2"]},
    "week4": {"title":"تعزيز التفاعل","tasks":["مهمة 1","مهمة 2","مهمة 3"],"kpis":["مؤشر 1","مؤشر 2"]}
  }
}

قواعد صارمة:
- التحليل والشرح والملاحظات كلها بالعربية
- المحتوى المقترح للصق في LinkedIn (headline, about, experience bullets) بالإنجليزية حصراً
- لا تفترض أي بيانات غير موجودة في المستندات المرفقة
- إذا لم تجد نتائج SSI في المستندات، ضع estimated:true واستنتج القيم من نشاط البروفايل
- إذا لم يتضح الاسم، اكتب "صاحب البروفايل"
- أنتج JSON نظيف فقط — لا backticks، لا شرح خارج الـ JSON`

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
