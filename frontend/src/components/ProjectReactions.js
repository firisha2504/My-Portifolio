import React, { useState, useEffect } from 'react';
import API from '../utils/api';
import { getVisitorId } from '../utils/visitorId';
import './ProjectReactions.css';

export const PROJECT_REACTION_OPTIONS = [
  { type: 'love', emoji: '❤️', label: 'Love' },
  { type: 'like', emoji: '👍', label: 'Like' },
  { type: 'applause', emoji: '👏', label: 'Applause' },
  { type: 'awesome', emoji: '🔥', label: 'Awesome' },
  { type: 'amazing', emoji: '🤩', label: 'Amazing' },
];

const EMPTY_COUNTS = { love: 0, like: 0, applause: 0, awesome: 0, amazing: 0, total: 0 };

const ProjectReactions = ({
  projectId,
  initialReactions,
  initialViewerReaction = null,
  variant = 'compact', // 'compact' | 'full'
  onUpdate,
  projectTitle = 'this project',
}) => {
  const [reactions, setReactions] = useState(initialReactions || EMPTY_COUNTS);
  const [viewerReaction, setViewerReaction] = useState(initialViewerReaction);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setReactions(initialReactions || EMPTY_COUNTS);
    setViewerReaction(initialViewerReaction || null);
    setError('');
  }, [projectId, initialReactions, initialViewerReaction]);

  if (!projectId) return null;

  const handleReact = async (e, reactionType) => {
    e.stopPropagation();
    e.preventDefault();
    if (busy) return;

    setBusy(true);
    setError('');
    try {
      const { data } = await API.post(
        `/projects/${projectId}/reactions`,
        { reaction_type: reactionType },
        { headers: { 'X-Visitor-Id': getVisitorId() } }
      );
      if (data?.success && data.data) {
        setReactions(data.data.reactions || EMPTY_COUNTS);
        setViewerReaction(data.data.viewer_reaction || null);
        if (onUpdate) {
          onUpdate({
            project_id: projectId,
            reactions: data.data.reactions || EMPTY_COUNTS,
            viewer_reaction: data.data.viewer_reaction || null,
          });
        }
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Could not save reaction.');
    } finally {
      setBusy(false);
    }
  };

  const totalCount = Number(reactions?.total || 0);

  return (
    <div
      className={`prx-wrap prx-${variant}`}
      onClick={(e) => e.stopPropagation()}
    >
      {variant === 'full' && (
        <div className="prx-head">
          <span className="prx-label">React to this project</span>
          {totalCount > 0 && (
            <span className="prx-total">
              {totalCount} {totalCount === 1 ? 'reaction' : 'reactions'}
            </span>
          )}
        </div>
      )}

      <div
        className="prx-row"
        role="group"
        aria-label={`Reactions for ${projectTitle}`}
      >
        {PROJECT_REACTION_OPTIONS.map((rx) => {
          const count = Number(reactions?.[rx.type] || 0);
          const isActive = viewerReaction === rx.type;
          return (
            <button
              key={rx.type}
              type="button"
              className={`prx-btn ${isActive ? 'is-active' : ''}`}
              onClick={(e) => handleReact(e, rx.type)}
              disabled={busy}
              aria-label={`${rx.label} (${count})`}
              aria-pressed={isActive}
              title={rx.label}
            >
              <span className="prx-emoji" aria-hidden="true">{rx.emoji}</span>
              {count > 0 && <span className="prx-count">{count}</span>}
            </button>
          );
        })}
      </div>

      {error && (
        <p className="prx-error" role="alert">{error}</p>
      )}
    </div>
  );
};

export default ProjectReactions;
