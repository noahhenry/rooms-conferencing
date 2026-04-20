import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Home from './pages/Home';
import HostRoom from './pages/HostRoom';
import GuestJoin from './pages/GuestJoin';
import GuestWaiting from './pages/GuestWaiting';
import Conference from './pages/Conference';

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/room/:code/host" element={<HostRoom />} />
        <Route path="/room/:code/join" element={<GuestJoin />} />
        <Route path="/room/:code/waiting" element={<GuestWaiting />} />
        <Route path="/conference/:code" element={<Conference />} />
      </Routes>
    </BrowserRouter>
  );
}
