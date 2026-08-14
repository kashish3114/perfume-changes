'use client'

import React, { useState, useEffect } from 'react';
import { ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';

export default function HeroSlider({ settings }) {
  const slides = settings?.heroSlides || [];
  if (slides.length === 0) return null;

  const [activeIdx, setActiveIdx] = useState(0);

  // Auto-advance slides
  useEffect(() => {
    if (slides.length === 0) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [slides]);

  // Framer motion variants
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.2,
        delayChildren: 0.3
      }
    },
    exit: { opacity: 0, transition: { duration: 0.5 } }
  };

  const itemVariants = {
    hidden: { y: 30, opacity: 0 },
    visible: { 
      y: 0, 
      opacity: 1,
      transition: { duration: 0.8, ease: [0.25, 0.46, 0.45, 0.94] }
    }
  };

  return (
    <section className="hero-section" aria-label="Hero Campaigns">
      {slides.map((slide, idx) => (
        <div 
          key={slide.id || idx} 
          className={`hero-slide ${idx === activeIdx ? 'active' : ''}`}
        >
          <img 
            src={slide.image} 
            alt={slide.title} 
            className="hero-bg-media"
            style={{ 
              animation: idx === activeIdx ? 'kenBurns 10s ease-out forwards' : 'none',
              transformOrigin: 'center center'
            }}
          />
          
          <div className="container">
            <AnimatePresence mode="wait">
              {idx === activeIdx && (
                <motion.div 
                  className="hero-content"
                  variants={containerVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  style={{ animation: 'none' }} // Override global css animation
                >
                  <motion.span variants={itemVariants} className="hero-tagline">{slide.tagline}</motion.span>
                  <motion.h1 variants={itemVariants} className="hero-title">{slide.title}</motion.h1>
                  <motion.p variants={itemVariants} className="hero-desc">{slide.desc}</motion.p>
                  <motion.div variants={itemVariants}>
                    <Link href={slide.link || "/#bestsellers"} className="btn-primary interactive-hover">
                      <span>{slide.btnText}</span>
                      <ArrowRight size={16} />
                    </Link>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      ))}

      <div className="hero-nav-dots">
        {slides.map((_, idx) => (
          <button 
            key={idx}
            className={`hero-dot interactive-hover ${idx === activeIdx ? 'active' : ''}`}
            onClick={() => setActiveIdx(idx)}
            aria-label={`Go to slide ${idx + 1}`}
          />
        ))}
      </div>
    </section>
  );
}
