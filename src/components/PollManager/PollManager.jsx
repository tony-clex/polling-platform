// components/Host/PollManager.js
import React, { useState } from 'react';

const PollManager = ({ socket, session, polls, onPollsChange }) => {
  const [newPoll, setNewPoll] = useState({
    question: '',
    options: ['', ''],
    type: 'single-choice'
  });
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [loading, setLoading] = useState(false);

  const addOption = () => {
    setNewPoll({
      ...newPoll,
      options: [...newPoll.options, '']
    });
  };

  const updateOption = (index, value) => {
    const updatedOptions = [...newPoll.options];
    updatedOptions[index] = value;
    setNewPoll({
      ...newPoll,
      options: updatedOptions
    });
  };

  const removeOption = (index) => {
    if (newPoll.options.length <= 2) return;
    const updatedOptions = [...newPoll.options];
    updatedOptions.splice(index, 1);
    setNewPoll({
      ...newPoll,
      options: updatedOptions
    });
  };

  const createPoll = async () => {
    if (!newPoll.question || newPoll.options.some(opt => !opt)) {
      alert('Please fill in all fields');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('pollHostToken');
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/api/host/sessions/${session.id}/polls`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(newPoll)
        }
      );

      if (response.ok) {
        const createdPoll = await response.json();
        onPollsChange([...polls, createdPoll]);
        setNewPoll({
          question: '',
          options: ['', ''],
          type: 'single-choice'
        });
        setShowCreateForm(false);
      } else {
        alert('Failed to create poll');
      }
    } catch (error) {
      console.error('Error creating poll:', error);
      alert('Error creating poll');
    } finally {
      setLoading(false);
    }
  };

  const updatePollStatus = async (pollId, status) => {
    try {
      const token = localStorage.getItem('pollHostToken');
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/api/host/polls/${pollId}/${status === 'published' ? 'publish' : 'close'}`,
        {
          method: 'PUT',
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      if (response.ok) {
        const updatedPoll = await response.json();
        onPollsChange(polls.map(p => p.id === pollId ? updatedPoll : p));
        
        // Emit socket event for real-time updates
        if (socket && status === 'published') {
          socket.emit('publishPoll', {
            sessionCode: session.session_code,
            poll: updatedPoll
          });
        }
      }
    } catch (error) {
      console.error('Error updating poll status:', error);
    }
  };

  return (
    <div className="poll-manager">
      <div className="poll-manager-header">
        <h2>Manage Polls</h2>
        <button 
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="create-poll-btn"
        >
          {showCreateForm ? 'Cancel' : 'Create New Poll'}
        </button>
      </div>

      {showCreateForm && (
        <div className="create-poll-form">
          <h3>Create New Poll</h3>
          <div className="form-group">
            <label>Question</label>
            <input
              type="text"
              value={newPoll.question}
              onChange={(e) => setNewPoll({...newPoll, question: e.target.value})}
              placeholder="Enter your question"
            />
          </div>

          <div className="form-group">
            <label>Poll Type</label>
            <select
              value={newPoll.type}
              onChange={(e) => setNewPoll({...newPoll, type: e.target.value})}
            >
              <option value="single-choice">Single Choice</option>
              <option value="multiple-choice">Multiple Choice</option>
            </select>
          </div>

          <div className="form-group">
            <label>Options</label>
            {newPoll.options.map((option, index) => (
              <div key={index} className="option-input">
                <input
                  type="text"
                  value={option}
                  onChange={(e) => updateOption(index, e.target.value)}
                  placeholder={`Option ${index + 1}`}
                />
                {newPoll.options.length > 2 && (
                  <button 
                    type="button" 
                    onClick={() => removeOption(index)}
                    className="remove-option-btn"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            <button 
              type="button" 
              onClick={addOption}
              className="add-option-btn"
            >
              Add Option
            </button>
          </div>

          <button 
            onClick={createPoll} 
            disabled={loading}
            className="submit-poll-btn"
          >
            {loading ? 'Creating...' : 'Create Poll'}
          </button>
        </div>
      )}

      <div className="polls-list">
        <h3>Existing Polls</h3>
        {polls.length === 0 ? (
          <p>No polls created yet.</p>
        ) : (
          polls.map(poll => (
            <div key={poll.id} className="poll-item">
              <div className="poll-info">
                <h4>{poll.question}</h4>
                <p>Type: {poll.type} | Status: <span className={`status-${poll.status}`}>{poll.status}</span></p>
                <div className="poll-options">
                  {poll.options && poll.options.map((opt, idx) => (
                    <span key={idx} className="option-tag">{opt.text}</span>
                  ))}
                </div>
              </div>
              <div className="poll-actions">
                {poll.status === 'draft' && (
                  <button 
                    onClick={() => updatePollStatus(poll.id, 'published')}
                    className="publish-btn"
                  >
                    Publish
                  </button>
                )}
                {poll.status === 'published' && (
                  <button 
                    onClick={() => updatePollStatus(poll.id, 'closed')}
                    className="close-btn"
                  >
                    Close
                  </button>
                )}
                {poll.status === 'closed' && (
                  <span className="closed-label">Closed</span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default PollManager;