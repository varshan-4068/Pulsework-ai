import { useState } from 'react';

export default function Insta() {
  const [liked, setLiked] = useState(false);

  return (
    <article style={{ width: '400px', maxWidth: '100%', margin: '20px auto' }}>
      <h1>Hello, World!</h1>
      <img
        src="https://images.unsplash.com/photo-1500530855697-b586d89ba3ee"
        alt="A sunny landscape"
        style={{ width: '400px', maxWidth: '100%', height: '300px', objectFit: 'cover', display: 'block' }}
      />
      <button type="button" onClick={() => setLiked(!liked)}>
        {liked ? '❤️' : '🤍'} Like
      </button>
      <p>
        <strong>sunny_days</strong> Enjoying this view.
      </p>
    </article>
  );
}