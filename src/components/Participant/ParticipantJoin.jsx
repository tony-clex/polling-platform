// components/Participant/ParticipantJoin.js
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';

const ParticipantJoin = () => {
  const [sessionCode, setSessionCode] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const checkSession = async () => {
    if (!sessionCode) {
      setError('Please enter a session code');
      return false;
    }

    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/api/participant/sessions/${sessionCode}`
      );
      
      if (response.ok) {
        return true;
      } else {
        setError('Invalid session code');
        return false;
      }
    } catch (error) {
      setError('Error checking session');
      return false;
    }
  };

  const joinSession = async () => {
    if (!name || !email) {
      setError('Please enter your name and email');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/api/participant/sessions/${sessionCode}/join`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ name, email }),
        }
      );

      const data = await response.json();

      if (response.ok) {
        // Store participant info in localStorage
        localStorage.setItem('participantInfo', JSON.stringify({
          id: data.participantId,
          name,
          email,
          sessionCode
        }));
        
        navigate(`/poll/${sessionCode}`);
      } else {
        setError(data.message || 'Failed to join session');
      }
    } catch (error) {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    const isValidSession = await checkSession();
    if (isValidSession) {
      await joinSession();
    }
  };

  return (
    <div className="participant-join-container">
      <div className="participant-join-card">
        <h2>Join Poll Session</h2>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="sessionCode">Session Code</label>
            <input
              type="text"
              id="sessionCode"
              value={sessionCode}
              onChange={(e) => setSessionCode(e.target.value.toUpperCase())}
              placeholder="Enter session code"
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="name">Your Name</label>
            <input
              type="text"
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your name"
              required
            />
          </div>
          
          <div className="form-group">
            <label htmlFor="email">Your Email</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
            />
          </div>
          
          {error && <div className="error-message">{error}</div>}
          
          <button 
            type="submit" 
            className="join-button"
            disabled={loading}
          >
            {loading ? 'Joining...' : 'Join Session'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ParticipantJoin;