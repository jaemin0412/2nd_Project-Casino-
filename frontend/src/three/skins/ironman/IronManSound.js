export class IronManSound {
  constructor() {
    this.flight = new Audio('/audio/sfx/ironman-flight.mp3');
    this.flight.loop = true;
    this.flight.volume = 0.4;

    this.beam = new Audio('/audio/sfx/beamsound-2x.mp3');
    this.beam.volume = 0.7;
    this.isFlying = false;
  }

  setFlying(flying) {
    if (this.isFlying === flying) return;
    this.isFlying = flying;

    if (flying) {
      this.flight.play().catch(() => {});
    } else {
      this.flight.pause();
      this.flight.currentTime = 0;
    }
  }

  fireBeam() {
    this.beam.currentTime = 0;
    this.beam.play().catch(() => {});
  }

  stop() {
    this.setFlying(false);
    this.beam.pause();
    this.beam.currentTime = 0;
  }
}
