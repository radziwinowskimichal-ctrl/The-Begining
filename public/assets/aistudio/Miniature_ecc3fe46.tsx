import { artUrl, type ArtId } from '../game/art';

interface MiniatureProps {
  art: ArtId;
  className?: string;
  label?: string;
}

export function Miniature({ art, className = 'size-12', label = '' }: MiniatureProps) {
  return (
    <img
      className={`miniature ${className}`}
      src={artUrl(art)}
      alt={label}
      data-art={art}
      draggable={false}
    />
  );
}