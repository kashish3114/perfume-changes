'use client'

import React, { useState, useEffect } from 'react';
import { Star } from 'lucide-react';

export default function TestimonialsWrapper({ settings }) {
  const testimonials = settings?.testimonials || [];
  if (testimonials.length === 0) return null;

  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (testimonials.length === 0) return;
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % testimonials.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [testimonials]);

  return (
    <section className="section-padding testimonials" aria-label="Customer Reviews">
      <div className="container">
        <div className="section-header">
          <span className="section-subtitle" style={{ color: 'var(--color-accent)' }}>Word of Mouth</span>
          <h2 className="section-title">Loved By Connoisseurs</h2>
        </div>

        <div className="testimonial-carousel">
          {testimonials.map((t, idx) => (
            <div 
              key={t.id || idx} 
              className={`testimonial-slide ${idx === activeIdx ? 'active' : ''}`}
            >
              <div className="testimonial-stars">
                {[...Array(5)].map((_, i) => (
                  <Star 
                    key={i} 
                    className="rating-star" 
                    fill="#ffb800" 
                    color="#ffb800" 
                    size={18}
                  />
                ))}
              </div>
              <blockquote className="testimonial-text">
                "{t.text}"
              </blockquote>
              <cite className="testimonial-author">
                {t.author}
              </cite>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
