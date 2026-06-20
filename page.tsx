'use client'

import { useState, useRef, useCallback } from 'react'
import styles from './page.module.css'

interface SSIItem { score: number; level: string; analysis: string }
interface ReportData {
  name: string
  role: string
  three_lens: {
    recruiter: { score: string; analysis: string; fixes: string[] }
    ats: { score: string; analysis: string; fixes: string[] }
    hiring_manager: { score: string; analysis: string; fixes: string[] }
  }
  headlines: { rank: number; strength: string; text: string }[]
  about: { analysis: string; rewrite: string }
  experience: { role: string; company: string; rewrite: string }[]
  ssi: { total: number; estimated?: boolean; brand: SSIItem; find: SSIItem; engage: SSIItem; build: SSIItem }
  swot: { strengths: string[]; weaknesses: string[]; opportunities: string[]; threats: string[] }
  network: { quality: string; analysis: string; tips: string[] }
  action_plan: {
    week1: { title: string; tasks: string[]; kpis: string[] }
    week2: { title: string; tasks: string[]; kpis: string[] }
    week3: { title: string; tasks: string[]; kpis: string[] }
    week4: { title: string; tasks: string[]; kpis: string[] }
  }
}

interface UploadedFile { file: File; warn: boolean }

const PROGRESS_STEPS = [
  'قراءة المستندات...',
  'تحليل عدسة المُجنِّد والـ ATS...',
  'إعادة كتابة الـ Headline...',
  'بناء قسم About...',
  'صياغة التجارب بأسلوب CAR...',
  'تحليل SSI وبناء SWOT...',
  'تحليل الشبكة...',
  'إعداد خطة الـ 30 يوم...',
]

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = () => res((r.result as string).split(',')[1])
    r.onerror = rej
    r.readAsDataURL(file)
  })
}

function readFileAsText(file: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader()
    r.onload = () => res(r.result as string)
    r.onerror = rej
    r.readAsText(file)
  })
}

function fmtSize(b: number) {
  if (b < 1024) return `${b} B`
  if (b < 1048576) return `${Math.round(b / 1024)} KB`
  return `${(b / 1048576).toFixed(1)} MB`
}

function getFileIcon(f: File): { icon: string; color: string } {
  const ext = f.name.split('.').pop()?.toLowerCase()
  if (f.type === 'application/pdf' || ext === 'pdf') return { icon: 'ti-file-type-pdf', color: '#DC2626' }
  if (f.type.startsWith('image/')) return { icon: 'ti-photo', color: '#0A66C2' }
  return { icon: 'ti-file-text', color: '#0F6E56' }
}

function LevelBadge({ level }: { level: string }) {
  const map: Record<string, string> = { 'قوي': styles.badgeSuccess, 'متوسط': styles.badgeWarn, 'ضعيف': styles.badgeDanger }
  return <span className={`${styles.badge} ${map[level] || styles.badgeWarn}`}>{level}</span>
}

function SsiBar({ score, max }: { score: number; max: number }) {
  const pct = Math.round((score / max) * 100)
  const color = pct >= 68 ? '#639922' : pct >= 44 ? '#BA7517' : '#E24B4A'
  return (
    <div className={styles.ssiTrack}>
      <div className={styles.ssiFill} style={{ width: `${pct}%`, background: color }} />
    </div>
  )
}

function CopyButton({ targetId, label = 'نسخ' }: { targetId: string; label?: string }) {
  const [copied, setCopied] = useState(false)
  const copy = () => {
    const el = document.getElementById(targetId)
    if (!el) return
    navigator.clipboard.writeText(el.textContent?.trim() || '').then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }
  return (
    <button onClick={copy} className={styles.copyBtn}>
      <i className={`ti ${copied ? 'ti-check' : 'ti-copy'}`} aria-hidden="true" />
      {copied ? 'تم النسخ' : label}
    </button>
  )
}

export default function Home() {
  const [files, setFiles] = useState<UploadedFile[]>([])
  const [note, setNote] = useState('')
  const [step, setStep] = useState<'form' | 'progress' | 'report'>('form')
  const [progressIdx, setProgressIdx] = useState(0)
  const [error, setError] = useState('')
  const [report, setReport] = useState<ReportData | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const addFiles = useCallback((fl: FileList | File[]) => {
    const arr = Array.from(fl)
    setFiles(prev => {
      const existing = new Set(prev.map(f => f.file.name))
      const newFiles = arr
        .filter(f => !existing.has(f.name))
        .map(f => ({
          file: f,
          warn: f.name.endsWith('.docx'),
        }))
      return [...prev, ...newFiles]
    })
  }, [])

  const removeFile = (i: number) => setFiles(prev => prev.filter((_, idx) => idx !== i))

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    addFiles(e.dataTransfer.files)
  }

  const analyze = async () => {
    if (files.length === 0) { setError('يرجى رفع مستند واحد على الأقل'); return }
    setError('')
    setStep('progress')
    setProgressIdx(0)

    const intv = setInterval(() => {
      setProgressIdx(prev => Math.min(prev + 1, PROGRESS_STEPS.length - 1))
    }, 2600)

    try {
      const content: object[] = []
      let intro = '=== طلب تحليل بروفايل LinkedIn ===\n'
      if (note.trim()) intro += `\nملاحظة المستخدم:\n${note.trim()}\n`
      content.push({ type: 'text', text: intro })

      for (const { file: f } of files) {
        const ext = f.name.split('.').pop()?.toLowerCase()
        if (f.type === 'application/pdf' || ext === 'pdf') {
          const data = await readFileAsBase64(f)
          content.push({ type: 'document', source: { type: 'base64', media_type: 'application/pdf', data } })
        } else if (f.type.startsWith('image/')) {
          const data = await readFileAsBase64(f)
          content.push({ type: 'image', source: { type: 'base64', media_type: f.type, data } })
        } else if (f.type === 'text/plain' || ext === 'txt') {
          const text = await readFileAsText(f)
          content.push({ type: 'text', text: `\n=== ${f.name} ===\n${text}` })
        }
      }

      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      })

      clearInterval(intv)

      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.error || `خطأ ${res.status}`)
      }

      const data = await res.json()
      setReport(data.result)
      setStep('report')
    } catch (err: unknown) {
      clearInterval(intv)
      setStep('form')
      setError(err instanceof Error ? err.message : 'حدث خطأ غير متوقع')
    }
  }

  const reset = () => {
    setFiles([])
    setNote('')
    setReport(null)
    setError('')
    setStep('form')
    setProgressIdx(0)
  }

  const downloadReport = () => {
    if (!report) return
    const body = document.getElementById('report-content')?.innerHTML || ''
    const name = report.name !== 'صاحب البروفايل' ? report.name : ''
    const html = `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="UTF-8">
<title>تقرير LinkedIn${name ? ' — ' + name : ''}</title>
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+Arabic:wght@400;500;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@tabler/icons-webfont@3.31.0/dist/tabler-icons.min.css">
<style>
*{box-sizing:border-box;margin:0;padding:0}
body{font-family:'IBM Plex Sans Arabic',sans-serif;direction:rtl;padding:2rem;background:#f8fafc;color:#1e293b;print-color-adjust:exact;-webkit-print-color-adjust:exact}
.rpt-header{background:#0A66C2;color:#fff;padding:1.25rem 1.5rem;border-radius:12px;margin-bottom:1.5rem;display:flex;align-items:center;gap:10px}
.rpt-header h1{font-size:18px;font-weight:500}
section{background:#fff;border:1px solid #e2e8f0;border-radius:12px;padding:1.25rem;margin-bottom:1.25rem;break-inside:avoid}
h2{font-size:14px;font-weight:500;color:#0A66C2;margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid #e2e8f0;display:flex;align-items:center;gap:7px}
p,li{font-size:13px;color:#475569;line-height:1.7}ul{padding-right:1.1rem}li{margin-bottom:3px}
.card{border:1px solid #e2e8f0;border-radius:8px;padding:10px 13px;margin-bottom:8px}
.en{background:#eff6ff;border-right:3px solid #0A66C2;padding:9px 13px;font-size:13px;color:#1d4ed8;direction:ltr;text-align:left;line-height:1.6;border-radius:0 8px 8px 0;margin:7px 0;white-space:pre-wrap;word-break:break-word}
.badge{display:inline-block;font-size:11px;padding:2px 7px;border-radius:10px;font-weight:500}
.bs{background:#dcfce7;color:#15803d}.bm{background:#fef9c3;color:#a16207}.bw{background:#fee2e2;color:#dc2626}
.hl-badge{background:#E6F1FB;color:#0C447C;padding:2px 8px;border-radius:10px;font-size:11px;font-weight:500}
.swot{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.sw{padding:9px 12px;border-radius:8px}.ss{background:#dcfce7}.sw2{background:#fee2e2}.so{background:#dbeafe}.st{background:#fef9c3}
.sw-t{font-size:12px;font-weight:500;margin-bottom:4px}
.ss .sw-t{color:#15803d}.sw2 .sw-t{color:#dc2626}.so .sw-t{color:#1d4ed8}.st .sw-t{color:#a16207}
.ss li{color:#15803d}.sw2 li{color:#dc2626}.so li{color:#1d4ed8}.st li{color:#a16207}
.flex-row{display:flex;align-items:center;gap:8px;margin-bottom:6px}
.ssi-row{display:flex;align-items:center;gap:8px;margin-bottom:5px}
.ssi-lbl{font-size:12px;color:#64748b;min-width:140px;text-align:right}
.ssi-track{flex:1;height:5px;background:#f1f5f9;border-radius:3px;overflow:hidden}
.ssi-fill{height:100%;border-radius:3px}
.ssi-val{font-size:11px;color:#64748b;min-width:30px;text-align:center}
.ssi-note{font-size:11px;color:#94a3b8;padding-right:152px;margin-bottom:7px}
.wk{border:1px solid #e2e8f0;border-radius:8px;overflow:hidden;margin-bottom:8px}
.wk-h{padding:7px 13px;background:#f1f5f9;font-size:12px;font-weight:500;color:#1e293b}
.wk-b{padding:9px 13px;font-size:12px;color:#475569}.wk-b ul{padding-right:.9rem;margin-bottom:5px}
.kpi-l{font-size:11px;font-weight:500;margin-top:5px;margin-bottom:2px}
.no-print,.copy-btn{display:none}
@media print{body{padding:1rem}section{margin-bottom:1rem}}
</style></head><body>
<div class="rpt-header">
  <svg width="22" height="22" viewBox="0 0 24 24" fill="#fff"><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect x="2" y="9" width="4" height="12"/><circle cx="4" cy="4" r="2"/></svg>
  <h1>تقرير LinkedIn${name ? ' — ' + name : ''}</h1>
</div>
${body}
</body></html>`
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
    a.download = `linkedin-report${name ? '-' + name.replace(/\s+/g, '-') : ''}.html`
    a.click()
  }

  if (step === 'progress') {
    const pct = Math.min(6 + (progressIdx / PROGRESS_STEPS.length) * 88, 94)
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <div className={styles.progressCard}>
            <div className={styles.progressLogo}>
              <LinkedInIcon />
            </div>
            <h2 className={styles.progressTitle}>جارٍ تحليل البروفايل</h2>
            <div className={styles.progressStepsRow}>
              {PROGRESS_STEPS.map((s, i) => (
                <div key={i} className={`${styles.progStep} ${i < progressIdx ? styles.progDone : i === progressIdx ? styles.progActive : ''}`}>
                  {i < progressIdx ? <i className="ti ti-check" aria-hidden="true" /> : i + 1}
                </div>
              ))}
            </div>
            <div className={styles.progressTrack}>
              <div className={styles.progressFill} style={{ width: `${pct}%` }} />
            </div>
            <p className={styles.progressStatus}>
              <span className={styles.dotPulse} />
              {PROGRESS_STEPS[progressIdx]}
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (step === 'report' && report) {
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <div className={styles.reportWrap}>
            <div className={styles.reportTop}>
              <LinkedInIcon size={22} />
              <h1 className={styles.reportTopTitle}>
                تقرير LinkedIn{report.name && report.name !== 'صاحب البروفايل' ? ` — ${report.name}` : ''}
              </h1>
              <button className={`${styles.reportAction} no-print`} onClick={() => window.print()}>
                <i className="ti ti-printer" aria-hidden="true" />
                طباعة
              </button>
            </div>

            <div className={styles.reportBody} id="report-content">
              {/* Three Lens */}
              <section className={styles.rSec}>
                <h2><i className="ti ti-eye" aria-hidden="true" />التحليل الثلاثي للبروفايل</h2>
                {([
                  { k: 'recruiter' as const, lbl: 'عدسة المُجنِّد', ic: 'ti-user-search' },
                  { k: 'ats' as const, lbl: 'عدسة ATS والبحث', ic: 'ti-robot' },
                  { k: 'hiring_manager' as const, lbl: 'عدسة مدير التوظيف', ic: 'ti-briefcase' },
                ]).map(l => {
                  const v = report.three_lens[l.k]
                  return (
                    <div key={l.k} className={styles.lensCard}>
                      <div className={styles.lensTop}>
                        <i className={`ti ${l.ic}`} aria-hidden="true" style={{ color: '#0A66C2', fontSize: 14 }} />
                        <span className={styles.lensLabel}>{l.lbl}</span>
                        <LevelBadge level={v.score} />
                      </div>
                      <p className={styles.smallText}>{v.analysis}</p>
                      <ul className={styles.fixList}>{v.fixes.map((f, i) => <li key={i}>{f}</li>)}</ul>
                    </div>
                  )
                })}
              </section>

              {/* Headlines */}
              <section className={styles.rSec}>
                <h2><i className="ti ti-pencil" aria-hidden="true" />الـ Headline المقترح</h2>
                {report.headlines.map(hl => (
                  <div key={hl.rank} className={styles.hlCard}>
                    <div className={styles.hlMeta}>
                      <span className={styles.hlRankBadge}>الخيار {hl.rank}</span>
                      <span className={styles.hlStrength}>{hl.strength}</span>
                      <span className={`${styles.hlChars} ${hl.text.length > 220 ? styles.hlCharsOver : ''}`}>
                        {hl.text.length}/220
                      </span>
                    </div>
                    <div className={styles.enBlock} id={`hl${hl.rank}`}>{hl.text}</div>
                    <CopyButton targetId={`hl${hl.rank}`} />
                  </div>
                ))}
              </section>

              {/* About */}
              <section className={styles.rSec}>
                <h2><i className="ti ti-align-left" aria-hidden="true" />قسم About</h2>
                <p className={`${styles.smallText} ${styles.mb10}`}>{report.about.analysis}</p>
                <div className={`${styles.enBlock} ${styles.enPre}`} id="abt">{report.about.rewrite}</div>
                <CopyButton targetId="abt" label="نسخ النص كاملاً" />
              </section>

              {/* Experience */}
              {report.experience?.length > 0 && (
                <section className={styles.rSec}>
                  <h2><i className="ti ti-building" aria-hidden="true" />التجارب المهنية المُحسَّنة</h2>
                  {report.experience.map((e, i) => (
                    <div key={i} className={styles.hlCard}>
                      <p className={styles.expTitle}>{e.role}{e.company ? ` · ${e.company}` : ''}</p>
                      <div className={`${styles.enBlock} ${styles.enPre}`} id={`ex${i}`}>{e.rewrite}</div>
                      <CopyButton targetId={`ex${i}`} />
                    </div>
                  ))}
                </section>
              )}

              {/* SSI */}
              {report.ssi?.total > 0 && (
                <section className={styles.rSec}>
                  <h2><i className="ti ti-chart-pie" aria-hidden="true" />تحليل SSI</h2>
                  {report.ssi.estimated && (
                    <p className={styles.estimatedNote}>
                      <i className="ti ti-info-circle" aria-hidden="true" /> القيم مُقدَّرة بناءً على البروفايل — لم تُرفع نتائج SSI
                    </p>
                  )}
                  <div className={styles.ssiScoreRow}>
                    <span className={styles.ssiBig}>{report.ssi.total}</span>
                    <div>
                      <p className={styles.ssiMetaLbl}>النتيجة الإجمالية من 100</p>
                      <div className={styles.ssiTotalTrack}>
                        <div className={styles.ssiTotalFill} style={{
                          width: `${Math.min(report.ssi.total, 100)}%`,
                          background: report.ssi.total >= 68 ? '#639922' : report.ssi.total >= 44 ? '#BA7517' : '#E24B4A'
                        }} />
                      </div>
                    </div>
                  </div>
                  {([
                    { k: 'brand' as const, lbl: 'Professional Brand', mx: 25 },
                    { k: 'find' as const, lbl: 'Find Right People', mx: 25 },
                    { k: 'engage' as const, lbl: 'Engage with Insights', mx: 25 },
                    { k: 'build' as const, lbl: 'Build Relationships', mx: 25 },
                  ]).map(it => {
                    const v = report.ssi[it.k]
                    return (
                      <div key={it.k}>
                        <div className={styles.ssiRow}>
                          <span className={styles.ssiLbl}>{it.lbl}</span>
                          <SsiBar score={v.score} max={it.mx} />
                          <span className={styles.ssiVal}>{v.score}/{it.mx}</span>
                          <LevelBadge level={v.level} />
                        </div>
                        <p className={styles.ssiNote}>{v.analysis}</p>
                      </div>
                    )
                  })}
                </section>
              )}

              {/* SWOT */}
              <section className={styles.rSec}>
                <h2><i className="ti ti-layout-grid" aria-hidden="true" />تحليل SWOT</h2>
                <div className={styles.swotGrid}>
                  <div className={`${styles.swotBox} ${styles.swS}`}>
                    <p className={styles.swotTitle}>نقاط القوة</p>
                    <ul>{report.swot.strengths.map((s, i) => <li key={i}>{s}</li>)}</ul>
                  </div>
                  <div className={`${styles.swotBox} ${styles.swW}`}>
                    <p className={styles.swotTitle}>نقاط الضعف</p>
                    <ul>{report.swot.weaknesses.map((s, i) => <li key={i}>{s}</li>)}</ul>
                  </div>
                  <div className={`${styles.swotBox} ${styles.swO}`}>
                    <p className={styles.swotTitle}>الفرص</p>
                    <ul>{report.swot.opportunities.map((s, i) => <li key={i}>{s}</li>)}</ul>
                  </div>
                  <div className={`${styles.swotBox} ${styles.swT}`}>
                    <p className={styles.swotTitle}>التهديدات</p>
                    <ul>{report.swot.threats.map((s, i) => <li key={i}>{s}</li>)}</ul>
                  </div>
                </div>
              </section>

              {/* Network */}
              <section className={styles.rSec}>
                <h2><i className="ti ti-users" aria-hidden="true" />تحليل الشبكة</h2>
                <div className={styles.flexRow}>
                  <span className={styles.smallText}>جودة الشبكة:</span>
                  <LevelBadge level={report.network.quality} />
                </div>
                <p className={`${styles.smallText} ${styles.mb10}`}>{report.network.analysis}</p>
                <ul className={styles.tipList}>{report.network.tips.map((t, i) => <li key={i}>{t}</li>)}</ul>
              </section>

              {/* Action Plan */}
              <section className={styles.rSec}>
                <h2><i className="ti ti-calendar-stats" aria-hidden="true" />خطة الـ 30 يوم</h2>
                {([
                  { k: 'week1' as const, lbl: 'الأسبوع الأول', ic: 'ti-user-edit', clr: '#0A66C2' },
                  { k: 'week2' as const, lbl: 'الأسبوع الثاني', ic: 'ti-writing', clr: '#534AB7' },
                  { k: 'week3' as const, lbl: 'الأسبوع الثالث', ic: 'ti-users-plus', clr: '#27500A' },
                  { k: 'week4' as const, lbl: 'الأسبوع الرابع', ic: 'ti-trending-up', clr: '#633806' },
                ]).map(w => {
                  const wk = report.action_plan[w.k]
                  return (
                    <div key={w.k} className={styles.weekCard}>
                      <div className={styles.weekHead}>
                        <i className={`ti ${w.ic}`} aria-hidden="true" style={{ color: w.clr, fontSize: 13 }} />
                        {w.lbl}: {wk.title}
                      </div>
                      <div className={styles.weekBody}>
                        <ul>{wk.tasks.map((t, i) => <li key={i}>{t}</li>)}</ul>
                        <p className={styles.kpiLabel}>مؤشرات القياس:</p>
                        <ul>{wk.kpis.map((k, i) => <li key={i}>{k}</li>)}</ul>
                      </div>
                    </div>
                  )
                })}
              </section>
            </div>
          </div>

          <div className={`${styles.dlRow} no-print`}>
            <button className={styles.dlBtn} onClick={downloadReport}>
              <i className="ti ti-download" aria-hidden="true" style={{ color: '#0A66C2' }} />
              تحميل HTML
            </button>
            <button className={styles.dlBtn} onClick={reset}>
              <i className="ti ti-refresh" aria-hidden="true" style={{ color: '#0A66C2' }} />
              تحليل جديد
            </button>
          </div>
        </div>
      </div>
    )
  }

  // Form view
  return (
    <div className={styles.page}>
      <div className={styles.container}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.liIcon}><LinkedInIcon size={28} /></div>
          <h1 className={styles.headerTitle}>محلل بروفايل LinkedIn الذكي</h1>
          <p className={styles.headerSub}>ارفع مستنداتك واحصل على تقرير احترافي — تحليل ثلاثي، SSI، SWOT، وخطة عمل 30 يوماً</p>
        </div>

        {/* Steps */}
        <div className={styles.stepsRow}>
          {[
            { n: '١', txt: 'ارفع ملفاتك', clr: '#0A66C2' },
            { n: '٢', txt: 'ملاحظة اختيارية', clr: '#185FA5' },
            { n: '٣', txt: 'ابدأ التحليل', clr: '#27500A' },
            { n: '٤', txt: 'انسخ وطبّق', clr: '#633806' },
          ].map((s, i) => (
            <div key={i} className={styles.stepPill}>
              <div className={styles.stepNum} style={{ background: s.clr }}>{s.n}</div>
              <span className={styles.stepTxt}>{s.txt}</span>
            </div>
          ))}
        </div>

        {/* Upload Card */}
        <div className={styles.card}>
          <div className={styles.cardHead}>
            <i className="ti ti-cloud-upload" aria-hidden="true" style={{ color: '#0A66C2', fontSize: 15 }} />
            <span className={styles.cardTitle}>المستندات</span>
          </div>
          <div className={styles.cardBody}>
            <div
              className={`${styles.dropZone} ${isDragging ? styles.dropOver : ''}`}
              onClick={() => fileInputRef.current?.click()}
              onDragOver={e => { e.preventDefault(); setIsDragging(true) }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={onDrop}
            >
              <i className="ti ti-files" aria-hidden="true" style={{ fontSize: 28, color: '#0A66C2', display: 'block', marginBottom: 8 }} />
              <p className={styles.dropTitle}>اسحب الملفات هنا أو اضغط للاختيار</p>
              <span className={styles.dropSub}>PDF البروفايل · سكرين شوت SSI · السيرة الذاتية · صور الشاشة</span>
            </div>
            <input
              ref={fileInputRef}
              type="file"
              style={{ display: 'none' }}
              multiple
              accept=".pdf,.png,.jpg,.jpeg,.txt"
              onChange={e => e.target.files && addFiles(e.target.files)}
            />
            {files.length > 0 && (
              <div className={styles.filesList}>
                {files.map((obj, i) => {
                  if (obj.warn) return (
                    <div key={i} className={styles.warnItem}>
                      <i className="ti ti-alert-triangle" aria-hidden="true" style={{ color: '#A16207', fontSize: 13 }} />
                      <span className={styles.warnText}>الملف &quot;{obj.file.name}&quot; (DOCX) يُفضَّل رفعه كـ PDF أو نسخ نصّه في الملاحظة</span>
                    </div>
                  )
                  const { icon, color } = getFileIcon(obj.file)
                  return (
                    <div key={i} className={styles.fileItem}>
                      <i className={`ti ${icon}`} aria-hidden="true" style={{ color, fontSize: 15, flexShrink: 0 }} />
                      <span className={styles.fileName}>{obj.file.name}</span>
                      <span className={styles.fileSize}>{fmtSize(obj.file.size)}</span>
                      <button className={styles.fileRm} onClick={() => removeFile(i)} aria-label="حذف الملف">×</button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>

        {/* Note Card */}
        <div className={styles.card}>
          <div className={styles.cardHead}>
            <i className="ti ti-target" aria-hidden="true" style={{ color: '#0A66C2', fontSize: 15 }} />
            <span className={styles.cardTitle}>الدور المستهدف</span>
            <span className={styles.optBadge}>اختياري</span>
          </div>
          <div className={styles.cardBody}>
            <textarea
              className={styles.noteArea}
              value={note}
              onChange={e => setNote(e.target.value)}
              maxLength={500}
              rows={3}
              placeholder="مثال: أستهدف دور Marketing Manager في قطاع التقنية، لدي 7 سنوات خبرة في السعودية والإمارات..."
            />
            <div className={styles.noteFooter}>
              <span className={styles.noteHint}>كلما أضفت تفاصيل، كان التحليل أدق</span>
              <span className={styles.charCount}>{note.length}/500</span>
            </div>
          </div>
        </div>

        <button className={styles.analyzeBtn} onClick={analyze}>
          <i className="ti ti-wand" aria-hidden="true" style={{ fontSize: 17 }} />
          ابدأ التحليل الشامل
        </button>

        {error && (
          <div className={styles.errorBox}>
            <i className="ti ti-alert-circle" aria-hidden="true" style={{ fontSize: 15, flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}
      </div>
    </div>
  )
}

function LinkedInIcon({ size = 24 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/>
      <rect x="2" y="9" width="4" height="12"/>
      <circle cx="4" cy="4" r="2"/>
    </svg>
  )
}
