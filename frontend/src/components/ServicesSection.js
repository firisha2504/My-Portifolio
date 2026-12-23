import React from 'react';
import { useNavigate } from 'react-router-dom';
import { parseListField } from '../utils/slug';
import './PortfolioSections.css';

const ServicesSection = ({ services = [], onRequestService }) => {
  const navigate = useNavigate();

  // Only render real published services managed from the Admin Dashboard
  if (!services || services.length === 0) return null;

  const handleRequest = (serviceTitle) => {
    if (onRequestService) {
      onRequestService(serviceTitle);
      return;
    }
    navigate(`/contact?service=${encodeURIComponent(serviceTitle)}`);
  };

  return (
    <section id="services" className="ps-section ps-alt">
      <div className="pg-container">
        <div className="pg-header">
          <span className="section-badge">Services</span>
          <h2>How I Can Help</h2>
          <p>Focused engineering and creative design services tailored to your product goals.</p>
        </div>

        <div className="ps-services-grid">
          {services.map((service) => {
            const deliverables = parseListField(service.deliverables);
            return (
              <article key={service.id} className="ps-service-card">
                <div className="ps-service-icon" aria-hidden="true">
                  {service.icon || '⚡'}
                </div>
                <h3>{service.title}</h3>
                <p>{service.description}</p>
                {deliverables.length > 0 && (
                  <ul className="ps-deliverables">
                    {deliverables.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                )}
                <button
                  type="button"
                  className="ps-service-cta"
                  onClick={() => handleRequest(service.title)}
                >
                  <span>Request This Service</span>
                  <span aria-hidden="true">→</span>
                </button>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default ServicesSection;
