import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import API from '../utils/api';
import AboutShowcase from '../components/AboutShowcase';
import AboutSplit from '../components/AboutSplit';
import SkillsMatrix from '../components/SkillsMatrix';
import TimelineSection from '../components/TimelineSection';
import { usePageMeta } from '../utils/seo';
import './About.css';

const About = () => {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(null);
  const [skills, setSkills] = useState([]);
  const [projects, setProjects] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [siteSettings, setSiteSettings] = useState({});
  const [loading, setLoading] = useState(true);

  usePageMeta({
    title: 'About Me | Firomsa Abdi — Full Stack Developer & Software Engineer',
    description: 'Learn about Firomsa Abdi’s full-stack development background, software engineering approach, education, and core technology stack.',
    path: '/about',
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [profileRes, skillsRes, projectsRes, settingsRes, timelineRes] = await Promise.allSettled([
          API.get('/profile'),
          API.get('/skills'),
          API.get('/projects?limit=12'),
          API.get('/content/settings'),
          API.get('/content/timeline'),
        ]);

        if (profileRes.status === 'fulfilled') setProfile(profileRes.value.data.data || null);
        if (settingsRes.status === 'fulfilled') setSiteSettings(settingsRes.value.data.data || {});
        if (projectsRes.status === 'fulfilled') setProjects(projectsRes.value.data.data || []);
        if (timelineRes.status === 'fulfilled') setTimeline(timelineRes.value.data.data || []);
        if (skillsRes.status === 'fulfilled' && skillsRes.value.data?.data) {
          const flat = skillsRes.value.data.data.flatMap((cat) =>
            (cat.skills || []).map((s) => ({ ...s, category: cat.title }))
          );
          setSkills(flat);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="about" style={{ paddingTop: '5rem', paddingBottom: '5.5rem' }}>
      <div className="container">
        <AboutShowcase profile={profile} siteSettings={siteSettings} showHeader />
        <AboutSplit />
        <SkillsMatrix
          skills={skills}
          projects={projects}
          onSelectTech={(tech) => navigate(`/projects?tech=${encodeURIComponent(tech)}`)}
        />
      </div>
      <TimelineSection items={timeline} />
    </div>
  );
};

export default About;
