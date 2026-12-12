import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Menu,
  X,
  Download,
  Mail,
  Phone,
  CheckCircle2,
  Terminal,
  Activity,
  ShieldCheck,
  Database,
  Layers,
  Printer,
  Copy,
  Check
} from 'lucide-react';

// lucide-react v1 dropped brand icons, so the LinkedIn glyph is inlined.
const Linkedin = ({ className = '' }) => (
  <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z" />
  </svg>
);

/**
 * ScrollReveal Component
 * Lightweight IntersectionObserver wrapper for smooth, editorial fade-up animations
 * without external animation library dependencies.
 */
const ScrollReveal = ({ children, delay = 0, className = '' }) => {
  const [isVisible, setIsVisible] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    if (ref.current) observer.observe(ref.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      style={{
        transitionDelay: `${delay}ms`,
        transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className={`transition-all duration-1000 ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'
      } ${className}`}
    >
      {children}
    </div>
  );
};
const PORTRAIT_SRC = '/Sana-image.jpeg';

/**
 * CutoutPortrait Component
 * Uses an offscreen HTML5 Canvas flood-fill from the image borders to remove
 * the solid off-white studio background with smooth edge feathering, turning
 * the uploaded headshot into a transparent cut-out for the Hero overlap effect.
 * Gracefully falls back to a dark-vignetted studio portrait if canvas pixel access is restricted.
 */
const CutoutPortrait = ({ src = PORTRAIT_SRC, alt = 'Sana P — Senior Software Test Engineer', className = '' }) => {
  const [cutoutUrl, setCutoutUrl] = useState(null);
  const [fallbackMode, setFallbackMode] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';

    img.onload = () => {
      try {
        const maxDim = 900;
        const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
        const width = Math.round(img.naturalWidth * scale);
        const height = Math.round(img.naturalHeight * scale);

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) throw new Error('Canvas 2D context unavailable');

        ctx.drawImage(img, 0, 0, width, height);
        const imageData = ctx.getImageData(0, 0, width, height);
        const data = imageData.data;

        const visited = new Uint8Array(width * height);
        const isBg = new Uint8Array(width * height);
        const queue = new Int32Array(width * height);
        let head = 0;
        let tail = 0;

        // Target near-white / light-gray studio backdrop pixels
        const isLightNeutral = (idx) => {
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          return r > 205 && g > 205 && b > 205 && max - min < 32;
        };

        const enqueue = (x, y) => {
          const pos = y * width + x;
          if (!visited[pos] && isLightNeutral(pos * 4)) {
            visited[pos] = 1;
            isBg[pos] = 1;
            queue[tail++] = pos;
          }
        };

        // Seed flood-fill from all four outer borders
        for (let x = 0; x < width; x++) {
          enqueue(x, 0);
          enqueue(x, height - 1);
        }
        for (let y = 0; y < height; y++) {
          enqueue(0, y);
          enqueue(width - 1, y);
        }

        // BFS flood-fill to isolate only the outer backdrop (keeps eyes/face untouched)
        while (head < tail) {
          const pos = queue[head++];
          const x = pos % width;
          const y = (pos - x) / width;

          if (x > 0) enqueue(x - 1, y);
          if (x < width - 1) enqueue(x + 1, y);
          if (y > 0) enqueue(x, y - 1);
          if (y < height - 1) enqueue(x, y + 1);
        }

        // Apply transparency to background pixels
        for (let i = 0; i < width * height; i++) {
          if (isBg[i]) {
            data[i * 4 + 3] = 0;
          }
        }

        // Smooth 1px edge feathering & dark-halo suppression along the cut-out boundary
        for (let y = 1; y < height - 1; y++) {
          for (let x = 1; x < width - 1; x++) {
            const pos = y * width + x;
            if (!isBg[pos]) {
              const bgNeighbors =
                isBg[pos - 1] +
                isBg[pos + 1] +
                isBg[pos - width] +
                isBg[pos + width];
              if (bgNeighbors > 0) {
                const idx = pos * 4;
                const lum = (data[idx] + data[idx + 1] + data[idx + 2]) / 3;
                if (lum > 155) {
                  data[idx + 3] = Math.round(data[idx + 3] * (1 - bgNeighbors * 0.22));
                } else {
                  data[idx + 3] = Math.round(data[idx + 3] * 0.88);
                }
              }
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const resultUrl = canvas.toDataURL('image/png');
        if (isMounted) {
          setCutoutUrl(resultUrl);
          setFallbackMode(false);
        }
      } catch {
        if (isMounted) setFallbackMode(true);
      }
    };

    img.onerror = () => {
      if (isMounted) setFallbackMode(true);
    };

    img.src = src;
    return () => {
      isMounted = false;
    };
  }, [src]);

  if (fallbackMode) {
    return (
      <div className={`relative rounded-3xl overflow-hidden border border-[#262626] shadow-2xl ${className}`}>
        <img src={src} alt={alt} className="w-full h-auto object-cover block" />
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(circle at 50% 42%, transparent 45%, rgba(13,13,13,0.85) 100%)',
          }}
        />
      </div>
    );
  }

  return (
    <div className={`relative ${className}`}>
      {/* Subtle emerald studio backlight behind the cut-out */}
      <div
        className="absolute inset-x-6 top-6 bottom-10 rounded-full blur-3xl opacity-20 pointer-events-none"
        style={{ background: 'radial-gradient(circle, #1FE888 0%, transparent 70%)' }}
      />
      <img
        src={cutoutUrl || src}
        alt={alt}
        className={`relative z-10 w-full h-auto object-contain transition-opacity duration-500 ${
          cutoutUrl ? 'opacity-100' : 'opacity-0'
        }`}
        style={{
          maskImage: 'linear-gradient(to bottom, black 78%, transparent 100%)',
          WebkitMaskImage: 'linear-gradient(to bottom, black 78%, transparent 100%)',
        }}
      />
    </div>
  );
};

/**
 * Technical Preview Cards for Testing Architecture Hover
 */
const ArchitecturePreviewCard = ({ index }) => {
  if (index === 0) {
    // Postman 200 OK API check
    return (
      <div className="w-72 rounded-xl border border-[#262626] bg-[#101012]/95 p-4 shadow-2xl backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-[#262626] pb-2 mb-3">
          <span className="font-mono text-[10px] text-[#1FE888] bg-[#1FE888]/10 px-2 py-0.5 rounded">POST /api/v2/crm/leads</span>
          <span className="font-mono text-[10px] text-[#1FE888]">200 OK · 84ms</span>
        </div>
        <div className="space-y-1.5 font-mono text-[11px] text-[#8E929B]">
          <div className="flex items-center gap-2 text-[#F1EFEA]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#1FE888]" />
            <span>Schema contract valid</span>
          </div>
          <div className="flex items-center gap-2 text-[#F1EFEA]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#1FE888]" />
            <span>MySQL row synced (id: 94821)</span>
          </div>
          <div className="flex items-center gap-2 text-[#F1EFEA]">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#1FE888]" />
            <span>104 / 104 endpoints passing</span>
          </div>
        </div>
      </div>
    );
  }
  if (index === 1) {
    // JMeter 10k user load curve SVG
    return (
      <div className="w-72 rounded-xl border border-[#262626] bg-[#101012]/95 p-4 shadow-2xl backdrop-blur-md">
        <div className="flex items-center justify-between mb-2">
          <span className="font-mono text-[10px] uppercase tracking-wider text-[#8E929B]">JMeter Load Profile</span>
          <span className="font-mono text-[10px] text-[#1FE888]">10,000 VUsers</span>
        </div>
        <svg viewBox="0 0 220 75" className="w-full h-16 overflow-visible">
          <defs>
            <linearGradient id="loadFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1FE888" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#1FE888" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d="M0 70 L35 55 L75 28 L130 18 L185 16 L220 20 L220 75 L0 75 Z" fill="url(#loadFill)" />
          <path d="M0 70 L35 55 L75 28 L130 18 L185 16 L220 20" fill="none" stroke="#1FE888" strokeWidth="2" />
          <circle cx="185" cy="16" r="3.5" fill="#1FE888" />
        </svg>
        <div className="flex justify-between font-mono text-[10px] text-[#8E929B] mt-1">
          <span>P95: 210ms</span>
          <span className="text-[#1FE888]">Err: 0.02%</span>
        </div>
      </div>
    );
  }
  if (index === 2) {
    // Azure DevOps Sprint Test Board
    return (
      <div className="w-72 rounded-xl border border-[#262626] bg-[#101012]/95 p-4 shadow-2xl backdrop-blur-md">
        <div className="flex items-center justify-between border-b border-[#262626] pb-2 mb-3">
          <span className="font-mono text-[10px] text-[#F1EFEA]">AZURE DEVOPS · SPRINT 14</span>
          <span className="font-mono text-[10px] text-[#1FE888]">STLC GATE</span>
        </div>
        <div className="grid grid-cols-3 gap-2 font-mono text-[10px]">
          <div className="rounded bg-[#1A1A1D] p-2 border border-[#262626]">
            <div className="text-[#8E929B]">IN QA</div>
            <div className="text-base text-[#F1EFEA] mt-1">12</div>
          </div>
          <div className="rounded bg-[#1A1A1D] p-2 border border-[#262626]">
            <div className="text-[#8E929B]">BUGS</div>
            <div className="text-base text-amber-400 mt-1">03</div>
          </div>
          <div className="rounded bg-[#1FE888]/10 p-2 border border-[#1FE888]/30">
            <div className="text-[#1FE888]">PASSED</div>
            <div className="text-base text-[#1FE888] mt-1">89</div>
          </div>
        </div>
      </div>
    );
  }
  // Cucumber Gherkin Given/When/Then
  return (
    <div className="w-72 rounded-xl border border-[#262626] bg-[#101012]/95 p-4 shadow-2xl backdrop-blur-md font-mono text-[11px] leading-relaxed">
      <div className="text-[10px] text-[#8E929B] mb-2">checkout_flow.feature</div>
      <div><span className="text-[#1FE888]">Scenario:</span> Verified order checkout</div>
      <div className="text-[#8E929B] pl-2"><span className="text-[#F1EFEA]">Given</span> user has active cart</div>
      <div className="text-[#8E929B] pl-2"><span className="text-[#F1EFEA]">When</span> payment API returns 200</div>
      <div className="text-[#8E929B] pl-2"><span className="text-[#F1EFEA]">Then</span> order persists in SSMS</div>
    </div>
  );
};

/**
 * Custom Dark-Mode UI Mockup Headers for Case Study Cards
 */
const CaseStudyMockup = ({ type }) => {
  if (type === 'retail') {
    return (
      <div className="w-full h-full bg-[#111214] p-6 flex flex-col justify-between relative overflow-hidden">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#1FE888]" />
            <span className="font-mono text-[10px] tracking-widest text-[#8E929B]">RAMS // INVENTORY SYNC</span>
          </div>
          <span className="font-mono text-[10px] text-[#1FE888] border border-[#1FE888]/30 bg-[#1FE888]/10 px-2 py-0.5 rounded">
            SSMS VERIFIED
          </span>
        </div>
        <div className="grid grid-cols-3 gap-3 my-4">
          {[
            { label: 'SKU BATCH', val: '4,820', delta: '+100%' },
            { label: 'VENDOR API', val: '200 OK', delta: '42ms' },
            { label: 'PIPELINE', val: 'AZURE', delta: 'PASS' },
          ].map((item, i) => (
            <div key={i} className="bg-[#18191C] border border-[#262626] rounded-lg p-3">
              <div className="font-mono text-[9px] text-[#8E929B]">{item.label}</div>
              <div className="font-mono text-sm text-[#F1EFEA] mt-1">{item.val}</div>
              <div className="font-mono text-[9px] text-[#1FE888] mt-0.5">{item.delta}</div>
            </div>
          ))}
        </div>
        <div className="h-1.5 w-full bg-[#1D1E22] rounded-full overflow-hidden">
          <div className="h-full w-11/12 bg-[#1FE888] rounded-full" />
        </div>
      </div>
    );
  }

  if (type === 'crm') {
    return (
      <div className="w-full h-full bg-[#111214] p-6 flex flex-col justify-between relative overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] tracking-widest text-[#8E929B]">ODIT CRM // API CONTRACT</span>
          <span className="font-mono text-[10px] text-[#1FE888]">100+ ENDPOINTS</span>
        </div>
        <div className="space-y-2.5 my-3">
          {[
            { path: 'POST /leads/assign', status: 'PASS', ms: '68ms' },
            { path: 'PUT /dispatch/technician', status: 'PASS', ms: '91ms' },
            { path: 'POST /payments/verify', status: 'PASS', ms: '112ms' },
          ].map((ep, i) => (
            <div key={i} className="flex items-center justify-between bg-[#18191C] border border-[#262626] rounded-md px-3 py-2 font-mono text-[11px]">
              <span className="text-[#F1EFEA] truncate">{ep.path}</span>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-[#8E929B] text-[10px]">{ep.ms}</span>
                <span className="text-[#1FE888] text-[10px]">{ep.status}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (type === 'edtech') {
    return (
      <div className="w-full h-full bg-[#111214] p-6 flex flex-col justify-between relative overflow-hidden">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] tracking-widest text-[#8E929B]">BROCAMP // MULTI-PORTAL QA</span>
          <span className="font-mono text-[10px] text-[#1FE888]">3 PORTALS</span>
        </div>
        <div className="flex items-center justify-between gap-2 my-5">
          {['EMPLOYEE', 'STUDENT', 'FINANCE'].map((node, i) => (
            <React.Fragment key={node}>
              <div className="flex-1 bg-[#18191C] border border-[#262626] rounded-lg p-3 text-center">
                <div className="w-2 h-2 rounded-full bg-[#1FE888] mx-auto mb-2" />
                <div className="font-mono text-[10px] text-[#F1EFEA]">{node}</div>
                <div className="font-mono text-[9px] text-[#8E929B] mt-0.5">SYNCED</div>
              </div>
              {i < 2 && <div className="w-4 h-px bg-[#1FE888]/50 shrink-0" />}
            </React.Fragment>
          ))}
        </div>
        <div className="font-mono text-[10px] text-[#8E929B] flex justify-between">
          <span>CONCURRENT LOAD: 10K USERS</span>
          <span className="text-[#1FE888]">ZERO DATA DRIFT</span>
        </div>
      </div>
    );
  }

  // Mobile & eCommerce
  return (
    <div className="w-full h-full bg-[#111214] p-6 flex flex-col justify-between relative overflow-hidden">
      <div className="flex items-center justify-between">
        <span className="font-mono text-[10px] tracking-widest text-[#8E929B]">iOS & ANDROID // LOAD & UI</span>
        <span className="font-mono text-[10px] text-[#1FE888]">50,000+ USERS</span>
      </div>
      <div className="flex items-end justify-between gap-4 my-3">
        <div className="w-28 bg-[#18191C] border border-[#262626] rounded-xl p-2.5 space-y-2">
          <div className="w-8 h-1 bg-[#262626] rounded mx-auto" />
          <div className="h-8 rounded bg-[#1FE888]/10 border border-[#1FE888]/30 flex items-center justify-center font-mono text-[9px] text-[#1FE888]">
            CHECKOUT OK
          </div>
          <div className="h-2 w-3/4 bg-[#262626] rounded" />
          <div className="h-2 w-1/2 bg-[#262626] rounded" />
        </div>
        <div className="flex-1 space-y-2 font-mono text-[10px]">
          <div className="flex justify-between text-[#8E929B]">
            <span>Android / iOS Parity</span>
            <span className="text-[#1FE888]">VERIFIED</span>
          </div>
          <div className="flex justify-between text-[#8E929B]">
            <span>JMeter Peak Stress</span>
            <span className="text-[#1FE888]">STABLE</span>
          </div>
          <div className="flex justify-between text-[#8E929B]">
            <span>UAE Booking Flows</span>
            <span className="text-[#1FE888]">PASSED</span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [resumeModalOpen, setResumeModalOpen] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Custom Cursor & Hover States
  const [isTouchDevice, setIsTouchDevice] = useState(true);
  const [cursorLabel, setCursorLabel] = useState('');
  const [hoveredArchIndex, setHoveredArchIndex] = useState(null);
  const cursorRef = useRef(null);
  const previewRef = useRef(null);
  const mousePos = useRef({ x: -100, y: -100 });
  const currentPos = useRef({ x: -100, y: -100 });

  // Detect touch vs pointer device & initialize spring cursor loop
  useEffect(() => {
    const isTouch = window.matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;
    setIsTouchDevice(isTouch);
    if (isTouch) return;

    const handleMouseMove = (e) => {
      mousePos.current = { x: e.clientX, y: e.clientY };
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });

    let animId;
    const animateCursor = () => {
      // Smooth spring-like interpolation
      currentPos.current.x += (mousePos.current.x - currentPos.current.x) * 0.18;
      currentPos.current.y += (mousePos.current.y - currentPos.current.y) * 0.18;

      if (cursorRef.current) {
        cursorRef.current.style.transform = `translate3d(${currentPos.current.x}px, ${currentPos.current.y}px, 0) translate(-50%, -50%)`;
      }
      if (previewRef.current) {
        previewRef.current.style.transform = `translate3d(${currentPos.current.x + 28}px, ${currentPos.current.y - 60}px, 0)`;
      }
      animId = requestAnimationFrame(animateCursor);
    };
    animId = requestAnimationFrame(animateCursor);

    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      cancelAnimationFrame(animId);
    };
  }, []);

  // Navbar scroll blur detection
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleCopyEmail = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText('sanasaidhali.mkd@gmail.com');
      setCopiedEmail(true);
      setTimeout(() => setCopiedEmail(false), 2000);
    }
  };

  const stackItems = [
    'Selenium WebDriver',
    'Cucumber BDD',
    'JMeter',
    'Postman',
    'Azure DevOps',
    'Java',
    'Python',
    'TestNG',
    'JUnit',
    'Jenkins',
    'MySQL',
    'SSMS',
    'PostgreSQL',
    'MongoDB',
    'Jira',
    'GitHub',
    'LambdaTest',
  ];

  const capabilities = [
    {
      index: '01',
      title: 'End-to-End & API QA',
      desc: 'Full-lifecycle manual, exploratory, and API validation across web, Android, and iOS platforms. Validating 100+ REST endpoints and backend SQL/NoSQL data integrity before release.',
      linkText: 'See architecture',
      href: '#architecture',
    },
    {
      index: '02',
      title: 'Performance & Load',
      desc: 'Designing JMeter load and stress scenarios simulating 1,000 to 10,000 concurrent users to expose bottlenecks and verify stability under peak production traffic.',
      linkText: 'View case studies',
      href: '#work',
    },
    {
      index: '03',
      title: 'QA Leadership & BDD',
      desc: 'Leading QA teams of 6–10 across concurrent Agile sprints, embedding STLC into Azure DevOps pipelines, and building readable Selenium/Java/Cucumber BDD test suites.',
      linkText: 'View experience',
      href: '#experience',
    },
  ];

  const architectures = [
    {
      title: 'API & Backend Data Validation',
      desc: 'End-to-end contract verification across 100+ CRM and retail endpoints, backed by direct MySQL and SSMS database checks.',
      tag: 'Postman · SQL',
    },
    {
      title: 'High-Concurrency Load Simulation',
      desc: 'Stress-testing critical checkout and user workflows for 1,000–10,000 concurrent users to prevent peak-traffic outages.',
      tag: 'JMeter',
    },
    {
      title: 'Agile STLC & Defect Governance',
      desc: 'Embedding test planning, requirement reviews, and Git/Azure DevOps defect tracking directly into every sprint.',
      tag: 'Azure DevOps · Jira',
    },
    {
      title: 'BDD Test Automation Suites',
      desc: 'Data-driven web automation structured with Gherkin feature files, Selenium WebDriver (Java), TestNG, and JUnit.',
      tag: 'Selenium · Cucumber',
    },
  ];

  const caseStudies = [
    {
      title: 'Malabar Gold — RAMS & MPN',
      domain: 'Enterprise Retail',
      outcome: 'Validated enterprise jewelry replenishment and vendor network workflows, APIs, and SSMS/MySQL data pipelines in Azure DevOps.',
      type: 'retail',
    },
    {
      title: 'Odit CRM & Oditbitz',
      domain: 'CRM & Field Service',
      outcome: 'Led QA across lead-to-closure CRM workflows, real-time technician dispatch, payment tracking, and 100+ API endpoints.',
      type: 'crm',
    },
    {
      title: 'BroCamp Ecosystem',
      domain: 'EdTech Multi-Portal',
      outcome: 'Directed end-to-end QA across interconnected Employee, Student, and Finance admission portals under high concurrent load.',
      type: 'edtech',
    },
    {
      title: 'Belly, Food-Door & AlRamool',
      domain: 'Mobile & eCommerce',
      outcome: 'Executed cross-platform Android/iOS functional, UI, and JMeter load testing for food delivery apps serving 50,000+ customers and UAE eCommerce booking flows.',
      type: 'mobile',
    },
  ];

  const ledger = [
    { role: 'Senior Software Test Engineer & Faculty', org: 'Oxdo Technologies, Malappuram', years: '2026–Present' },
    { role: 'Senior Software Test Engineer', org: 'Brototype, Kochi', years: '2024–2026' },
    { role: 'Automation Test Engineer (Certification)', org: 'Tech Masters Software Services', years: '2024–2025' },
    { role: 'Software Test Engineer', org: 'Netstager Technology, Kozhikode', years: '2022–2024' },
    { role: 'Software Test Engineer', org: 'Codedady Solution, Malappuram', years: '2021–2022' },
    { role: 'Intern Backend Python Developer', org: 'Codedady Solution, Malappuram', years: '2020–2021' },
    { role: 'M.Sc. Computer Science', org: 'Majlis Arts and Science College', years: '2017–2019' },
    { role: 'Bachelor of Computer Applications (BCA)', org: 'Nasra Arts and Science College', years: '2014–2017' },
  ];

  const impactNumbers = [
    { value: '4.5+', label: 'YEARS IN QA' },
    { value: '10,000', label: 'PEAK CONCURRENT USERS TESTED' },
    { value: '50,000+', label: 'END-USERS SUPPORTED' },
    { value: '100+', label: 'API ENDPOINTS VALIDATED' },
  ];

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-[#F1EFEA] selection:bg-[#1FE888] selection:text-[#0D0D0D] overflow-x-hidden">
      {/* Global Typography, Keyframes & Custom Scrollbar */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500&family=JetBrains+Mono:wght@400;500&family=Syne:wght@600;800&display=swap');

        html {
          scroll-behavior: smooth;
          background-color: #0D0D0D;
        }
        body {
          font-family: 'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
          font-weight: 300;
        }
        .font-syne {
          font-family: 'Syne', sans-serif;
        }
        .font-mono {
          font-family: 'JetBrains Mono', monospace;
        }
        @keyframes heroRise {
          0% { transform: translateY(115%); opacity: 0; }
          100% { transform: translateY(0%); opacity: 1; }
        }
        @keyframes portraitReveal {
          0% { transform: scale(1.06); opacity: 0; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes marqueeScroll {
          0% { transform: translateX(0%); }
          100% { transform: translateX(-50%); }
        }
        .animate-hero-top {
          animation: heroRise 1s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
        .animate-hero-bottom {
          animation: heroRise 1s cubic-bezier(0.22, 1, 0.36, 1) 0.14s both;
        }
        .animate-portrait {
          animation: portraitReveal 1.2s cubic-bezier(0.22, 1, 0.36, 1) 0.28s both;
        }
        .animate-marquee {
          display: flex;
          width: max-content;
          animation: marqueeScroll 30s linear infinite;
        }
        .animate-marquee:hover {
          animation-play-state: paused;
        }
        @media (max-width: 767px) {
          .animate-marquee {
            animation-duration: 20s;
          }
        }
      `}</style>

      {/* EFFECT 2: Signal Emerald Custom Cursor Dot (Desktop Non-Touch Only) */}
      {!isTouchDevice && (
        <div
          ref={cursorRef}
          className={`fixed top-0 left-0 pointer-events-none z-[100] rounded-full bg-[#1FE888] flex items-center justify-center transition-[width,height,opacity] duration-300 ease-out ${
            cursorLabel ? 'w-[68px] h-[68px] opacity-100' : 'w-2.5 h-2.5 opacity-90'
          }`}
          style={{ willChange: 'transform' }}
        >
          {cursorLabel && (
            <span className="font-mono text-[10px] font-medium tracking-[0.16em] text-[#0D0D0D]">
              {cursorLabel}
            </span>
          )}
        </div>
      )}

      {/* Floating Architecture Technical Preview Card (Desktop Only) */}
      {!isTouchDevice && hoveredArchIndex !== null && (
        <div
          ref={previewRef}
          className="fixed top-0 left-0 pointer-events-none z-[90] hidden lg:block transition-opacity duration-200"
          style={{ willChange: 'transform' }}
        >
          <ArchitecturePreviewCard index={hoveredArchIndex} />
        </div>
      )}

      {/* 1. NAVBAR */}
      <header
        className={`fixed top-0 inset-x-0 z-50 h-[72px] transition-all duration-300 ${
          scrolled
            ? 'bg-[#0D0D0D]/80 backdrop-blur-md border-b border-[#262626]'
            : 'bg-transparent border-b border-transparent'
        }`}
      >
        <div className="max-w-[1280px] mx-auto h-full px-6 md:px-10 flex items-center justify-between">
          {/* Left Status Indicator */}
          <a href="#top" className="flex items-center gap-2.5 group">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#1FE888] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#1FE888]" />
            </span>
            <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.18em] text-[#F1EFEA]/90 group-hover:text-[#1FE888] transition-colors">
              OPEN TO SENIOR QA / LEAD ROLES
            </span>
          </a>

          {/* Desktop Right Nav */}
          <nav className="hidden md:flex items-center gap-8">
            {[
              { label: 'Capabilities', href: '#capabilities' },
              { label: 'Case Studies', href: '#work' },
              { label: 'Experience', href: '#experience' },
              { label: 'About', href: '#about' },
            ].map((item) => (
              <a
                key={item.label}
                href={item.href}
                className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#8E929B] hover:text-[#F1EFEA] transition-colors"
              >
                {item.label}
              </a>
            ))}
            <a
              href="#contact"
              className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] bg-[#1FE888] text-[#0D0D0D] px-5 py-2.5 rounded-full hover:bg-[#3bf09a] transition-colors"
            >
              Hire me
            </a>
          </nav>

          {/* Mobile Right Controls */}
          <div className="flex md:hidden items-center gap-3">
            <a
              href="#contact"
              className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] bg-[#1FE888] text-[#0D0D0D] px-3.5 py-2 rounded-full"
            >
              Hire me
            </a>
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
              className="p-2 text-[#F1EFEA] hover:text-[#1FE888] transition-colors"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Full-Screen Overlay Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-[110] bg-[#0D0D0D] flex flex-col justify-between p-6">
          <div className="flex items-center justify-between h-[48px]">
            <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#1FE888]">
              SANA P. // NAVIGATION
            </span>
            <button
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close menu"
              className="p-2 text-[#F1EFEA] hover:text-[#1FE888]"
            >
              <X className="w-6 h-6" />
            </button>
          </div>
          <div className="flex flex-col gap-6 my-auto">
            {[
              { label: 'Capabilities', href: '#capabilities' },
              { label: 'Testing Architecture', href: '#architecture' },
              { label: 'Case Studies', href: '#work' },
              { label: 'Experience', href: '#experience' },
              { label: 'About', href: '#about' },
              { label: 'Hire me', href: '#contact' },
            ].map((item, idx) => (
              <a
                key={item.label}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="font-syne text-3xl font-semibold text-[#F1EFEA] hover:text-[#1FE888] transition-colors flex items-baseline gap-4"
              >
                <span className="font-mono text-xs text-[#1FE888]">0{idx + 1}</span>
                {item.label}
              </a>
            ))}
          </div>
          <div className="font-mono text-xs text-[#8E929B] border-t border-[#262626] pt-6">
            sanasaidhali.mkd@gmail.com · +91 8137064887
          </div>
        </div>
      )}

      {/* 2. HERO (EFFECT 1: NAME & PORTRAIT OVERLAP) */}
      <section
        id="top"
        className="relative min-h-screen flex flex-col justify-center items-center pt-24 pb-16 px-6 md:px-10 overflow-hidden"
      >
        {/* Top Monospace Label */}
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[#1FE888] text-center mb-8 md:mb-10">
          SENIOR SOFTWARE TEST ENGINEER · QA LEAD · KERALA, INDIA
        </p>

        {/* Desktop & Tablet Layered Overlap / Mobile Clean Stack */}
        <div className="relative w-full max-w-[1360px] mx-auto flex flex-col items-center">
          {/* Top Display Line (z-0) */}
          <div className="overflow-hidden w-full relative z-0">
            <h1
              className="font-syne font-extrabold uppercase text-center text-[#F1EFEA] leading-[0.82] tracking-[-0.04em] animate-hero-top select-none"
              style={{ fontSize: 'clamp(52px, 14vw, 220px)' }}
            >
              SANA P.
            </h1>
          </div>

          {/* Second Line (stacked above portrait, no overlap) */}
          <div className="overflow-hidden w-full mt-2">
            <h1
              className="font-syne font-extrabold uppercase text-center text-[#1FE888] leading-[0.86] tracking-[-0.04em] animate-hero-bottom select-none"
              style={{ fontSize: 'clamp(52px, 14vw, 220px)' }}
            >
              QA LEAD
            </h1>
          </div>

          {/* Centred Studio Portrait */}
          <div className="relative mt-8 md:mt-12 w-[260px] sm:w-[300px] md:w-[34vw] md:max-w-[440px] animate-portrait pointer-events-none">
            <CutoutPortrait
              src={PORTRAIT_SRC}
              alt="Sana P — Senior Software Test Engineer"
              className="w-full h-auto drop-shadow-[0_24px_48px_rgba(0,0,0,0.85)]"
            />
          </div>
        </div>

        {/* Positioning Statement */}
        <p className="max-w-2xl text-center text-[17px] md:text-[18px] leading-[1.7] text-[#8E929B] mt-10 md:mt-14 font-light">
          I break complex web, mobile, and API systems before your customers do—and lead QA teams that ship with confidence.
        </p>
      </section>

      {/* 3. STACK MARQUEE (EFFECT 3) */}
      <section aria-label="QA Stack and Tooling" className="border-y border-[#262626] py-6 bg-[#0D0D0D] overflow-hidden">
        <div className="animate-marquee">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center shrink-0">
              {stackItems.map((tool) => (
                <div key={`${dup}-${tool}`} className="flex items-center">
                  <span className="font-mono text-xs md:text-sm uppercase tracking-[0.2em] text-[#F1EFEA]/55 hover:text-[#1FE888] hover:opacity-100 transition-colors duration-200 px-6 cursor-default">
                    {tool}
                  </span>
                  <span className="text-[#262626] font-mono text-xs">·</span>
                </div>
              ))}
            </div>
          ))}
        </div>
      </section>

      {/* 4. CORE CAPABILITIES */}
      <section id="capabilities" className="max-w-[1280px] mx-auto px-6 md:px-10 py-24 md:py-32">
        <ScrollReveal>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-10">
            {capabilities.map((cap) => (
              <div
                key={cap.index}
                className="flex flex-col justify-between border-t border-[#262626] pt-8 group"
              >
                <div>
                  <span className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[#1FE888]">
                    {cap.index} —
                  </span>
                  <h3 className="font-syne text-2xl font-semibold text-[#F1EFEA] mt-4 mb-4 tracking-[-0.02em]">
                    {cap.title}
                  </h3>
                  <p className="text-[17px] leading-[1.7] text-[#8E929B] font-light">
                    {cap.desc}
                  </p>
                </div>
                <a
                  href={cap.href}
                  className="inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#F1EFEA] hover:text-[#1FE888] transition-colors mt-8"
                >
                  <span>{cap.linkText}</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#1FE888] transition-transform duration-300 group-hover:translate-x-1.5" />
                </a>
              </div>
            ))}
          </div>
        </ScrollReveal>
      </section>

      {/* 5. TESTING ARCHITECTURE */}
      <section id="architecture" className="max-w-[1280px] mx-auto px-6 md:px-10 py-24 md:py-32 border-t border-[#262626]">
        <ScrollReveal>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[#1FE888] mb-4">
            TESTING ARCHITECTURE
          </p>
          <h2
            className="font-syne font-semibold text-[#F1EFEA] tracking-[-0.02em] mb-14"
            style={{ fontSize: 'clamp(30px, 4vw, 56px)' }}
          >
            How I engineer quality.
          </h2>
        </ScrollReveal>

        <div className="border-t border-[#262626]">
          {architectures.map((item, idx) => (
            <ScrollReveal key={item.title} delay={idx * 60}>
              <div
                onMouseEnter={() => {
                  setHoveredArchIndex(idx);
                  setCursorLabel('VIEW');
                }}
                onMouseLeave={() => {
                  setHoveredArchIndex(null);
                  setCursorLabel('');
                }}
                className="group border-b border-[#262626] py-8 md:py-10 flex flex-col md:flex-row md:items-center justify-between gap-6 cursor-pointer transition-colors hover:bg-[#141414]/60 px-2 md:px-4 -mx-2 md:-mx-4 rounded-lg"
              >
                <div className="flex items-start md:items-center gap-5 md:gap-8 transition-transform duration-300 group-hover:translate-x-[6px]">
                  <ArrowRight className="w-6 h-6 text-[#1FE888] shrink-0 mt-1 md:mt-0 transition-transform duration-300 group-hover:translate-x-[10px]" />
                  <div>
                    <h3 className="font-syne text-xl md:text-2xl lg:text-3xl font-semibold text-[#F1EFEA] tracking-[-0.02em]">
                      {item.title}
                    </h3>
                    <p className="text-[16px] md:text-[17px] leading-[1.6] text-[#8E929B] mt-2 max-w-2xl font-light">
                      {item.desc}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#1FE888] border border-[#262626] bg-[#141414] px-3.5 py-1.5 rounded-full self-start md:self-center shrink-0">
                  {item.tag}
                </span>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* 6. SELECTED CASE STUDIES */}
      <section id="work" className="max-w-[1280px] mx-auto px-6 md:px-10 py-24 md:py-32 border-t border-[#262626]">
        <ScrollReveal>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[#1FE888] mb-4">
            SELECTED CASE STUDIES
          </p>
          <h2
            className="font-syne font-semibold text-[#F1EFEA] tracking-[-0.02em] mb-14"
            style={{ fontSize: 'clamp(30px, 4vw, 56px)' }}
          >
            Systems <em className="italic text-[#1FE888] font-semibold">battle-tested</em>.
          </h2>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10">
          {caseStudies.map((study, idx) => (
            <ScrollReveal key={study.title} delay={idx * 80}>
              <article
                onMouseEnter={() => setCursorLabel('INSPECT')}
                onMouseLeave={() => setCursorLabel('')}
                className="group bg-[#141414] border border-[#262626] hover:border-[#1FE888]/50 rounded-2xl overflow-hidden transition-all duration-500 flex flex-col h-full"
              >
                {/* Visual Mockup Header */}
                <div className="h-56 sm:h-64 border-b border-[#262626] overflow-hidden">
                  <div className="w-full h-full transition-transform duration-700 ease-out group-hover:scale-105">
                    <CaseStudyMockup type={study.type} />
                  </div>
                </div>

                {/* Card Copy */}
                <div className="p-7 md:p-8 flex flex-col justify-between flex-1">
                  <div>
                    <div className="flex items-center justify-between gap-4 mb-3">
                      <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#1FE888]">
                        {study.domain}
                      </span>
                      <ArrowUpRight className="w-4 h-4 text-[#8E929B] group-hover:text-[#1FE888] transition-colors" />
                    </div>
                    <h3 className="font-syne text-2xl font-semibold text-[#F1EFEA] tracking-[-0.02em] mb-3">
                      {study.title}
                    </h3>
                    <p className="text-[16px] md:text-[17px] leading-[1.65] text-[#8E929B] font-light">
                      {study.outcome}
                    </p>
                  </div>
                </div>
              </article>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* 7. CAREER & CREDENTIALS LEDGER */}
      <section id="experience" className="max-w-[1280px] mx-auto px-6 md:px-10 py-24 md:py-32 border-t border-[#262626]">
        <ScrollReveal>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[#1FE888] mb-12">
            EXPERIENCE &amp; EDUCATION
          </p>
        </ScrollReveal>

        <div className="border-t border-[#262626]">
          {ledger.map((item, idx) => (
            <ScrollReveal key={`${item.role}-${item.years}`} delay={idx * 40}>
              <div className="border-b border-[#262626] py-5 md:py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-6 hover:bg-[#141414]/50 transition-colors px-2 -mx-2 rounded">
                <div className="flex flex-col md:flex-row md:items-baseline gap-1 md:gap-4">
                  <span className="text-[17px] md:text-[18px] font-normal text-[#F1EFEA]">
                    {item.role}
                  </span>
                  <span className="text-[15px] text-[#8E929B] font-light">
                    {item.org}
                  </span>
                </div>
                <span className="font-mono text-xs text-[#1FE888] shrink-0 tracking-[0.12em]">
                  {item.years}
                </span>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* 8. IMPACT NUMBERS */}
      <section className="max-w-[1280px] mx-auto px-6 md:px-10 py-24 md:py-32 border-t border-[#262626]">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-10 md:gap-12">
          {impactNumbers.map((stat, idx) => (
            <ScrollReveal key={stat.label} delay={idx * 70}>
              <div className="flex flex-col">
                <span
                  className="font-syne font-extrabold text-[#1FE888] leading-none tracking-[-0.03em]"
                  style={{ fontSize: 'clamp(42px, 5vw, 72px)' }}
                >
                  {stat.value}
                </span>
                <span className="font-mono text-[10px] md:text-[11px] uppercase tracking-[0.2em] text-[#8E929B] mt-4 leading-relaxed">
                  {stat.label}
                </span>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </section>

      {/* 9. QUALITY MANIFESTO */}
      <section className="max-w-[1280px] mx-auto px-6 md:px-10 py-24 md:py-32 border-t border-[#262626]">
        <ScrollReveal>
          <blockquote
            className="font-syne font-semibold text-[#F1EFEA] leading-[1.18] tracking-[-0.02em]"
            style={{ fontSize: 'clamp(26px, 3.8vw, 52px)' }}
          >
            &ldquo;Quality isn&apos;t a final gate before deployment. It starts the moment a requirement is written—and it&apos;s built by questioning every assumption before a single user hits production.&rdquo;
          </blockquote>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#1FE888] mt-8">
            — SANA P, SENIOR SOFTWARE TEST ENGINEER
          </p>
        </ScrollReveal>
      </section>

      {/* 10. ABOUT */}
      <section id="about" className="max-w-[1280px] mx-auto px-6 md:px-10 py-24 md:py-32 border-t border-[#262626]">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: Soft-Framed Portrait + Quick Technical Spec */}
          <ScrollReveal className="lg:col-span-5 space-y-6">
            <div className="bg-[#141414] border border-[#1FE888]/30 rounded-2xl p-5 overflow-hidden relative shadow-[0_0_40px_rgba(31,232,136,0.06)]">
              <div className="flex items-center justify-between mb-4">
                <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8E929B]">
                  MALAPPURAM, KERALA // 4.5+ YRS QA
                </span>
                <span className="font-mono text-[10px] text-[#1FE888] bg-[#1FE888]/10 px-2 py-0.5 rounded">
                  VERIFIED
                </span>
              </div>
              <div className="relative rounded-xl overflow-hidden border border-[#262626] bg-[#0D0D0D]">
                <img
                  src={PORTRAIT_SRC}
                  alt="Sana P — Senior Software Test Engineer & QA Lead"
                  className="w-full aspect-square object-cover object-top block"
                />
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(to top, rgba(13,13,13,0.55) 0%, transparent 32%)',
                  }}
                />
              </div>
            </div>

            {/* Technical Spec Card */}
            <div className="bg-[#141414] border border-[#262626] rounded-2xl p-6 grid grid-cols-2 gap-4 font-mono text-xs">
              <div>
                <div className="text-[10px] text-[#8E929B] uppercase tracking-wider">LOCATION</div>
                <div className="text-[#F1EFEA] mt-1">Malappuram, Kerala</div>
              </div>
              <div>
                <div className="text-[10px] text-[#8E929B] uppercase tracking-wider">TEAM SCALE</div>
                <div className="text-[#F1EFEA] mt-1">6–10 QA Engineers</div>
              </div>
              <div>
                <div className="text-[10px] text-[#8E929B] uppercase tracking-wider">CORE STACK</div>
                <div className="text-[#1FE888] mt-1">API · JMeter · BDD</div>
              </div>
              <div>
                <div className="text-[10px] text-[#8E929B] uppercase tracking-wider">EDUCATION</div>
                <div className="text-[#F1EFEA] mt-1">M.Sc. Comp Science</div>
              </div>
            </div>
          </ScrollReveal>

          {/* Right Column: Editorial Bio Copy */}
          <ScrollReveal delay={120} className="lg:col-span-7">
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[#1FE888] mb-4">
              BACKGROUND
            </p>
            <h2
              className="font-syne font-semibold text-[#F1EFEA] tracking-[-0.02em] mb-8"
              style={{ fontSize: 'clamp(30px, 4vw, 56px)' }}
            >
              About Sana.
            </h2>

            <div className="space-y-6 text-[17px] md:text-[18px] leading-[1.7] text-[#8E929B] font-light">
              <p>
                I started my career in 2020 writing backend code in Python and Django. Understanding how applications are built under the hood changed how I break them—giving me an edge in API validation, database integrity, and root-cause analysis.
              </p>
              <p>
                Over the last 4.5+ years, I have moved from hands-on mobile and enterprise retail testing for brands like Malabar Gold to leading QA teams of 6–10 engineers across multiple concurrent Agile projects.
              </p>
              <p>
                Based in Malappuram, Kerala, I combine rigorous manual, API, and JMeter performance testing with BDD automation and active mentorship to help engineering teams release faster without trading away reliability.
              </p>
            </div>

            {/* Action Links */}
            <div className="flex flex-wrap items-center gap-4 mt-10 pt-8 border-t border-[#262626]">
              <button
                onClick={() => setResumeModalOpen(true)}
                className="inline-flex items-center gap-2.5 font-mono text-xs uppercase tracking-[0.16em] bg-[#F1EFEA] text-[#0D0D0D] px-6 py-3.5 rounded-full hover:bg-[#1FE888] transition-colors font-medium"
              >
                <Download className="w-4 h-4" />
                <span>Download Resume (PDF)</span>
              </button>
              <a
                href="https://linkedin.com/in/sana-p-36856b206"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.16em] border border-[#262626] text-[#F1EFEA] px-6 py-3.5 rounded-full hover:border-[#1FE888] hover:text-[#1FE888] transition-colors"
              >
                <span>View LinkedIn Profile</span>
                <ArrowUpRight className="w-4 h-4" />
              </a>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 11. CONTACT / HIRING (FULL-BLEED SIGNAL EMERALD) */}
      <section id="contact" className="bg-[#1FE888] text-[#0D0D0D] py-24 md:py-32">
        <div className="max-w-[1280px] mx-auto px-6 md:px-10">
          <ScrollReveal>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.2em] text-[#0D0D0D]/75 mb-4">
              GET IN TOUCH
            </p>
            <h2
              className="font-syne font-extrabold text-[#0D0D0D] tracking-[-0.03em] mb-8 max-w-3xl leading-[1.02]"
              style={{ fontSize: 'clamp(36px, 5.5vw, 76px)' }}
            >
              Let&apos;s ship something solid.
            </h2>

            <p className="text-[18px] md:text-[20px] leading-[1.65] text-[#0D0D0D]/85 max-w-2xl font-normal">
              Looking for a Senior QA Engineer or QA Lead who can own release quality, run high-scale API and load testing, and mentor your testing team? Send over the role details, tech stack, and team setup.
            </p>

            <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#0D0D0D]/75 mt-6">
              Based in Kerala, India · Available for full-time Senior QA / QA Lead roles (Remote, Hybrid, or Relocation).
            </p>

            <div className="flex flex-wrap items-center gap-4 mt-10">
              <a
                href="mailto:sanasaidhali.mkd@gmail.com?subject=Senior%20QA%20%2F%20QA%20Lead%20Opportunity"
                className="inline-flex items-center gap-3 bg-[#0D0D0D] text-[#F1EFEA] font-mono text-xs sm:text-sm tracking-[0.06em] px-7 py-4 rounded-full hover:bg-[#1a1a1d] transition-transform hover:-translate-y-0.5 shadow-xl"
              >
                <Mail className="w-4 h-4 text-[#1FE888]" />
                <span>sanasaidhali.mkd@gmail.com</span>
              </a>

              <button
                onClick={handleCopyEmail}
                className="inline-flex items-center gap-2 border border-[#0D0D0D]/25 text-[#0D0D0D] font-mono text-xs uppercase tracking-[0.14em] px-5 py-4 rounded-full hover:bg-[#0D0D0D]/10 transition-colors"
              >
                {copiedEmail ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedEmail ? 'Copied' : 'Copy Email'}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-6 mt-10 pt-8 border-t border-[#0D0D0D]/15 font-mono text-xs text-[#0D0D0D]/80">
              <a href="tel:+918137064887" className="inline-flex items-center gap-2 hover:underline">
                <Phone className="w-3.5 h-3.5" />
                <span>+91 8137064887</span>
              </a>
              <span>·</span>
              <a
                href="https://linkedin.com/in/sana-p-36856b206"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 hover:underline"
              >
                <Linkedin className="w-3.5 h-3.5" />
                <span>linkedin.com/in/sana-p-36856b206</span>
              </a>
            </div>
          </ScrollReveal>
        </div>
      </section>

      {/* 12. FOOTER */}
      <footer className="bg-[#0D0D0D] border-t border-[#262626] py-10">
        <div className="max-w-[1280px] mx-auto px-6 md:px-10 flex flex-col md:flex-row items-center justify-between gap-4 font-mono text-[11px] uppercase tracking-[0.16em] text-[#8E929B]">
          <span className="text-[#F1EFEA] font-medium">SANA P</span>
          <div className="flex flex-wrap items-center justify-center gap-4 md:gap-6">
            <a href="mailto:sanasaidhali.mkd@gmail.com" className="hover:text-[#1FE888] transition-colors lowercase tracking-normal">
              sanasaidhali.mkd@gmail.com
            </a>
            <span className="hidden sm:inline text-[#262626]">·</span>
            <a href="tel:+918137064887" className="hover:text-[#1FE888] transition-colors">
              +91 8137064887
            </a>
            <span className="hidden sm:inline text-[#262626]">·</span>
            <a
              href="https://linkedin.com/in/sana-p-36856b206"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#1FE888] transition-colors"
            >
              LinkedIn
            </a>
            <span className="hidden sm:inline text-[#262626]">·</span>
            <a
              href="https://github.com"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#1FE888] transition-colors"
            >
              GitHub
            </a>
          </div>
          <span>© 2026</span>
        </div>
      </footer>

      {/* PRINTABLE RESUME SUMMARY MODAL */}
      {resumeModalOpen && (
        <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6">
          <div className="bg-[#141414] border border-[#262626] rounded-2xl max-w-2xl w-full max-h-[88vh] overflow-y-auto p-6 sm:p-8 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#262626] pb-5 mb-6">
              <div>
                <h3 className="font-syne text-2xl font-bold text-[#F1EFEA]">SANA P</h3>
                <p className="font-mono text-xs text-[#1FE888] uppercase tracking-[0.16em] mt-1">
                  Senior Software Test Engineer · QA Lead
                </p>
                <p className="font-mono text-[11px] text-[#8E929B] mt-2">
                  Malappuram, Kerala · +91 8137064887 · sanasaidhali.mkd@gmail.com
                </p>
              </div>
              <button
                onClick={() => setResumeModalOpen(false)}
                aria-label="Close resume modal"
                className="p-2 text-[#8E929B] hover:text-[#F1EFEA]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-6 text-sm text-[#8E929B] leading-relaxed">
              <div>
                <h4 className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#F1EFEA] mb-2">
                  Executive Summary
                </h4>
                <p>
                  Senior Software Test Engineer &amp; QA Lead with 4.5+ years of experience delivering end-to-end manual, API, and performance testing across enterprise retail, CRM, EdTech, and mobile platforms. Proven track record leading QA teams of 6–10, validating 100+ REST endpoints, running 10,000-user JMeter load tests, and implementing Selenium/Java/Cucumber BDD test suites.
                </p>
              </div>

              <div>
                <h4 className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#F1EFEA] mb-2">
                  Core Technical Stack
                </h4>
                <div className="flex flex-wrap gap-2">
                  {stackItems.map((s) => (
                    <span
                      key={s}
                      className="font-mono text-[10px] bg-[#0D0D0D] border border-[#262626] text-[#F1EFEA] px-2.5 py-1 rounded"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h4 className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#F1EFEA] mb-2">
                  Experience Highlights
                </h4>
                <ul className="space-y-2 list-disc list-inside">
                  <li><strong className="text-[#F1EFEA]">Oxdo Technologies (2026–Present):</strong> Leading QA team of 6–10 across 3 projects; 100+ CRM API validations &amp; 10k-user load testing.</li>
                  <li><strong className="text-[#F1EFEA]">Brototype (2024–2026):</strong> Directed QA across interconnected Student, Employee, and Finance portals.</li>
                  <li><strong className="text-[#F1EFEA]">Netstager Technology (2022–2024):</strong> Enterprise QA for Malabar Gold RAMS &amp; MPN using Azure DevOps, Postman, MySQL, and SSMS.</li>
                  <li><strong className="text-[#F1EFEA]">Codedady Solution (2020–2022):</strong> Mobile QA (Android/iOS) for 50,000+ user food-delivery apps &amp; Python/Django backend internship.</li>
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 mt-8 pt-5 border-t border-[#262626]">
              <button
                onClick={() => setResumeModalOpen(false)}
                className="font-mono text-xs uppercase tracking-[0.14em] text-[#8E929B] hover:text-[#F1EFEA] px-4 py-2.5"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.14em] bg-[#1FE888] text-[#0D0D0D] font-medium px-5 py-2.5 rounded-full hover:bg-[#3bf09a] transition-colors"
              >
                <Printer className="w-4 h-4" />
                <span>Print / Save PDF</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}