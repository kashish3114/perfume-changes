'use client';

import React from 'react';
import { motion } from 'framer-motion';

export default function InfiniteMarquee({ items }) {
  // Duplicate items to ensure smooth infinite scroll
  const marqueeItems = [...items, ...items, ...items, ...items, ...items, ...items];

  return (
    <section className="trust-badges-bar overflow-hidden py-4 bg-[var(--color-primary)]" style={{ background: 'var(--color-primary)', borderTop: '1px solid rgba(212, 175, 55, 0.2)', borderBottom: '1px solid rgba(212, 175, 55, 0.2)' }}>
      <div style={{ overflow: 'hidden', display: 'flex', width: '100%' }}>
        <motion.div
          animate={{ x: ['0%', '-50%'] }}
          transition={{
            repeat: Infinity,
            ease: "linear",
            duration: 30
          }}
          style={{ width: "max-content", display: "flex", alignItems: "center", shrink: 0 }}
        >
          {marqueeItems.map((item, idx) => (
            <div 
              key={idx} 
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '32px',
                paddingRight: '32px',
                color: 'var(--color-accent)',
                fontWeight: '600',
                letterSpacing: '2.5px',
                fontSize: '12px',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap'
              }}
            >
              <span>{item}</span>
              <span style={{ opacity: 0.5, fontSize: '10px', color: 'var(--color-accent)' }}>✦</span>
            </div>
          ))}
        </motion.div>
      </div>
    </section>
  );
}
