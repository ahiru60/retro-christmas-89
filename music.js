// YouTube IFrame Player API Music Controller for "Retrograde" — Virgil Arles (c3Q2Evl8WoU)
// Streams the official YouTube audio cleanly with Play/Pause, Volume, Loop, and reactive Visualizer.

const YOUTUBE_VIDEO_ID = 'c3Q2Evl8WoU';

export class RetroChristmasMusic {
  constructor() {
    this.player = null;
    this.isReady = false;
    this.isPlaying = false;
    this.pendingPlay = false;
    this.volume = 0.85;
    this.onSectionChange = null;
    this.onPlayStateChange = null;

    this.initYouTubePlayer();
  }

  initYouTubePlayer() {
    // Create a subtle 200x150 background container (non-zero size avoids browser iframe throttling)
    let container = document.getElementById('yt-music-host');
    if (!container) {
      container = document.createElement('div');
      container.id = 'yt-music-host';
      container.style.cssText =
        'position:fixed;left:-9999px;top:-9999px;width:200px;height:150px;opacity:0;pointer-events:none;overflow:hidden;';
      const inner = document.createElement('div');
      inner.id = 'yt-music-player';
      container.appendChild(inner);
      document.body.appendChild(container);
    }

    const createPlayer = () => {
      if (this.player || !window.YT || !window.YT.Player) return;
      this.player = new window.YT.Player('yt-music-player', {
        width: '200',
        height: '150',
        videoId: YOUTUBE_VIDEO_ID,
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          loop: 1,
          modestbranding: 1,
          playsinline: 1,
          playlist: YOUTUBE_VIDEO_ID,
          rel: 0,
          origin: window.location.origin
        },
        events: {
          onReady: () => {
            this.isReady = true;
            this.player.setVolume(Math.round(this.volume * 100));
            if (this.pendingPlay) {
              this.pendingPlay = false;
              this.start();
            } else if (this.onSectionChange) {
              this.onSectionChange('READY • PRESS PLAY');
            }
          },
          onStateChange: (event) => {
            const YTState = window.YT.PlayerState;
            if (event.data === YTState.PLAYING) {
              this.isPlaying = true;
              if (this.onSectionChange) this.onSectionChange('♪ PLAYING • VIRGIL ARLES');
              if (this.onPlayStateChange) this.onPlayStateChange(true);
            } else if (event.data === YTState.PAUSED) {
              this.isPlaying = false;
              if (this.onSectionChange) this.onSectionChange('PAUSED // TAPE HOLD');
              if (this.onPlayStateChange) this.onPlayStateChange(false);
            } else if (event.data === YTState.BUFFERING) {
              if (this.onSectionChange) this.onSectionChange('BUFFERING TAPE...');
            } else if (event.data === YTState.ENDED) {
              // Ensure seamless looping
              this.player.seekTo(0);
              this.player.playVideo();
            }
          },
          onError: (e) => {
            console.warn('YouTube Player error:', e.data);
            if (this.onSectionChange) this.onSectionChange('YT PLAYER ERROR (OPEN IN BROWSER)');
          }
        }
      });
    };

    if (window.YT && window.YT.Player) {
      createPlayer();
    } else {
      const prevCallback = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        if (prevCallback) prevCallback();
        createPlayer();
      };
      if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        tag.async = true;
        document.head.appendChild(tag);
      }
    }
  }

  start() {
    if (!this.isReady || !this.player) {
      this.pendingPlay = true;
      this.isPlaying = true;
      if (this.onSectionChange) this.onSectionChange('LOADING YOUTUBE TRACK...');
      return;
    }
    this.player.unMute();
    this.player.setVolume(Math.round(this.volume * 100));
    this.player.playVideo();
    this.isPlaying = true;
  }

  pause() {
    this.pendingPlay = false;
    this.isPlaying = false;
    if (this.isReady && this.player) {
      this.player.pauseVideo();
    }
  }

  toggle() {
    if (this.isPlaying) {
      this.pause();
    } else {
      this.start();
    }
    return this.isPlaying;
  }

  setVolume(val) {
    this.volume = Math.max(0, Math.min(1, val));
    if (this.isReady && this.player) {
      this.player.setVolume(Math.round(this.volume * 100));
      if (this.volume > 0) this.player.unMute();
    }
  }

  // Smooth rhythmic visualizer envelope while YouTube track plays
  getFrequencyData(targetArray) {
    if (!this.isPlaying) {
      for (let i = 0; i < targetArray.length; i++) {
        targetArray[i] = Math.max(0, targetArray[i] - 14);
      }
      return 0;
    }
    const t = performance.now() * 0.001;
    const beat = Math.pow(Math.max(0, Math.sin(t * Math.PI * 1.95)), 2);
    let lowSum = 0;
    for (let i = 0; i < targetArray.length; i++) {
      const wave =
        0.42 +
        0.34 * Math.sin(t * (3.1 + i * 0.55) + i * 0.9) +
        0.24 * Math.cos(t * (5.4 - i * 0.22) + i * 1.3);
      const shaped = Math.max(0.08, Math.min(1, (wave * 0.65 + beat * 0.45) * (1 - i / (targetArray.length * 1.45))));
      const val = Math.floor(shaped * 235 * Math.max(0.2, this.volume));
      targetArray[i] = val;
      if (i < 8) lowSum += val;
    }
    return lowSum / (8 * 255);
  }
}
