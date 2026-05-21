#!/bin/sh
# MIA Frontend container entrypoint.
#
# Why this script exists: App Runner injects its own HOSTNAME env var
# inside the container (set to the EC2 internal hostname, e.g.
# `ip-10-90-11-221.us-west-2.compute.internal`). Next.js 16's standalone
# server.js does:
#
#     const hostname = process.env.HOSTNAME || '0.0.0.0'
#
# So with App Runner's HOSTNAME, Next.js binds to that specific
# hostname only. The App Runner load balancer probes via a different
# path and the connection refuses, which surfaces as the misleading
# "Health check failed... Check your configured port number." message.
#
# We unconditionally force HOSTNAME=0.0.0.0 here so the bind is on all
# interfaces, regardless of what App Runner sets. PORT is preserved
# from App Runner's image_configuration (defaults to 3000).

set -e
export HOSTNAME=0.0.0.0
export PORT="${PORT:-3000}"
exec /usr/bin/tini -- node server.js
