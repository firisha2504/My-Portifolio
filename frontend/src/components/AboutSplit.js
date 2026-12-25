import React from 'react';
import './AboutSplit.css';

const DEV_ITEMS = [
  'Frontend engineering with React.js, HTML5, CSS3, and responsive UI systems',
  'Backend REST APIs using Node.js, Express.js, and JWT authentication',
  'Relational database design with MySQL and clean data modeling',
  'Version control, debugging, and end-to-end full-stack delivery',
];

const DESIGN_ITEMS = [
  'Visual design, clear hierarchy, typography, and balanced layouts',
  'Logo design, branding, and cohesive digital identity systems',
  'Digital artwork, posters, and compositing in Adobe Photoshop',
  'Vector graphics and scalable brand assets in Adobe Illustrator',
];

const AboutSplit = () => {
  return (
    <div className="ds-simple-grid" aria-label="Developer and designer focus">
      <article className="ds-simple-card">
        <div className="ds-simple-head">
          <span className="ds-simple-tag is-cyan">Development</span>
          <h3>Full Stack Engineering</h3>
        </div>
        <p className="ds-simple-lead">
          Building maintainable web applications from responsive frontend interfaces to secure backend APIs.
        </p>
        <ul className="ds-simple-list">
          {DEV_ITEMS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </article>

      <article className="ds-simple-card">
        <div className="ds-simple-head">
          <span className="ds-simple-tag is-gold">Design</span>
          <h3>Graphic &amp; Visual Design</h3>
        </div>
        <p className="ds-simple-lead">
          Creating clean, memorable visual experiences that support strong branding and clear communication.
        </p>
        <ul className="ds-simple-list is-gold">
          {DESIGN_ITEMS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </article>
    </div>
  );
};

export default AboutSplit;
