import {
  CloudFogIcon,
  CloudIcon,
  CloudLightningIcon,
  CloudMoonIcon,
  CloudMoonRainIcon,
  CloudRainIcon,
  CloudSnowIcon,
  CloudSunIcon,
  CloudSunRainIcon,
  CloudyIcon,
  MoonIcon,
  SunIcon,
  type LucideIcon,
} from 'lucide-react';

const icons: Record<string, LucideIcon> = {
  '01d': SunIcon,
  '01n': MoonIcon,
  '02d': CloudSunIcon,
  '02n': CloudMoonIcon,
  '03d': CloudIcon,
  '03n': CloudIcon,
  '04d': CloudyIcon,
  '04n': CloudyIcon,
  '09d': CloudSunRainIcon,
  '09n': CloudMoonRainIcon,
  '10d': CloudRainIcon,
  '10n': CloudRainIcon,
  '11d': CloudLightningIcon,
  '11n': CloudLightningIcon,
  '13d': CloudSnowIcon,
  '13n': CloudSnowIcon,
  '50d': CloudFogIcon,
  '50n': CloudFogIcon,
};

export function WeatherIcon({ name, className }: { name: string; className?: string }) {
  const Icon = icons[name];

  return Icon ? <Icon className={className} /> : null;
}
