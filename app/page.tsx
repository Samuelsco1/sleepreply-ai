"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { useBranding } from "@/lib/installation/use-branding";

const slides = [
  {
    badge: "YOUR AI CUSTOMER CONVERSATION ASSISTANT",
    title: "Never lose a customer because you replied too late.",
    description:
      "Your AI assistant helps you respond faster, close more deals, and build lasting customer relationships with intelligent AI-powered conversations.",
    button: "Start for free",
  },
  {
    badge: "SMARTER CUSTOMER SUPPORT",
    title: "Your customers deserve better. So does your business.",
    description:
      "Manage customer messages, generate personalized replies, and give every customer a professional experience.",
    button: "Meet your AI assistant",
  },
  {
    badge: "WORK SMARTER. GROW FASTER.",
    title: "Let AI handle conversations while you grow your business.",
    description:
      "Spend less time answering repetitive questions and more time doing what matters most.",
    button: "Get started today",
  },
];

const salesConversation = [
  {
    sender: "customer",
    name: "Daniel",
    time: "10:02 AM",
    text: "Hello, I saw your premium business package on your website. I'm interested but I want to know more before buying.",
  },
  {
    sender: "ai",
    name: "AI Assistant",
    time: "10:02 AM",
    text: "Hi Daniel! 👋 Thanks for reaching out. I'd be happy to help. Our Premium Package is designed for businesses that want to save time, improve customer service, and grow faster. May I ask what kind of business you're running?",
  },
  {
    sender: "customer",
    name: "Daniel",
    time: "10:03 AM",
    text: "I run a small online clothing store. I get a lot of WhatsApp messages daily, especially asking about prices, sizes and delivery.",
  },
  {
    sender: "ai",
    name: "AI Assistant",
    time: "10:03 AM",
    text: "That sounds like a great fit for an AI assistant! 😊 Imagine having an assistant that helps you respond to those questions quickly, keeps conversations organized, and gives your customers a professional experience even when you're busy managing orders.",
  },
  {
    sender: "customer",
    name: "Daniel",
    time: "10:04 AM",
    text: "Interesting. But will it actually understand what my customers are asking? I don't want robotic replies.",
  },
  {
    sender: "ai",
    name: "AI Assistant",
    time: "10:04 AM",
    text: "Absolutely understandable. The goal is to make replies sound natural and helpful, not robotic. You can guide the AI with your business information, preferred tone, product details, and customer service policies so its suggestions reflect your brand.",
  },
  {
    sender: "customer",
    name: "Daniel",
    time: "10:05 AM",
    text: "What if a customer asks something complicated or wants to negotiate?",
  },
  {
    sender: "ai",
    name: "AI Assistant",
    time: "10:05 AM",
    text: "Good question! You stay in control. The AI can prepare a helpful response for you to review and edit before sending. For sensitive questions, special discounts, or unusual requests, you can step in personally.",
  },
  {
    sender: "customer",
    name: "Daniel",
    time: "10:06 AM",
    text: "Okay, how much is the Pro plan?",
  },
  {
    sender: "ai",
    name: "AI Assistant",
    time: "10:06 AM",
    text: "Our Pro plan is $20 per month. It's designed for growing businesses and includes higher AI usage limits, brand voice customization, advanced conversation tools, and Sleep Mode features. You can also start with our free plan to explore the platform first.",
  },
  {
    sender: "customer",
    name: "Daniel",
    time: "10:07 AM",
    text: "Can I cancel if it doesn't work for my business?",
  },
  {
    sender: "ai",
    name: "AI Assistant",
    time: "10:07 AM",
    text: "Of course. You should feel confident about the tools you use. You can explore the free plan first, and review your subscription settings before upgrading. There's no need to commit before you're ready.",
  },
  {
    sender: "customer",
    name: "Daniel",
    time: "10:08 AM",
    text: "Alright, you've convinced me. Let's start with the Pro plan. How do I get started?",
  },
  {
    sender: "ai",
    name: "AI Assistant",
    time: "10:08 AM",
    text: "Wonderful, Daniel! 🎉 You can create your account in just a few steps. Once you're in, you can set up your business profile, add your frequently asked questions, customize your brand voice, and start preparing smarter replies. Welcome aboard!",
  },
  {
    sender: "customer",
    name: "Daniel",
    time: "10:09 AM",
    text: "Great! I'm signing up now. Thanks for explaining everything clearly.",
  },
  {
    sender: "ai",
    name: "AI Assistant",
    time: "10:09 AM",
    text: "You're very welcome, Daniel! We're excited to help your clothing business grow. If you need help getting started, just reach out. Here's to smarter conversations and more sales! 🚀",
  },
];

const features = [
  {
    icon: "✦",
    color: "purple",
    title: "AI-powered replies",
    description:
      "Generate thoughtful, human-sounding responses in seconds. Understand customer intent and reply with confidence.",
  },
  {
    icon: "◉",
    color: "blue",
    title: "One smart inbox",
    description:
      "Keep conversations organized in one workspace. Spend less time switching platforms and more time serving customers.",
  },
  {
    icon: "◌",
    color: "pink",
    title: "Your brand voice",
    description:
      "Teach your AI how your business communicates. Get responses that sound like your brand, not a generic chatbot.",
  },
  {
    icon: "⌁",
    color: "orange",
    title: "Sleep Mode",
    description:
      "Keep customers informed when you're away. Set your availability and let your assistant help handle routine messages.",
  },
  {
    icon: "↗",
    color: "green",
    title: "Close more deals",
    description:
      "Turn customer questions into sales opportunities with timely responses, helpful follow-ups, and better conversations.",
  },
  {
    icon: "▤",
    color: "indigo",
    title: "Smart insights",
    description:
      "Understand conversations, response times, and customer engagement with helpful analytics.",
  },
];

const steps = [
  {
    number: "01",
    title: "Connect your inbox",
    description:
      "Bring your customer messages together and organize conversations in one smart workspace.",
  },
  {
    number: "02",
    title: "Let AI understand",
    description:
      "Your AI assistant analyzes messages and uses your preferred tone and business knowledge to prepare helpful replies.",
  },
  {
    number: "03",
    title: "Reply and grow",
    description:
      "Review personalized reply suggestions, send responses faster, and turn conversations into opportunities.",
  },
];

function BrandLogo() {
  const { branding } = useBranding();
  const companyName = branding.companyName?.trim() || "Your Business";
  const logoUrl = branding.logoUrl;

  return (
    <Link href="/" className="brand-logo" aria-label={`${companyName} homepage`}>
      {logoUrl ? (
        <span className="brand-logo-image-frame">
          <img
            src={logoUrl}
            alt={`${companyName} logo`}
            className="brand-logo-image"
          />
        </span>
      ) : (
        <span className="brand-mark robot-brand-mark" aria-hidden="true">
          <span>🤖</span>
          <i />
        </span>
      )}
      <span className="brand-word">{companyName}</span>
    </Link>
  );
}

function HeroInbox() {
  const { branding } = useBranding();
  const companyName = branding.companyName?.trim() || "Your Business";
  const [messageIndex, setMessageIndex] = useState(0);
  const [showAi, setShowAi] = useState(false);

  const messages = [
    {
      customer: "Do you have this dress in medium size?",
      ai: "Hi! 😊 Yes, medium is available. Would you like me to help you place an order?",
    },
    {
      customer: "How much does delivery cost to Abuja?",
      ai: "We can arrange delivery to Abuja! Please share your location so we can confirm the delivery fee.",
    },
    {
      customer: "Can I get a discount if I buy three?",
      ai: "Absolutely! I'd be happy to help you explore our bundle offer. Let me share the available options.",
    },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setShowAi(false);
      setMessageIndex((current) => (current + 1) % messages.length);
    }, 5000);

    return () => clearInterval(timer);
  }, [messages.length]);

  useEffect(() => {
    const timer = setTimeout(() => setShowAi(true), 1600);
    return () => clearTimeout(timer);
  }, [messageIndex]);

  return (
    <div className="hero-inbox-visual">
      <div className="hero-inbox-glow" />

      <div className="hero-inbox-card">
        <div className="hero-inbox-top">
          <div className="hero-inbox-dots">
            <i />
            <i />
            <i />
          </div>
          <span>{companyName} Workspace</span>
          <span className="hero-online">
            <i /> Online
          </span>
        </div>

        <div className="hero-inbox-layout">
          <aside className="hero-inbox-sidebar">
            <div className="hero-inbox-label">INBOX</div>

            <div className="hero-inbox-person active">
              <span className="hero-person-avatar pink">SJ</span>
              <div>
                <strong>Sarah Johnson</strong>
                <small>Interested in premium...</small>
              </div>
              <span className="hero-unread">2</span>
            </div>

            <div className="hero-inbox-person">
              <span className="hero-person-avatar blue">DW</span>
              <div>
                <strong>David Williams</strong>
                <small>Delivery inquiry</small>
              </div>
            </div>

            <div className="hero-inbox-person">
              <span className="hero-person-avatar orange">MA</span>
              <div>
                <strong>Michelle Adams</strong>
                <small>Order confirmation</small>
              </div>
            </div>

            <div className="hero-inbox-person">
              <span className="hero-person-avatar green">JO</span>
              <div>
                <strong>James Oliver</strong>
                <small>Product question</small>
              </div>
            </div>
          </aside>

          <div className="hero-inbox-conversation">
            <div className="hero-conversation-header">
              <span className="hero-person-avatar pink">SJ</span>
              <div>
                <strong>Sarah Johnson</strong>
                <small>WhatsApp · Customer</small>
              </div>
            </div>

            <div className="hero-conversation-messages">
              <div className="hero-chat-bubble customer">
                Hi! I&apos;m interested in your premium package. Can you tell me more?
              </div>

              <div className="hero-chat-bubble customer animate-message">
                {messages[messageIndex].customer}
              </div>

              {showAi ? (
                <div className="hero-chat-bubble ai animate-message">
                  <span className="hero-ai-label">
                    <span className="hero-ai-icon">🤖</span>
                    your AI assistant
                  </span>
                  {messages[messageIndex].ai}
                </div>
              ) : (
                <div className="hero-chat-typing">
                  <span className="hero-ai-icon">🤖</span>
                  <div className="typing-dots">
                    <i />
                    <i />
                    <i />
                  </div>
                </div>
              )}
            </div>

            <div className="hero-inbox-compose">
              <span>Write your reply...</span>
              <button aria-label="Send demo reply">↗</button>
            </div>
          </div>
        </div>
      </div>

      <div className="hero-float-card hero-float-one">
        <span className="hero-float-icon">✦</span>
        <div>
          <strong>AI reply ready</strong>
          <small>Personalized in seconds</small>
        </div>
        <span className="hero-float-check">✓</span>
      </div>

      <div className="hero-float-card hero-float-two">
        <span className="hero-float-icon green">↗</span>
        <div>
          <strong>Customer converted!</strong>
          <small>Another opportunity won</small>
        </div>
      </div>
    </div>
  );
}

function SalesDemo() {
  const { branding } = useBranding();
  const companyName = branding.companyName?.trim() || "Your Business";
  const [visibleMessages, setVisibleMessages] = useState(1);
  const [playing, setPlaying] = useState(true);
  const [dealClosed, setDealClosed] = useState(false);

  useEffect(() => {
    if (!playing) return;

    const timer = setInterval(() => {
      setVisibleMessages((current) => {
        if (current >= salesConversation.length) {
          setDealClosed(true);
          setPlaying(false);
          return current;
        }

        return current + 1;
      });
    }, 3500);

    return () => clearInterval(timer);
  }, [playing]);

  const restart = () => {
    setVisibleMessages(1);
    setDealClosed(false);
    setPlaying(true);
  };

  return (
    <div className="sales-demo-shell">
      <div className="sales-demo-window">
        <div className="sales-demo-header">
          <div className="sales-demo-brand">
            <span className="demo-mini-logo">🤖</span>
            <div>
              <strong>{companyName}</strong>
              <small>Sales conversation simulator</small>
            </div>
          </div>

          <span className="sales-demo-live">
            <i /> {playing ? "Live Demo" : "Demo Complete"}
          </span>
        </div>

        <div className="sales-demo-customer">
          <span className="sales-customer-avatar">D</span>
          <div>
            <strong>Daniel Morgan</strong>
            <small>Potential customer · Online</small>
          </div>
          <span className="sales-demo-channel">Website Chat</span>
        </div>

        <div className="sales-demo-messages">
          <div className="sales-demo-day">Today · Sales conversation</div>

          {salesConversation.slice(0, visibleMessages).map((message, index) => (
            <div
              key={index}
              className={`sales-message ${
                message.sender === "ai" ? "sales-message-ai" : "sales-message-customer"
              } animate-message`}
            >
              {message.sender === "ai" && (
                <div className="sales-message-author">
                  <span className="demo-mini-logo">🤖</span>
                  <strong>{companyName}</strong>
                  <span className="sales-ai-badge">AI ASSISTANT</span>
                </div>
              )}

              {message.sender === "customer" && (
                <div className="sales-message-author customer-author">
                  <span className="sales-customer-avatar small">D</span>
                  <strong>Daniel</strong>
                </div>
              )}

              <p>{message.text}</p>
              <small className="sales-message-time">{message.time}</small>
            </div>
          ))}

          {playing && (
            <div className="sales-ai-typing">
              <span className="demo-mini-logo">🤖</span>
              <div>
                <small>AI assistant is preparing a response</small>
                <span className="typing-dots">
                  <i />
                  <i />
                  <i />
                </span>
              </div>
            </div>
          )}

          {dealClosed && (
            <div className="sales-deal-closed animate-message">
              <span>✓</span>
              <div>
                <strong>Deal closed successfully!</strong>
                <small>Customer decided to get started with the Pro plan.</small>
              </div>
            </div>
          )}
        </div>

        <div className="sales-demo-footer">
          <div className="sales-demo-footer-label">
            <span className="demo-mini-logo">🤖</span>
            <span>{companyName} is helping close this conversation</span>
          </div>

          <button onClick={restart}>
            {dealClosed ? "↻ Replay conversation" : playing ? "Restart demo" : "Replay demo"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function LandingPage() {
  const { branding } = useBranding();
  const companyName = branding.companyName?.trim() || "Your Business";
  const [slide, setSlide] = useState(0);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setSlide((current) => (current + 1) % slides.length);
    }, 6500);

    return () => clearInterval(timer);
  }, []);

  const currentSlide = slides[slide];

  return (
    <main
      className="landing-page"
      style={{
        "--brand-primary": branding.primaryColor || "#6c4cff",
        "--brand-secondary": branding.secondaryColor || "#20c5d8",
      } as CSSProperties}
    >
      <header className="landing-header">
        <div className="landing-header-inner">
          <BrandLogo />

          <nav className={`landing-nav ${mobileMenu ? "mobile-open" : ""}`}>
            <a href="#features" onClick={() => setMobileMenu(false)}>Features</a>
            <a href="#how-it-works" onClick={() => setMobileMenu(false)}>How it works</a>
            <a href="#sales-demo" onClick={() => setMobileMenu(false)}>Live demo</a>
            <a href="#pricing" onClick={() => setMobileMenu(false)}>Pricing</a>
            <a href="#faq" onClick={() => setMobileMenu(false)}>FAQ</a>
          </nav>

          <div className="landing-header-actions">
            <Link href="/login" className="login-link">Log in</Link>
            <Link href="/signup" className="primary-button header-cta">
              Get started <span>→</span>
            </Link>
          </div>

          <button
            className={`mobile-menu-button ${mobileMenu ? "open" : ""}`}
            onClick={() => setMobileMenu(!mobileMenu)}
            aria-label="Toggle navigation"
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </header>

      <section className="landing-hero">
        <div className="hero-grid-background" />
        <div className="hero-orb hero-orb-one" />
        <div className="hero-orb hero-orb-two" />

        <div className="landing-container hero-container">
          <div className="hero-copy">
            <div className="hero-eyebrow">
              <span>✦</span>
              {currentSlide.badge}
            </div>

            <div className="hero-slideshow-content" key={slide}>
              <h1>{currentSlide.title}</h1>
              <p>{currentSlide.description}</p>
            </div>

            <div className="hero-actions">
              <Link href="/signup" className="primary-button hero-primary">
                {currentSlide.button} <span>→</span>
              </Link>

              <a href="#sales-demo" className="secondary-button">
                <span className="play-icon">▶</span>
                Watch how it works
              </a>
            </div>

            <div className="hero-trust">
              <div className="trust-avatars">
                <span>A</span>
                <span>M</span>
                <span>J</span>
                <span>K</span>
              </div>

              <div>
                <div className="trust-stars">★★★★★</div>
                <small>Smarter conversations start here</small>
              </div>
            </div>

            <div className="hero-slide-controls">
              {slides.map((item, index) => (
                <button
                  key={item.badge}
                  onClick={() => setSlide(index)}
                  className={index === slide ? "active" : ""}
                  aria-label={`Go to slide ${index + 1}`}
                >
                  <span />
                </button>
              ))}
              <small>0{slide + 1} / 0{slides.length}</small>
            </div>
          </div>

          <div className="hero-visual">
            <HeroInbox />
          </div>
        </div>

        <div className="hero-bottom-label">
          <span>✦</span> YOUR SMARTER CUSTOMER SUPPORT STARTS HERE
        </div>
      </section>

      <section className="landing-trust-section">
        <div className="landing-container trust-section-inner">
          <p>BUILT FOR BUSINESSES THAT VALUE EVERY CONVERSATION</p>
          <div className="trust-benefits">
            <span>✦ Faster responses</span>
            <span>◉ Smarter conversations</span>
            <span>↗ Better customer experiences</span>
            <span>⌁ Less repetitive work</span>
          </div>
        </div>
      </section>

      <section className="landing-features section-spacing" id="features">
        <div className="landing-container">
          <div className="section-heading reveal-on-scroll">
            <span className="section-eyebrow">MEET YOUR AI ASSISTANT</span>
            <h2>
              Customer support,
              <br />
              <span>without the busywork.</span>
            </h2>
            <p>
              Everything you need to manage conversations, respond with confidence,
              and build stronger customer relationships.
            </p>
          </div>

          <div className="features-grid">
            {features.map((feature, index) => (
              <article
                key={feature.title}
                className={`feature-card reveal-on-scroll delay-${index + 1}`}
              >
                <div className={`feature-icon ${feature.color}`}>{feature.icon}</div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
                <a href="#sales-demo" className="feature-link">
                  Explore feature <span>→</span>
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-demo-section section-spacing" id="sales-demo">
        <div className="landing-container">
          <div className="section-heading reveal-on-scroll">
            <span className="section-eyebrow">SEE AI IN ACTION</span>
            <h2>
              From first question
              <br />
              <span>to a successful deal.</span>
            </h2>
            <p>
              Watch an AI assistant guide a customer through a complete sales
              conversation, answer questions, build trust, and help close the deal.
            </p>
          </div>

          <SalesDemo />

          <div className="sales-demo-caption">
            <span>✦</span>
            A sample AI-assisted sales conversation. Actual responses depend on your
            business information and AI configuration.
          </div>
        </div>
      </section>

      <section className="landing-workflow section-spacing" id="how-it-works">
        <div className="landing-container">
          <div className="workflow-layout">
            <div className="workflow-copy reveal-on-scroll">
              <span className="section-eyebrow">SIMPLE. SMART. SEAMLESS.</span>
              <h2>
                Three steps.
                <br />
                <span>Better conversations.</span>
              </h2>
              <p>
                You don&apos;t need a complicated setup to give your customers a better
                experience.
              </p>
              <Link href="/signup" className="primary-button">
                Get started today <span>→</span>
              </Link>
            </div>

            <div className="workflow-steps">
              {steps.map((step, index) => (
                <article
                  key={step.number}
                  className={`workflow-step reveal-on-scroll delay-${index + 1}`}
                >
                  <span className="workflow-number">{step.number}</span>
                  <div>
                    <h3>{step.title}</h3>
                    <p>{step.description}</p>
                  </div>
                  <span className="workflow-arrow">↗</span>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="landing-sleep-mode section-spacing" id="sleep-mode">
        <div className="landing-container sleep-mode-layout">
          <div className="sleep-mode-visual reveal-on-scroll">
            <div className="sleep-card">
              <div className="sleep-card-top">
                <BrandLogo />
                <span className="sleep-status"><i /> Sleep Mode Active</span>
              </div>

              <div className="sleep-moon">☾</div>
              <h3>Rest easy.</h3>
              <p>Your AI assistant is helping keep conversations moving.</p>

              <div className="sleep-activity">
                <span>Customer messages handled</span>
                <strong>24</strong>
                <div className="sleep-progress"><span /></div>
                <small>While you were away</small>
              </div>

              <div className="sleep-notification">
                <span className="demo-mini-logo">🤖</span>
                <div>
                  <strong>{companyName}</strong>
                  <small>Customer updated successfully ✦</small>
                </div>
                <span className="floating-check">✓</span>
              </div>
            </div>
          </div>

          <div className="sleep-mode-copy reveal-on-scroll">
            <span className="section-eyebrow">INTRODUCING SLEEP MODE</span>
            <h2>
              Your business never sleeps.
              <br />
              <span>Even when you do.</span>
            </h2>
            <p>
              Set your availability and let your AI assistant help customers while
              you&apos;re away. Keep conversations moving without being glued to your inbox.
            </p>

            <ul className="sleep-benefits">
              <li>✓ Smart away messages</li>
              <li>✓ Always-on customer communication</li>
              <li>✓ More time for what matters</li>
            </ul>

            <Link href="/signup" className="primary-button">
              Meet your AI assistant <span>→</span>
            </Link>
          </div>
        </div>
      </section>

      <section className="landing-pricing section-spacing" id="pricing">
        <div className="landing-container">
          <div className="section-heading reveal-on-scroll">
            <span className="section-eyebrow">SIMPLE PRICING</span>
            <h2>
              Start smarter.
              <br />
              <span>Scale when you&apos;re ready.</span>
            </h2>
            <p>Choose the plan that fits your business and your ambitions.</p>
          </div>

          <div className="pricing-grid">
            <article className="pricing-card reveal-on-scroll">
              <span className="pricing-label">STARTER</span>
              <h3>Free</h3>
              <p>Explore a smarter way to manage customer conversations.</p>
              <ul>
                <li>✓ AI reply suggestions</li>
                <li>✓ Basic inbox workspace</li>
                <li>✓ Limited monthly usage</li>
                <li>✓ Essential conversation tools</li>
              </ul>
              <Link href="/signup" className="secondary-button pricing-button">
                Get started free <span>→</span>
              </Link>
            </article>

            <article className="pricing-card pricing-featured reveal-on-scroll delay-1">
              <div className="pricing-popular">MOST POPULAR</div>
              <span className="pricing-label">PRO</span>
              <h3>$20 <small>/ month</small></h3>
              <p>For growing businesses ready to work smarter.</p>
              <ul>
                <li>✓ Everything in Starter</li>
                <li>✓ Higher AI usage limits</li>
                <li>✓ Brand voice customization</li>
                <li>✓ Advanced conversation tools</li>
                <li>✓ Sleep Mode features</li>
              </ul>
              <Link href="/signup" className="primary-button pricing-button">
                Choose Pro <span>→</span>
              </Link>
            </article>

            <article className="pricing-card reveal-on-scroll delay-2">
              <span className="pricing-label">BUSINESS</span>
              <h3>$45 <small>/ month</small></h3>
              <p>For teams managing more conversations every day.</p>
              <ul>
                <li>✓ Everything in Pro</li>
                <li>✓ Team workspace features</li>
                <li>✓ Advanced analytics</li>
                <li>✓ Business automation tools</li>
                <li>✓ Priority support</li>
              </ul>
              <Link href="/signup" className="secondary-button pricing-button">
                Choose Business <span>→</span>
              </Link>
            </article>
          </div>
        </div>
      </section>

      <section className="landing-faq section-spacing" id="faq">
        <div className="landing-container faq-layout">
          <div className="faq-heading reveal-on-scroll">
            <span className="section-eyebrow">GOT QUESTIONS?</span>
            <h2>
              We&apos;ve got
              <br />
              <span>answers.</span>
            </h2>
            <p>Everything you need to know before getting started.</p>
          </div>

          <div className="faq-list reveal-on-scroll">
            {[
              {
                question: "What is this AI assistant?",
                answer:
                  "This platform is a customer conversation assistant designed to help businesses respond faster, organize messages, and create thoughtful AI-assisted replies.",
              },
              {
                question: "Does the AI send messages automatically?",
                answer:
                  "Reply suggestions can be reviewed and edited before sending. Automatic messaging depends on your configured features, integrations, and business rules.",
              },
              {
                question: "Can I customize the way my AI responds?",
                answer:
                  "The platform is designed to support brand voice customization so your replies can reflect your business tone, style, and customer service approach.",
              },
              {
                question: "Can I start for free?",
                answer:
                  "Yes. The Starter plan is designed to let you explore the platform before deciding whether to upgrade.",
              },
              {
                question: "Can I use this platform on my phone?",
                answer:
                  "The landing page and workspace are designed to be responsive across desktop, tablet, and mobile devices.",
              },
            ].map((faq, index) => (
              <div className="faq-item" key={faq.question}>
                <button
                  className={openFaq === index ? "faq-open" : ""}
                  onClick={() => setOpenFaq(openFaq === index ? null : index)}
                >
                  {faq.question}
                  <span>{openFaq === index ? "−" : "+"}</span>
                </button>

                {openFaq === index && (
                  <div className="faq-answer animate-message">
                    <p>{faq.answer}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-final-cta">
        <div className="cta-background-orb" />
        <div className="landing-container cta-content reveal-on-scroll">
          <span className="section-eyebrow">YOUR NEXT CONVERSATION CAN BE BETTER</span>
          <h2>
            Ready to give your
            <br />
            <span>inbox a brain?</span>
          </h2>
          <p>
            Start smarter conversations today. Let your AI assistant help your business
            grow one reply at a time.
          </p>

          <div className="cta-actions">
            <Link href="/signup" className="cta-white-button">
              Start for free <span>→</span>
            </Link>
            <a href="#sales-demo" className="cta-outline-button">
              Explore the demo
            </a>
          </div>

          <small>No complicated setup. Start exploring today.</small>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-container footer-main">
          <div className="footer-brand">
            <BrandLogo />
            <p>
              Smarter customer conversations.
              <br />
              Better business experiences.
            </p>
          </div>

          <div className="footer-links">
            <div>
              <strong>Product</strong>
              <a href="#features">Features</a>
              <a href="#how-it-works">How it works</a>
              <a href="#pricing">Pricing</a>
            </div>

            <div>
              <strong>Explore</strong>
              <a href="#sales-demo">Sales demo</a>
              <a href="#sleep-mode">Sleep Mode</a>
              <a href="#faq">FAQs</a>
            </div>

            <div>
              <strong>Account</strong>
              <Link href="/login">Log in</Link>
              <Link href="/signup">Get started</Link>
            </div>
          </div>
        </div>

        <div className="landing-container footer-bottom">
          <span>© {new Date().getFullYear()} {companyName}. All rights reserved.</span>
          <span>Built for better conversations. ✦</span>
        </div>
      </footer>
    </main>
  );
}

/* INSTALLATION BRAND LOGO: responsive fixed frame, source-image aspect ratio preserved */
