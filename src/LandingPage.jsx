import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { PenLine, Sparkles, MousePointerClick, MessageSquareText, Bot } from 'lucide-react';

const MotionDiv = motion.div;

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.15, delayChildren: 0.1 } },
};

const itemVariants = {
  hidden: { y: 16, opacity: 0 },
  visible: { y: 0, opacity: 1, transition: { type: 'spring', stiffness: 120 } },
};

const steps = [
  { icon: PenLine, title: 'Enter a topic & level', body: 'Type the subject you want to explore and pick your current understanding level.' },
  { icon: Sparkles, title: 'Generate a mind map', body: 'A concept map of the topic is generated in seconds.' },
  { icon: MousePointerClick, title: 'Explore & visualize', body: 'Click any node to get a purpose-built interactive visualization for that concept.' },
  { icon: MessageSquareText, title: 'Ask Tanya', body: 'Chat with your AI tutor about what you\'re seeing — she knows what\'s on screen.' },
];

function LandingPage() {
  useEffect(() => {
    sessionStorage.setItem('visitedLanding', 'true');
  }, []);

  return (
    <MotionDiv
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="min-h-screen bg-[var(--color-canvas)]"
    >
      <div className="mx-auto max-w-4xl px-6 py-20 text-center">
        <MotionDiv variants={itemVariants} className="mb-10">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent)] text-accent-fg">
            <Bot size={28} />
          </div>
          <h1 className="text-4xl font-semibold tracking-tight text-ink-800 sm:text-5xl">Visual Tutor</h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-ink-500">
            Turn any topic into an interactive mind map, purpose-built visualizations, and a tutor who knows what you're looking at.
          </p>
        </MotionDiv>

        <MotionDiv variants={itemVariants} className="mb-12 grid grid-cols-1 gap-4 text-left sm:grid-cols-2">
          {steps.map((step, i) => {
            const Icon = step.icon;
            return (
              <MotionDiv key={step.title} variants={itemVariants} className="rounded-xl border border-ink-200 bg-surface p-5 shadow-sm">
                <div className="mb-2 flex items-center gap-2">
                  <Icon size={18} className="text-[var(--accent)]" />
                  <span className="text-xs font-medium text-ink-400">Step {i + 1}</span>
                </div>
                <h3 className="mb-1 font-semibold text-ink-800">{step.title}</h3>
                <p className="text-sm text-ink-500">{step.body}</p>
              </MotionDiv>
            );
          })}
        </MotionDiv>

        <MotionDiv variants={itemVariants}>
          <Link
            to="/app"
            className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent)] px-6 py-3 text-sm font-medium text-accent-fg shadow-sm transition hover:opacity-90"
          >
            <Sparkles size={16} /> Start exploring
          </Link>
        </MotionDiv>
      </div>
    </MotionDiv>
  );
}

export default LandingPage;
