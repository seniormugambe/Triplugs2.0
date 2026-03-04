import { MapPin } from 'lucide-react';

interface MapEmbedProps {
  latitude: number;
  longitude: number;
  label?: string;
  zoom?: number;
  className?: string;
}

export function MapEmbed({ latitude, longitude, label, zoom = 14, className = '' }: MapEmbedProps) {
  const apiKey = 'AIzaSyB_LJOYJL-84SMuxNB7LtRGhxEQLjswvy0';
  const query = label ? encodeURIComponent(label) : `${latitude},${longitude}`;
  
  return (
    <div className={`relative w-full ${className}`}>
      <iframe
        width="100%"
        height="100%"
        frameBorder="0"
        style={{ border: 0, minHeight: '300px' }}
        referrerPolicy="no-referrer-when-downgrade"
        src={`https://www.google.com/maps/embed/v1/place?key=${apiKey}&q=${query}&zoom=${zoom}&language=en&region=cn`}
        allowFullScreen
        loading="lazy"
      />
    </div>
  );
}

interface MapLinkProps {
  latitude: number;
  longitude: number;
  label?: string;
  children?: React.ReactNode;
  className?: string;
}

export function MapLink({ latitude, longitude, label, children, className = '' }: MapLinkProps) {
  const url = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}${
    label ? `&query_place_id=${encodeURIComponent(label)}` : ''
  }`;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1 text-primary hover:underline ${className}`}
    >
      {children || (
        <>
          <MapPin className="h-4 w-4" />
          View on Map
        </>
      )}
    </a>
  );
}

interface DirectionsLinkProps {
  latitude: number;
  longitude: number;
  children?: React.ReactNode;
  className?: string;
}

export function DirectionsLink({ latitude, longitude, children, className = '' }: DirectionsLinkProps) {
  const url = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1 text-primary hover:underline ${className}`}
    >
      {children || (
        <>
          <MapPin className="h-4 w-4" />
          Get Directions
        </>
      )}
    </a>
  );
}
