export const clubPath = '/play/midnight-motor-club'
export const midnightPublished = process.env.NEXT_PUBLIC_MIDNIGHT_MODE === 'public'
export const midnightPreview = process.env.NEXT_PUBLIC_MIDNIGHT_MODE === 'preview'
export const clubhouse = midnightPublished || midnightPreview
export const raceNight = clubhouse && process.env.NEXT_PUBLIC_MIDNIGHT_LIVE === '1'
export const openInvitations = raceNight && process.env.NEXT_PUBLIC_MIDNIGHT_HOSTING === '1'
export const keeperEnabled = clubhouse && process.env.NEXT_PUBLIC_KEEPER === '1'
