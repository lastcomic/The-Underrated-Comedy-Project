import { createRoot } from 'react-dom/client';
import { setAuthTokenGetter } from '@workspace/api-client-react';

import App from './App';
import './index.css';

// Use localStorage token instead of cookies — works reliably inside iframes
setAuthTokenGetter(() => localStorage.getItem('admin_token'));

createRoot(document.getElementById('root')!).render(<App />);
