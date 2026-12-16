"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowRight,
  Camera,
  Sparkles,
  Globe,
  CheckCircle,
  MessageCircle,
  Wallet,
  CreditCard,
  Download,
  Clock,
  QrCode,
  ChevronDown,
  BookOpen,
  BarChart2,
  ExternalLink,
  Share2,
} from "lucide-react";
import { ThemeToggle } from "@/components/ThemeToggle";
import {
  motion,
  useInView,
  AnimatePresence,
  useMotionValue,
  useSpring,
  useTransform,
} from "framer-motion";
import { supabase } from "@/lib/supabase";

// ---------- Datos LATAM (productos flotantes + tipados de output) ----------

const LATAM_PRODUCTS = [
  { tag: "Pastelería Ana", product: "Tres leches familiar", price: "$450", emoji: "🍰", x: 70, y: 8, dur: 11, delay: 0 },
  { tag: "Doña Lupita", product: "Aretes artesanales", price: "$180", emoji: "💍", x: 82, y: 22, dur: 12, delay: 1.6 },
  { tag: "Modas Karla", product: "Vestido de XV años", price: "$1,890", emoji: "👗", x: 74, y: 42, dur: 11.5, delay: 3.1 },
  { tag: "El Güero", product: "Kilo al pastor", price: "$250", emoji: "🌮", x: 86, y: 56, dur: 10.5, delay: 0.9 },
  { tag: "Bordados Chiapas", product: "Funda bordada", price: "$320", emoji: "🧵", x: 72, y: 68, dur: 12, delay: 2.4 },
  { tag: "Cerámica Oaxaca", product: "Alebrije mediano", price: "$680", emoji: "🦎", x: 84, y: 78, dur: 11, delay: 4 },
];

const ease = [0.22, 1, 0.36, 1] as const;

// ---------- Mini card de producto flotante (estilo /p/[slug]) ----------

function FloatingProductCard({
  tag, product, price, emoji, x, y, dur, delay,
}: typeof LATAM_PRODUCTS[number]) {
  return (
    <motion.div
      className="absolute hidden xl:flex items-center gap-3 rounded-2xl px-3 py-2.5 pointer-events-none select-none z-10 bg-card/60 border border-white/[0.06] backdrop-blur-md shadow-lg"
      style={{ left: `${x}%`, top: `${y}%` }}
      initial={{ opacity: 0, y: 0, scale: 0.92 }}
      animate={{
        opacity: [0, 0.85, 0.85, 0],
        y: [0, -40, -90, -140],
        scale: [0.92, 1, 1, 0.96],
      }}
      transition={{
        duration: dur,
        delay,
        repeat: Infinity,
        repeatDelay: 2 + delay * 0.3,
        ease: "easeInOut",
      }}
    >
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand/20 to-marketing/10 flex items-center justify-center text-lg shrink-0">
        {emoji}
      </div>
      <div className="flex flex-col gap-0.5 min-w-0">
        <div className="flex items-center gap-1">
          <span className="text-[10px] font-bold text-gray-500 dark:text-white/55 uppercase tracking-wide truncate max-w-[110px]">{tag}</span>
          <Sparkles className="w-2.5 h-2.5 text-brand shrink-0" />
        </div>
        <span className="text-[11px] font-semibold text-foreground leading-none truncate max-w-[140px]">{product}</span>
        <span className="text-[11px] font-black text-brand leading-none">{price}</span>
      </div>
    </motion.div>
  );
}

// ---------- Demo de transformación 3 fases (loop + tilt 3D) ----------

// Ciclo: fase 0 (2s) → fase 1 (2s) → fase 2 (3s) → fase 3 (3s) → fase 4 (6s) → repite
const PHASE_TIMINGS = [2000, 2000, 3000, 3000, 6000] as const;

function TransformationDemo() {
  const ref = useRef<HTMLDivElement>(null);
  const phoneRef = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });

  const [phase, setPhase] = useState(0);
  const [loopKey, setLoopKey] = useState(0); // re-monta TypedLine en cada ciclo

  // ── Loop de fases ──────────────────────────────────────────────────
  useEffect(() => {
    if (!inView) return;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const cycle = () => {
      setPhase(0);
      timers.push(setTimeout(() => setPhase(1), PHASE_TIMINGS[0]));
      timers.push(setTimeout(() => setPhase(2), PHASE_TIMINGS[0] + PHASE_TIMINGS[1]));
      timers.push(setTimeout(() => setPhase(3), PHASE_TIMINGS[0] + PHASE_TIMINGS[1] + PHASE_TIMINGS[2]));
      timers.push(setTimeout(() => setPhase(4), PHASE_TIMINGS[0] + PHASE_TIMINGS[1] + PHASE_TIMINGS[2] + PHASE_TIMINGS[3]));
      timers.push(setTimeout(() => {
        setLoopKey((k) => k + 1);
        cycle();
      }, PHASE_TIMINGS[0] + PHASE_TIMINGS[1] + PHASE_TIMINGS[2] + PHASE_TIMINGS[3] + PHASE_TIMINGS[4]));
    };

    cycle();
    return () => { timers.forEach(clearTimeout); };
  }, [inView]);

  // ── Tilt 3D con mouse ──────────────────────────────────────────────
  const rawX = useMotionValue(0); // -0.5 … 0.5
  const rawY = useMotionValue(0);
  const rotateY = useSpring(useTransform(rawX, [-0.5, 0.5], [-12, 12]), { stiffness: 140, damping: 18 });
  const rotateX = useSpring(useTransform(rawY, [-0.5, 0.5], [8, -8]), { stiffness: 140, damping: 18 });

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!phoneRef.current) return;
    const r = phoneRef.current.getBoundingClientRect();
    rawX.set((e.clientX - r.left) / r.width - 0.5);
    rawY.set((e.clientY - r.top) / r.height - 0.5);
  };
  const handleMouseLeave = () => { rawX.set(0); rawY.set(0); };

  return (
    <div ref={ref} className="relative w-full max-w-[310px] mx-auto md:mx-0 md:ml-auto select-none">
      {/* Glow detrás */}
      <div className="absolute -inset-8 bg-brand/10 blur-3xl rounded-[3rem] -z-10 pointer-events-none" />

      {/* Float + rotateZ auto */}
      <motion.div
        animate={{ y: [0, -10, 0], rotateZ: [-3, -1, -3] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      >
        {/* Tilt 3D con mouse — perspective en el padre */}
        <div
          ref={phoneRef}
          style={{ perspective: 900 }}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="cursor-default"
        >
          <motion.div
            style={{ rotateX, rotateY, willChange: "transform" }}
            className="relative rounded-[2.5rem] border border-white/10 bg-card p-3 shadow-2xl"
          >
            {/* Notch */}
            <div className="absolute top-4 left-1/2 -translate-x-1/2 w-20 h-1.5 bg-gray-100 dark:bg-white/10 rounded-full z-20" />

            {/* Pantalla */}
            <div className="relative aspect-[9/16] w-full rounded-[1.8rem] overflow-hidden bg-background">
              <AnimatePresence mode="wait">

                {/* FASE A — Foto cruda */}
                {phase === 0 && (
                  <motion.div
                    key={`raw-${loopKey}`}
                    className="absolute inset-0 flex flex-col"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35 }}
                  >
                    <div className="bg-black/40 px-4 py-3 flex items-center justify-between text-[10px] text-white/70 font-mono">
                      <span>09:42</span><span>Cámara</span>
                    </div>
                    <div className="flex-1 relative bg-gradient-to-br from-amber-200/20 via-amber-100/10 to-yellow-300/20 flex items-center justify-center">
                      <div className="text-7xl rotate-[8deg] opacity-90 blur-[0.5px]">🍰</div>
                      <div className="absolute top-6 left-6 w-6 h-6 border-t-2 border-l-2 border-white/40" />
                      <div className="absolute top-6 right-6 w-6 h-6 border-t-2 border-r-2 border-white/40" />
                      <div className="absolute bottom-6 left-6 w-6 h-6 border-b-2 border-l-2 border-white/40" />
                      <div className="absolute bottom-6 right-6 w-6 h-6 border-b-2 border-r-2 border-white/40" />
                      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 text-[9px] text-white/60 font-mono">FOTO CRUDA · CELULAR</div>
                    </div>
                    <div className="bg-black/60 py-4 flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full border-4 border-white/80 bg-white/20" />
                    </div>
                  </motion.div>
                )}

                {/* FASE B — Procesando */}
                {phase === 1 && (
                  <motion.div
                    key={`proc-${loopKey}`}
                    className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-brand/10 via-background to-marketing/10 gap-5 px-6"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.35 }}
                  >
                    <motion.div
                      className="w-16 h-16 rounded-3xl bg-brand/20 border border-brand/40 flex items-center justify-center"
                      animate={{ rotate: 360 }}
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    >
                      <Sparkles className="w-7 h-7 text-brand" />
                    </motion.div>
                    <div className="text-center">
                      <div className="text-foreground font-bold text-sm mb-1">Creando tu anuncio…</div>
                      <div className="text-gray-500 dark:text-white/50 text-xs">La IA hace lo difícil</div>
                    </div>
                    <div className="w-full h-1.5 bg-gray-100 dark:bg-white/5 rounded-full overflow-hidden">
                      <motion.div
                        className="h-full bg-brand"
                        initial={{ width: "0%" }}
                        animate={{ width: "100%" }}
                        transition={{ duration: 1.6, ease: "easeInOut" }}
                      />
                    </div>
                  </motion.div>
                )}

                {/* FASE C — Output real */}
                {phase === 2 && (
                  <motion.div
                    key={`out-${loopKey}`}
                    className="absolute inset-0 flex flex-col bg-background"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.45, ease }}
                  >
                    <div className="relative aspect-[4/5] w-full bg-gradient-to-br from-brand/30 via-marketing/15 to-success/10 flex items-center justify-center">
                      <div className="text-6xl">🍰</div>
                      <div className="absolute top-2 left-2 inline-flex items-center gap-1 bg-brand/90 text-black text-[8px] font-black px-2 py-1 rounded-full uppercase tracking-wider">
                        <Sparkles className="w-2.5 h-2.5" /> Verificado IA
                      </div>
                      <div className="absolute top-2 right-2 dark:bg-white text-white dark:text-black text-[10px] font-black px-2 py-1 rounded-md">$450</div>
                    </div>
                    <div className="flex-1 px-3 py-3 flex flex-col gap-2">
                      <div className="text-[11px] font-bold text-foreground leading-tight">Tres leches — Pastelería Ana</div>
                      <TypedLine
                        key={loopKey}
                        text="Recién horneado hoy. Esponjoso, cremoso. Pídelo por WhatsApp."
                        className="text-[9px] text-gray-500 dark:text-white/55 italic leading-snug"
                      />
                      <div className="mt-auto flex items-center gap-2">
                        <div className="flex-1 bg-[#25D366] text-black text-[10px] font-black px-3 py-2 rounded-xl flex items-center justify-center gap-1.5">
                          <MessageCircle className="w-3 h-3" /> Comprar por WhatsApp
                        </div>
                        <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 flex items-center justify-center">
                          <QrCode className="w-4 h-4 text-gray-600 dark:text-white/70" />
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* FASE D — Catálogo digital */}
                {phase === 3 && (
                  <motion.div
                    key={`catalog-${loopKey}`}
                    className="absolute inset-0 flex flex-col bg-background"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.4, ease }}
                  >
                    <div className="bg-gradient-to-r from-marketing/80 to-brand/60 px-3 py-2.5 flex items-center gap-2">
                      <BookOpen className="w-3 h-3 text-black" />
                      <span className="text-[10px] font-black text-black uppercase tracking-wider">Catálogo Digital</span>
                    </div>
                    <div className="flex-1 overflow-hidden px-2 py-2 flex flex-col gap-1.5">
                      {[
                        { emoji: "🍰", name: "Tres leches familiar", price: "$450" },
                        { emoji: "🧁", name: "Cupcakes x12", price: "$320" },
                        { emoji: "🍫", name: "Pastel de chocolate", price: "$580" },
                        { emoji: "🎂", name: "Pastel 3 pisos", price: "$1,200" },
                      ].map((item, i) => (
                        <motion.div
                          key={item.name}
                          className="flex items-center gap-2 rounded-xl bg-white/[0.04] border border-white/[0.06] dark:border-white/[0.08] px-2 py-1.5"
                          initial={{ opacity: 0, x: -8 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: i * 0.1, duration: 0.3 }}
                        >
                          <span className="text-xl leading-none">{item.emoji}</span>
                          <span className="text-[10px] font-semibold text-foreground flex-1 truncate">{item.name}</span>
                          <span className="text-[10px] font-black text-brand shrink-0">{item.price}</span>
                        </motion.div>
                      ))}
                    </div>
                    <div className="px-3 pb-3 flex flex-col gap-1.5">
                      <div className="flex items-center justify-center gap-1.5 bg-[#25D366] rounded-xl py-2">
                        <Share2 className="w-3 h-3 text-black" />
                        <span className="text-[10px] font-black text-black">Compartir catálogo</span>
                      </div>
                      <div className="text-[8px] text-center text-gray-400 dark:text-white/30 font-mono truncate">ailink.opa.codes/store/...</div>
                    </div>
                  </motion.div>
                )}

                {/* FASE E — QR + link */}
                {phase === 4 && (
                  <motion.div
                    key={`qr-${loopKey}`}
                    className="absolute inset-0 flex flex-col items-center justify-center bg-background gap-4 px-5"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.4, ease }}
                  >
                    <div className="text-center">
                      <div className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-white/40 mb-1">Comparte tu tienda</div>
                      <div className="text-[13px] font-black text-foreground">Escanea o manda el link</div>
                    </div>

                    {/* QR real */}
                    <motion.div
                      className="rounded-2xl bg-white p-3 shadow-lg"
                      initial={{ scale: 0.8, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: 0.15, duration: 0.4, ease }}
                    >
                      <QRCodeSVG
                        value="https://ailink.opa.codes"
                        size={110}
                        bgColor="#ffffff"
                        fgColor="#111111"
                        level="M"
                      />
                    </motion.div>

                    {/* URL pill */}
                    <motion.div
                      className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand/10 border border-brand/30"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.3, duration: 0.35 }}
                    >
                      <Globe className="w-3 h-3 text-brand shrink-0" />
                      <span className="text-[11px] font-black text-brand font-mono">ailink.opa.codes</span>
                    </motion.div>

                    {/* Botones */}
                    <motion.div
                      className="w-full flex flex-col gap-2"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.4, duration: 0.35 }}
                    >
                      <div className="flex items-center justify-center gap-1.5 bg-[#25D366] rounded-xl py-2.5">
                        <MessageCircle className="w-3.5 h-3.5 text-black" />
                        <span className="text-[11px] font-black text-black">Compartir por WhatsApp</span>
                      </div>
                      <div className="flex items-center justify-center gap-1.5 bg-white/[0.06] border border-white/10 rounded-xl py-2">
                        <Share2 className="w-3 h-3 text-gray-400 dark:text-white/50" />
                        <span className="text-[10px] font-semibold text-gray-500 dark:text-white/50">Copiar link</span>
                      </div>
                    </motion.div>
                  </motion.div>
                )}

              </AnimatePresence>
            </div>

            {/* Reflejo especular en borde — feedback visual del tilt */}
            <motion.div
              className="absolute inset-0 rounded-[2.5rem] pointer-events-none"
              style={{
                background: useTransform(
                  rawX,
                  [-0.5, 0, 0.5],
                  [
                    "linear-gradient(135deg, rgba(255,255,255,0.06) 0%, transparent 60%)",
                    "linear-gradient(135deg, rgba(255,255,255,0.02) 0%, transparent 60%)",
                    "linear-gradient(315deg, rgba(255,255,255,0.06) 0%, transparent 60%)",
                  ]
                ),
              }}
            />
          </motion.div>
        </div>
      </motion.div>

      {/* Label fase */}
      <div className="mt-5 text-center">
        <AnimatePresence mode="wait">
          <motion.div
            key={phase}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.25 }}
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full  dark:bg-white/[0.04] border border-gray-200 dark:border-white/10 text-[11px] font-bold"
          >
            {phase === 0 && <><Camera className="w-3 h-3 text-gray-500 dark:text-white/60" /><span className="text-gray-600 dark:text-white/70">1. Subes la foto</span></>}
            {phase === 1 && <><Sparkles className="w-3 h-3 text-brand" /><span className="text-gray-600 dark:text-white/70">2. La IA trabaja</span></>}
            {phase === 2 && <><Globe className="w-3 h-3 text-success" /><span className="text-gray-600 dark:text-white/70">3. Tu página lista</span></>}
            {phase === 3 && <><BookOpen className="w-3 h-3 text-marketing" /><span className="text-gray-600 dark:text-white/70">4. Catálogo digital</span></>}
            {phase === 4 && <><QrCode className="w-3 h-3 text-brand" /><span className="text-gray-600 dark:text-white/70">5. QR + link listo</span></>}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

// Type-on effect para copy del output
function TypedLine({ text, className }: { text: string; className?: string }) {
  const [shown, setShown] = useState("");
  useEffect(() => {
    let i = 0;
    const id = setInterval(() => {
      i++;
      setShown(text.slice(0, i));
      if (i >= text.length) clearInterval(id);
    }, 22);
    return () => clearInterval(id);
  }, [text]);
  return <p className={className}>{shown}<span className="opacity-60">|</span></p>;
}

// ---------- Steps ----------

const STEPS = [
  {
    icon: <Camera className="w-7 h-7 text-brand" />,
    iconBg: "bg-brand/10",
    iconBorder: "border-brand/20",
    label: "Tú",
    labelColor: "text-brand",
    title: "Foto del producto",
    desc: "Con la cámara del celular. Aunque la foto no sea perfecta — la IA la mejora.",
  },
  {
    icon: <Sparkles className="w-7 h-7 text-marketing" />,
    iconBg: "bg-marketing/10",
    iconBorder: "border-marketing/20",
    label: "La IA",
    labelColor: "text-marketing",
    title: "La IA hace lo difícil",
    desc: "Mejora la imagen, escribe la descripción, arma tu página de venta. Tú no tocas nada.",
  },
  {
    icon: <Globe className="w-7 h-7 text-success" />,
    iconBg: "bg-success/10",
    iconBorder: "border-success/20",
    label: "Listo",
    labelColor: "text-success",
    title: "Tu link para vender",
    desc: "Compártelo por WhatsApp, Facebook o Instagram. Los clientes te escriben directo.",
  },
];

function AnimatedSteps() {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });

  return (
    <motion.ol
      ref={ref}
      className="grid md:grid-cols-3 gap-6 md:gap-8 w-full text-left list-none"
      initial="hidden"
      animate={inView ? "show" : "hidden"}
      variants={{
        hidden: {},
        show: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
      }}
    >
      {STEPS.map((s, i) => (
        <motion.li
          key={s.label}
          className={`premium-card p-7 md:p-9 flex flex-col group ${i === 1 ? "md:-translate-y-4" : ""}`}
          variants={{
            hidden: { opacity: 0, y: 22 },
            show: { opacity: 1, y: i === 1 ? -16 : 0, transition: { duration: 0.6, ease } },
          }}
        >
          <div className={`relative w-12 h-12 ${s.iconBg} rounded-2xl flex items-center justify-center mb-5 border ${s.iconBorder}`}>
            {s.icon}
          </div>
          <div className={`${s.labelColor} font-bold text-[10px] uppercase tracking-widest mb-2`}>Paso {i + 1} · {s.label}</div>
          <h3 className="text-lg font-bold text-foreground mb-2">{s.title}</h3>
          <p className="text-gray-500 dark:text-white/55 leading-relaxed text-sm">{s.desc}</p>
        </motion.li>
      ))}
    </motion.ol>
  );
}

// ---------- Antes vs Ahora ----------

function BeforeAfter() {
  return (
    <motion.section
      className="w-full mt-24 grid md:grid-cols-2 gap-5"
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, ease }}
    >
      <div className="rounded-3xl border border-gray-200 dark:border-white/10 p-7  dark:bg-white/[0.015]">
        <div className="flex items-center gap-2 mb-4">
          <Clock className="w-4 h-4 text-gray-500 dark:text-white/40" />
          <span className="text-[11px] font-bold text-gray-500 dark:text-white/45 uppercase tracking-widest">Antes</span>
        </div>
        <div className="text-gray-500 dark:text-white/50 text-sm space-y-2 mb-5 leading-relaxed">
          <div>Editar foto en Canva.</div>
          <div>Escribir descripción.</div>
          <div>Hacer página en Wix.</div>
          <div>Configurar WhatsApp Business.</div>
          <div>Mandar todo por separado.</div>
        </div>
        <div className="inline-block px-3 py-1.5 rounded-full  dark:bg-white/[0.04] text-gray-500 dark:text-white/55 text-xs font-bold">
          2-3 horas por producto
        </div>
      </div>

      <div className="rounded-3xl border border-brand/30 p-7 bg-brand/[0.04] relative overflow-hidden">
        <div className="absolute -top-10 -right-10 w-40 h-40 bg-brand/10 blur-3xl rounded-full" />
        <div className="relative">
          <div className="flex items-center gap-2 mb-4">
            <Sparkles className="w-4 h-4 text-brand" />
            <span className="text-[11px] font-bold text-brand uppercase tracking-widest">Ahora con AI-Link</span>
          </div>
          <div className="text-foreground text-sm space-y-2 mb-5 leading-relaxed font-medium">
            <div className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-success shrink-0" /> Tomas la foto.</div>
            <div className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-success shrink-0" /> Le pones precio.</div>
            <div className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-success shrink-0" /> Compartes el link.</div>
          </div>
          <div className="inline-block px-3 py-1.5 rounded-full bg-brand text-black text-xs font-black">
            30 segundos
          </div>
        </div>
      </div>
    </motion.section>
  );
}

// ---------- Testimonial ----------

function Testimonial() {
  return (
    <motion.section
      className="w-full mt-24 max-w-3xl mx-auto"
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, ease }}
    >
      <div className="rounded-3xl border border-gray-200 dark:border-white/10  dark:bg-white/[0.02] p-8 md:p-10 flex flex-col md:flex-row gap-6 items-start">
        <div className="shrink-0 w-16 h-16 rounded-2xl bg-gradient-to-br from-brand/30 to-marketing/20 flex items-center justify-center text-2xl font-black text-foreground border border-gray-200 dark:border-white/10">
          AL
        </div>
        <div className="flex-1 text-left">
          <p className="text-foreground text-lg md:text-xl leading-relaxed mb-5 font-medium">
            &ldquo;Antes pasaba 2 horas en Canva. Ahora subo la foto, le pongo precio, y ya tengo el link para mandar por WhatsApp.&rdquo;
          </p>
          <div className="flex items-center justify-between flex-wrap gap-3">
            <div>
              <div className="font-bold text-foreground text-sm">Ana López</div>
              <div className="text-gray-500 dark:text-white/55 text-xs">Pastelería La Espiga · Guadalajara</div>
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-success/10 border border-success/20 text-success text-xs font-bold">
              <span>3×</span> más mensajes esta semana
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}

// ---------- FAQ ----------

const FAQS = [
  { q: "¿Necesito saber de computadoras?", a: "No. Si sabes usar WhatsApp, sabes usar AI-Link." },
  { q: "¿Cuánto cuesta?", a: "Gratis para empezar. No pedimos tarjeta." },
  { q: "¿Y si mi foto no se ve bien?", a: "La IA mejora la imagen automáticamente: fondo, luz, encuadre." },
];

function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <motion.section
      className="w-full mt-20 max-w-3xl mx-auto"
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.7, ease }}
    >
      <h2 className="text-2xl font-black text-foreground mb-6 text-center">Dudas comunes</h2>
      <div className="rounded-3xl border border-gray-200 dark:border-white/10  dark:bg-white/[0.015] p-2 md:p-3 space-y-2 md:space-y-3 shadow-[0_18px_60px_rgba(0,0,0,0.04)]">
        {FAQS.map((f, i) => (
          <motion.div
            key={i}
            className="group rounded-2xl border border-gray-200 dark:border-white/10 bg-background/70 overflow-hidden backdrop-blur-sm"
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.45, ease, delay: i * 0.08 }}
            whileHover={{ y: -1 }}
          >
            <button
              type="button"
              onClick={() => setOpenIndex(current => (current === i ? null : i))}
              className="w-full flex items-center justify-between px-5 py-5 md:px-6 md:py-6 text-left hover: dark:bg-white/[0.02] transition-colors"
              aria-expanded={openIndex === i}
            >
              <span className="font-bold text-foreground text-sm md:text-base pr-3">{f.q}</span>
              <motion.span
                animate={{ rotate: openIndex === i ? 180 : 0 }}
                transition={{ duration: 0.28, ease }}
                className="shrink-0 ml-3"
              >
                <ChevronDown className="w-4 h-4 text-gray-500 dark:text-white/40" />
              </motion.span>
            </button>
            <AnimatePresence initial={false} mode="wait">
              {openIndex === i && (
                <motion.div
                  key="faq-answer"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.32, ease }}
                  className="overflow-hidden"
                >
                  <div className="px-5 pb-5 md:px-6 md:pb-6 text-gray-500 dark:text-white/60 text-sm md:text-[15px] leading-relaxed">
                    {f.a}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </div>
    </motion.section>
  );
}

// ---------- Features Showcase ----------

const APP_FEATURES = [
  {
    emoji: "📸",
    title: "Página de producto con IA",
    desc: "Foto → anuncio listo con copy e imagen mejorada en 30 segundos.",
  },
  {
    emoji: "📚",
    title: "Catálogo digital",
    desc: "Todos tus productos en una tienda con link propio para compartir.",
  },
  {
    emoji: "📊",
    title: "Métricas en tiempo real",
    desc: "Clicks, visitas y leads por producto. Lo ves desde tu celular.",
  },
  {
    emoji: "💬",
    title: "Botón de WhatsApp",
    desc: "Tus clientes te contactan directo al tocar el botón del producto.",
  },
  {
    emoji: "🗺️",
    title: "Mapa de negocios",
    desc: "Aparece en el mapa de tu colonia o ciudad para nuevos clientes.",
  },
  {
    emoji: "📱",
    title: "QR para imprimir",
    desc: "Genera un código QR al instante para poner en tu mostrador.",
  },
  {
    emoji: "🤖",
    title: "Estrategia de marketing IA",
    desc: "La IA te da un diagnóstico y estrategia personalizada para tu zona.",
  },
  {
    emoji: "🧾",
    title: "Pedidos y leads",
    desc: "Registra los pedidos e interesados sin salir de la plataforma.",
  },
];

function FeaturesShowcase() {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, margin: "-60px" });

  return (
    <motion.section
      ref={ref}
      className="w-full mt-24"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.6, ease }}
    >
      <h2 className="display text-3xl md:text-5xl text-center mb-3">
        Todo lo que <span className="text-brand">incluye</span>
      </h2>
      <p className="text-gray-500 dark:text-white/55 text-center mb-10 max-w-lg mx-auto text-sm md:text-base">
        Una sola herramienta. Todo lo que necesitas para vender más desde el celular.
      </p>

      <motion.div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        initial="hidden"
        animate={inView ? "show" : "hidden"}
        variants={{
          hidden: {},
          show: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } },
        }}
      >
        {APP_FEATURES.map((f) => (
          <motion.div
            key={f.title}
            className="premium-card p-6 flex flex-col gap-3 hover:-translate-y-1 transition-transform duration-200"
            variants={{
              hidden: { opacity: 0, y: 16 },
              show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } },
            }}
          >
            <div className="text-2xl leading-none">{f.emoji}</div>
            <div>
              <h3 className="font-bold text-foreground text-sm mb-1.5">{f.title}</h3>
              <p className="text-gray-500 dark:text-white/50 text-xs leading-relaxed">{f.desc}</p>
            </div>
          </motion.div>
        ))}
      </motion.div>
    </motion.section>
  );
}

// ---------- Sticky CTA móvil ----------

function StickyMobileCTA({ href, label }: { href: string; label: string }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 320);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          className="md:hidden fixed bottom-0 inset-x-0 z-50 safe-area-bottom"
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ duration: 0.3, ease }}
        >
          <div className="mx-3 mb-3 rounded-2xl bg-card/95 backdrop-blur-md border border-white/10 shadow-2xl p-2.5">
            <Link
              href={href}
              className="flex items-center justify-center gap-2 w-full bg-brand text-black font-black text-sm uppercase tracking-wide py-3.5 rounded-xl"
            >
              {label} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

// ---------- Auth helpers ----------

type SessionLike = { user?: { email?: string | null } } | null;

function firstName(session: SessionLike): string | null {
  const email = session?.user?.email;
  if (!email) return null;
  const local = email.split("@")[0];
  const part = local.split(/[.\-_]/)[0];
  if (!part) return null;
  return part.charAt(0).toUpperCase() + part.slice(1).toLowerCase();
}

// ---------- Página ----------

export default function Landing() {
  const [session, setSession] = useState<SessionLike>(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    // Guard: mock client (lib/supabase.ts:8-14) no tiene getSession
    const auth = (supabase as unknown as {
      auth?: {
        getSession?: () => Promise<{ data: { session: SessionLike } }>;
        onAuthStateChange?: (cb: (e: string, s: SessionLike) => void) => { data: { subscription: { unsubscribe: () => void } } };
      };
    }).auth;
    if (!auth?.getSession) {
      // mock client — defer to avoid synchronous setState-in-effect lint error
      const id = setTimeout(() => setAuthChecked(true), 0);
      return () => clearTimeout(id);
    }
    let mounted = true;
    auth.getSession()
      .then(({ data }) => {
        if (mounted) {
          setSession(data.session);
          setAuthChecked(true);
        }
      })
      .catch(() => mounted && setAuthChecked(true));

    const sub = auth.onAuthStateChange?.((_, s) => { if (mounted) setSession(s); });
    return () => {
      mounted = false;
      sub?.data?.subscription?.unsubscribe?.();
    };
  }, []);

  const loggedIn = !!session;
  const name = firstName(session);

  const ctaHref = loggedIn ? "/dashboard" : "/login";
  const ctaLabel = loggedIn ? "Subir otro producto" : "Crear mi primer producto";
  const headerHref = loggedIn ? "/dashboard" : "/login";
  const headerLabel = loggedIn ? "Ir a mi dashboard" : "Iniciar sesión";

  return (
    <div className="min-h-screen bg-background text-foreground font-sans flex flex-col relative overflow-hidden">

      {/* Blobs fondo */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <motion.div
          className="absolute -top-[20%] right-[10%] w-[55%] h-[55%] rounded-full bg-brand/8 blur-[150px]"
          animate={{ scale: [1, 1.06, 1], opacity: [0.6, 0.9, 0.6] }}
          transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute top-[45%] -left-[10%] w-[45%] h-[45%] rounded-full bg-marketing/8 blur-[150px]"
          animate={{ scale: [1, 1.08, 1], opacity: [0.4, 0.7, 0.4] }}
          transition={{ duration: 16, repeat: Infinity, ease: "easeInOut", delay: 3 }}
        />
      </div>

      {/* Productos flotantes LATAM */}
      <div className="fixed inset-0 pointer-events-none z-5 overflow-hidden">
        {LATAM_PRODUCTS.map((p) => (
          <FloatingProductCard key={p.tag} {...p} />
        ))}
      </div>

      {/* Header */}
      <header className="relative z-20 w-full px-6 py-4 flex items-center justify-between max-w-7xl mx-auto">
        <Link href="/" className="flex items-center gap-2">
          <Image src="/logo.png" alt="AI-Link" width={44} height={44} className="w-10 h-10 object-contain" />
          <span className="font-black text-lg tracking-tight">AI-Link</span>
        </Link>
        <div className="flex items-center gap-3">
          <ThemeToggle />
          {authChecked && (
            <Link
              href={headerHref}
              className="text-sm font-semibold rounded-xl px-4 py-2 border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/5 transition flex items-center gap-1.5"
            >
              {headerLabel}
              {loggedIn && <ArrowRight className="w-3.5 h-3.5" />}
            </Link>
          )}
        </div>
      </header>

      <main className="relative z-10 container mx-auto px-6 pt-6 pb-24 md:pt-12 md:pb-32 max-w-6xl flex-1">

        {/* Hero — grid asimétrico */}
        <section className="grid md:grid-cols-[1.1fr_0.9fr] gap-10 md:gap-14 items-center mb-20 md:mb-28">
          <motion.div
            className="text-center md:text-left"
            initial="hidden"
            animate="show"
            variants={{
              hidden: {},
              show: { transition: { staggerChildren: 0.06, delayChildren: 0.1 } },
            }}
          >
            {loggedIn && name && (
              <motion.div
                variants={{
                  hidden: { opacity: 0, y: 12 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } },
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-success/10 border border-success/20 text-success text-xs font-bold mb-5"
              >
                👋 Hola de nuevo, {name}
              </motion.div>
            )}

            {!loggedIn && (
              <motion.div
                variants={{
                  hidden: { opacity: 0, y: 12 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease } },
                }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-xs font-bold mb-5"
              >
                <Sparkles className="w-3.5 h-3.5 text-brand" />
                <span className="text-gray-600 dark:text-white/75 tracking-wide">Hecho para tiendas pequeñas de LATAM</span>
              </motion.div>
            )}

            <motion.h1
              variants={{
                hidden: { opacity: 0, y: 18 },
                show: { opacity: 1, y: 0, transition: { duration: 0.7, ease } },
              }}
              className="display text-4xl sm:text-6xl md:text-[5.5rem] mb-5 leading-[0.92]"
            >
              Foto del producto.
              <br />
              <span className="text-brand">Marketing con IA.</span>
              <br />
              <span className="text-gray-800 dark:text-white/85">Listo en 30 segundos.</span>
            </motion.h1>

            <motion.p
              variants={{
                hidden: { opacity: 0, y: 14 },
                show: { opacity: 1, y: 0, transition: { duration: 0.6, ease } },
              }}
              className="text-base md:text-lg text-gray-600 dark:text-white/65 max-w-xl mb-3 leading-relaxed mx-auto md:mx-0"
            >
              {loggedIn
                ? "Sube otra foto. La IA arma el anuncio, la descripción y el link para WhatsApp."
                : "Para tu producto o tu servicio. María de la pastelería, Carlos del taller, Tania que da clases de yoga. Toma la foto, ponle precio — nosotros hacemos el resto."}
            </motion.p>

            <motion.p
              variants={{
                hidden: { opacity: 0, y: 14 },
                show: { opacity: 1, y: 0, transition: { duration: 0.6, ease } },
              }}
              className="text-sm text-gray-500 dark:text-white/45 mb-7 mx-auto md:mx-0 max-w-md"
            >
              Sin computadora. Sin Canva. Sin instalar nada. Análisis de zona, diagnóstico y estrategia incluidos.
            </motion.p>

            <motion.div
              variants={{
                hidden: { opacity: 0, y: 14 },
                show: { opacity: 1, y: 0, transition: { duration: 0.6, ease } },
              }}
              className="flex flex-col sm:flex-row items-center md:items-start gap-3 mb-5"
            >
              <Link
                href={ctaHref}
                className="marketing-button-primary text-sm py-4 px-7 group w-full sm:w-auto"
              >
                {ctaLabel}
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
              <Link
                href="/mapa"
                className="text-sm font-semibold rounded-xl px-5 py-3.5 border border-gray-200 dark:border-white/10 hover:bg-gray-100 dark:hover:bg-white/5 transition w-full sm:w-auto text-center flex items-center justify-center gap-2"
              >
                🗺️ Explorar negocios cerca
              </Link>
              {!loggedIn && (
                <a
                  href="#como-funciona"
                  className="text-xs font-semibold text-gray-500 dark:text-white/55 hover:text-gray-700 dark:text-white/80 transition py-3 flex items-center gap-1"
                >
                  ↓ Ver cómo funciona
                </a>
              )}
            </motion.div>

            {!loggedIn && (
              <motion.div
                variants={{
                  hidden: { opacity: 0, y: 14 },
                  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease } },
                }}
                className="flex flex-wrap justify-center md:justify-start gap-2 text-[11px]"
              >
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full  dark:bg-white/[0.04] border border-gray-200 dark:border-white/10 text-gray-600 dark:text-white/65 font-semibold">
                  <Wallet className="w-3 h-3 text-success" /> Gratis para empezar
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full  dark:bg-white/[0.04] border border-gray-200 dark:border-white/10 text-gray-600 dark:text-white/65 font-semibold">
                  <CreditCard className="w-3 h-3" /> Sin tarjeta
                </div>
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full  dark:bg-white/[0.04] border border-gray-200 dark:border-white/10 text-gray-600 dark:text-white/65 font-semibold">
                  <Download className="w-3 h-3" /> Sin instalar
                </div>
              </motion.div>
            )}

            <motion.div
              variants={{
                hidden: { opacity: 0 },
                show: { opacity: 1, transition: { duration: 0.6, ease, delay: 0.2 } },
              }}
              className="mt-6 flex items-center justify-center md:justify-start gap-2 text-xs text-gray-500 dark:text-white/50"
            >
              <MessageCircle className="w-3.5 h-3.5 text-[#25D366]" />
              <span>Tus clientes te escriben directo a tu WhatsApp.</span>
            </motion.div>
          </motion.div>

          {/* Demo transformación */}
          <motion.div
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease, delay: 0.3 }}
          >
            <TransformationDemo />
          </motion.div>
        </section>

        {/* Cómo funciona */}
        <section id="como-funciona" className="w-full scroll-mt-24">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-60px" }}
            transition={{ duration: 0.6, ease }}
          >
            <h2 className="display text-3xl md:text-5xl text-center mb-3">
              ¿Cómo <span className="text-brand">funciona</span>?
            </h2>
            <p className="text-gray-500 dark:text-white/55 text-center mb-12 max-w-lg mx-auto text-sm md:text-base">
              Tres pasos. Sin manuales, sin tutoriales.
            </p>
          </motion.div>

          <AnimatedSteps />
        </section>

        <Testimonial />

        <BeforeAfter />

        <FeaturesShowcase />

        <FAQ />

        {/* CTA final */}
        <motion.section
          className="mt-24 text-center max-w-2xl mx-auto"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.7, ease }}
        >
          <h2 className="text-3xl md:text-4xl font-black mb-4 leading-tight">
            Tu próximo cliente <span className="text-brand">está esperando un link</span>.
          </h2>
          <p className="text-gray-500 dark:text-white/55 text-sm md:text-base mb-8">
            Tarda menos en crearlo que en escribir este párrafo.
          </p>
          <Link
            href={ctaHref}
            className="marketing-button-primary text-sm py-4 px-8 group inline-flex"
          >
            {ctaLabel}
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
          </Link>
        </motion.section>

      </main>

      <footer className="relative z-10 py-8 border-t border-gray-200 dark:border-white/10 w-full text-center text-gray-500 dark:text-white/40 text-xs">
        AI-Link · Hecho en México · © {new Date().getFullYear()}
      </footer>

      <StickyMobileCTA href={ctaHref} label={ctaLabel} />
    </div>
  );
}
