import { useState, useEffect, useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import {
  ArrowUpRight, Play, Eye, Sparkles, Zap, Package, ChevronRight,
} from "lucide-react";

/* ─────────────────────────────────────────────
   GLOBAL CSS  (injected once via <style>)
───────────────────────────────────────────── */
const GLOBAL_CSS = `
@import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@1&family=Barlow:wght@300;400;500;600&display=swap');

*, *::before, *::after { box-sizing: border-box; border-color: transparent; }
html { scroll-behavior: smooth; }
body {
  margin: 0; padding: 0;
  background: #000; color: #fff;
  font-family: 'Barlow', sans-serif; font-weight: 300;
  overflow-x: hidden;
}

/* ── Liquid glass – subtle ── */
.liquid-glass {
  background: rgba(255,255,255,0.04);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  box-shadow: inset 0 1px 1px rgba(255,255,255,0.10);
  position: relative; overflow: hidden;
}
.liquid-glass::before {
  content:''; position:absolute; inset:0; border-radius:inherit; padding:1.4px;
  background: linear-gradient(180deg,
    rgba(255,255,255,0.45) 0%,  rgba(255,255,255,0.15) 20%,
    rgba(255,255,255,0.00) 40%, rgba(255,255,255,0.00) 60%,
    rgba(255,255,255,0.15) 80%, rgba(255,255,255,0.45) 100%);
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor; mask-composite: exclude; pointer-events: none;
}

/* ── Liquid glass – strong ── */
.liquid-glass-strong {
  background: rgba(255,255,255,0.04);
  backdrop-filter: blur(50px);
  -webkit-backdrop-filter: blur(50px);
  box-shadow: 4px 4px 4px rgba(0,0,0,0.05), inset 0 1px 1px rgba(255,255,255,0.15);
  position: relative; overflow: hidden;
}
.liquid-glass-strong::before {
  content:''; position:absolute; inset:0; border-radius:inherit; padding:1.4px;
  background: linear-gradient(180deg,
    rgba(255,255,255,0.50) 0%,  rgba(255,255,255,0.20) 20%,
    rgba(255,255,255,0.00) 40%, rgba(255,255,255,0.00) 60%,
    rgba(255,255,255,0.20) 80%, rgba(255,255,255,0.50) 100%);
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor; mask-composite: exclude; pointer-events: none;
}

/* ── Section badge ── */
.section-badge {
  display: inline-block;
  font-family: 'Barlow', sans-serif; font-size: 0.75rem; font-weight: 500;
  color: #fff; margin-bottom: 1rem;
  padding: 0.25rem 0.875rem; border-radius: 9999px;
  border: 1px solid rgba(255,255,255,0.2);
}

/* ── Film grain overlay ── */
.grain-overlay {
  position: fixed; inset: 0; pointer-events: none; z-index: 100; opacity: 0.025;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='256' height='256'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
  background-size: 128px 128px;
}
`;

/* ─────────────────────────────────────────────
   PARTICLE CANVAS  (hero floating dust)
───────────────────────────────────────────── */
function ParticleCanvas() {
  const ref = useRef(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    let raf;
    let particles = [];

    const init = () => {
      canvas.width  = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
      particles = Array.from({ length: 90 }, () => ({
        x:           Math.random() * canvas.width,
        y:           Math.random() * canvas.height,
        r:           Math.random() * 1.6 + 0.2,
        baseOpacity: Math.random() * 0.55 + 0.08,
        speed:       Math.random() * 0.35 + 0.08,
        drift:       (Math.random() - 0.5) * 0.25,
        phase:       Math.random() * Math.PI * 2,
      }));
    };

    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      particles.forEach(p => {
        p.y -= p.speed; p.x += p.drift; p.phase += 0.012;
        if (p.y < -6)             p.y = canvas.height + 6;
        if (p.x < -6)             p.x = canvas.width  + 6;
        if (p.x > canvas.width+6) p.x = -6;
        const op = p.baseOpacity * (0.65 + 0.35 * Math.sin(p.phase));
        const g = ctx.createRadialGradient(p.x,p.y,0, p.x,p.y, p.r*2.5);
        g.addColorStop(0, `rgba(255,255,255,${op})`);
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.beginPath(); ctx.fillStyle = g;
        ctx.arc(p.x, p.y, p.r*2.5, 0, Math.PI*2); ctx.fill();
      });
      raf = requestAnimationFrame(tick);
    };

    init(); tick();
    window.addEventListener("resize", init);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", init); };
  }, []);

  return (
    <canvas ref={ref}
      style={{ position:"absolute", inset:0, width:"100%", height:"100%",
               pointerEvents:"none", zIndex:2 }} />
  );
}

/* ─────────────────────────────────────────────
   PARTICLE TITLE  (canvas typography)
───────────────────────────────────────────── */
function ParticleTitle() {
  const ref    = useRef(null);
  const rafRef = useRef(null);
  const pRef   = useRef([]);
  const curRef = useRef({ x: -9999, y: -9999 });

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    const REPEL_RADIUS = 90, REPEL_STRENGTH = 7, SPRING = 0.055, FRICTION = 0.82;

    const run = async () => {
      await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
      try { await document.fonts.load("italic 80px 'Instrument Serif'"); } catch (_) {}

      const W = canvas.offsetWidth || 800;
      const H = 230;
      canvas.width  = W;
      canvas.height = H;

      const fontSize = Math.min(W * 0.086, 90);
      const leading  = fontSize * 1.08;

      /* render text to off-screen canvas */
      const off  = document.createElement("canvas");
      off.width  = W; off.height = H;
      const octx = off.getContext("2d");
      octx.fillStyle = "white";
      octx.font = `italic ${fontSize}px 'Instrument Serif'`;
      octx.textAlign    = "center";
      octx.textBaseline = "middle";
      octx.fillText("The Website Your Brand", W/2, H/2 - leading*0.5);
      octx.fillText("Deserves",               W/2, H/2 + leading*0.5);

      /* sample pixels → target list */
      const { data } = octx.getImageData(0, 0, W, H);
      const targets = [];
      for (let y = 0; y < H; y += 3)
        for (let x = 0; x < W; x += 3)
          if (data[(y*W+x)*4+3] > 100) targets.push({ x, y });

      pRef.current = targets.map(t => ({
        x:  Math.random() * W,
        y:  Math.random() < 0.5 ? -(20 + Math.random()*50) : H + 20 + Math.random()*50,
        tx: t.x, ty: t.y,
        vx: 0, vy: 0,
        r:  Math.random() * 0.85 + 0.45,
        opacity: 0,
        phase: Math.random() * Math.PI * 2,
        settled: false, breathX: 0, breathY: 0,
      }));

      const animate = () => {
        ctx.clearRect(0, 0, W, H);
        const { x: mx, y: my } = curRef.current;

        pRef.current.forEach(p => {
          const cdx = p.x - mx, cdy = p.y - my;
          const dist = Math.sqrt(cdx*cdx + cdy*cdy);
          if (dist < REPEL_RADIUS && dist > 0) {
            const f = (REPEL_RADIUS - dist) / REPEL_RADIUS;
            p.vx += (cdx/dist) * f * REPEL_STRENGTH;
            p.vy += (cdy/dist) * f * REPEL_STRENGTH;
          }
          const tx2 = p.tx + (p.settled ? p.breathX : 0);
          const ty2 = p.ty + (p.settled ? p.breathY : 0);
          p.vx = (p.vx + (tx2 - p.x) * SPRING) * FRICTION;
          p.vy = (p.vy + (ty2 - p.y) * SPRING) * FRICTION;
          p.x += p.vx; p.y += p.vy;

          if (!p.settled && Math.hypot(p.x-p.tx, p.y-p.ty) < 2) p.settled = true;
          if (p.settled) {
            p.phase += 0.015;
            p.breathX = Math.sin(p.phase * 0.7) * 0.4;
            p.breathY = Math.cos(p.phase * 0.9) * 0.4;
          }
          if (p.opacity < 1) p.opacity = Math.min(1, p.opacity + 0.022);

          const nf = dist < REPEL_RADIUS ? (1 - dist/REPEL_RADIUS) : 0;
          if (nf > 0) {
            const gg = ctx.createRadialGradient(p.x,p.y,0, p.x,p.y, p.r*4);
            gg.addColorStop(0, `rgba(255,255,255,${nf*0.6*p.opacity})`);
            gg.addColorStop(1, "rgba(255,255,255,0)");
            ctx.beginPath(); ctx.fillStyle = gg;
            ctx.arc(p.x, p.y, p.r*4, 0, Math.PI*2); ctx.fill();
          }

          ctx.beginPath();
          ctx.fillStyle = `rgba(255,255,255,${p.opacity})`;
          ctx.arc(p.x, p.y, p.r, 0, Math.PI*2); ctx.fill();
        });

        rafRef.current = requestAnimationFrame(animate);
      };
      animate();
    };

    run();

    const onMove  = e => { const r = canvas.getBoundingClientRect();
                           curRef.current = { x: e.clientX-r.left, y: e.clientY-r.top }; };
    const onLeave = () => { curRef.current = { x:-9999, y:-9999 }; };
    canvas.addEventListener("mousemove",  onMove);
    canvas.addEventListener("mouseleave", onLeave);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      canvas.removeEventListener("mousemove",  onMove);
      canvas.removeEventListener("mouseleave", onLeave);
    };
  }, []);

  return (
    <canvas ref={ref}
      style={{ width:"100%", height:"230px", cursor:"none",
               background:"transparent", display:"block" }} />
  );
}

/* ─────────────────────────────────────────────
   NAVBAR
───────────────────────────────────────────── */
function NavLink({ href, children }) {
  const [hov, set] = useState(false);
  return (
    <a href={href}
       onMouseEnter={() => set(true)} onMouseLeave={() => set(false)}
       style={{
         fontSize:"0.875rem", fontWeight:400, textDecoration:"none",
         color: hov ? "#fff" : "rgba(255,255,255,0.75)",
         transition:"color 0.2s", fontFamily:"'Barlow',sans-serif",
       }}>
      {children}
    </a>
  );
}

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 30);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);

  return (
    <div style={{
      position:"fixed", top:"1rem",
      left:"50%", transform:"translateX(-50%)",
      width:"calc(100% - 2rem)", maxWidth:"56rem", zIndex:50,
    }}>
      <motion.div
        className="liquid-glass"
        initial={{ y:-18, opacity:0 }}
        animate={{ y:0,   opacity:1 }}
        transition={{ duration:1.1, ease:[0.16,1,0.3,1] }}
        style={{
          borderRadius:"9999px", padding:"0 1.25rem", height:"3.5rem",
          display:"flex", alignItems:"center",
          boxShadow: scrolled
            ? "0 8px 40px rgba(0,0,0,0.7), inset 0 1px 1px rgba(255,255,255,0.10)"
            : "inset 0 1px 1px rgba(255,255,255,0.10)",
          transition:"box-shadow 0.4s ease",
        }}>
        {/* Logo */}
        <div style={{ flex:1 }}>
          <span style={{ fontFamily:"'Instrument Serif',serif", fontStyle:"italic",
                         color:"#fff", fontSize:"1.25rem", letterSpacing:"-0.025em" }}>
            Orion
          </span>
        </div>
        {/* Links */}
        <div style={{ display:"flex", alignItems:"center", gap:"1.75rem", flexShrink:0 }}>
          {["Services","Work","Process","Pricing"].map(l =>
            <NavLink key={l} href={`#${l.toLowerCase()}`}>{l}</NavLink>)}
        </div>
        {/* CTA */}
        <div style={{ flex:1, display:"flex", justifyContent:"flex-end" }}>
          <button style={{
            background:"#fff", color:"#000", borderRadius:"9999px",
            padding:"0.375rem 1.25rem", fontSize:"0.875rem", fontWeight:500,
            border:"none", cursor:"pointer",
            display:"flex", alignItems:"center", gap:"0.25rem",
            fontFamily:"'Barlow',sans-serif",
          }}>
            Get Started <ArrowUpRight size={14} />
          </button>
        </div>
      </motion.div>
    </div>
  );
}

/* ─────────────────────────────────────────────
   HERO SECTION
───────────────────────────────────────────── */
function HeroSection() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset:["start start","end start"] });
  const yPx = useTransform(scrollYProgress, [0,0.6], [0,  45]);
  const op  = useTransform(scrollYProgress, [0,0.6], [1,   0]);

  return (
    <section ref={ref} style={{
      height:"100vh", minHeight:"600px",
      background:"#000", overflow:"hidden", position:"relative",
    }}>
      {/* Cloudinary video — full bleed */}
      <iframe
        src="https://player.cloudinary.com/embed/?cloud_name=dgqsqiucd&public_id=Untitled_design_ydxlbl&autoplay=true&loop=true&muted=true&controls=false&showLogo=false&showJumpControls=false&hideContextMenu=true"
        allow="autoplay" title="hero-bg"
        style={{
          position:"absolute", top:0, left:0,
          width:"100%", height:"56.25vw",
          border:"none", pointerEvents:"none", zIndex:0,
        }}
      />
      <div style={{ position:"absolute", inset:0, zIndex:1, background:"rgba(0,0,0,0.05)" }} />
      <ParticleCanvas />

      {/* Parallax content */}
      <motion.div style={{ y:yPx, opacity:op, position:"relative", zIndex:10 }}>
        <div style={{
          paddingTop:"110px",
          display:"flex", flexDirection:"column",
          alignItems:"center", textAlign:"center",
          padding:"110px 1.5rem 0",
        }}>
          {/* Badge */}
          <motion.div className="liquid-glass"
            initial={{ y:20, opacity:0 }} animate={{ y:0, opacity:1 }}
            transition={{ delay:0.1, duration:0.8, ease:[0.16,1,0.3,1] }}
            style={{
              display:"inline-flex", alignItems:"center", gap:"0.5rem",
              borderRadius:"9999px", padding:"0.5rem 1rem", marginBottom:"2rem",
            }}>
            <span style={{
              background:"#fff", color:"#000", fontSize:"0.75rem",
              fontWeight:600, padding:"0.125rem 0.5rem",
              borderRadius:"9999px", fontFamily:"'Barlow',sans-serif",
            }}>New</span>
            <span style={{
              color:"rgba(255,255,255,0.75)", fontSize:"0.82rem",
              fontFamily:"'Barlow',sans-serif", fontWeight:400,
            }}>
              Introducing AI-powered web design.
            </span>
          </motion.div>

          {/* Particle title */}
          <div style={{ width:"100%", maxWidth:"960px", margin:"0 auto" }}>
            <ParticleTitle />
          </div>

          {/* Subtext */}
          <motion.p
            initial={{ opacity:0, filter:"blur(8px)" }}
            animate={{ opacity:1, filter:"blur(0px)" }}
            transition={{ delay:0.8, duration:1, ease:"easeOut" }}
            style={{
              fontFamily:"'Barlow',sans-serif", fontWeight:300,
              fontSize:"1rem", color:"rgba(255,255,255,0.65)",
              maxWidth:"480px", lineHeight:1.7, margin:"0 auto 2rem",
            }}>
            Stunning design. Blazing performance. Built by AI, refined by experts.
            This is web design, wildly reimagined.
          </motion.p>

          {/* CTAs */}
          <motion.div
            initial={{ y:20, opacity:0 }} animate={{ y:0, opacity:1 }}
            transition={{ delay:1.1, duration:0.8, ease:[0.16,1,0.3,1] }}
            style={{
              display:"flex", alignItems:"center", gap:"1rem",
              flexWrap:"wrap", justifyContent:"center",
            }}>
            <button className="liquid-glass-strong" style={{
              borderRadius:"9999px", padding:"0.75rem 1.75rem",
              color:"#fff", border:"none", cursor:"pointer",
              display:"flex", alignItems:"center", gap:"0.375rem",
              fontFamily:"'Barlow',sans-serif", fontSize:"0.9375rem", fontWeight:400,
            }}>
              Get Started <ArrowUpRight size={16} />
            </button>
            <button style={{
              background:"transparent", border:"none", borderRadius:"9999px",
              padding:"0.75rem 1.25rem", color:"rgba(255,255,255,0.6)",
              cursor:"pointer", display:"flex", alignItems:"center", gap:"0.375rem",
              fontFamily:"'Barlow',sans-serif", fontSize:"0.9375rem", fontWeight:300,
            }}>
              Watch the Film <Play size={14} />
            </button>
          </motion.div>
        </div>
      </motion.div>

      {/* Bottom fade */}
      <div style={{
        position:"absolute", zIndex:5, left:0, right:0,
        top:"calc(56.25vw - 280px)", height:"280px",
        background:"linear-gradient(to bottom,transparent 0%,rgba(0,0,0,0.5) 45%,rgba(0,0,0,0.9) 80%,#000 100%)",
      }} />
    </section>
  );
}

/* ─────────────────────────────────────────────
   INTRO SECTION
───────────────────────────────────────────── */
function IntroSection() {
  const vp   = { once:true, margin:"-100px" };
  const ease = [0.16,1,0.3,1];

  return (
    <section style={{
      background:"#000", padding:"7rem 1.5rem 9rem",
      textAlign:"center", overflow:"hidden", position:"relative",
    }}>
      <video autoPlay loop muted playsInline style={{
        position:"absolute", top:"50%", left:"50%",
        width:"70%", height:"70%", objectFit:"contain",
        transform:"translate(-50%,-50%)", zIndex:0,
        maskImage:"radial-gradient(ellipse 80% 80% at 50% 50%,#000 20%,transparent 75%)",
        WebkitMaskImage:"radial-gradient(ellipse 80% 80% at 50% 50%,#000 20%,transparent 75%)",
      }}>
        <source src="https://res.cloudinary.com/dgqsqiucd/video/upload/v1773990554/14967453_1920_1080_30fps_nrgzdo.mp4" type="video/mp4" />
      </video>

      <div style={{ maxWidth:"48rem", margin:"0 auto", position:"relative", zIndex:2 }}>
        <motion.div initial={{y:30,opacity:0}} whileInView={{y:0,opacity:1}}
          viewport={vp} transition={{duration:0.8,ease}}>
          <span className="section-badge">Trusted by modern brands</span>
        </motion.div>

        <motion.h2 initial={{y:30,opacity:0}} whileInView={{y:0,opacity:1}}
          viewport={vp} transition={{duration:0.8,delay:0.1,ease}}
          style={{
            fontFamily:"'Instrument Serif',serif", fontStyle:"italic",
            letterSpacing:"-0.04em", lineHeight:0.92,
            fontSize:"clamp(2.5rem,6vw,4.5rem)", margin:"0 0 1.5rem",
          }}>
          Design that feels like<br />a world, not a template.
        </motion.h2>

        <motion.p initial={{y:30,opacity:0}} whileInView={{y:0,opacity:1}}
          viewport={vp} transition={{duration:0.8,delay:0.2,ease}}
          style={{
            fontFamily:"'Barlow',sans-serif", fontWeight:300,
            color:"rgba(255,255,255,0.72)", fontSize:"1.05rem",
            lineHeight:1.7, marginBottom:"3rem",
          }}>
          We build web experiences that transcend the ordinary —<br />
          immersive, cinematic, and unmistakably yours.
        </motion.p>

        <motion.div initial={{y:30,opacity:0}} whileInView={{y:0,opacity:1}}
          viewport={vp} transition={{duration:0.8,delay:0.3,ease}}
          style={{ display:"flex", justifyContent:"center", flexWrap:"wrap",
                   gap:"2rem", alignItems:"center" }}>
          {["Luminary","Celestia","Vaulted","Prism","Aura","Nocturne"].map(p => (
            <span key={p} style={{
              fontFamily:"'Barlow',sans-serif", fontWeight:300,
              fontSize:"0.875rem", letterSpacing:"0.15em",
              textTransform:"uppercase", color:"rgba(255,255,255,0.42)",
            }}>{p}</span>
          ))}
        </motion.div>
      </div>

      <div style={{
        position:"absolute", bottom:0, left:0, right:0, zIndex:3, height:"300px",
        background:"linear-gradient(to bottom,transparent,#000)",
      }} />
    </section>
  );
}

/* ─────────────────────────────────────────────
   HOW IT WORKS
───────────────────────────────────────────── */
function HowItWorksSection() {
  const vp   = { once:true, margin:"-100px" };
  const ease = [0.16,1,0.3,1];

  return (
    <section style={{ background:"#000" }}>
      <div style={{ position:"relative", overflow:"hidden", padding:"10rem 1.5rem 14rem" }}>
        <iframe
          src="https://player.cloudinary.com/embed/?cloud_name=dgqsqiucd&public_id=Untitled_design_2_elcyul&autoplay=true&loop=true&muted=true&controls=false&showLogo=false&showJumpControls=false&hideContextMenu=true"
          allow="autoplay" title="hiw-bg"
          style={{
            position:"absolute", top:"-12%", left:0,
            width:"100%", height:"124%",
            border:"none", pointerEvents:"none", zIndex:0,
          }}
        />
        <div style={{
          position:"absolute", inset:0, zIndex:1,
          background:"linear-gradient(to bottom,#000 0%,transparent 45%,transparent 55%,#000 100%)",
        }} />
        <div style={{
          maxWidth:"64rem", margin:"0 auto", textAlign:"center",
          position:"relative", zIndex:2,
        }}>
          <motion.div initial={{y:30,opacity:0}} whileInView={{y:0,opacity:1}}
            viewport={vp} transition={{duration:0.8,ease}}>
            <span className="section-badge">How It Works</span>
          </motion.div>
          <motion.h2 initial={{y:30,opacity:0}} whileInView={{y:0,opacity:1}}
            viewport={vp} transition={{duration:0.8,delay:0.1,ease}}
            style={{
              fontFamily:"'Instrument Serif',serif", fontStyle:"italic",
              letterSpacing:"-0.04em", lineHeight:0.92,
              fontSize:"clamp(2.5rem,6vw,4.5rem)", margin:"0 0 1.5rem",
            }}>
            You imagine it.<br />We shape it.
          </motion.h2>
          <motion.p initial={{y:30,opacity:0}} whileInView={{y:0,opacity:1}}
            viewport={vp} transition={{duration:0.8,delay:0.2,ease}}
            style={{
              fontFamily:"'Barlow',sans-serif", fontWeight:300,
              color:"rgba(255,255,255,0.70)", fontSize:"1.05rem",
              lineHeight:1.7, maxWidth:"36rem", margin:"0 auto",
            }}>
            From concept to launch, our AI-guided process turns direction into a site
            that feels polished, cinematic, and alive.
          </motion.p>
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────
   FEATURES
───────────────────────────────────────────── */
const CARDS = [
  { Icon:Eye,      num:"01", title:"Cinematic Visual Systems",
    desc:"Immersive layouts, motion, and atmosphere that feel authored, not assembled. Every pixel placed with intent." },
  { Icon:Sparkles, num:"02", title:"AI-Led Creative Direction",
    desc:"We turn prompts, references, and brand signals into cohesive visual experiences that feel unmistakably yours." },
  { Icon:Zap,      num:"03", title:"Fast Iteration",
    desc:"Explore ambitious directions quickly without losing polish. Rapid cycles, high fidelity, always." },
  { Icon:Package,  num:"04", title:"Production-Ready Output",
    desc:"Refined front-end builds designed for responsiveness, clarity, and launch. No handoff headaches." },
];

function FeatureCard({ item, i }) {
  const [hov, set] = useState(false);
  const { Icon } = item;
  return (
    <motion.div
      initial={{ y:40, opacity:0 }}
      whileInView={{ y:0, opacity:1 }}
      viewport={{ once:true, margin:"-80px" }}
      transition={{ duration:0.7, delay:i*0.1, ease:[0.16,1,0.3,1] }}
      whileHover={{ y:-6 }}
      onMouseEnter={() => set(true)}
      onMouseLeave={() => set(false)}
      style={{
        borderRadius:"1.5rem", padding:"1.75rem",
        position:"relative", overflow:"hidden", cursor:"default",
        background:"linear-gradient(145deg,rgba(255,255,255,0.06),rgba(255,255,255,0.02))",
        backdropFilter:"blur(40px)",
        border:"1px solid rgba(255,255,255,0.09)",
        boxShadow:"0 1px 0 rgba(255,255,255,0.08) inset, 0 20px 60px rgba(0,0,0,0.5)",
      }}>
      <div style={{
        position:"absolute", top:0, left:"1.5rem", right:"1.5rem", height:"1px",
        background:"linear-gradient(to right,transparent,rgba(255,255,255,0.18),transparent)",
      }} />
      <div style={{
        position:"absolute", inset:0, pointerEvents:"none",
        opacity: hov ? 1 : 0, transition:"opacity 0.7s",
        background:"radial-gradient(circle at top left,rgba(255,255,255,0.06),transparent 70%)",
      }} />
      <span style={{
        position:"absolute", top:"1.5rem", right:"1.75rem",
        fontFamily:"'Barlow',sans-serif", fontWeight:300,
        color:"rgba(255,255,255,0.20)", fontSize:"0.75rem", letterSpacing:"0.05em",
      }}>{item.num}</span>
      <div style={{
        width:"2.75rem", height:"2.75rem", borderRadius:"0.75rem", marginBottom:"1.25rem",
        background:"linear-gradient(135deg,rgba(255,255,255,0.09),rgba(255,255,255,0.03))",
        border:"1px solid rgba(255,255,255,0.12)",
        display:"flex", alignItems:"center", justifyContent:"center",
        color:"rgba(255,255,255,0.75)",
      }}>
        <Icon size={18} />
      </div>
      <h3 style={{
        fontFamily:"'Barlow',sans-serif", fontWeight:500,
        fontSize:"0.95rem", color:"#fff",
        marginBottom:"0.625rem", marginTop:0, letterSpacing:"-0.01em",
      }}>{item.title}</h3>
      <p style={{
        fontFamily:"'Barlow',sans-serif", fontWeight:300,
        fontSize:"0.85rem", color:"rgba(255,255,255,0.45)",
        lineHeight:1.65, margin:0,
      }}>{item.desc}</p>
    </motion.div>
  );
}

function FeaturesSection() {
  const vp   = { once:true, margin:"-100px" };
  const ease = [0.16,1,0.3,1];
  return (
    <section style={{
      background:"#000", padding:"7rem 1.5rem 9rem",
      overflow:"hidden", position:"relative",
    }}>
      <video autoPlay loop muted playsInline style={{
        position:"absolute", top:"50%", left:"50%",
        width:"60%", height:"60%", objectFit:"cover",
        transform:"translate(-50%,-50%)", zIndex:0,
        maskImage:"radial-gradient(ellipse 80% 80% at 50% 50%,#000 15%,transparent 72%)",
        WebkitMaskImage:"radial-gradient(ellipse 80% 80% at 50% 50%,#000 15%,transparent 72%)",
      }}>
        <source src="https://res.cloudinary.com/dgqsqiucd/video/upload/v1773990554/14967453_1920_1080_30fps_nrgzdo.mp4" type="video/mp4" />
      </video>
      <div style={{ maxWidth:"56rem", margin:"0 auto", position:"relative", zIndex:1 }}>
        <div style={{ textAlign:"center", marginBottom:"3.5rem" }}>
          <motion.div initial={{y:30,opacity:0}} whileInView={{y:0,opacity:1}}
            viewport={vp} transition={{duration:0.8,ease}}>
            <span className="section-badge">Capabilities</span>
          </motion.div>
          <motion.h2 initial={{y:30,opacity:0}} whileInView={{y:0,opacity:1}}
            viewport={vp} transition={{duration:0.8,delay:0.1,ease}}
            style={{
              fontFamily:"'Instrument Serif',serif", fontStyle:"italic",
              letterSpacing:"-0.04em", lineHeight:0.92,
              fontSize:"clamp(2.5rem,5vw,4rem)", margin:0,
            }}>
            Built with beauty<br />and performance in balance.
          </motion.h2>
        </div>
        <div style={{
          display:"grid",
          gridTemplateColumns:"repeat(auto-fit,minmax(280px,1fr))",
          gap:"1.25rem", maxWidth:"48rem", margin:"0 auto",
        }}>
          {CARDS.map((c,i) => <FeatureCard key={i} item={c} i={i} />)}
        </div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────
   CTA SECTION
───────────────────────────────────────────── */
function CTASection() {
  const vp   = { once:true, margin:"-100px" };
  const ease = [0.16,1,0.3,1];
  return (
    <section style={{ background:"#000", padding:"7rem 1.5rem 10rem" }}>
      <div style={{ maxWidth:"48rem", margin:"0 auto", textAlign:"center" }}>
        <motion.div initial={{y:30,opacity:0}} whileInView={{y:0,opacity:1}}
          viewport={vp} transition={{duration:0.8,ease}}>
          <span className="section-badge">Begin</span>
        </motion.div>
        <motion.h2 initial={{y:30,opacity:0}} whileInView={{y:0,opacity:1}}
          viewport={vp} transition={{duration:0.8,delay:0.1,ease}}
          style={{
            fontFamily:"'Instrument Serif',serif", fontStyle:"italic",
            letterSpacing:"-0.04em", lineHeight:0.9,
            fontSize:"clamp(2.5rem,6vw,4.5rem)", margin:"0 0 1.5rem",
          }}>
          Your next website<br />starts here.
        </motion.h2>
        <motion.p initial={{y:30,opacity:0}} whileInView={{y:0,opacity:1}}
          viewport={vp} transition={{duration:0.8,delay:0.2,ease}}
          style={{
            fontFamily:"'Barlow',sans-serif", fontWeight:300,
            color:"rgba(255,255,255,0.70)", fontSize:"1.05rem",
            maxWidth:"28rem", margin:"0 auto 2.5rem", lineHeight:1.7,
          }}>
          Book a free strategy call and explore what AI-powered design can become.
        </motion.p>
        <motion.div initial={{y:30,opacity:0}} whileInView={{y:0,opacity:1}}
          viewport={vp} transition={{duration:0.8,delay:0.3,ease}}
          style={{ display:"flex", justifyContent:"center", gap:"1rem", flexWrap:"wrap" }}>
          <button className="liquid-glass-strong" style={{
            borderRadius:"9999px", padding:"0.875rem 2rem",
            color:"#fff", border:"none", cursor:"pointer",
            display:"flex", alignItems:"center", gap:"0.375rem",
            fontFamily:"'Barlow',sans-serif", fontSize:"0.9375rem", fontWeight:400,
          }}>
            Book a Call <ArrowUpRight size={16} />
          </button>
          <button className="liquid-glass" style={{
            borderRadius:"9999px", padding:"0.875rem 2rem",
            color:"rgba(255,255,255,0.80)", border:"none", cursor:"pointer",
            display:"flex", alignItems:"center", gap:"0.375rem",
            fontFamily:"'Barlow',sans-serif", fontSize:"0.9375rem", fontWeight:300,
          }}>
            View Pricing <ChevronRight size={16} />
          </button>
        </motion.div>
      </div>
    </section>
  );
}

/* ─────────────────────────────────────────────
   FOOTER
───────────────────────────────────────────── */
function FooterLink({ children }) {
  const [hov, set] = useState(false);
  return (
    <a href="#"
       onMouseEnter={() => set(true)} onMouseLeave={() => set(false)}
       style={{
         fontFamily:"'Barlow',sans-serif", fontWeight:300, fontSize:"0.75rem",
         color: hov ? "rgba(255,255,255,0.70)" : "rgba(255,255,255,0.38)",
         textDecoration:"none", transition:"color 0.2s",
       }}>
      {children}
    </a>
  );
}

function Footer() {
  return (
    <footer style={{ background:"#000", padding:"0 1.5rem 2.5rem" }}>
      <div style={{ maxWidth:"64rem", margin:"0 auto" }}>
        <div style={{
          height:"1px", width:"100%", marginBottom:"2rem",
          background:"rgba(255,255,255,0.12)",
        }} />
        <div style={{
          display:"flex", flexWrap:"wrap",
          alignItems:"center", justifyContent:"space-between", gap:"1rem",
        }}>
          <span style={{
            fontFamily:"'Barlow',sans-serif", fontWeight:300,
            color:"rgba(255,255,255,0.38)", fontSize:"0.75rem",
          }}>
            © 2026 Orion Design. All rights reserved.
          </span>
          <div style={{ display:"flex", alignItems:"center", gap:"1.5rem" }}>
            {["Privacy","Terms","Contact"].map(l => <FooterLink key={l}>{l}</FooterLink>)}
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ─────────────────────────────────────────────
   APP ROOT
───────────────────────────────────────────── */
export default function App() {
  return (
    <>
      <style>{GLOBAL_CSS}</style>
      <div className="grain-overlay" />
      <Navbar />
      <HeroSection />
      <IntroSection />
      <HowItWorksSection />
      <FeaturesSection />
      <CTASection />
      <Footer />
    </>
  );
}
