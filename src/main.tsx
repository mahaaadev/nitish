import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { LockScreen } from './components/LockScreen';
import './index.css';

const Root: React.FC = () => {
  const [unlocked, setUnlocked] = useState(
    () => sessionStorage.getItem('xm_unlocked') === '1',
  );
  const unlock = () => {
    sessionStorage.setItem('xm_unlocked', '1');
    setUnlocked(true);
  };
  return unlocked ? <App /> : <LockScreen onUnlock={unlock} />;
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <Root />
  </React.StrictMode>
);
