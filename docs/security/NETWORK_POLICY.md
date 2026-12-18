# Network Policy

## Default-deny egress

| Plane | Allowed destinations |
|-------|---------------------|
| Sandbox runtime | None external (mock only) |
| Regulatory ingestion | Allowlisted official source hosts (separate worker) |
| Model gateway | Approved provider endpoints only |
| Integration gateway | Approved vendor API hosts only |
| Production agent workers | **No direct egress** — gateway only |

## Blocked always

Private IP ranges, loopback, link-local, cloud metadata (`169.254.169.254`), internal DNS, unauthorized redirects, DNS rebinding.

## Telemetry fields (required when gateway active)

`event_id, timestamp, tenant_id, agent_id, run_id, source_workload, destination_hostname, destination_ip, destination_port, protocol, connection_result, bytes_sent, bytes_received, data_classification, policy_decision_id, approved_purpose`

Network telemetry does **not** decrypt TLS payloads.
