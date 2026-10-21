import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

const roomId = new URLSearchParams(location.search).get('room') ?? 'default';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App roomId={roomId} />
  </StrictMode>,
);
