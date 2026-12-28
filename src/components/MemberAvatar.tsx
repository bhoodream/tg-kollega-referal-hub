import React, { useState } from 'react'
import { AppIcon } from './icons/AppIcon'

type MemberAvatarProps = {
  photoUrl?: string | null
  className?: string
}

export const MemberAvatar: React.FC<MemberAvatarProps> = ({
  photoUrl,
  className = 'h-9 w-9',
}) => {
  const [photoFailed, setPhotoFailed] = useState(false)
  const showPhoto = Boolean(photoUrl) && !photoFailed

  return (
    <span
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent/15 text-accent ${className}`}
    >
      {showPhoto ? (
        <img
          src={photoUrl ?? undefined}
          alt=""
          className="h-full w-full object-cover"
          onError={() => setPhotoFailed(true)}
        />
      ) : (
        <AppIcon name="User" size="sm" />
      )}
    </span>
  )
}
