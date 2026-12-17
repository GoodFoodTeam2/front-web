type Props = { imageUrl: string | null; emoji: string };

export function Artwork({ imageUrl, emoji }: Props) {
  return (
    <span className="artwork" aria-hidden="true">
      {imageUrl ? <img src={imageUrl} alt="" loading="lazy" /> : emoji}
    </span>
  );
}
