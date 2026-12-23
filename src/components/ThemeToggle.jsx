import { useState } from 'react';
import Icon from './Icons.jsx';
import { currentTheme, saveTheme } from '../utils/theme.js';

export default function ThemeToggle() {
  const [theme, setTheme] = useState(currentTheme);
  const other = theme === 'dark' ? 'light' : 'dark';

  return (
    <button
      type="button"
      onClick={() => {
        saveTheme(other);
        setTheme(other);
      }}
      className="flex h-10 items-center gap-2 -mr-2 rounded px-2 text-sm text-soft transition-colors hover:text-ink"
    >
      <Icon name={other} />
      {other === 'dark' ? 'Dark mode' : 'Light mode'}
    </button>
  );
}
