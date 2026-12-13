import Image from 'next/image';
import { artUrl, type ArtId } from '@/lib/game/art';

interface MiniatureProps {
  art: ArtId;
  className?: string;
  label?: string;
}

export function Miniature({ art, className = 'size-12', label = '' }: MiniatureProps) {
  return (
    <Image
      className={`miniature ${className}`}
      src={artUrl(art)}
      alt={label}
      width={128}
      height={128}
      sizes="128px"
      referrerPolicy="no-referrer"
      data-art={art}
      draggable={false}
    />
  );
}
