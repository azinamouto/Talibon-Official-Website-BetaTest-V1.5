import { useState } from "react";
import { Cloud } from "lucide-react";
import { Link } from "react-router-dom";
import s from "./HomeSections.module.css";

type WeatherReadings = {
  temperatureC?: number;
  humidity?: number;
  windKmh?: number;
  hourly?: { time: string; temperatureC: number }[];
};

export default function HomeWeatherCard({ temperatureC, humidity, windKmh, hourly }: WeatherReadings) {
  const [unit, setUnit] = useState<"C" | "F">("C");
  const temperature = (c: number) => Math.round(unit === "F" ? c * 9 / 5 + 32 : c) + "°" + unit;
  return <article className={s.conditions}>
    <div className={s.units} role="group" aria-label="Weather units">
      {(["C", "F"] as const).map(value => <button type="button" key={value}
        aria-pressed={unit === value} onClick={() => setUnit(value)}>°{value}</button>)}
    </div>
    <div><Cloud size={56} aria-hidden="true" /><div>
      <h3>{temperatureC === undefined ? "Weather unavailable" : temperature(temperatureC)}</h3>
      <p>Talibon, Bohol</p>
    </div></div>
    <p className={s.readings}>Humidity {humidity === undefined ? "unavailable" : humidity + "%"} · Wind {windKmh === undefined ? "unavailable" : unit === "F" ? Math.round(windKmh * 0.621) + " mph" : windKmh + " km/h"}</p>
    {hourly?.length ? <ul>{hourly.map(hour => <li key={hour.time}>{hour.time} {temperature(hour.temperatureC)}</li>)}</ul> : <p>Hourly forecast unavailable</p>}
    <Link to="/news/advisories">View public advisories</Link>
  </article>;
}
