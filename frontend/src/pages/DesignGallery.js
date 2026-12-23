import React, { useEffect, useState, useMemo } from 'react';
import API from '../utils/api';
import { usePageMeta } from '../utils/seo';
import './DesignGallery.css';

export const DESIGN_CATEGORIES = [
  'All',
  'Logo Design',
  'Branding',
  'Posters',
  'Social Media Graphics',
  'UI/UX Design',
  'Photoshop Work',
  'Illustrator Work',
];

const DesignGallery = () => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [lightboxIdx, setLightboxIdx] = useState(-1);

  usePageMeta({
    title: 'Graphic Design Gallery | Firomsa Abdi',
    description: 'Logos, branding systems, posters, UI/UX concepts, Photoshop, and Illustrator design work by Firomsa Abdi.',
    path: '/designs',
  });

  useEffect(() => {
    const load = async () => {
      try {
        const { data } = await API.get('/content/designs');
        setItems(data.data || []);
      } catch (err) {
        console.error('Error fetching designs:', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const filtered = useMemo(() => {
    if (category === 'All') return items;
    return items.filter((item) => item.category === category);
  }, [items, category]);

  useEffect(() => {
    if (lightboxIdx < 0) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightboxIdx(-1);
      if (e.key === 'ArrowRight') setLightboxIdx((i) => (i + 1) % filtered.length);
      if (e.key === 'ArrowLeft') setLightboxIdx((i) => (i - 1 + filtered.length) % filtered.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxIdx, filtered.length]);

  const activeItem = lightboxIdx >= 0 ? filtered[lightboxIdx] : null;

  return (
    <div className="dg-page">
      <div className="pg-container">
        <div className="pg-header">
          <span className="section-badge">Visual Craft</span>
          <h1>Graphic Design Gallery</h1>
          <p>
            Selected branding, logos, posters, social media graphics, UI/UX mockups, Photoshop compositions, and Illustrator vector work.
          </p>
        </div>

        <div className="dg-filters" role="tablist" aria-label="Filter design work by category">
          {DESIGN_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={category === cat}
              className={`dg-filter-btn ${category === cat ? 'is-active' : ''}`}
              onClick={() => {
                setCategory(cat);
                setLightboxIdx(-1);
              }}
            >
              {cat}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="dg-empty">Loading gallery...</div>
        ) : filtered.length === 0 ? (
          <div className="dg-empty">
            <p className="dg-empty-title">
              {items.length === 0
                ? 'Design showcase items will appear here as they are published.'
                : `No designs published under "${category}" yet.`}
            </p>
            <small>
              Upload and manage artwork categories from the Admin Dashboard → Design Gallery.
            </small>
          </div>
        ) : (
          <div className="dg-masonry">
            {filtered.map((item, idx) => (
              <figure
                key={item.id}
                className="dg-card"
                onClick={() => setLightboxIdx(idx)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setLightboxIdx(idx);
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label={`Inspect ${item.title}`}
              >
                <div className="dg-media">
                  <img src={item.image_url} alt={item.title} loading="lazy" decoding="async" />
                  <div className="dg-overlay">
                    <span className="dg-cat-pill">{item.category}</span>
                    <h3>{item.title}</h3>
                    {item.tools && <small>{item.tools}</small>}
                  </div>
                </div>
              </figure>
            ))}
          </div>
        )}
      </div>

      {/* Interactive Lightbox */}
      {activeItem && (
        <div
          className="dg-lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={activeItem.title}
          onClick={() => setLightboxIdx(-1)}
        >
          <button
            type="button"
            className="dg-lb-close"
            onClick={() => setLightboxIdx(-1)}
            aria-label="Close lightbox"
          >
            ✕
          </button>

          {filtered.length > 1 && (
            <>
              <button
                type="button"
                className="dg-lb-nav prev"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx - 1 + filtered.length) % filtered.length);
                }}
                aria-label="Previous design"
              >
                ‹
              </button>
              <button
                type="button"
                className="dg-lb-nav next"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx + 1) % filtered.length);
                }}
                aria-label="Next design"
              >
                ›
              </button>
            </>
          )}

          <div className="dg-lb-content" onClick={(e) => e.stopPropagation()}>
            <img src={activeItem.image_url} alt={activeItem.title} />
            <div className="dg-lb-caption">
              <div>
                <span className="dg-cat-pill">{activeItem.category}</span>
                <h2>{activeItem.title}</h2>
                {activeItem.description && <p>{activeItem.description}</p>}
              </div>
              <div className="dg-lb-meta">
                {activeItem.client_name && <span>Client: {activeItem.client_name}</span>}
                {activeItem.tools && <span>Tools: {activeItem.tools}</span>}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DesignGallery;
