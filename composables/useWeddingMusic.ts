type StartPlaybackHandler = () => void | Promise<void>

let registeredStarter: StartPlaybackHandler | null = null

/**
 * Shared music playback bridge so clicking the wedding envelope
 * synchronously starts the VinylMusicPlayer inside the user's click gesture
 * (required by iOS Safari & Chrome autoplay policies).
 */
export function useWeddingMusic() {
  function registerMusicStarter(fn: StartPlaybackHandler) {
    registeredStarter = fn
  }

  function unregisterMusicStarter(fn: StartPlaybackHandler) {
    if (registeredStarter === fn) {
      registeredStarter = null
    }
  }

  function startMusicOnUserGesture() {
    if (registeredStarter) {
      try {
        void registeredStarter()
      } catch {
        // Ignore browser autoplay rejection gracefully
      }
    }
  }

  return {
    registerMusicStarter,
    unregisterMusicStarter,
    startMusicOnUserGesture
  }
}
