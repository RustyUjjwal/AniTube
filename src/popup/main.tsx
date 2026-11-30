import { createRoot } from 'react-dom/client';
import Popup from './Popup';
import '../index.css';
import { applyInitialTheme } from '../core/theme';

applyInitialTheme();
createRoot(document.getElementById('root')!).render(<Popup />);
