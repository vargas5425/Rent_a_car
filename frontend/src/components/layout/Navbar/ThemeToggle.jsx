import { useState, useEffect } from 'react';

export default function ThemeToggle() {
  const [isDark, setIsDark] = useState(() => {
    if (typeof window === 'undefined') return false;
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) return savedTheme === 'dark';
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    localStorage.setItem('theme', isDark ? 'dark' : 'light');
  }, [isDark]);

  const toggleTheme = () => setIsDark((prev) => !prev);

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="rc-theme"
      role="switch"
      aria-checked={isDark}
      aria-label="Cambiar entre modo claro y modo oscuro"
    >
      <span className="rc-theme__opt rc-theme__opt--work">
        <i className="fa fa-sun-o" aria-hidden="true"></i> Work
      </span>
      <span className="rc-theme__opt rc-theme__opt--sleep">
        <i className="fa fa-moon-o" aria-hidden="true"></i> Sleep
      </span>
      <span className="rc-theme__thumb" aria-hidden="true"></span>
    </button>
  );
}