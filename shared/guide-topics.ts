// Guide topics (approved Dec 15, 2026): every guide assigned to exactly one
// topic, primary relevance wins. Order within a topic is deliberate — the
// front page shows all of them. Used by home.tsx, guides.tsx, server/seo.ts.
export interface GuideTopic {
  id: string;
  title: string;
  zhTitle: string;
  description: string;
  zhDescription: string;
  slugs: string[];
}

export const GUIDE_TOPICS: GuideTopic[] = [
  {
    id: "mini-pc",
    title: "Mini-PC",
    zhTitle: "迷你主机",
    description: "Start here — picking the box, the CPU, and what it costs to run.",
    zhDescription: "从这里开始——选主机、选 CPU，以及运行成本。",
    slugs: [
      "best-mini-pc-for-homelab",
      "mini-pc-cpu-guide",
      "mini-pc-proxmox-setup",
      "mini-pc-proxmox-cluster",
      "mini-pc-opnsense-firewall",
      "homelab-beginners-guide",
      "homelab-under-500",
      "homelab-power-consumption",
    ],
  },
  {
    id: "nas-storage",
    title: "NAS & Storage",
    zhTitle: "NAS 与存储",
    description: "Synology, DIY NAS, and the operating systems that run them.",
    zhDescription: "Synology、自建 NAS，以及运行它们的系统。",
    slugs: [
      "truenas-vs-unraid",
      "synology-vs-diy-nas",
      "synology-vs-ugreen-nas",
      "first-synology-nas-buying-guide",
      "marius-hosting-beginner-synology-guides",
      "synology-ssd-cache-guide",
      "synology-backup-rsync-server",
      "best-docker-apps-synology-nas",
    ],
  },
  {
    id: "networking",
    title: "Networking",
    zhTitle: "网络",
    description: "Firewalls, VPNs, reverse proxies, and ad blocking.",
    zhDescription: "防火墙、VPN、反向代理与广告拦截。",
    slugs: [
      "pfsense-vs-opnsense",
      "tailscale-vs-wireguard",
      "tailscale-vs-cloudflare-tunnel",
      "tailscale-subnet-router-guide",
      "nginx-proxy-manager-vs-traefik",
      "pi-hole-vs-adguard-home",
    ],
  },
  {
    id: "virtualization-docker",
    title: "Virtualization & Docker",
    zhTitle: "虚拟化与 Docker",
    description: "Hypervisors, containers, and the hardware to run them on.",
    zhDescription: "虚拟化平台、容器，以及运行它们的硬件。",
    slugs: [
      "proxmox-vs-unraid",
      "esxi-vs-proxmox",
      "docker-vs-lxc",
      "portainer-vs-dockge",
      "netdata-vs-prometheus-grafana",
      "best-proxmox-containers-to-run-first",
      "best-used-servers-homelab",
      "zimaos-vs-casaos",
      "fydeos-vs-zimaos",
    ],
  },
  {
    id: "media",
    title: "Media",
    zhTitle: "媒体",
    description: "Media servers and self-hosted photo libraries.",
    zhDescription: "媒体服务器与自托管照片库。",
    slugs: [
      "plex-vs-jellyfin",
      "jellyfin-on-synology-docker",
      "immich-vs-nextcloud-photos",
      "immich-vs-photoprism",
      "immich-vs-synology-photos",
    ],
  },
  {
    id: "home-automation",
    title: "Home Automation",
    zhTitle: "智能家居",
    description: "Home Assistant and the self-hosted apps you run day to day.",
    zhDescription: "Home Assistant 与你每天真正会运行的自托管应用。",
    slugs: [
      "home-assistant-vs-openhab",
      "home-assistant-vm-on-synology",
      "self-hosted-apps-list",
      "joplin-vs-standard-notes-vs-trilium",
      "ollama-local-ai-vram-guide",
      "self-hosting-rustdesk-server",
    ],
  },
];
