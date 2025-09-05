// App.js
import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import io from 'socket.io-client';
import { AuthProvider } from './context/Authcontext';
import HostDashboard from './components/HostDashboard/HostDashboard';
import { SocketProvider } from './context/SocketContext';
import HostLogin from './components/HostLogin/HostLongin';
import ParticipantJoin from './components/Participant/ParticipantJoin';
import ParticipantPoll from './components/Participantpoll/ParticipantPoll';
import './App.css';

function App() {
  const [socket, setSocket] = useState(null);

  useEffect(() => {
  // Use SERVER_URL if backend exists; otherwise null
  const SERVER_URL = null; // replace with actual backend URL when available

  if (SERVER_URL) {
    const newSocket = io(SERVER_URL, { transports: ['websocket', 'polling'], withCredentials: true });
    setSocket(newSocket);
    return () => newSocket.close();
  } else {
    setSocket({
      on: () => {},
      emit: () => {},
      disconnect: () => {},
    });
  }
}, []);


  return (
    <div className="App">
      <AuthProvider>
        <SocketProvider socket={socket}>
          <Router>
            <Routes>
              {/* Host Routes */}
              <Route path="/host/login" element={<HostLogin />} />
              <Route path="/host/dashboard" element={<HostDashboard />} />

              {/* Participant Routes */}
              <Route path="/join" element={<ParticipantJoin />} />
              <Route path="/poll/:sessionCode" element={<ParticipantPoll />} />

              {/* Default Route */}
              <Route path="/" element={<Navigate to="/host/login" />} />
            </Routes>
          </Router>
        </SocketProvider>
      </AuthProvider>
    </div>
  );
}

export default App;
