# محلل بروفايل LinkedIn الذكي

تطبيق Next.js لتحليل وتحسين بروفايل LinkedIn باستخدام Claude AI.

---

## 🚀 النشر على Vercel (خطوة بخطوة)

### المتطلبات
- حساب GitHub: https://github.com
- حساب Vercel (مجاني): https://vercel.com
- مفتاح Anthropic API: https://console.anthropic.com

---

### الخطوة ١ — رفع الكود على GitHub

1. افتح https://github.com/new
2. أنشئ repository باسم `linkedin-analyzer`
3. اتركه **Private** لحماية الكود
4. افتح Terminal وشغّل:

```bash
cd linkedin-analyzer
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/linkedin-analyzer.git
git push -u origin main
```

---

### الخطوة ٢ — ربط Vercel

1. افتح https://vercel.com وسجّل دخول بحساب GitHub
2. اضغط **Add New Project**
3. اختر repository الـ `linkedin-analyzer`
4. اضغط **Import** — الإعدادات الافتراضية صحيحة لـ Next.js

---

### الخطوة ٣ — إضافة API Key (مهم جداً)

1. في صفحة الإعداد، اضغط **Environment Variables**
2. أضف:
   - **Name:** `ANTHROPIC_API_KEY`
   - **Value:** مفتاحك من https://console.anthropic.com/keys
3. اضغط **Add**

---

### الخطوة ٤ — نشر التطبيق

1. اضغط **Deploy**
2. انتظر دقيقة واحدة
3. ستحصل على رابط مثل: `https://linkedin-analyzer-xyz.vercel.app`

---

### ✅ تشغيل محلي للتطوير

```bash
# انسخ ملف المتغيرات
cp .env.example .env.local

# أضف API key في .env.local
ANTHROPIC_API_KEY=sk-ant-...

# ثبّت المكتبات
npm install

# شغّل التطبيق
npm run dev
```

افتح http://localhost:3000

---

## 🔐 الأمان

- الـ API key محفوظة في Vercel Environment Variables — لا تظهر أبداً في الكود
- جميع استدعاءات Anthropic تتم من السيرفر (`/api/analyze`) وليس المتصفح
- ملف `.env.local` مستثنى من git تلقائياً

---

## 📁 هيكل المشروع

```
linkedin-analyzer/
├── app/
│   ├── api/analyze/route.ts   ← السيرفر والـ API key هنا
│   ├── page.tsx               ← واجهة المستخدم
│   ├── page.module.css        ← الأنماط
│   ├── layout.tsx             ← الهيكل العام
│   └── globals.css            ← الأنماط العامة
├── .env.example               ← نموذج المتغيرات
├── .gitignore                 ← يحمي .env.local
├── next.config.js
├── package.json
└── tsconfig.json
```

---

## 🛠 تقنيات المشروع

- **Next.js 14** — App Router
- **TypeScript** — للأمان في الكتابة
- **Anthropic SDK** — استدعاء Claude
- **CSS Modules** — أنماط معزولة

---

## ❓ مشاكل شائعة

**"API key not configured"**
→ تأكد من إضافة `ANTHROPIC_API_KEY` في Vercel → Settings → Environment Variables، ثم أعد النشر.

**الملفات لا ترتفع**
→ صور PNG/JPG وملفات PDF مدعومة. DOCX غير مدعوم مباشرة، انسخ محتواه في حقل الملاحظة.

**التحليل بطيء**
→ طبيعي، Claude يحتاج 20-40 ثانية لتحليل مستندات متعددة.
