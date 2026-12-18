# Open Policy Agent stub — not enforced in Phase A.
# Inference runtime: deny all egress except approved model gateway hosts.
# Ingestion worker: allow only approved source-registry hosts over HTTPS.

package nimble.network

default allow = false

allow {
  input.component == "model_gateway"
  input.host == "approved-model-gateway.example"
}

allow {
  input.component == "ingestion"
  input.protocol == "https"
  input.host_allowlisted == true
}
