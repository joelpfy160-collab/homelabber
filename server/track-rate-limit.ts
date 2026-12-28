const WINDOW_MS = 60_000;
const MAX_REQUESTS = 30;

export class TrackRateLimit {
  private requests = new Map<string, number[]>();
  private nextCleanup = 0;

  allow(ip: string, now = Date.now()): boolean {
    if (now >= this.nextCleanup) {
      this.requests.forEach((timestamps, key) => {
        const recent = timestamps.filter((t) => t > now - WINDOW_MS);
        if (recent.length === 0) this.requests.delete(key);
        else this.requests.set(key, recent);
      });
      this.nextCleanup = now + WINDOW_MS;
    }
    let recent = this.requests.get(ip) || [];
    recent = recent.filter((t) => t > now - WINDOW_MS);
    this.requests.set(ip, recent);
    if (recent.length >= MAX_REQUESTS) return false;
    recent.push(now);
    return true;
  }
}
