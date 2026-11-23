import { useEffect, useState } from 'react';

const format = new Intl.DateTimeFormat('en-US', {
  weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true,
  timeZoneName: 'short',
});

// Clock ticks update only this text, and only while the desktop clock is visible.
export default function NavigationClock() {
  const [time, setTime] = useState(() => new Date());
  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1600px)');
    let timer: ReturnType<typeof setInterval> | undefined;
    const update = () => {
      clearInterval(timer);
      if (desktop.matches && document.visibilityState !== 'hidden') {
        setTime(new Date());
        timer = setInterval(() => setTime(new Date()), 1000);
      }
    };
    desktop.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    update();
    return () => {
      clearInterval(timer);
      desktop.removeEventListener('change', update);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return <>{format.format(time).replace(',', '')} (PST)</>;
}
