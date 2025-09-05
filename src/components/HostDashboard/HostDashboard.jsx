// components/Host/HostDashboard.js
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/Authcontext';
import { useSocket } from '../../context/SocketContext';
import PollManager from '../PollManager/PollManager';
import RealTimeResults from '../RealTimeResults/RealTimeResults';
const HostDashboard = () => {
  const [activeTab, setActiveTab] = useState('polls');
  const [sessions, setSessions] = useState([]);
  const [selectedSession, setSelectedSession] = useState(null);
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const { currentUser, logout } = useAuth();
  const socket = useSocket();
  const navigate = useNavigate();

  useEffect(() => {
    fetchSessions();
  }, []);

  useEffect(() => {
    if (!socket || !selectedSession) return;

    // Listen for real-time updates
    socket.on('pollPublished', (pollData) => {
      setPolls(prev => prev.map(p => p.id === pollData.id ? pollData : p));
    });

    socket.on('newResponse', (responseData) => {
      // Update polls with new response
      setPolls(prev => prev.map(poll => {
        if (poll.id === responseData.poll_id) {
          return {
            ...poll,
            responses: [...(poll.responses || []), responseData]
          };
        }
        return poll;
      }));
    });

    return () => {
      socket.off('pollPublished');
      socket.off('newResponse');
    };
  }, [socket, selectedSession]);

  const fetchSessions = async () => {
    try {
      const token = localStorage.getItem('pollHostToken');
      const response = await fetch(process.env.REACT_APP_API_URL + '/api/host/sessions', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (response.ok) {
        const data = await response.json();
        setSessions(data);
        if (data.length > 0 && !selectedSession) {
          setSelectedSession(data[0]);
          fetchPolls(data[0].id);
        }
      }
    } catch (error) {
      console.error('Error fetching sessions:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPolls = async (sessionId) => {
    try {
      const token = localStorage.getItem('pollHostToken');
      const response = await fetch(
        `${process.env.REACT_APP_API_URL}/api/host/sessions/${sessionId}`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );

      if (response.ok) {
        const data = await response.json();
        setPolls(data.polls || []);
      }
    } catch (error) {
      console.error('Error fetching polls:', error);
    }
  };

  const createSession = async () => {
    try {
      const token = localStorage.getItem('pollHostToken');
      const response = await fetch(process.env.REACT_APP_API_URL + '/api/host/sessions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ name: `Session ${new Date().toLocaleString()}` })
      });

      if (response.ok) {
        const newSession = await response.json();
        setSessions(prev => [...prev, newSession]);
        setSelectedSession(newSession);
        fetchPolls(newSession.id);
        
        // Emit socket event if needed
        if (socket) {
          socket.emit('sessionCreated', newSession);
        }
      }
    } catch (error) {
      console.error('Error creating session:', error);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/host/login');
  };

  if (loading) {
    return <div className="loading">Loading...</div>;
  }

  return (
    <div className="host-dashboard">
      <header className="dashboard-header">
        <h1>Polling Host Dashboard</h1>
        <div className="user-info">
          <span>Welcome, {currentUser?.name || currentUser?.email}</span>
          <button onClick={handleLogout}>Logout</button>
        </div>
      </header>

      <div className="session-section">
        <div className="session-selector">
          <h3>Select Session:</h3>
          <select 
            value={selectedSession?.id || ''} 
            onChange={(e) => {
              const session = sessions.find(s => s.id === e.target.value);
              setSelectedSession(session);
              if (session) fetchPolls(session.id);
            }}
          >
            {sessions.map(session => (
              <option key={session.id} value={session.id}>
                {session.name} ({session.session_code})
              </option>
            ))}
          </select>
          <button onClick={createSession} className="create-session-btn">
            Create New Session
          </button>
        </div>

        {selectedSession && (
          <div className="active-session">
            <h2>Active Session: {selectedSession.session_code}</h2>
            <p>Share this code with participants: {selectedSession.session_code}</p>
            <button onClick={() => navigator.clipboard.writeText(selectedSession.session_code)}>
              Copy Code
            </button>
          </div>
        )}
      </div>

      {selectedSession && (
        <>
          <div className="dashboard-tabs">
            <button 
              className={activeTab === 'polls' ? 'active' : ''}
              onClick={() => setActiveTab('polls')}
            >
              Manage Polls
            </button>
            <button 
              className={activeTab === 'results' ? 'active' : ''}
              onClick={() => setActiveTab('results')}
            >
              Live Results
            </button>
            <button 
              className={activeTab === 'session' ? 'active' : ''}
              onClick={() => setActiveTab('session')}
            >
              Session Settings
            </button>
          </div>

          <div className="tab-content">
            {activeTab === 'polls' && (
              <PollManager 
                socket={socket} 
                session={selectedSession} 
                polls={polls} 
                onPollsChange={setPolls}
              />
            )}
            {activeTab === 'results' && (
              <RealTimeResults polls={polls} />
            )}
            {activeTab === 'session' && (
              <SessionManager session={selectedSession} />
            )}
          </div>
        </>
      )}
    </div>
  );
};

export default HostDashboard;