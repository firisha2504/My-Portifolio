import React from 'react';
import './PortfolioSections.css';

const TestimonialsSection = ({ testimonials = [] }) => {
  // Only render genuine published client testimonials from the database
  if (!testimonials || testimonials.length === 0) return null;

  return (
    <section id="testimonials" className="ps-section ps-alt">
      <div className="pg-container">
        <div className="pg-header">
          <span className="section-badge">Recommendations</span>
          <h2>What Clients Say</h2>
          <p>Verified feedback from collaborators and clients.</p>
        </div>

        <div className="ps-testimonials-grid">
          {testimonials.map((item) => (
            <blockquote key={item.id} className="ps-quote-card">
              <div className="ps-stars" aria-label={`Rated ${item.rating || 5} out of 5`}>
                {'★'.repeat(Math.min(5, Math.max(1, Number(item.rating) || 5)))}
              </div>
              <p className="ps-quote-text">“{item.quote}”</p>
              <footer className="ps-quote-author">
                <strong>{item.name}</strong>
                <span>
                  {[item.role, item.company].filter(Boolean).join(' · ')}
                  {item.project_title ? ` — ${item.project_title}` : ''}
                </span>
              </footer>
            </blockquote>
          ))}
        </div>
      </div>
    </section>
  );
};

export default TestimonialsSection;
