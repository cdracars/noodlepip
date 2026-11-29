# Optional hosting cost model

S240; baseline `ff33eff`; reviewed 2026-11-29. Hypothetical model only: no provider selected, account created or infrastructure purchased. Prices are a dated input, not a quote or capacity guarantee.

## Explicit workload assumptions

Use 1k/10k/100k monthly active users, with an **assumed** 40% daily activity (not a measured industry norm), two uploads and four conditional checks per daily user, thirty days/month. Assume 15% of checks download a changed 180,000-byte snapshot, and 600,000 stored bytes/user across three versions. These byte sizes need measurement: 540,736 UTF-16 library units are not 540KB, and encrypted data must not be assumed compressible. Compression would precede encryption; padding changes this model.

| Metric                                  | 1k MAU | 10k MAU |  100k MAU |
| --------------------------------------- | -----: | ------: | --------: |
| Uploads                                 | 24,000 | 240,000 | 2,400,000 |
| Conditional checks                      | 48,000 | 480,000 | 4,800,000 |
| Total requests                          | 72,000 | 720,000 | 7,200,000 |
| Changed downloads                       |  7,200 |  72,000 |   720,000 |
| Snapshot storage, decimal GB            |    0.6 |       6 |        60 |
| Body egress, decimal GB (headers extra) |  1.296 |   12.96 |     129.6 |

## Illustrative serverless calculation

Rechecked official [Workers](https://developers.cloudflare.com/workers/platform/pricing/) and [R2](https://developers.cloudflare.com/r2/pricing/) pages on 2026-11-29. Model Workers Paid minimum $5, 10M requests/30M CPU-ms included, additional CPU $0.02/M ms. R2 Standard includes 10GB-month, 1M Class A and10M Class B operations; excess storage $0.015/GB-month and Class A $4.50/M, rounded to billing units. R2/Workers egress has no extra bandwidth charge under the cited pages.

Assume one R2 write/upload, one read/check and five CPU-ms/request. The three estimates are **$5 / $5 / $14.87 monthly**, before other services/tax. At100k: $5 base +50GB x$0.015 ($0.75) +two excess million-write billing units ($9) +six million excess CPU-ms ($0.12). The earlier unrounded $12.05 estimate was too low. Extra versions, cleanup writes, listing, authentication and metadata operations could raise the bill. D1 is not treated as a free60GB blob database; any metadata database has its own schema, limits and bill.

## VPS comparison and capacity limits

A VPS gives control over database, backups and network logs, while making patching, restore drills, failover and abuse response the operator's responsibility. A centralized managed service shares operations across users; a self-hosted instance repeats setup/maintenance for each operator. Neither architecture makes server-side private data safe without the separately reviewed client encryption design.

The official [DigitalOcean Basic table](https://www.digitalocean.com/pricing/droplets) was rechecked: $6/month buys1vCPU/1GiB/25GiB disk, $12 buys1vCPU/2GiB/50GiB and $24 buys2vCPU/4GiB/80GiB. Illustratively assigning those plans to the1k/10k/100k scenarios yields **$6/$12/$24 compute-only**. This is a priced scenario, not demonstrated capacity: the100k storage model needs60GB before OS/index/WAL headroom, leaving little room on an80GiB disk, and CPU/durability/availability remain unbenchmarked. Add quoted backups/storage/operations before budgeting. The [Hetzner page](https://www.hetzner.com/cloud/) did not expose a complete regional table in the retrieved view, so no guessed Hetzner SKU quote is retained.

Measure request bursts, CPU, database write amplification, storage/version churn and restore objectives before selecting a tier. Price disks/object backups, monitoring, email/auth, domains, load balancing and traffic/abuse separately. Human moderation, support, incident response and legal/takedown handling are unpriced and may dominate compute. This framework is ready for owner comparison; deployment, sizing and a recurring budget remain decisions.
