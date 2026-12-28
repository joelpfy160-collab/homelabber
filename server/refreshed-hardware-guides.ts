// Prices are observations, not guaranteed offers. Keep source links with the copy.
export const refreshedHardwareGuides = [
  {
    slug: "best-mini-pc-for-homelab",
    title: "Best Mini PCs for Your Homelab in 2026",
    category: "Hardware Guide",
    metaDescription: "Compare 2026 homelab mini-PC picks with checked prices, model-specific specs, upgrade limits, and concise verdicts for Proxmox and self-hosting.",
    content: `## Best Mini PCs for Your Homelab in 2026

### Quick verdict

**Buy a refurbished Lenovo M920q for an expandable starter lab; consider the Dell 3070 Micro when its delivered price is lower. Choose the Beelink EQ14 N150 for a new, light-duty host with the specific dual-2.5GbE configuration checked below—not for maximum VM capacity.**

This is a specification-and-price-based shortlist, not a hands-on benchmark review. Prices checked October 5, 2026, in US dollars. Refurbished condition, configuration, shipping, taxes, and availability change the final price. The cheapest listed condition is not guaranteed to be in stock.

### Compact comparison

| Pick | CPU / included memory and storage | Network / expansion | Observed price |
| --- | --- | --- | --- |
| Lenovo ThinkCentre M920q, refurbished | i5-8500T, 6 cores/6 threads; listing base 8GB / 256GB NVMe | 1GbE; two SO-DIMMs; optional PCIe riser | $249.99–$329.99, condition/configuration dependent |
| Dell OptiPlex 3070 Micro, refurbished | i5-9500T; listing base 8GB / 256GB NVMe | Two SO-DIMMs; up to 32GB officially documented | $254.98–$301.98, condition/configuration dependent |
| Beelink EQ14 N150, new | N150, 4 cores/4 threads, up to 3.6GHz; 16GB DDR4 / 500GB SSD | Selected listing: dual 2.5GbE; two M.2 storage slots | $385; selected configuration marked pre-order |

Prices above are observations from the linked sources, not historical launch prices or barebones prices. The business PCs need a memory upgrade for a comfortable multi-VM lab; include that cost before comparing them with a complete 16GB system.

### Lenovo M920q: best expandable starter pick

The i5-8500T offers six cores and six threads, with a 2.1GHz base clock and up to 3.5GHz turbo. Lenovo documents two DDR4 SO-DIMM slots and up to 32GB in its tested configurations. Community reports of larger capacities are not the same as manufacturer validation.

Storage supports one M.2 SSD plus a 2.5-inch SATA drive. The optional low-profile PCIe expansion requires the correct riser, bracket, and compatible card; do not assume those parts ship with a refurbished unit. Lenovo states that a PCIe card and the 2.5-inch drive are mutually exclusive.

**Verdict:** Good for learning Proxmox and adding a supported network card later. Buy only after checking the included power adapter, BIOS access, SSD health, RAM layout, and return policy. Do not call it dual-NIC out of the box.

### Dell OptiPlex 3070 Micro: best straightforward alternative

The checked refurb listing specifies an i5-9500T, 8GB DDR4, and a 256GB NVMe SSD. Dell documents two SO-DIMM slots and a 32GB maximum for this model. This is a model-specific recommendation, not a claim that every OptiPlex Micro supports the same memory, storage, or processor.

An 8GB configuration is adequate for initial Linux experiments, but budget for 16GB or 32GB when adding multiple guests. Ask whether the memory is one module or two before buying an upgrade.

**Verdict:** Choose it over the Lenovo when condition, warranty, and the upgraded total are better. Do not pay a premium merely for the newer CPU generation, and do not assume a second Ethernet port is included.

### Beelink EQ14 N150: best new light-duty option on this shortlist

The manufacturer listing checked here offers 16GB DDR4, a 500GB SSD, and dual 2.5GbE at $385, with the selected configuration marked pre-order. The N150 has four cores/four threads and up to 3.6GHz turbo. Beelink specifies up to 16GB RAM for this system.

Important detail: Beelink says the supplied SSD is SATA III even though the machine offers M.2 PCIe expansion. M.2 describes a form factor; it does not automatically mean the installed drive is NVMe. Confirm slot compatibility and the supplied drive before ordering upgrades.

Older EQ14 listings advertise dual gigabit ports, so verify the exact SKU rather than transferring the current listing's 2.5GbE specification to every unit. This is an actively cooled machine; low noise is not the same as fanless.

**Verdict:** A reasonable new-system choice for DNS, monitoring, and a modest container stack. At $385 it is not the old $150–$200 bargain recommendation, and its documented RAM ceiling makes it a weaker choice for a growing VM lab.

### What changed from the 2025 guide?

- Replaced broad family-level recommendations with three specific, priced configurations.
- Removed unsupported blanket 64GB, dual-NIC, fanless, and measured-idle-power claims.
- Replaced the older EQ12/EQ13 budget recommendation with an explicitly priced EQ14 option and its tradeoffs.
- Removed the unverified $400–$500 multi-node cluster examples. Start with one adequately equipped node before buying several under-equipped machines.

### Choose for the workload, not the badge

For Docker, a supported Linux installation on one machine is enough. For learning VMs, start with Proxmox and reserve memory for the host; RAM and storage usually limit a small lab before the CPU does. Read [Docker vs LXC](/guides/docker-vs-lxc) and [Proxmox vs Unraid](/guides/proxmox-vs-unraid) before choosing the software.

None of these tiny systems is a substitute for a multi-bay NAS. Keep application backups on another device. A second internal SSD is useful but shares the same power supply, enclosure, and failure risks.

### Pre-purchase checklist

1. Confirm the exact CPU, installed RAM, populated slots, SSD interface, and adapter.
2. Check current BIOS/firmware availability and Linux support for the NIC.
3. Ask about BIOS passwords and refurbished drive health.
4. Add RAM, backup storage, tax, and delivery to the total.
5. Measure wall power under your own workload; CPU power ratings are not whole-system idle consumption.

For a complete starter budget rather than only a computer, see [Build a Homelab for Under $500](/guides/homelab-under-500).

### Sources and price checks

- [Lenovo M920 Tiny official specifications](https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M920_Tiny/ThinkCentre_M920_Tiny_Spec.pdf): CPU, official memory configurations, storage, Ethernet, and PCIe restrictions.
- [PCLiquidations mini-PC listings](https://www.pcliquidations.com/mini-pcs): M920q and Dell 3070 Micro observed price ranges and base configurations.
- [Dell OptiPlex 3070 Micro specifications](https://www.dell.com/en-us/shop/desktop-computers/optiplex-3070-micro-desktop/spd/optiplex-3070-micro): model-specific memory slots and capacity.
- [Beelink EQ14 N150 manufacturer listing](https://www.bee-link.com/products/beelink-eq14-n150): current selected configuration, price, pre-order status, RAM limit, and storage details.

**Bottom line:** Compare complete, delivered configurations. A refurbished business mini PC remains the more flexible learning platform; the EQ14 is an alternative for a smaller, simpler workload, not an automatic value winner.`,
  },
  {
    slug: "homelab-under-500",
    title: "Build a Homelab for Under $500: A Complete Guide",
    category: "Budget Build",
    metaDescription: "Build a 2026 starter homelab under $500 with a realistic itemized budget, refurbished mini-PC options, backup storage, and a practical setup checklist.",
    content: `## Build a Homelab for Under $500

### Quick verdict

**Start with one refurbished business mini PC, upgrade memory only as needed, and reserve money for an independent backup. Reuse your router and monitor. A rack server or cluster is not the best default for a first $500 lab.**

Refreshed October 5, 2026. US-dollar prices below distinguish observed computer listings from planning allowances. This is a purchasing plan, not a guaranteed live shopping basket. The budget assumes you already have internet service, a router with a spare Ethernet port, and a monitor/keyboard for installation.

### Compare the three approaches

| Approach | Cost basis | Good fit | Verdict |
| --- | --- | --- | --- |
| Refurbished Lenovo M920q | Observed $249.99–$329.99 before upgrades | Linux, containers, a few modest VMs | Recommended; keep the configured host near $300 |
| Refurbished Dell 3070 Micro | Observed $254.98–$301.98 before upgrades | Same starter workloads | Substitute when condition and delivered cost are better |
| New Beelink EQ14 N150 | Observed $385; 16GB / 500GB, selected SKU pre-order | Light services; selected dual-2.5GbE version | Leaves too little room for extras at this price |

The two refurbished listing bases include 8GB RAM and a 256GB NVMe SSD. The M920q uses an i5-8500T; the Dell uses an i5-9500T. Do not mistake these prices for 16GB or 32GB configurations.

### A realistic $470 spending plan

| Item | Budget cap | What to check |
| --- | --- | --- |
| Refurbished M920q, 8GB / 256GB, adapter included | $250 | Buy only if a suitable condition is available at this price |
| Compatible RAM upgrade to at least 16GB total | $50 | Allowance, not a quoted offer; check occupied slots |
| Independent USB backup drive, at least 1TB | $80 | Allowance; capacity must cover your actual protected data |
| Ethernet cable and installation USB stick | $15 | Reuse these if available |
| Tax and shipping reserve | $75 | Location-dependent; check the final checkout total |
| **Planned total** | **$470** | **$30 remains before reaching $500** |

The observed Lenovo range starts at $249.99, rounded up to $250 in the plan. This plan is conditional on finding that base configuration near the cap. At $329.99, the same allowances total $549.99—so do not describe that checkout as an under-$500 build. Wait for a suitable listing, reuse equipment, or choose a lower delivered-cost alternative.

The RAM and backup allocations are purchase ceilings rather than verified product quotes. If a reliable compatible part exceeds its allowance, recalculate before ordering. Keep backups in the plan; defer an optional switch or second node instead.

### Why one node is enough

One machine lets you learn installation, networking, containers, updates, and restore procedures without simultaneously learning clustering. Start with DNS filtering, Uptime Kuma, and a small Linux guest. Add heavier photo indexing or media workloads only after measuring memory, disk, and CPU use.

There is no honest fixed promise that this hardware runs a particular number of VMs: guest memory, databases, background processing, and media transcoding change requirements substantially.

### Software and first setup

1. Check the refurb return window, test the RAM and SSD, and update firmware using official instructions.
2. Back up anything on the machine before installing an OS; installation can erase the disk.
3. Install Proxmox VE for virtualization practice, or a supported Debian/Ubuntu server release plus Docker for simpler application hosting. Do not buy an OS license for this plan.
4. Reserve the server's address in your router and connect it by Ethernet.
5. Create one small test service, document persistent-data locations, and configure backups before adding more applications.
6. Restore a test backup to confirm that recovery actually works.
7. Keep management interfaces private. Use a private VPN for remote administration rather than forwarding the hypervisor console to the internet.

See [the beginner guide](/guides/homelab-beginners-guide), [Pi-hole vs AdGuard Home](/guides/pi-hole-vs-adguard-home), and [Tailscale vs Cloudflare Tunnel](/guides/tailscale-vs-cloudflare-tunnel) for the next decisions.

### Networking: reuse first

A single host does not need a managed switch, a second NIC, or a replacement router. Use the existing LAN initially. Add VLAN-capable equipment only when you have a concrete segmentation project and have checked compatibility end to end.

The M920q's optional PCIe network expansion is not included by default and can conflict with its 2.5-inch drive bay. A USB NIC may be useful for experiments, but check driver support and reliability before making it your household's critical firewall connection.

### Backups and electricity are separate costs

The USB drive creates an independent copy, not a complete disaster-recovery strategy. Keep another offline or offsite copy of irreplaceable files. A single internal disk, a mirror, or a VM snapshot is not a substitute for a backup.

Electricity is a recurring cost outside the $500 purchase ceiling. For illustration—not a measured result for these machines—a system averaging 15W uses 131.4kWh per year. At $0.20/kWh that is $26.28 annually; at 100W it is $175.20. Measure your actual system and use your local tariff.

### What to postpone

- A rack server: cheap acquisition can hide noise, drive, adapter, and electricity costs.
- A multi-node cluster: additional machines do not automatically provide useful high availability.
- A UPS: worthwhile for important services, but not included in this budget; price one separately before relying on the lab for essential work.
- A large media archive: 256GB primary storage and a modest backup drive are starter capacity, not a NAS build.

### Sources and buying rules

[PCLiquidations' current mini-PC listings](https://www.pcliquidations.com/mini-pcs) supplied the observed M920q and Dell price ranges and base specifications. [Lenovo's specifications](https://psref.lenovo.com/syspool/Sys/PDF/ThinkCentre/ThinkCentre_M920_Tiny/ThinkCentre_M920_Tiny_Spec.pdf) document the M920q's memory and expansion limits. [Beelink's EQ14 listing](https://www.bee-link.com/products/beelink-eq14-n150) supplied the new-system comparison.

For detailed model tradeoffs, read [Best Mini PCs for Your Homelab in 2026](/guides/best-mini-pc-for-homelab). Check condition, warranty, included adapter, shipping, and final configuration—not just the headline price.

**Bottom line:** Under $500 is achievable as a disciplined one-node purchase, not as a promise of unlimited services. Keep the computer plus RAM near $300, protect the data, and expand only when a measured limit justifies it.`,
  },
];
