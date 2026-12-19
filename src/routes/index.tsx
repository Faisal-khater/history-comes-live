import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  BookOpenCheck,
  Building2,
  Clapperboard,
  Cpu,
  GraduationCap,
  Hourglass,
  Landmark,
  Mic,
  Radio,
  ScrollText,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Swords,
  TrendingUp,
  Tv,
  Users,
  Wand2,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { PRESETS, SCENES } from "@/lib/scenes";
import hero from "@/assets/hero.jpg.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "عكاظ AI — غرفة أخبار توليدية عابرة للزمن" },
      {
        name: "description",
        content:
          "منصة تحوّل الأرشيف التاريخي والتراث الشفهي السعودي إلى تغطيات إخبارية حية بمراسلين افتراضيين خلال أقل من 60 ثانية.",
      },
      { property: "og:title", content: "عكاظ AI — غرفة أخبار توليدية عابرة للزمن" },
      {
        property: "og:description",
        content: "التاريخ السعودي كأنه بث مباشر: مراسلون افتراضيون، لهجات أصيلة، وتوثيق تاريخي دقيق.",
      },
      { property: "og:type", content: "website" },
      { property: "og:image", content: hero.url },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:image", content: hero.url },
    ],
  }),
  component: Index,
});

function SectionHead({ kicker, title, children }: { kicker: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-10 max-w-3xl">
      <p className="mb-3 font-mono text-xs tracking-widest text-primary">{kicker}</p>
      <h2 className="text-3xl font-bold leading-tight md:text-5xl">{title}</h2>
      {children && <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{children}</p>}
    </div>
  );
}

function Index() {
  return (
    <div className="min-h-screen bg-night">
      <SiteHeader />
      <main>
        <Hero />
        <Problem />
        <Idea />
        <Engine />
        <OneClick />
        <Examples />
        <Market />
        <Team />
        <Roadmap />
      </main>
      <SiteFooter />
    </div>
  );
}

function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-border/60">
      <img src={hero.url} alt="مراسل افتراضي يحمل ميكروفوناً في الدرعية التاريخية" className="absolute inset-0 h-full w-full object-cover object-left" />
      <div className="absolute inset-0 bg-hero-scrim" />
      <div className="absolute inset-0 bg-gradient-to-t from-background via-background/70 to-transparent md:hidden" />
      <div className="absolute inset-0 bg-grid opacity-40" />
      <div className="relative mx-auto flex min-h-[640px] max-w-6xl flex-col justify-end px-5 pb-14 pt-28 md:min-h-[760px] md:justify-center md:pb-20">
        <div className="max-w-2xl animate-rise">
          <span className="panel mb-6 inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-medium text-primary">
            <span className="size-2 rounded-full bg-live animate-pulse-live" />
            غرفة أخبار توليدية بالذكاء الاصطناعي
          </span>
          <h1 className="text-5xl font-bold leading-[1.15] md:text-7xl">
            عكاظ <span className="text-signal">AI</span>
            <span className="mt-3 block text-3xl text-foreground/90 md:text-5xl">غرفة أخبار عابرة للزمن</span>
          </h1>
          <p className="mt-6 text-lg leading-relaxed text-foreground/80 md:text-xl">
            نحوّل الأرشيف التاريخي والتراث الشفهي السعودي إلى تغطيات حية ومحتوى مرئي تفاعلي فائق الانتشار —
            كأن المراسل يبث من قلب الماضي.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild variant="hero" size="xl">
              <Link to="/studio">
                <Wand2 /> جرّب النموذج الأولي
              </Link>
            </Button>
            <Button asChild variant="glass" size="xl">
              <a href="#idea">
                اكتشف الفكرة <ArrowLeft />
              </a>
            </Button>
          </div>
          <dl className="mt-10 grid max-w-lg grid-cols-3 gap-3 text-center">
            {[
              ["< 60 ث", "لتوليد تغطية كاملة"],
              ["4K", "إخراج رأسي جاهز"],
              ["100%", "هدف دقة التوثيق"],
            ].map(([v, l]) => (
              <div key={l} className="panel px-2 py-3">
                <dt className="font-display text-2xl font-bold text-primary" dir="ltr">{v}</dt>
                <dd className="mt-1 text-xs text-muted-foreground">{l}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}

function Problem() {
  const items = [
    { icon: ScrollText, title: "نصوص تاريخية صامتة", text: "آلاف القصص ومحطات التأسيس محفوظة في كتب ومخطوطات، وتُقدَّم بأسلوب وثائقي تقليدي لا يناسب انتباه Gen Z و Alpha." },
    { icon: Hourglass, title: "تكلفة باهظة وزمن طويل", text: "العمل الوثائقي أو الدرامي التاريخي يحتاج شهوراً من التحضير وديكورات واستديوهات بملايين الريالات." },
  ];
  return (
    <section className="bg-grid">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
        <SectionHead kicker="01 — التحدي" title="صراع الاستحواذ على الانتباه">
          إذا لم يُقدَّم التاريخ بنفس ديناميكية المحتوى الرائج، ستفقد الذاكرة التراثية اتصالها بالأجيال الصاعدة.
        </SectionHead>
        <div className="grid gap-5 md:grid-cols-3">
          <div className="panel flex flex-col justify-between p-7 shadow-glow md:row-span-2">
            <Smartphone className="size-8 text-primary" />
            <div className="mt-10">
              <p className="font-display text-7xl font-bold text-signal" dir="ltr">80%+</p>
              <p className="mt-3 text-muted-foreground">من وقت المستهلك العصري يذهب للفيديوهات القصيرة والسريعة.</p>
            </div>
          </div>
          {items.map((it) => (
            <div key={it.title} className="panel p-7 md:col-span-2">
              <div className="flex items-start gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-sand">
                  <it.icon className="size-5" />
                </span>
                <div>
                  <h3 className="text-xl font-semibold">{it.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{it.text}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Idea() {
  const feats = [
    { icon: Mic, title: "مذيع يتجسد بزي الحقبة", text: "نفس الوجه في كل بث، وزيه وخلفية الاستوديو يتغيران تلقائياً حسب الزمن أو الحدث الذي تكتبه." },
    { icon: Landmark, title: "بيئات تفاعلية 3D", text: "إعادة بناء بصرية للمواقع التاريخية بحركتها وضجيجها الشعبي." },
    { icon: Zap, title: "محتوى فائق الانتشار", text: "فيديوهات رأسية (Reels / TikTok) متوافقة مع خوارزميات المنصات." },
  ];
  return (
    <section id="idea" className="scroll-mt-16 border-y border-border/60 bg-ink/40">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
        <SectionHead kicker="02 — الحل" title="التاريخ… كأنه بث مباشر">
          تغطيات إخبارية حية من قلب الماضي، يقدمها مراسلون افتراضيون وشخصيات تاريخية (Meta-Humans) بلهجة مطابقة وأزياء دقيقة.
        </SectionHead>
        <div className="grid gap-5 md:grid-cols-3">
          {feats.map((f, i) => (
            <div key={f.title} className="panel group relative overflow-hidden p-7 transition-transform hover:-translate-y-1">
              <span className="absolute -top-6 left-4 font-display text-8xl font-bold text-primary/10">{i + 1}</span>
              <f.icon className="relative size-8 text-primary" />
              <h3 className="relative mt-6 text-xl font-semibold">{f.title}</h3>
              <p className="relative mt-2 leading-relaxed text-muted-foreground">{f.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Engine() {
  const steps = [
    { icon: BookOpenCheck, title: "العقل اللغوي والثقافي", text: "نماذج لغوية مدرّبة على اللهجات النجدية والحجازية القديمة والمصطلحات التراثية لكتابة السيناريو الإخباري.", tags: ["Custom Dialect LLM", "Arabic NLP"] },
    { icon: Radio, title: "التوليد الصوتي والبصري", text: "أصوات عربية أصيلة (Voice AI) ومزامنة حركة الشفاه وملامح الوجه والأزياء مع محرك Meta-Human.", tags: ["Meta-Human 3D", "Voice Cloning"] },
    { icon: Clapperboard, title: "محرك الإخراج الفوري", text: "دمج المشاهد والمؤثرات والترجمة المتحركة وإخراج المحتوى بدقة 4K خلال دقائق.", tags: ["Auto Captions", "Real-Time Render"] },
  ];
  return (
    <section id="engine" className="scroll-mt-16">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
        <SectionHead kicker="03 — هندسة النظام" title="ثلاث طبقات توليدية وصمام أمان" />
        <ol className="grid gap-5 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="panel p-7">
              <div className="flex items-center justify-between">
                <s.icon className="size-7 text-primary" />
                <span className="font-mono text-sm text-muted-foreground">0{i + 1}</span>
              </div>
              <h3 className="mt-6 text-xl font-semibold">{s.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{s.text}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                {s.tags.map((t) => (
                  <span key={t} className="rounded-full border border-border px-3 py-1 font-mono text-[11px] text-primary" dir="ltr">{t}</span>
                ))}
              </div>
            </li>
          ))}
        </ol>
        <div className="mt-5 flex flex-col gap-5 rounded-2xl border border-sand/30 bg-sand/10 p-7 md:flex-row md:items-center">
          <ShieldCheck className="size-10 shrink-0 text-sand" />
          <div>
            <h3 className="text-xl font-semibold text-sand">صمام الأمان والتوثيق التاريخي</h3>
            <p className="mt-1 leading-relaxed text-foreground/80">
              محرك مزدوج: <strong>محرك التوثيق</strong> يضمن صحة المعلومات التاريخية، و<strong>محرك الإخراج السريع</strong> يضبط جاذبية وإيقاع المحتوى. كل معلومة في التغطية تُصنَّف: موثّق، رواية شفهية، أو تقديري.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}

function OneClick() {
  return (
    <section className="border-y border-border/60 bg-grid">
      <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 py-20 md:grid-cols-2 md:py-28">
        <div>
          <SectionHead kicker="04 — تجربة المستخدم" title="إنتاج بضغطة زر واحدة">
            يكتب صانع المحتوى أمراً بسيطاً، فينتج النظام التغطية كاملة مع الصوت والصورة والمؤثرات.
          </SectionHead>
          <ul className="space-y-4">
            {[
              [Swords, "نمط المساجلات: المعارك الشعرية في عكاظ بصيغة مناظرات حية كبرامج التوك شو."],
              [Sparkles, "شاشات منقسمة، مؤثرات صوتية ونصوص ديناميكية ترفع معدل إكمال الفيديو."],
            ].map(([Icon, t]) => {
              const I = Icon as typeof Swords;
              return (
                <li key={t as string} className="flex gap-3 text-foreground/85">
                  <I className="mt-1 size-5 shrink-0 text-primary" /> {t as string}
                </li>
              );
            })}
          </ul>
        </div>
        <div className="panel p-6 shadow-card">
          <p className="mb-3 text-sm text-muted-foreground">الأمر</p>
          <div className="rounded-xl border border-border bg-ink/70 p-5 font-display text-xl leading-relaxed">
            «غطّ لي يوم تأسيس الدولة السعودية الأولى كأنه بث مباشر»
          </div>
          <div className="my-5 flex items-center gap-3 text-sm text-muted-foreground">
            <span className="h-px flex-1 bg-border" />
            <Cpu className="size-4 text-primary" /> عكاظ AI
            <span className="h-px flex-1 bg-border" />
          </div>
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="font-display text-6xl font-bold text-signal" dir="ltr">&lt; 60s</p>
              <p className="mt-1 text-sm text-muted-foreground">متوسط زمن توليد فيديو إخباري تاريخي متكامل</p>
            </div>
            <Button asChild variant="hero">
              <Link to="/studio" search={{ preset: "diriyah" }}>جرّبه الآن</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}

function Examples() {
  return (
    <section id="examples" className="scroll-mt-16">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
        <SectionHead kicker="05 — أمثلة واقعية" title="ثلاث تغطيات من قلب التاريخ">
          اضغط على أي مثال لتوليده مباشرة في الاستوديو.
        </SectionHead>
        <div className="grid gap-5 md:grid-cols-3">
          {PRESETS.map((p) => (
            <Link
              key={p.id}
              to="/studio"
              search={{ preset: p.id }}
              className="group relative block aspect-[3/4] overflow-hidden rounded-2xl border border-border shadow-card"
            >
              <img src={SCENES[p.id].image} alt={SCENES[p.id].place} loading="lazy" className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-scrim" />
              <div className="absolute right-4 top-4 flex items-center gap-1.5 rounded-md bg-live px-2 py-1 text-xs font-bold text-live-foreground">
                <span className="size-1.5 rounded-full bg-live-foreground animate-pulse-live" /> مباشر
              </div>
              <div className="absolute inset-x-0 bottom-0 p-6">
                <p className="text-xs text-sand">{p.audience}</p>
                <h3 className="mt-1 text-2xl font-bold">{p.emoji} {p.label}</h3>
                <p className="mt-2 line-clamp-2 text-sm text-foreground/75">{p.prompt}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-primary">
                  ولّد التغطية <ArrowLeft className="size-4 transition-transform group-hover:-translate-x-1" />
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function Market() {
  const clients = [
    { icon: Smartphone, title: "صنّاع المحتوى والشركات", text: "ريلز وبودكاست تاريخي ذكي دون معدات تصوير أو استديوهات." },
    { icon: GraduationCap, title: "التعليم والجامعات", text: "حصص تاريخ غامرة يتفاعل فيها الطلاب مع صنّاع التاريخ." },
    { icon: Building2, title: "المتاحف والمواقع السياحية", text: "شاشات ذكية في الدرعية والبلد بجدة تتحدث مع الزوار بلغات متعددة." },
    { icon: Tv, title: "القنوات والمنصات الإعلامية", text: "فقرات يومية وتغطيات تفاعلية جاهزة للبث في ثوانٍ." },
  ];
  const revenue = [
    ["B2B Subscriptions (SaaS)", "اشتراكات للقنوات والمؤسسات التعليمية والمنصات."],
    ["Custom Enterprise", "غرف أخبار وتجارب مخصصة للمتاحف والفعاليات الكبرى."],
    ["API Licensing", "إتاحة محرك اللهجات والشخصيات للمطورين والشركات الإعلامية."],
  ];
  return (
    <section className="border-y border-border/60 bg-ink/40">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
        <SectionHead kicker="06 — السوق والاستدامة" title="لمن نبني، وكيف ننمو" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {clients.map((c) => (
            <div key={c.title} className="panel p-6">
              <c.icon className="size-7 text-primary" />
              <h3 className="mt-5 text-lg font-semibold">{c.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{c.text}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-2">
          <div className="panel p-7">
            <h3 className="text-xl font-semibold text-sand">مصادر الإيرادات</h3>
            <ul className="mt-5 space-y-4">
              {revenue.map(([t, d]) => (
                <li key={t} className="border-r-2 border-primary pr-4">
                  <p className="font-mono text-sm text-primary" dir="ltr">{t}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{d}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="panel p-7">
            <h3 className="text-xl font-semibold text-sand">التوسع الإقليمي والعالمي</h3>
            <ul className="mt-5 space-y-4 text-sm text-muted-foreground">
              <li><strong className="text-foreground">التراث العربي والإسلامي:</strong> الأندلس، الشام، ومصر القديمة.</li>
              <li><strong className="text-foreground">الترجمة التوليدية الفورية:</strong> السائح يشاهد التغطية بلغته مع أصالة المظهر العربي.</li>
              <li><strong className="text-foreground">التكامل مع AR/VR:</strong> تجارب واقع افتراضي متكاملة مستقبلاً.</li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function Team() {
  const roles = [
    { icon: Cpu, title: "الذكاء الاصطناعي وهندسة البيانات", text: "النماذج اللغوية، استنساخ الصوت، والبنية السحابية." },
    { icon: Users, title: "الميتا-بشري والبيئات ثلاثية الأبعاد", text: "الشخصيات الافتراضية والأزياء التراثية والمشاهد التاريخية." },
    { icon: BookOpenCheck, title: "التوثيق التاريخي والسرد الإعلامي", text: "الدقة التاريخية، اللهجة التراثية، وصياغة السيناريو." },
    { icon: TrendingUp, title: "النمو والتسويق الرقمي", text: "الحملات، خوارزميات الانتشار، والشراكات الإعلامية." },
  ];
  return (
    <section>
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
        <SectionHead kicker="07 — الفريق" title="فريق متعدد التخصصات" />
        <div className="grid gap-4 sm:grid-cols-2">
          {roles.map((r, i) => (
            <div key={r.title} className="panel flex gap-4 p-6">
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
                <r.icon className="size-6" />
              </span>
              <div>
                <p className="font-mono text-xs text-muted-foreground">0{i + 1}</p>
                <h3 className="text-lg font-semibold">{r.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{r.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function Roadmap() {
  const phases = [
    { title: "التدريب والضبط", text: "تدريب النموذج اللغوي المخصص، جمع الأرشيف الصوتي واللهجات، وتجهيز البيئة الافتراضية الأولى.", state: "جارٍ" },
    { title: "النموذج الأولي MVP", text: "أول تغطية إخبارية حية لمذيع افتراضي يتجسد بزي الحقبة وينقل الحدث التاريخي بالصوت والصورة.", state: "جرّبه الآن" },
    { title: "الإطلاق التجريبي", text: "العرض في يوم Demo Day والتجهيز للشراكات مع القنوات والجهات الإعلامية.", state: "قادم" },
  ];
  return (
    <section id="roadmap" className="scroll-mt-16 border-t border-border/60 bg-grid">
      <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
        <SectionHead kicker="08 — مراحل المشروع" title="من الفكرة إلى يوم العرض" />
        <ol className="relative grid gap-5 md:grid-cols-3">
          {phases.map((p, i) => (
            <li key={p.title} className={`panel p-7 ${i === 1 ? "shadow-glow" : ""}`}>
              <div className="flex items-center justify-between">
                <span className="font-display text-4xl font-bold text-primary">{i + 1}</span>
                <span className={`rounded-full px-3 py-1 text-xs ${i === 1 ? "bg-primary text-primary-foreground" : "border border-border text-muted-foreground"}`}>{p.state}</span>
              </div>
              <h3 className="mt-5 text-xl font-semibold">{p.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{p.text}</p>
            </li>
          ))}
        </ol>
        <div className="mt-16 flex flex-col items-center text-center">
          <p className="max-w-2xl font-display text-2xl leading-relaxed md:text-4xl">
            معاً لصياغة مستقبل الإعلام الوطني والتراث الرقمي
          </p>
          <Button asChild variant="hero" size="xl" className="mt-8">
            <Link to="/studio">
              <Wand2 /> افتح استوديو عكاظ AI
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
}
