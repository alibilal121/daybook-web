import { useState } from "react";
import { mediaUrl } from "../../lib/mediaUrl";
export function ProfileCover({ url, children }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="profile-cover relative h-[220px] w-full">
      {url && !failed && (
        <img
          key={url}
          src={mediaUrl(url)}
          alt=""
          onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-paper"
        aria-hidden="true"
      />
      {children}
    </div>
  );
}
export function ProfileAvatarRing({ children }) {
  return (
    <div className="inline-flex rounded-full bg-gradient-to-br from-pine to-accent p-[3px] shadow-soft">
      <div className="rounded-full bg-paper p-[3px]">{children}</div>
    </div>
  );
}
