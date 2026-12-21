# -*- mode: Python -*-
## Gateway Web: local development
##
## Loki Sinclair <loki.sinclair@hdruk.ac.uk>
##
## Normally started by gateway-api-2's Tiltfile (`tilt up` there runs the
## whole stack). Running `tilt up` here starts only the web app.
## Guide: gateway-api-2's docs/SETUP/LOCAL_KUBERNETES.md.

cfg = read_json("tiltconf.json", default={})
NAME = cfg.get("name", "gateway-web")

# Synced into the running container; `next dev` hot-reloads from them. A
# change to anything else in the build context rebuilds the image.
SYNC = ["src", "public", "i18n", "mocks", ".env", ".env.local"]

# Kept out of the build context and out of file watching. Tilt-only, so the
# production Dockerfile and CI builds are unaffected. Before this, the local
# node_modules (~1 GB of macOS binaries) and .next (~1 GB) were synced over
# the container's own copies on every change.
IGNORE = [
    # Made inside the image
    "node_modules",
    ".next",
    ".swc",
    "out",
    "build",
    "coverage",
    "storybook-static",
    "*.tsbuildinfo",
    "next-env.d.ts",
    "public/embed/widget.js",
    # Not needed to run the dev server
    ".git",
    ".github",
    ".husky",
    ".claude",
    ".vscode",
    ".idea",
    ".storybook",
    "**/__snapshots__",
    "cypress",
    "docs",
    "*.md",
    "chart",
    "Dockerfile",
    "Tiltfile",
    "tiltconf.json",
    "**/.DS_Store",
    "**/*.log",
]

docker_build(
    "hdruk/" + NAME,
    context=".",
    dockerfile="Dockerfile.dev",
    ignore=IGNORE,
    live_update=[
        # New dependencies or Next/TypeScript config need a fresh image.
        fall_back_on([
            "package.json",
            "package-lock.json",
            "next.config.js",
            "tsconfig.json",
            "Dockerfile.dev",
        ]),
    ] + [sync(path, "/usr/src/" + path) for path in SYNC],
)

# Server-side code (route handlers such as /api/auth, server components)
# calls the API at NEXT_PUBLIC_API_V*_IP_URL. .env.local usually sets these to
# localhost:8000, which inside the pod is the web container itself, so the
# profile fetch after login is refused and you appear logged out. Point them
# at the API's in-cluster Service instead; container env wins over .env files
# in Next.js. The browser keeps using NEXT_PUBLIC_API_V*_URL (localhost:8000,
# port-forwarded by Tilt).
# Running this Tiltfile alone with the API on the host? Set "apiInternalUrl"
# to "http://host.docker.internal:8000" in tiltconf.json.
API_INTERNAL_URL = cfg.get("apiInternalUrl", "http://gateway-api:8000")
# Same for TRASER, which server components (e.g. the search page) call for
# GWDM schemas: traser's Service is port 8002 in the cluster.
TRASER_INTERNAL_URL = cfg.get("traserInternalUrl", "http://traser:8002")
web_env = {
    "NEXT_PUBLIC_API_V1_IP_URL": API_INTERNAL_URL + "/api/v1",
    "NEXT_PUBLIC_API_V2_IP_URL": API_INTERNAL_URL + "/api/v2",
    "NEXT_PUBLIC_API_V3_IP_URL": API_INTERNAL_URL + "/api/v3",
    "TRASER_SERVICE_URL": TRASER_INTERNAL_URL,
}

web_objects = decode_yaml_stream(read_file("chart/" + NAME + "/" + NAME + ".yaml"))
for obj in web_objects:
    if obj.get("kind") == "Deployment":
        for container in obj["spec"]["template"]["spec"]["containers"]:
            env = [e for e in container.get("env", []) if e["name"] not in web_env]
            container["env"] = env + [{"name": k, "value": v} for k, v in sorted(web_env.items())]
k8s_yaml(encode_yaml_stream(web_objects))
k8s_resource(
    NAME,
    port_forwards=3000,
    links=[link("http://localhost:3000/en", "Gateway")],
    labels=["Web"],
)
