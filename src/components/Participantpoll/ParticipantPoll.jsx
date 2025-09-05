// components/Participant/ParticipantPoll.js
import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useSocket } from '../../context/SocketContext';

const ParticipantPoll = () => {
  const [polls, setPolls] = useState([]);
  const [participant, setParticipant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { sessionCode } = useParams();
  const socket = useSocket();

  useEffect(() => {
    // Get participant info from localStorage
    const participantInfo = JSON.parse(localStorage.getItem('participantInfo'));
    
    if (participantInfo && participantInfo.sessionCode === sessionCode) {
      setParticipant(participantInfo);
      fetchPolls();
      
      // Join socket room for real-time updates
      if (socket) {
        socket.emit('joinSession', sessionCode);
        
        socket.on('pollPublished', (pollData) => {
          setPolls(prev => {
            // Check if poll already exists
            const exists = prev.some(p => p.id === pollData.id);
            if (!exists) {
              return [...prev, pollData];
            }
            return prev.map(p => p.id === pollData.id ? pollData : p);
          });
        });
        
        socket.on('pollClosed', (pollId) => {
          setPolls(prev => prev.filter(p => p.id !== pollId));
        });
      }
    } else {
      setError('Invalid participant session');
      setLoading(false);
    }

    return () => {
      if (socket) {
        socket.off('pollPublished');
        socket.off('pollClosed');
      }
    };
  }, [sessionCode, socket]);

  const fetchPolls = async () => {
    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/api/participant/sessions/${sessionCode}/polls`
      );
      
      if (response.ok) {
        const data = await response.json();
        setPolls(data);
      } else {
        setError('Failed to fetch polls');
      }
    } catch (error) {
      setError('Network error fetching polls');
    } finally {
      setLoading(false);
    }
  };

  const submitResponse = async (pollId, responseData) => {
    try {
      const participantInfo = JSON.parse(localStorage.getItem('participantInfo'));
      
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/api/participant/polls/${pollId}/submit`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            participantId: participantInfo.id,
            response: responseData
          }),
        }
      );

      if (response.ok) {
        // Emit socket event for real-time update
        if (socket) {
          socket.emit('responseSubmitted', {
            pollId,
            participantId: participantInfo.id,
            response: responseData
          });
        }
        
        // Update UI to show response was submitted
        setPolls(prev => prev.map(poll => {
          if (poll.id === pollId) {
            return { ...poll, responded: true };
          }
          return poll;
        }));
      } else {
        alert('Failed to submit response');
      }
    } catch (error) {
      alert('Error submitting response');
    }
  };

  if (loading) {
    return <div className="loading">Loading polls...</div>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  return (
    <div className="participant-poll-container">
      <header className="poll-header">
        <h1>Poll Session: {sessionCode}</h1>
        <p>Welcome, {participant?.name}</p>
      </header>

      <div className="polls-container">
        {polls.length === 0 ? (
          <div className="no-polls">
            <p>No active polls at the moment.</p>
            <p>New polls will appear here when the host publishes them.</p>
          </div>
        ) : (
          polls.map(poll => (
            <div key={poll.id} className="poll-card">
              <h3>{poll.question}</h3>
              <p className="poll-type">{poll.type === 'single-choice' ? 'Select one option' : 'Select multiple options'}</p>
              
              {poll.responded ? (
                <div className="response-submitted">
                  <p>✓ Your response has been submitted</p>
                </div>
              ) : (
                <div className="poll-options">
                  {poll.options.map(option => (
                    <div key={option.id} className="poll-option">
                      {poll.type === 'single-choice' ? (
                        <button 
                          onClick={() => submitResponse(poll.id, option.id)}
                          className="option-btn"
                        >
                          {option.text}
                        </button>
                      ) : (
                        <label className="checkbox-option">
                          <input 
                            type="checkbox" 
                            onChange={(e) => {
                              // For multiple choice, we'd need to manage selected options
                              // This is a simplified version
                              submitResponse(poll.id, [option.id]);
                            }}
                          />
                          {option.text}
                        </label>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ParticipantPoll;