import React from 'react';
import './AboutSplit.css';

const FRONTEND_ITEMS = [
  'Responsive, accessible web interfaces built with React.js, HTML5, and CSS3',
  'Clean component architecture, reusable hooks, and predictable state management',
  'Client-side routing, API integration, and smooth user workflows',
  'Mobile-first layouts optimized for readability and fast page loads',
];

const BACKEND_ITEMS = [
  'Structured REST APIs built with Node.js and Express.js',
  'Relational database schema design with MySQL and PostgreSQL',
  'JWT authentication, role-based access control, validation, and rate limiting',
  'Third-party API integrations, caching, and production deployment workflows',
];

const AboutSplit = () => {
  return (
    <div className="ds-simple-grid" aria-label="Core software engineering focus">
      <article className="ds-simple-card">
        <div className="ds-simple-head">
          <span className="ds-simple-tag is-cyan">Frontend</span>
          <h3>Web Application Development</h3>
        </div>
        <p className="ds-simple-lead">
          Building modern, responsive interfaces focused on usability, clarity, and maintainable React code.
        </p>
        <ul className="ds-simple-list">
          {FRONTEND_ITEMS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </article>

      <article className="ds-simple-card">
        <div className="ds-simple-head">
          <span className="ds-simple-tag is-gold">Backend &amp; Data</span>
          <h3>APIs &amp; Database Engineering</h3>
        </div>
        <p className="ds-simple-lead">
          Designing secure server-side systems, reliable APIs, and well-structured relational databases.
        </p>
        <ul className="ds-simple-list is-gold">
          {BACKEND_ITEMS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </article>
    </div>
  );
};

export default AboutSplit;
